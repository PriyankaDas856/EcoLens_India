import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase, supabaseEnabled } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const CITIES = ["Bangalore", "Delhi", "Mumbai", "Chennai", "Hyderabad"] as const;
type City = typeof CITIES[number];

const WASTE_TYPES = ["Dry Waste", "Wet Waste", "E-Waste", "Medical Waste", "Hazardous Waste"] as const;
type WasteType = typeof WASTE_TYPES[number];

type CityRules = {
  authority: string;
  rules: Record<WasteType, string>;
};

const CITY_RULES: Record<City, CityRules> = {
  Bangalore: {
    authority: "BBMP",
    rules: {
      "Dry Waste": "Blue bin — paper, plastic, metal, glass. Collected Mon / Wed / Fri.",
      "Wet Waste": "Green bin — food scraps, garden waste. Collected daily.",
      "E-Waste": "Drop at BBMP e-waste collection drives or Attero recycling centers.",
      "Medical Waste": "Red bag, never mix with regular waste. Contact BBMP helpline: 1533.",
      "Hazardous Waste": "Paint, batteries — BBMP hazardous collection camps (check bbmp.gov.in).",
    },
  },
  Delhi: {
    authority: "MCD",
    rules: {
      "Dry Waste": "Green bin — collected on alternate days.",
      "Wet Waste": "Blue bin — daily collection.",
      "E-Waste": "MCD e-waste drop points at all district offices.",
      "Medical Waste": "Contact MCD at 1800110093.",
      "Hazardous Waste": "Delhi Pollution Control Committee authorized vendors only.",
    },
  },
  Mumbai: {
    authority: "BMC",
    rules: {
      "Dry Waste": "Orange bag — collected Tuesdays and Fridays.",
      "Wet Waste": "Compost at home or green bin — daily.",
      "E-Waste": "BMC dedicated e-waste collection vans (check mcgm.gov.in).",
      "Medical Waste": "Red bag — BMC medical waste helpline: 1916.",
      "Hazardous Waste": "MPCB authorized recyclers only.",
    },
  },
  Chennai: {
    authority: "GCC",
    rules: {
      "Dry Waste": "Blue bin — Mon / Wed / Fri.",
      "Wet Waste": "Green bin — daily.",
      "E-Waste": "GCC e-waste drives monthly — check chennaicorporation.gov.in.",
      "Medical Waste": "Contact GCC health department.",
      "Hazardous Waste": "TNPCB authorized facilities.",
    },
  },
  Hyderabad: {
    authority: "GHMC",
    rules: {
      "Dry Waste": "White bin — alternate days.",
      "Wet Waste": "Green bin — daily.",
      "E-Waste": "GHMC e-waste collection points at zonal offices.",
      "Medical Waste": "Contact GHMC at 040-21111111.",
      "Hazardous Waste": "TSPCB authorized vendors.",
    },
  },
};

export default function WasteGuide() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [city, setCity] = useState<City | "">("");
  const [selected, setSelected] = useState<Set<WasteType>>(new Set());
  const [aiTips, setAiTips] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [logging, setLogging] = useState(false);
  const [logged, setLogged] = useState(false);

  const toggleWaste = (type: WasteType) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(type) ? next.delete(type) : next.add(type);
      return next;
    });
  };

  const handleGetGuide = async () => {
    if (!city || selected.size === 0) return;
    setShowResults(true);
    setAiTips(null);
    setAiError(null);
    setLogged(false);

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      setAiError("Add VITE_GEMINI_API_KEY to enable AI tips.");
      return;
    }

    setLoadingAi(true);
    try {
      const wasteList = Array.from(selected).join(", ");
      const prompt = `The user is in ${city}. They have the following waste today: ${wasteList}. Give them 3 specific, actionable tips to reduce, reuse or recycle this waste in the context of ${city}. Be practical and India-specific. Under 120 words total. Use simple language.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (!res.ok) throw new Error("Failed to fetch AI tips.");
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      setAiTips(text.trim());
    } catch (err: any) {
      setAiError(err.message || "Something went wrong.");
    } finally {
      setLoadingAi(false);
    }
  };

  const handleLogWaste = async () => {
    if (!city || selected.size === 0) return;
    setLogging(true);

    if (supabaseEnabled && supabase && user) {
      const { error } = await supabase.from("waste_logs").insert({
        user_id: user.id,
        date: format(new Date(), "yyyy-MM-dd"),
        city,
        waste_type: Array.from(selected).join(", "),
      });
      if (error) {
        toast({ title: "Error saving", description: error.message, variant: "destructive" });
        setLogging(false);
        return;
      }
    }

    setLogged(true);
    setLogging(false);
    toast({ title: "Waste logged! 🗑️", description: `${city} · ${Array.from(selected).join(", ")}` });
  };

  const cityRules = city ? CITY_RULES[city as City] : null;
  const canGetGuide = city !== "" && selected.size > 0;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">Waste Guide 🗑️</h2>
        <p className="text-muted-foreground">Select your city and waste type to get disposal rules + AI tips.</p>
      </motion.div>

      {/* Step 1: City */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="bg-card border-card-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-muted-foreground uppercase tracking-wide text-xs">
              Step 1 — Select your city
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={city} onValueChange={(v) => { setCity(v as City); setShowResults(false); setLogged(false); }}>
              <SelectTrigger className="w-full bg-input border-border h-11" data-testid="select-city">
                <SelectValue placeholder="Choose a city..." />
              </SelectTrigger>
              <SelectContent>
                {CITIES.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </motion.div>

      {/* Step 2: Waste types */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="bg-card border-card-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-muted-foreground uppercase tracking-wide text-xs">
              Step 2 — What waste do you have today?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {WASTE_TYPES.map((type) => {
                const isSelected = selected.has(type);
                return (
                  <button
                    key={type}
                    onClick={() => { toggleWaste(type); setShowResults(false); setLogged(false); }}
                    data-testid={`chip-waste-${type.toLowerCase().replace(/\s+/g, "-")}`}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-all duration-200 ${
                      isSelected
                        ? "bg-[#D8F3DC] text-[#1B4332] border-[#D8F3DC] shadow-sm"
                        : "bg-sidebar text-muted-foreground border-sidebar-border hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Step 3: Get guide button */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Button
          className="w-full h-12 text-base font-medium"
          disabled={!canGetGuide || loadingAi}
          onClick={handleGetGuide}
          data-testid="btn-get-guide"
        >
          {loadingAi ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Get Disposal Guide
        </Button>
      </motion.div>

      {/* Results */}
      <AnimatePresence>
        {showResults && cityRules && (
          <>
            {/* City rules card */}
            <motion.div
              key="rules"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="bg-card border-l-4 border-[#F4A261] border-card-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span className="text-[#F4A261]">{city}</span>
                    <span className="text-muted-foreground text-sm font-normal">({cityRules.authority} rules)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Array.from(selected).map((type) => (
                    <div key={type} className="flex gap-3">
                      <div className="mt-0.5 w-2 h-2 rounded-full bg-[#F4A261] shrink-0 mt-2" />
                      <div>
                        <p className="text-sm font-semibold text-foreground mb-0.5">{type}</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">{cityRules.rules[type]}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Tips card */}
            <motion.div
              key="ai"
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
                  {loadingAi && (
                    <div className="flex items-center gap-3 text-muted-foreground py-4">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      <span className="text-sm">Generating personalized tips...</span>
                    </div>
                  )}
                  {aiError && (
                    <p className="text-sm text-destructive">{aiError}</p>
                  )}
                  {aiTips && (
                    <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">{aiTips}</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Log button */}
            <motion.div
              key="log"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Button
                variant="secondary"
                className="w-full h-11"
                onClick={handleLogWaste}
                disabled={logging || logged}
                data-testid="btn-log-waste"
              >
                {logged ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2 text-primary" />
                    Waste Logged
                  </>
                ) : logging ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {!logged && !logging ? "Log this waste" : logged ? "" : "Saving..."}
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
