import { useLogs } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, Legend } from "recharts";
import { Flame, Utensils, Train, ShoppingBag, Home, Zap } from "lucide-react";
import { useMemo, useEffect, useState } from "react";
import { format, subDays, startOfWeek, endOfWeek, parseISO, isWithinInterval } from "date-fns";
import { supabase, supabaseEnabled } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";
import AqiWidget from "@/components/aqi-widget";

const TIPS = [
  "Your transport emissions are 2x higher than your food emissions this week. Try Delhi Metro instead of Ola for commutes under 8km.",
  "You logged 3 chicken meals this week. Swapping one for dal tadka saves as much CO₂ as a 15km metro ride.",
  "Your shopping emissions this week equal 6 hours of AC. Consider renting instead of buying for occasional use.",
  "Taking the metro instead of Uber for your daily commute could save you 1 kg CO₂/day — that's 365 kg/year.",
  "Your carbon footprint this week is equivalent to planting 2 mango trees to offset. Progress!"
];

function getTipOfTheWeek() {
  // Rotate weekly
  const weekNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
  return TIPS[weekNum % TIPS.length];
}

interface LastEnergyLog {
  co2_emitted: number;
  month: string;
  city: string;
}

export default function Dashboard() {
  const { logs } = useLogs();
  const { user } = useAuth();
  const [lastEnergy, setLastEnergy] = useState<LastEnergyLog | null>(null);

  useEffect(() => {
    if (!supabaseEnabled || !supabase || !user) return;
    supabase
      .from("energy_logs")
      .select("co2_emitted, month, city")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => { if (data) setLastEnergy(data as LastEnergyLog); });
  }, [user]);

  const { chartData, currentWeekTotal, categoryTotals, streak } = useMemo(() => {
    const today = new Date();
    
    // Streak
    let streakCount = 0;
    let currentDate = today;
    const logDates = new Set(logs.map(l => format(parseISO(l.date), "yyyy-MM-dd")));
    
    while (logDates.has(format(currentDate, "yyyy-MM-dd"))) {
      streakCount++;
      currentDate = subDays(currentDate, 1);
    }

    // Week stats
    const startOfCurrentWeek = startOfWeek(today, { weekStartsOn: 1 }); // Monday
    const endOfCurrentWeek = endOfWeek(today, { weekStartsOn: 1 });
    
    const weekLogs = logs.filter(l => {
      const d = parseISO(l.date);
      return isWithinInterval(d, { start: startOfCurrentWeek, end: endOfCurrentWeek });
    });

    const currentWeekTotal = weekLogs.reduce((sum, l) => sum + l.co2kg, 0);

    const categoryTotals = {
      Food: weekLogs.filter(l => l.category === "Food").reduce((sum, l) => sum + l.co2kg, 0),
      Transport: weekLogs.filter(l => l.category === "Transport").reduce((sum, l) => sum + l.co2kg, 0),
      Shopping: weekLogs.filter(l => l.category === "Shopping").reduce((sum, l) => sum + l.co2kg, 0),
      Home: weekLogs.filter(l => l.category === "Home").reduce((sum, l) => sum + l.co2kg, 0),
    };

    // Chart Data (last 7 days)
    const chartDataMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = subDays(today, i);
      const dateStr = format(d, "MMM dd");
      const filterDate = format(d, "yyyy-MM-dd");
      
      const dayLogs = logs.filter(l => l.date === filterDate);
      chartDataMap.set(dateStr, {
        date: dateStr,
        Food: dayLogs.filter(l => l.category === "Food").reduce((sum, l) => sum + l.co2kg, 0),
        Transport: dayLogs.filter(l => l.category === "Transport").reduce((sum, l) => sum + l.co2kg, 0),
        Shopping: dayLogs.filter(l => l.category === "Shopping").reduce((sum, l) => sum + l.co2kg, 0),
        Home: dayLogs.filter(l => l.category === "Home").reduce((sum, l) => sum + l.co2kg, 0),
      });
    }

    return {
      chartData: Array.from(chartDataMap.values()),
      currentWeekTotal,
      categoryTotals,
      streak: streakCount
    };
  }, [logs]);

  const tip = getTipOfTheWeek();

  const aqiCity = (lastEnergy?.city as "Bangalore" | "Delhi" | "Mumbai" | "Chennai" | "Hyderabad") ?? "Bangalore";

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">Dashboard</h2>
        <p className="text-muted-foreground">Your weekly carbon footprint snapshot.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <AqiWidget city={aqiCity} />
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-card border-card-border h-full flex flex-col justify-center">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Weekly Total CO₂</CardTitle>
              <LeafIcon className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{currentWeekTotal.toFixed(1)} <span className="text-sm font-normal text-muted-foreground">kg</span></div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="bg-card border-card-border h-full flex flex-col justify-center">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
              <Flame className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{streak} <span className="text-sm font-normal text-muted-foreground">days</span></div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-2">
          <Card className="bg-card border-card-border border-primary/30 h-full flex flex-col justify-center">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-primary">Insight of the Week</CardTitle>
              <span className="text-2xl">💡</span>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">{tip}</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <Card className="bg-card border-card-border pt-6">
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}kg`} />
                  <RechartsTooltip 
                    cursor={{fill: 'hsl(var(--muted))'}}
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="Food" stackId="a" fill="#4CAF50" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="Transport" stackId="a" fill="#F4A261" />
                  <Bar dataKey="Shopping" stackId="a" fill="#E91E63" />
                  <Bar dataKey="Home" stackId="a" fill="#2196F3" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <CategoryCard title="Food" value={categoryTotals.Food} icon={Utensils} color="#4CAF50" />
        <CategoryCard title="Transport" value={categoryTotals.Transport} icon={Train} color="#F4A261" />
        <CategoryCard title="Shopping" value={categoryTotals.Shopping} icon={ShoppingBag} color="#E91E63" />
        <CategoryCard title="Home" value={categoryTotals.Home} icon={Home} color="#2196F3" />
      </motion.div>

      {lastEnergy && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Card className="bg-card border-l-4 border-[#F4A261] border-card-border">
            <CardContent className="py-4 flex items-center gap-4">
              <div className="p-2 rounded-full bg-[#F4A261]/10">
                <Zap className="w-5 h-5 text-[#F4A261]" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Last energy log</p>
                <p className="text-sm font-medium">
                  ⚡ <span className="text-[#F4A261] font-bold">{lastEnergy.co2_emitted} kg CO₂</span>
                  {" "}from electricity in {lastEnergy.month}
                  <span className="text-muted-foreground"> · {lastEnergy.city}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

function CategoryCard({ title, value, icon: Icon, color }: { title: string, value: number, icon: any, color: string }) {
  return (
    <Card className="bg-card border-card-border overflow-hidden">
      <div className="h-1 w-full" style={{ backgroundColor: color }}></div>
      <CardContent className="p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <p className="text-xl font-bold">{value.toFixed(1)} <span className="text-xs font-normal">kg</span></p>
        </div>
        <div className="p-2 rounded-full bg-muted/50" style={{ color }}>
          <Icon className="w-5 h-5" />
        </div>
      </CardContent>
    </Card>
  );
}

function LeafIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}
