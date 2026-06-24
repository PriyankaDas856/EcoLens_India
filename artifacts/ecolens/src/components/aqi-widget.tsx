import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Wind, Droplets, RefreshCw } from "lucide-react";

const CITIES = ["Bangalore", "Delhi", "Mumbai", "Chennai", "Hyderabad"] as const;
type City = typeof CITIES[number];

const CITY_API_NAMES: Record<City, string> = {
  Bangalore: "bangalore",
  Delhi: "delhi",
  Mumbai: "mumbai",
  Chennai: "chennai",
  Hyderabad: "hyderabad",
};

const HISTORICAL_AVGS: Record<City, number[]> = {
  Bangalore: [21,23,26,28,27,24,23,24,24,23,21,20],
  Delhi:     [14,17,23,29,34,34,31,30,29,24,18,14],
  Mumbai:    [24,25,28,30,31,29,27,27,28,29,27,25],
  Chennai:   [25,27,30,33,35,32,31,31,31,29,27,25],
  Hyderabad: [22,25,29,33,35,30,27,27,28,26,23,21],
};

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function getAqiMeta(aqi: number) {
  if (aqi <= 50)  return { color: "#00C853", label: "Good",         pulse: "2s", message: "Great day to be outside 🌿" };
  if (aqi <= 100) return { color: "#FFD600", label: "Satisfactory", pulse: "1.6s", message: "Acceptable, sensitive groups take care" };
  if (aqi <= 200) return { color: "#FF6D00", label: "Moderate",     pulse: "1.2s", message: "Limit outdoor exposure ⚠️" };
  if (aqi <= 300) return { color: "#D50000", label: "Poor",         pulse: "0.9s", message: "Avoid going outside 😷" };
  return           { color: "#7B1FA2",       label: "Severe",       pulse: "0.6s", message: "Stay indoors, wear N95 🚨" };
}

interface AqiData { aqi: number; updatedAt: Date }
interface WeatherData { temp: number; feelsLike: number; humidity: number; windSpeed: number }

function SkeletonCard() {
  return (
    <Card className="bg-[#0D1F16] border border-[#1B4332]/60 flex-1">
      <CardContent className="pt-5 space-y-3 animate-pulse">
        <div className="h-3 w-32 bg-muted rounded" />
        <div className="h-12 w-20 bg-muted rounded" />
        <div className="h-3 w-40 bg-muted rounded" />
        <div className="h-3 w-28 bg-muted rounded" />
      </CardContent>
    </Card>
  );
}

export default function AqiWidget({ city }: { city: City }) {
  const [aqiData, setAqiData] = useState<AqiData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const waqiKey = import.meta.env.VITE_WAQI_KEY;
  const owmKey = import.meta.env.VITE_OPENWEATHER_KEY;

  const fetchData = useCallback(async () => {
    if (!waqiKey || !owmKey) { setLoading(false); setError(true); return; }
    setLoading(true);
    setError(false);

    const citySlug = CITY_API_NAMES[city];

    try {
      const [aqiRes, weatherRes] = await Promise.all([
        fetch(`https://api.waqi.info/feed/${citySlug}/?token=${waqiKey}`),
        fetch(`https://api.openweathermap.org/data/2.5/weather?q=${citySlug},IN&appid=${owmKey}&units=metric`),
      ]);

      if (aqiRes.ok) {
        const d = await aqiRes.json();
        if (d.status === "ok" && d.data?.aqi) {
          setAqiData({ aqi: d.data.aqi, updatedAt: new Date() });
        }
      }

      if (weatherRes.ok) {
        const d = await weatherRes.json();
        setWeather({
          temp: Math.round(d.main.temp),
          feelsLike: Math.round(d.main.feels_like),
          humidity: d.main.humidity,
          windSpeed: Math.round(d.wind.speed * 3.6), // m/s → km/h
        });
      }

      setLastUpdated(new Date());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [city, waqiKey, owmKey]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const minutesAgo = lastUpdated
    ? Math.floor((Date.now() - lastUpdated.getTime()) / 60000)
    : null;

  const currentMonth = new Date().getMonth();
  const historicalAvg = HISTORICAL_AVGS[city][currentMonth];
  const anomaly = weather ? weather.temp - historicalAvg : null;
  const anomalyColor = anomaly === null ? "" : anomaly > 0 ? "text-red-400" : anomaly < 0 ? "text-blue-400" : "text-[#D8F3DC]";
  const anomalySign = anomaly !== null && anomaly > 0 ? "+" : "";

  if (!waqiKey || !owmKey) {
    return (
      <div className="p-3 rounded-lg bg-[#0D1F16] border border-[#1B4332]/60 text-sm text-muted-foreground">
        Add <code className="text-primary">VITE_WAQI_KEY</code> and <code className="text-primary">VITE_OPENWEATHER_KEY</code> to enable live AQI & weather.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex gap-4 flex-col sm:flex-row">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error && !aqiData && !weather) {
    return (
      <div className="p-3 rounded-lg bg-[#0D1F16] border border-[#1B4332]/60 text-sm text-muted-foreground flex items-center justify-between">
        <span>Live data unavailable · Try again later</span>
        <button onClick={fetchData} className="text-primary hover:underline text-xs flex items-center gap-1">
          <RefreshCw className="w-3 h-3" /> Retry
        </button>
      </div>
    );
  }

  const aqiMeta = aqiData ? getAqiMeta(aqiData.aqi) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-4 flex-col sm:flex-row"
    >
      {/* AQI Card */}
      {aqiData && aqiMeta && (
        <Card className="bg-[#0D1F16] border border-[#1B4332]/60 flex-1">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                Air Quality · {city}
              </p>
              {minutesAgo !== null && (
                <span className="text-[10px] text-muted-foreground">
                  {minutesAgo === 0 ? "Just now" : `${minutesAgo}m ago`}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 mb-2">
              {/* Pulsing dot */}
              <div className="relative flex items-center justify-center w-5 h-5">
                <span
                  className="absolute inline-flex rounded-full opacity-60"
                  style={{
                    backgroundColor: aqiMeta.color,
                    width: "20px", height: "20px",
                    animation: `ping ${aqiMeta.pulse} cubic-bezier(0,0,0.2,1) infinite`,
                  }}
                />
                <span
                  className="relative inline-flex rounded-full w-3 h-3"
                  style={{ backgroundColor: aqiMeta.color }}
                />
              </div>
              <span className="text-5xl font-bold" style={{ color: aqiMeta.color }}>
                {aqiData.aqi}
              </span>
            </div>

            <p className="font-semibold text-sm mb-1" style={{ color: aqiMeta.color }}>
              {aqiMeta.label}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">{aqiMeta.message}</p>
          </CardContent>
        </Card>
      )}

      {/* Weather Card */}
      {weather && (
        <Card className="bg-[#0D1F16] border border-[#1B4332]/60 flex-1">
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-3">
              Weather · {city}
            </p>

            <div className="flex items-end gap-2 mb-1">
              <span className="text-5xl font-bold text-foreground">{weather.temp}°</span>
              <span className="text-lg text-muted-foreground mb-1">C</span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">Feels like {weather.feelsLike}°C</p>

            <div className="flex gap-4 mb-4">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Droplets className="w-3.5 h-3.5 text-blue-400" />
                {weather.humidity}% humidity
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Wind className="w-3.5 h-3.5 text-[#D8F3DC]" />
                {weather.windSpeed} km/h
              </div>
            </div>

            {anomaly !== null && (
              <p className="text-xs leading-relaxed">
                Today is{" "}
                <span className={`font-bold ${anomalyColor}`}>
                  {anomalySign}{Math.abs(anomaly).toFixed(1)}°C {anomaly > 0 ? "hotter" : anomaly < 0 ? "cooler" : "same"}
                </span>{" "}
                than the {MONTH_NAMES[currentMonth]} average for {city} 🌡️
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
