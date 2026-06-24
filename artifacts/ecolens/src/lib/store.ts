import { useState, useEffect, useCallback } from "react";
import { supabase, supabaseEnabled } from "./supabase";
import { useAuth } from "./auth-context";

export interface LogEntry {
  id: string;
  date: string;
  action: string;
  category: "Food" | "Transport" | "Shopping" | "Home";
  co2kg: number;
  quantity: number;
  timestamp: number;
}

function loadFromLocalStorage(): LogEntry[] {
  try {
    const data = localStorage.getItem("ecolens_logs");
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveToLocalStorage(logs: LogEntry[]) {
  localStorage.setItem("ecolens_logs", JSON.stringify(logs));
}

export function useLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    if (supabaseEnabled && supabase && user) {
      setLoading(true);
      const { data, error } = await supabase
        .from("carbon_logs")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        const mapped: LogEntry[] = data.map((row: any) => ({
          id: row.id,
          date: row.date,
          action: row.action,
          category: row.category as LogEntry["category"],
          co2kg: row.co2_value,
          quantity: row.quantity ?? 1,
          timestamp: new Date(row.created_at).getTime(),
        }));
        setLogs(mapped);
      }
      setLoading(false);
    } else {
      setLogs(loadFromLocalStorage());
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const addLog = async (log: Omit<LogEntry, "id" | "timestamp">) => {
    if (supabaseEnabled && supabase && user) {
      const { data, error } = await supabase
        .from("carbon_logs")
        .insert({
          user_id: user.id,
          date: log.date,
          category: log.category,
          action: log.action,
          co2_value: log.co2kg,
          quantity: log.quantity,
        })
        .select()
        .single();

      if (!error && data) {
        const newEntry: LogEntry = {
          id: data.id,
          date: data.date,
          action: data.action,
          category: data.category,
          co2kg: data.co2_value,
          quantity: data.quantity ?? 1,
          timestamp: new Date(data.created_at).getTime(),
        };
        setLogs((prev) => [newEntry, ...prev]);
      }
    } else {
      const newLog: LogEntry = {
        ...log,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
      };
      const newLogs = [newLog, ...logs];
      setLogs(newLogs);
      saveToLocalStorage(newLogs);
    }
  };

  const deleteLog = async (id: string) => {
    if (supabaseEnabled && supabase && user) {
      await supabase.from("carbon_logs").delete().eq("id", id).eq("user_id", user.id);
    }
    const newLogs = logs.filter((l) => l.id !== id);
    setLogs(newLogs);
    if (!supabaseEnabled) saveToLocalStorage(newLogs);
  };

  return { logs, addLog, deleteLog, loading, refresh: fetchLogs };
}
