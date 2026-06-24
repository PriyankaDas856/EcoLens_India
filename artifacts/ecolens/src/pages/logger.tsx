import { useState, useMemo } from "react";
import { useLogs } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format, isToday } from "date-fns";
import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";

type Category = "Food" | "Transport" | "Shopping" | "Home";

interface ActionDefinition {
  label: string;
  co2: number;
  category: Category;
  equivalent: string;
}

const ACTIONS: ActionDefinition[] = [
  // Food
  { label: "Vegetarian meal", co2: 0.5, category: "Food", equivalent: "= About the same as a 3km Uber ride 🛺" },
  { label: "Chicken meal", co2: 3.5, category: "Food", equivalent: "= Like idling your bike for 2 hours in Bangalore traffic 🏍️" },
  { label: "Beef meal", co2: 6.0, category: "Food", equivalent: "= Equivalent to a 50km auto ride from Connaught Place to Noida 🛺" },
  { label: "Ordered food via Swiggy/Zomato (extra packaging)", co2: 0.8, category: "Food", equivalent: "= Same as leaving a tube light on for 8 hours 💡" },
  
  // Transport
  { label: "Metro 5km", co2: 0.09, category: "Transport", equivalent: "= Less than what it takes to boil a kettle of chai ☕" },
  { label: "Bus 5km", co2: 0.15, category: "Transport", equivalent: "= About as much as a mango tree absorbs in 2 days 🥭" },
  { label: "Auto 5km", co2: 0.9, category: "Transport", equivalent: "= Like running a ceiling fan for 18 hours 🌬️" },
  { label: "Uber/Ola 5km", co2: 1.2, category: "Transport", equivalent: "= Equivalent to 1 auto ride from MG Road to Indiranagar 🛺" },
  { label: "Flight 1 hour", co2: 90, category: "Transport", equivalent: "= A mango tree would need 3 months to absorb this 🥭" },
  { label: "Bike/cycling", co2: 0, category: "Transport", equivalent: "= Zero! You're the real MVP 🚴" },

  // Shopping
  { label: "Fast fashion item (T-shirt, jeans, etc.)", co2: 8, category: "Shopping", equivalent: "= Like leaving your AC on for 3 days straight ❄️" },
  { label: "Electronics (phone/laptop)", co2: 70, category: "Shopping", equivalent: "= About what a mango tree absorbs in a whole year 🌳" },
  { label: "Grocery shopping (local market)", co2: 0.3, category: "Shopping", equivalent: "= Less than a 2km auto ride — local is always better! 🛺" },

  // Home
  { label: "AC on for 8 hours", co2: 2.4, category: "Home", equivalent: "= Same as 2 Uber rides from Koramangala to Whitefield 🚖" },
  { label: "Hot shower (15 min)", co2: 0.5, category: "Home", equivalent: "= Like a 5km auto ride on a Delhi road 🛺" },
  { label: "Washed clothes (machine)", co2: 0.6, category: "Home", equivalent: "= About what a neem tree absorbs in 3 days 🌿" },
];

export default function Logger() {
  const { logs, addLog, deleteLog } = useLogs();
  const { toast } = useToast();
  
  const [selectedActionIndex, setSelectedActionIndex] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);

  const selectedAction = useMemo(() => {
    if (!selectedActionIndex) return null;
    return ACTIONS[parseInt(selectedActionIndex, 10)];
  }, [selectedActionIndex]);

  const totalCo2 = selectedAction ? selectedAction.co2 * quantity : 0;

  const handleLog = () => {
    if (!selectedAction) return;

    addLog({
      date: format(new Date(), "yyyy-MM-dd"),
      action: selectedAction.label,
      category: selectedAction.category,
      co2kg: totalCo2,
      quantity,
    });

    toast({
      title: "Action logged! 🌿",
      description: `Added ${totalCo2.toFixed(2)} kg CO₂ to your tracker.`,
    });

    setSelectedActionIndex("");
    setQuantity(1);
  };

  const todayLogs = useMemo(() => {
    const todayStr = format(new Date(), "yyyy-MM-dd");
    return logs.filter(l => l.date === todayStr);
  }, [logs]);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">Carbon Logger</h2>
        <p className="text-muted-foreground">What did you do today? Be honest.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="bg-card border-card-border">
          <CardContent className="pt-6 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Action</label>
              <Select value={selectedActionIndex} onValueChange={setSelectedActionIndex}>
                <SelectTrigger className="w-full bg-input border-border h-12">
                  <SelectValue placeholder="Select an action..." />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {["Food", "Transport", "Shopping", "Home"].map((cat) => (
                    <SelectGroup key={cat}>
                      <SelectLabel className="text-primary font-bold">{cat}</SelectLabel>
                      {ACTIONS.map((a, idx) => a.category === cat && (
                        <SelectItem key={idx} value={idx.toString()}>
                          {a.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedAction && (
              <div className="p-4 rounded-lg bg-sidebar border border-sidebar-border animate-in fade-in slide-in-from-top-2">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg text-primary">{totalCo2.toFixed(2)} kg CO₂</h3>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">Qty:</label>
                    <Input 
                      type="number" 
                      min="1" 
                      value={quantity} 
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 h-8 text-center bg-input"
                    />
                  </div>
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed bg-black/20 p-3 rounded-md border border-white/5">
                  {selectedAction.equivalent}
                </p>
              </div>
            )}

            <Button 
              className="w-full h-12 text-lg font-medium hover-elevate" 
              disabled={!selectedAction}
              onClick={handleLog}
              data-testid="btn-log"
            >
              Log Action
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <h3 className="text-xl font-semibold mb-4 mt-8">Today's Log</h3>
        
        {todayLogs.length === 0 ? (
          <div className="text-center py-12 px-4 border border-dashed border-border rounded-lg bg-card/50">
            <p className="text-muted-foreground">Nothing logged today yet. Did you just wake up?</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayLogs.map(log => (
              <div key={log.id} className="flex items-center justify-between p-4 rounded-lg bg-card border border-card-border hover:border-primary/50 transition-colors">
                <div className="flex-1 min-w-0 pr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-sidebar font-medium text-muted-foreground">
                      {log.category}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(log.timestamp, "h:mm a")}
                    </span>
                  </div>
                  <p className="font-medium text-sm truncate">
                    {log.quantity > 1 ? `${log.quantity}x ` : ""}{log.action}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold whitespace-nowrap text-primary">{log.co2kg.toFixed(2)} kg</span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mr-2"
                    onClick={() => deleteLog(log.id)}
                    data-testid={`btn-delete-${log.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
