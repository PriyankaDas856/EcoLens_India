import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle, Zap } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase, supabaseEnabled } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

const CITIES = ["Bangalore", "Delhi", "Mumbai", "Chennai", "Hyderabad"] as const;
type City = typeof CITIES[number];

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
] as const;

const CITY_RATES: Record<City, number> = {
  Bangalore: 6.5,
  Delhi: 7.0,
  Mumbai: 9.5,
  Chennai: 5.5,
  Hyderabad: 6.0,
};

function getImpactTranslation(co2: number): string {
  if (co2 >= 30) return `≈ powering a Delhi home for ${(co2 / 30).toFixed(1)} days 🏠`;
  if (co2 >= 10) return `≈ charging your phone ${Math.round(co2 * 120)} times 📱`;
  if (co2 >= 4) return `≈ ${(co2 / 4).toFixed(1)} mango tree's monthly absorption 🥭`;
  return `≈ ${Math.round(co2)} auto rides from MG Road to Indiranagar 🛺`;
}

function useCountUp(target: number, duration = 900, active: boolean) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) { setValue(0); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(eased * target);
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [target, duration, active]);

  return value;
}

interface Results {
  units: number;
  co2: number;
  adjustedAvg: number;
  diff: number;
  aboveAvg: boolean;
  city: City;
  peopleCount: number;
  billAmount: number;
  month: string;
  tips: string | null;
  tipsLoading: boolean;
  tipsError: string | null;
}

export default function EnergyAnalyser() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [billAmount, setBillAmount] = useState<string>("");
  const [city, setCity] = useState<City | "">("");
  const [peopleCount, setPeopleCount] = useState<string>("4");
  const [month, setMonth] = useState<string>("");
  const [results, setResults] = useState<Results | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const animatedUnits = useCountUp(results?.units ?? 0, 900, !!results);
  const animatedCo2 = useCountUp(results?.co2 ?? 0, 900, !!results);

  const handleAnalyse = async () => {
    if (!billAmount || !city || !month) return;
    const bill = parseFloat(billAmount);
    const people = Math.max(1, parseInt(peopleCount) || 1);
    const rate = CITY_RATES[city as City];
    const units = bill / rate;
    const co2 = units * 0.82;
    const adjustedAvg = (90 / 4) * people;
    const diff = units - adjustedAvg;
    const aboveAvg = diff > 0;

    const partial: Results = {
      units: parseFloat(units.toFixed(1)),
      co2: parseFloat(co2.toFixed(2)),
      adjustedAvg: parseFloat(adjustedAvg.toFixed(1)),
      diff: parseFloat(Math.abs(diff).toFixed(1)),
      aboveAvg,
      city: city as City,
      peopleCount: people,
      billAmount: bill,
      month,
      tips: null,
      tipsLoading: true,
      tipsError: null,
    };
    setResults(partial);
    setSaved(false);

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      setResults({ ...partial, tipsLoading: false, tipsError: "Add VITE_GEMINI_API_KEY to enable AI tips." });
      return;
    }

    try {
      const prompt = `A household of ${people} people in ${city} used approximately ${units.toFixed(1)} units of electricity this month, emitting ${co2.toFixed(2)}kg of CO₂. The Indian average for this household size is ${adjustedAvg.toFixed(1)} units. Give 3 specific electricity saving tips tailored to ${city} and this household size. Be practical, India-specific, mention actual appliances. Under 130 words.`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (!res.ok) throw new Error("Failed to fetch tips.");
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      setResults((prev) => prev ? { ...prev, tips: text.trim(), tipsLoading: false } : prev);
    } catch (err: any) {
      setResults((prev) => prev ? { ...prev, tipsLoading: false, tipsError: err.message } : prev);
    }
  };

  const handleSave = async () => {
    if (!results) return;
    setSaving(true);

    if (supabaseEnabled && supabase && user) {
      const { error } = await supabase.from("energy_logs").insert({
        user_id: user.id,
        month: results.month,
        bill_amount: results.billAmount,
        city: results.city,
        people_count: results.peopleCount,
        units_estimated: results.units,
        co2_emitted: results.co2,
      });
      if (error) {
        toast({ title: "Error saving", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
    }

    setSaved(true);
    setSaving(false);
    toast({ title: "Energy log saved! ⚡", description: `${results.co2} kg CO₂ from ${results.month} bill.` });
  };

  const canAnalyse = billAmount && parseFloat(billAmount) > 0 && city && month;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">Electricity Analyser ⚡</h2>
        <p className="text-muted-foreground">Enter your bill details to see your energy carbon footprint.</p>
      </motion.div>

      {/* Input form */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="bg-card border-card-border">
          <CardContent className="pt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Monthly Bill Amount (₹)</label>
                <Input
                  type="number"
                  placeholder="e.g. 1200"
                  min="1"
                  value={billAmount}
                  onChange={(e) => { setBillAmount(e.target.value); setResults(null); }}
                  className="bg-input border-border h-11 focus-visible:ring-primary"
                  data-testid="input-bill-amount"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">City</label>
                <Select value={city} onValueChange={(v) => { setCity(v as City); setResults(null); }}>
                  <SelectTrigger className="bg-input border-border h-11" data-testid="select-city">
                    <SelectValue placeholder="Select city..." />
                  </SelectTrigger>
                  <SelectContent>
                    {CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">People in household</label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={peopleCount}
                  onChange={(e) => { setPeopleCount(e.target.value); setResults(null); }}
                  className="bg-input border-border h-11 focus-visible:ring-primary"
                  data-testid="input-people"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Month</label>
                <Select value={month} onValueChange={(v) => { setMonth(v); setResults(null); }}>
                  <SelectTrigger className="bg-input border-border h-11" data-testid="select-month">
                    <SelectValue placeholder="Select month..." />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              className="w-full h-12 text-base font-medium"
              disabled={!canAnalyse}
              onClick={handleAnalyse}
              data-testid="btn-analyse"
            >
              <Zap className="w-4 h-4 mr-2" />
              Analyse My Bill
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Results */}
      <AnimatePresence>
        {results && (
          <>
            {/* Row: Units + CO₂ */}
            <motion.div
              key="cards-top"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {/* Units card */}
              <Card className="bg-card border-l-4 border-[#F4A261] border-card-border">
                <CardContent className="pt-5">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Units Consumed</p>
                  <p className="text-4xl font-bold text-[#F4A261]">
                    {animatedUnits.toFixed(1)}
                    <span className="text-lg font-normal text-muted-foreground ml-1">kWh</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">estimated from your ₹{results.billAmount} bill</p>
                </CardContent>
              </Card>

              {/* CO₂ card */}
              <Card className="bg-[#1B4332] border border-[#D8F3DC]/30">
                <CardContent className="pt-5">
                  <p className="text-xs text-[#D8F3DC]/70 uppercase tracking-wide mb-1">CO₂ Emitted</p>
                  <p className="text-4xl font-bold text-[#D8F3DC]">
                    {animatedCo2.toFixed(2)}
                    <span className="text-lg font-normal text-[#D8F3DC]/70 ml-1">kg</span>
                  </p>
                  <p className="text-xs italic text-[#D8F3DC]/80 mt-2">
                    {getImpactTranslation(results.co2)}
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            {/* Comparison card */}
            <motion.div
              key="comparison"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="bg-card border-card-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">vs Indian Average</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Your usage</span>
                    <span className="font-semibold">{results.units} kWh</span>
                  </div>
                  <div className="relative h-4 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${results.aboveAvg ? "bg-red-500" : "bg-green-500"}`}
                      style={{ width: `${Math.min(100, (results.units / Math.max(results.adjustedAvg * 1.5, results.units)) * 100)}%` }}
                    />
                    {/* Average marker */}
                    <div
                      className="absolute top-0 h-full w-0.5 bg-white/60"
                      style={{ left: `${Math.min(100, (results.adjustedAvg / Math.max(results.adjustedAvg * 1.5, results.units)) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>0</span>
                    <span>Avg: {results.adjustedAvg} kWh for {results.peopleCount} people</span>
                  </div>
                  <p className={`text-sm font-medium mt-1 ${results.aboveAvg ? "text-red-400" : "text-green-400"}`}>
                    {results.aboveAvg
                      ? `⚠ You used ${results.diff} units more than average for your household size`
                      : `✅ You used ${results.diff} units less than average — great job!`}
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Tips card */}
            <motion.div
              key="tips"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-card border-l-4 border-[#D8F3DC] border-card-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span className="text-[#D8F3DC]">AI Tips</span>
                    <span className="text-muted-foreground text-sm font-normal">powered by Gemini</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {results.tipsLoading && (
                    <div className="flex items-center gap-3 text-muted-foreground py-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm">Generating tips for {results.city}...</span>
                    </div>
                  )}
                  {results.tipsError && <p className="text-sm text-destructive">{results.tipsError}</p>}
                  {results.tips && (
                    <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">{results.tips}</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Save button */}
            <motion.div
              key="save"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Button
                variant="secondary"
                className="w-full h-11"
                onClick={handleSave}
                disabled={saving || saved}
                data-testid="btn-save-energy"
              >
                {saved ? (
                  <><CheckCircle className="w-4 h-4 mr-2 text-primary" />Saved to your logs</>
                ) : saving ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</>
                ) : (
                  "Save to my logs"
                )}
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
