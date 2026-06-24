import { useMemo, useEffect, useState } from "react";
import { useLogs } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, startOfWeek, endOfWeek, isWithinInterval, parseISO } from "date-fns";
import { motion } from "framer-motion";
import { Download } from "lucide-react";
import html2canvas from "html2canvas";

export default function Scorecard() {
  const { logs } = useLogs();
  const [animatedOffset, setAnimatedOffset] = useState(283); // 2 * PI * r (r=45)

  const { score, weeklyTotal, logCount, bestDayStr, badge } = useMemo(() => {
    const today = new Date();
    const startOfCurrentWeek = startOfWeek(today, { weekStartsOn: 1 }); // Monday
    const endOfCurrentWeek = endOfWeek(today, { weekStartsOn: 1 });
    
    const weekLogs = logs.filter(l => {
      const d = parseISO(l.date);
      return isWithinInterval(d, { start: startOfCurrentWeek, end: endOfCurrentWeek });
    });

    const total = weekLogs.reduce((sum, l) => sum + l.co2kg, 0);
    const scoreVal = Math.max(0, Math.round(100 - (total / 50) * 100));

    // Calculate best day (lowest CO2 > 0)
    const dayTotals = new Map<string, number>();
    weekLogs.forEach(l => {
      dayTotals.set(l.date, (dayTotals.get(l.date) || 0) + l.co2kg);
    });
    
    let minDay = null;
    let minTotal = Infinity;
    dayTotals.forEach((val, date) => {
      if (val < minTotal && val > 0) {
        minTotal = val;
        minDay = date;
      }
    });

    let badgeInfo = { name: "🌱 Seedling", desc: "You're just getting started. Every small step counts!" };
    if (scoreVal >= 75) badgeInfo = { name: "🌲 Forest Guardian", desc: "Extraordinary! You're an eco-warrior!" };
    else if (scoreVal >= 50) badgeInfo = { name: "🌳 Tree", desc: "You're making a real impact. The planet notices!" };
    else if (scoreVal >= 25) badgeInfo = { name: "🌿 Sapling", desc: "Growing greener every day. Keep it up!" };

    return {
      score: scoreVal,
      weeklyTotal: total,
      logCount: weekLogs.length,
      bestDayStr: minDay ? format(parseISO(minDay), "EEEE") : "None",
      badge: badgeInfo,
      weekRange: `${format(startOfCurrentWeek, "MMM d")} - ${format(endOfCurrentWeek, "MMM d, yyyy")}`
    };
  }, [logs]);

  useEffect(() => {
    // Circumference = 2 * Math.PI * 45 ≈ 282.7
    const circumference = 283;
    const targetOffset = circumference - (score / 100) * circumference;
    
    // Slight delay to allow render then animate
    const timer = setTimeout(() => {
      setAnimatedOffset(targetOffset);
    }, 100);
    
    return () => clearTimeout(timer);
  }, [score]);

  const handleDownload = async () => {
    const element = document.getElementById("scorecard-download-target");
    if (!element) return;
    
    try {
      const canvas = await html2canvas(element, {
        backgroundColor: "#0D1B16", // matching the dark background
        scale: 2,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `ecolens-score-${format(new Date(), "yyyy-MM-dd")}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to download scorecard", err);
    }
  };

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">Eco Score Card</h2>
        <p className="text-muted-foreground">Your weekly sustainability grade.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div id="scorecard-download-target" className="p-6 bg-card border border-card-border rounded-xl shadow-lg relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="text-center relative z-10">
            <p className="text-sm font-medium text-primary mb-6">This Week's Score</p>
            
            <div className="relative w-48 h-48 mx-auto mb-6">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background circle */}
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted"
                />
                {/* Progress circle */}
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  className="text-primary transition-all duration-1000 ease-out"
                  strokeDasharray="283"
                  strokeDashoffset={animatedOffset}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-5xl font-bold text-foreground">{score}</span>
                <span className="text-sm text-muted-foreground">/ 100</span>
              </div>
            </div>

            <h3 className="text-2xl font-bold text-primary mb-2">{badge.name}</h3>
            <p className="text-sm text-muted-foreground max-w-[250px] mx-auto mb-8">
              {badge.desc}
            </p>

            <div className="grid grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total CO₂</p>
                <p className="font-bold text-foreground">{weeklyTotal.toFixed(1)} <span className="text-xs font-normal">kg</span></p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Logs</p>
                <p className="font-bold text-foreground">{logCount}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Best Day</p>
                <p className="font-bold text-foreground">{bestDayStr}</p>
              </div>
            </div>
            
            <div className="mt-8 text-xs text-muted-foreground font-medium opacity-50">
              Generated by 🌿 EcoLens
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex justify-center">
        <Button onClick={handleDownload} className="w-full hover-elevate" variant="secondary" data-testid="btn-download">
          <Download className="w-4 h-4 mr-2" />
          Download Score Card
        </Button>
      </motion.div>
    </div>
  );
}
