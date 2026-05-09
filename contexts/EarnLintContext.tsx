import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  getBalance,
  getHistory,
  getStreak,
  getTasks,
  completeTask as svcCompleteTask,
  getReputationScore,
  type LintHistoryEntry,
  type LintTask,
  type LintStreak,
} from "@/utils/earnLintService";

interface EarnLintContextType {
  balance: number;
  history: LintHistoryEntry[];
  streak: LintStreak;
  tasks: LintTask[];
  reputation: number;
  isLoading: boolean;
  completeTask: (taskId: string) => Promise<{ reward: number; newBalance: number }>;
  refresh: () => Promise<void>;
}

const EarnLintContext = createContext<EarnLintContextType | null>(null);

export function EarnLintProvider({ children }: { children: React.ReactNode }) {
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState<LintHistoryEntry[]>([]);
  const [streak, setStreak] = useState<LintStreak>({ current: 0, best: 0, lastActiveDate: "" });
  const [tasks, setTasks] = useState<LintTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    const [b, h, s, t] = await Promise.all([getBalance(), getHistory(), getStreak(), getTasks()]);
    setBalance(b);
    setHistory(h);
    setStreak(s);
    setTasks(t);
    setIsLoading(false);
  }, []);

  useEffect(() => { load(); }, []);

  const completeTask = async (taskId: string) => {
    const result = await svcCompleteTask(taskId);
    setBalance(result.newBalance);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completed: true } : t));
    const h = await getHistory();
    setHistory(h);
    return result;
  };

  const reputation = getReputationScore(balance, streak);

  return (
    <EarnLintContext.Provider value={{ balance, history, streak, tasks, reputation, isLoading, completeTask, refresh: load }}>
      {children}
    </EarnLintContext.Provider>
  );
}

export function useEarnLint() {
  const ctx = useContext(EarnLintContext);
  if (!ctx) throw new Error("useEarnLint must be inside EarnLintProvider");
  return ctx;
}
