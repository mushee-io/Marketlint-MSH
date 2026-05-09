export interface InsightStats {
  totalAnalyzed: number;
  publishReady: number;
  avgScore: number;
  topIssue: string;
}

export interface IssueStat {
  label: string;
  count: number;
  color: string;
}

export interface CategoryStat {
  label: string;
  count: number;
  avgScore: number;
}

export interface TrendPoint {
  date: string;
  score: number;
}

export const mockStats: InsightStats = {
  totalAnalyzed: 147,
  publishReady: 38,
  avgScore: 61,
  topIssue: "Missing deadline",
};

export const mockIssueDistribution: IssueStat[] = [
  { label: "Missing Deadline", count: 89, color: "#ef4444" },
  { label: "Ambiguous Terms", count: 72, color: "#f59e0b" },
  { label: "No Source", count: 54, color: "#8b5cf6" },
  { label: "Vague Metric", count: 47, color: "#3b82f6" },
  { label: "Potential Duplicate", count: 23, color: "#06b6d4" },
];

export const mockCategoryBreakdown: CategoryStat[] = [
  { label: "Crypto", count: 48, avgScore: 64 },
  { label: "Politics", count: 31, avgScore: 58 },
  { label: "Sports", count: 27, avgScore: 72 },
  { label: "Macro", count: 24, avgScore: 55 },
  { label: "Product", count: 17, avgScore: 68 },
];

export const mockTrend: TrendPoint[] = [
  { date: "Apr 1", score: 55 },
  { date: "Apr 5", score: 58 },
  { date: "Apr 10", score: 62 },
  { date: "Apr 14", score: 59 },
  { date: "Apr 17", score: 65 },
  { date: "Apr 20", score: 61 },
  { date: "Apr 22", score: 64 },
];

export const DEMO_MARKETS = [
  {
    question: "Will Bitcoin pump soon?",
    description: "",
    source: "",
    category: "Crypto",
    deadline: "",
  },
  {
    question: "Will BTC/USD close above $95,000 on Binance by 23:59 UTC on 30 June 2026?",
    description: "Resolution based on Binance spot price at exact timestamp.",
    source: "Binance",
    category: "Crypto",
    deadline: "June 30, 2026",
  },
  {
    question: "Will the Federal Reserve raise rates in 2026?",
    description: "",
    source: "",
    category: "Macro",
    deadline: "",
  },
  {
    question: "Will OpenAI release GPT-5 before June 30, 2026, per OpenAI's official blog post?",
    description: "Resolution requires an official announcement from OpenAI's blog at openai.com.",
    source: "OpenAI Blog",
    category: "Product",
    deadline: "June 30, 2026",
  },
];
