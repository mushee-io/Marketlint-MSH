import AsyncStorage from "@react-native-async-storage/async-storage";
import { analyzeMarket } from "./analysisEngine";
import { saveDraft, type DraftMarket } from "./storage";

const SEED_KEY = "@marketlint_seeded_v2";

function id(n: number): string {
  return `seed_${n}_${Date.now().toString(36)}`;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export async function seedDemoDataIfNeeded(): Promise<void> {
  try {
    const alreadySeeded = await AsyncStorage.getItem(SEED_KEY);
    if (alreadySeeded) return;

    const seeds: Array<{
      id: string;
      question: string;
      description?: string;
      source?: string;
      category?: string;
      deadline?: string;
      status: DraftMarket["status"];
      daysAgoN: number;
    }> = [
      {
        id: id(1),
        question: "Will BTC/USD close above $95,000 on Binance by 23:59 UTC on 30 June 2026?",
        description: "Resolution based on Binance spot price at the exact minute of market close.",
        source: "Binance",
        category: "Crypto",
        deadline: "June 30, 2026",
        status: "publish_ready",
        daysAgoN: 5,
      },
      {
        id: id(2),
        question: "Will Bitcoin pump soon?",
        description: "",
        source: "",
        category: "Crypto",
        deadline: "",
        status: "draft",
        daysAgoN: 3,
      },
      {
        id: id(3),
        question: "Will the Federal Reserve's target federal funds rate be above 4.25% as of the June 2026 FOMC meeting, per the official Fed release?",
        description: "Resolution via official Federal Reserve press release.",
        source: "Federal Reserve",
        category: "Macro",
        deadline: "June 2026",
        status: "publish_ready",
        daysAgoN: 7,
      },
      {
        id: id(4),
        question: "Will the S&P 500 crash before the end of the year?",
        description: "",
        source: "",
        category: "Macro",
        deadline: "",
        status: "draft",
        daysAgoN: 2,
      },
      {
        id: id(5),
        question: "Will OpenAI release GPT-5 before 30 June 2026, per OpenAI's official blog post at openai.com?",
        description: "Resolution requires a formal product announcement on OpenAI's official blog.",
        source: "OpenAI Blog",
        category: "Product",
        deadline: "June 30, 2026",
        status: "draft",
        daysAgoN: 10,
      },
      {
        id: id(6),
        question: "Will Novak Djokovic win Wimbledon 2026?",
        description: "Resolution via official Wimbledon tournament results.",
        source: "Wimbledon",
        category: "Sports",
        deadline: "July 14, 2026",
        status: "draft",
        daysAgoN: 1,
      },
    ];

    for (const s of seeds) {
      let analysis;
      try {
        analysis = analyzeMarket(s.question, s.description, s.source, s.category, s.deadline);
      } catch {
        analysis = undefined;
      }
      const draft: DraftMarket = {
        id: s.id,
        question: s.question,
        description: s.description,
        source: s.source,
        category: s.category,
        deadline: s.deadline,
        analysis,
        status: s.status,
        createdAt: daysAgo(s.daysAgoN + 1),
        updatedAt: daysAgo(s.daysAgoN),
      };
      await saveDraft(draft);
    }

    await AsyncStorage.setItem(SEED_KEY, "true");
  } catch {
    // Don't crash if seeding fails
  }
}
