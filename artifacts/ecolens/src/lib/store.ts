import { useState, useEffect } from "react";

export interface LogEntry {
  id: string;
  date: string;
  action: string;
  category: "Food" | "Transport" | "Shopping" | "Home";
  co2kg: number;
  quantity: number;
  timestamp: number;
}

export function useLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    const data = localStorage.getItem("ecolens_logs");
    if (data) {
      try {
        setLogs(JSON.parse(data));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const addLog = (log: Omit<LogEntry, "id" | "timestamp">) => {
    const newLog: LogEntry = {
      ...log,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    const newLogs = [newLog, ...logs];
    setLogs(newLogs);
    localStorage.setItem("ecolens_logs", JSON.stringify(newLogs));
  };

  const deleteLog = (id: string) => {
    const newLogs = logs.filter((l) => l.id !== id);
    setLogs(newLogs);
    localStorage.setItem("ecolens_logs", JSON.stringify(newLogs));
  };

  return { logs, addLog, deleteLog };
}
