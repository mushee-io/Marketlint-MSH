import AsyncStorage from "@react-native-async-storage/async-storage";

const BALANCE_KEY = "@marketlint_lint_balance_v1";
const HISTORY_KEY = "@marketlint_lint_history_v1";
const STREAK_KEY = "@marketlint_lint_streak_v1";
const TASKS_KEY = "@marketlint_lint_tasks_v1";

export interface LintHistoryEntry {
  id: string;
  action: string;
  amount: number;
  market: string;
  timestamp: string;
}

export interface LintTask {
  id: string;
  type: "review_flagged" | "confirm_duplicate" | "vote_rewrite" | "rank_source" | "stake_readiness";
  title: string;
  description: string;
  reward: number;
  difficulty: "easy" | "medium" | "hard";
  market: string;
  marketScore?: number;
  timeEstimate: string;
  completed?: boolean;
}

export interface LintStreak {
  current: number;
  best: number;
  lastActiveDate: string;
}

const TASK_TEMPLATES: Omit<LintTask, "id" | "market" | "marketScore">[] = [
  {
    type: "review_flagged",
    title: "Review Flagged Market",
    description: "A market has been flagged for ambiguity. Review it and confirm whether the flag is valid.",
    reward: 40,
    difficulty: "medium",
    timeEstimate: "2 min",
  },
  {
    type: "confirm_duplicate",
    title: "Confirm Duplicate Match",
    description: "Two markets look similar. Confirm whether they are true duplicates or distinct questions.",
    reward: 25,
    difficulty: "easy",
    timeEstimate: "1 min",
  },
  {
    type: "vote_rewrite",
    title: "Vote on Best Rewrite",
    description: "Three rewrite suggestions have been generated. Vote on which is clearest and most resolvable.",
    reward: 15,
    difficulty: "easy",
    timeEstimate: "1 min",
  },
  {
    type: "rank_source",
    title: "Rank Resolution Sources",
    description: "Help rank which data sources are most reliable for settling this market's outcome.",
    reward: 20,
    difficulty: "medium",
    timeEstimate: "2 min",
  },
  {
    type: "stake_readiness",
    title: "Stake on Publish-Readiness",
    description: "Allocate your confidence on whether this market is ready to publish. Earn bonus for accuracy.",
    reward: 30,
    difficulty: "hard",
    timeEstimate: "3 min",
  },
];

const MOCK_MARKETS = [
  { q: "Will ETH flip BTC by market cap in Q3 2026?", score: 71 },
  { q: "Will the Fed cut rates more than twice before June 2026?", score: 44 },
  { q: "Will Apple ship a foldable iPhone in 2026?", score: 88 },
  { q: "Will BTC close above $120,000 by end of 2026?", score: 62 },
  { q: "Will OpenAI release GPT-5 before July 2026?", score: 55 },
  { q: "Will Solana's daily TPS exceed Ethereum's by June 2026?", score: 38 },
  { q: "Will Trump sign a crypto bill into law by August 2026?", score: 79 },
];

function generateTasks(): LintTask[] {
  return TASK_TEMPLATES.map((t, i) => {
    const market = MOCK_MARKETS[i % MOCK_MARKETS.length];
    return {
      ...t,
      id: `task_${i}_${Date.now()}`,
      market: market.q,
      marketScore: market.score,
    };
  });
}

const INITIAL_HISTORY: LintHistoryEntry[] = [
  { id: "h1", action: "Reviewed flagged market", amount: 40, market: "Will BTC close above $100k?", timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: "h2", action: "Confirmed duplicate match", amount: 25, market: "Will ETH flip BTC by market cap?", timestamp: new Date(Date.now() - 7200000).toISOString() },
  { id: "h3", action: "Voted on best rewrite", amount: 15, market: "Will the Fed cut rates twice?", timestamp: new Date(Date.now() - 86400000).toISOString() },
  { id: "h4", action: "Staked publish-readiness", amount: 30, market: "Will Apple release folding iPhone?", timestamp: new Date(Date.now() - 172800000).toISOString() },
  { id: "h5", action: "Ranked resolution sources", amount: 20, market: "Will OpenAI release GPT-5?", timestamp: new Date(Date.now() - 259200000).toISOString() },
  { id: "h6", action: "Reviewed flagged market", amount: 40, market: "Will SOL TPS beat ETH?", timestamp: new Date(Date.now() - 345600000).toISOString() },
];

const INITIAL_BALANCE = 2847;
const INITIAL_STREAK: LintStreak = { current: 12, best: 19, lastActiveDate: new Date().toISOString().split("T")[0] };

export async function getBalance(): Promise<number> {
  try {
    const v = await AsyncStorage.getItem(BALANCE_KEY);
    return v !== null ? parseInt(v, 10) : INITIAL_BALANCE;
  } catch { return INITIAL_BALANCE; }
}

export async function addBalance(amount: number): Promise<number> {
  const current = await getBalance();
  const next = current + amount;
  await AsyncStorage.setItem(BALANCE_KEY, String(next));
  return next;
}

export async function getHistory(): Promise<LintHistoryEntry[]> {
  try {
    const v = await AsyncStorage.getItem(HISTORY_KEY);
    return v ? JSON.parse(v) : INITIAL_HISTORY;
  } catch { return INITIAL_HISTORY; }
}

export async function addHistory(entry: LintHistoryEntry): Promise<void> {
  const history = await getHistory();
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, 50)));
}

export async function getStreak(): Promise<LintStreak> {
  try {
    const v = await AsyncStorage.getItem(STREAK_KEY);
    return v ? JSON.parse(v) : INITIAL_STREAK;
  } catch { return INITIAL_STREAK; }
}

export async function getTasks(): Promise<LintTask[]> {
  try {
    const v = await AsyncStorage.getItem(TASKS_KEY);
    if (v) {
      const tasks: LintTask[] = JSON.parse(v);
      if (tasks.filter(t => !t.completed).length > 0) return tasks;
    }
    const fresh = generateTasks();
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(fresh));
    return fresh;
  } catch {
    return generateTasks();
  }
}

export async function completeTask(taskId: string): Promise<{ reward: number; newBalance: number }> {
  const tasks = await getTasks();
  const task = tasks.find(t => t.id === taskId);
  if (!task || task.completed) throw new Error("Task not found or already completed");

  const updated = tasks.map(t => t.id === taskId ? { ...t, completed: true } : t);
  await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(updated));

  const newBalance = await addBalance(task.reward);
  await addHistory({
    id: Date.now().toString(36),
    action: task.title,
    amount: task.reward,
    market: task.market,
    timestamp: new Date().toISOString(),
  });

  return { reward: task.reward, newBalance };
}

export function getReputationScore(balance: number, streak: LintStreak): number {
  const base = Math.min(100, Math.round((balance / 3000) * 70));
  const streakBonus = Math.min(30, streak.current * 2);
  return Math.min(100, base + streakBonus);
}

export const LEADERBOARD = [
  { rank: 1, name: "alice.rain", lint: 12450, rep: 97, streak: 44 },
  { rank: 2, name: "0xBuilder", lint: 9830, rep: 94, streak: 31 },
  { rank: 3, name: "blocksmith", lint: 8210, rep: 91, streak: 28 },
  { rank: 4, name: "You", lint: 2847, rep: 87, streak: 12, isUser: true },
  { rank: 5, name: "metaplex.ai", lint: 2540, rep: 83, streak: 9 },
  { rank: 6, name: "raindrop", lint: 1980, rep: 78, streak: 6 },
];
