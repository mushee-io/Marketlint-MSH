export interface AnalysisResult {
  overallScore: number;
  verdict: "green" | "yellow" | "red";
  ambiguityScore: number;
  duplicateProbability: number;
  resolutionClarityScore: number;
  missingSource: boolean;
  issues: Issue[];
  contradictions: Contradiction[];
  similarMarkets: SimilarMarket[];
  rewriteSuggestion: string;
  structuredBreakdown: StructuredBreakdown;
  resolutionSuggestions: string[];
}

export interface Issue {
  type: "ambiguity" | "duplicate" | "contradiction" | "clarity" | "source" | "deadline";
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
}

export interface Contradiction {
  description: string;
  conflictWith?: string;
}

export interface SimilarMarket {
  title: string;
  similarity: number;
  category: string;
}

export interface StructuredBreakdown {
  subject: string | null;
  metric: string | null;
  threshold: string | null;
  source: string | null;
  deadline: string | null;
  marketType: string | null;
}

const AMBIGUITY_TERMS = [
  "soon", "pump", "crash", "big", "huge", "win", "fail",
  "moon", "likely", "major", "significant", "shortly", "quickly",
  "rapidly", "imminent", "spike", "dump", "surge", "tank",
  "soon", "eventually", "eventually", "sometime", "anytime",
  "much", "many", "few", "some", "more", "less"
];

const MOCK_MARKETS = [
  { title: "Will BTC/USD close above $100,000 on Binance by Dec 31, 2025?", category: "crypto" },
  { title: "Will ETH/USD close above $5,000 on Coinbase by Dec 31, 2025?", category: "crypto" },
  { title: "Will BTC/USD close above $80,000 on Binance by June 30, 2026?", category: "crypto" },
  { title: "Will Solana SOL/USD reach $300 on FTX by March 31, 2026?", category: "crypto" },
  { title: "Will the Federal Reserve raise rates in Q2 2026?", category: "macro" },
  { title: "Will US CPI inflation exceed 3% YoY in April 2026?", category: "macro" },
  { title: "Will the S&P 500 close above 6,000 on Dec 31, 2025?", category: "macro" },
  { title: "Will Donald Trump's approval rating exceed 50% by June 2026?", category: "politics" },
  { title: "Will the US Senate pass an AI regulation bill before Jan 1, 2027?", category: "politics" },
  { title: "Will Democrats win the 2026 US midterm Senate majority?", category: "politics" },
  { title: "Will the Kansas City Chiefs win Super Bowl LX in Feb 2026?", category: "sports" },
  { title: "Will Manchester City win the Premier League 2025/26 season?", category: "sports" },
  { title: "Will Novak Djokovic win Wimbledon 2026?", category: "sports" },
  { title: "Will Apple launch an AR headset at WWDC 2026?", category: "product" },
  { title: "Will OpenAI release GPT-5 before June 30, 2026?", category: "product" },
  { title: "Will Tesla Cybertruck monthly US sales exceed 10,000 units in Q1 2026?", category: "product" },
  { title: "Will Nvidia market cap exceed $4 trillion by Dec 31, 2025?", category: "crypto" },
  { title: "Will XRP/USD close above $3.00 on Binance by June 30, 2026?", category: "crypto" },
  { title: "Will the ECB cut interest rates at least twice in 2026?", category: "macro" },
  { title: "Will Elon Musk leave his role at DOGE before Dec 31, 2025?", category: "politics" },
];

function computeSimilarity(query: string, market: string): number {
  const qWords = new Set(query.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  const mWords = new Set(market.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  if (qWords.size === 0) return 0;
  let matches = 0;
  for (const w of qWords) {
    if (mWords.has(w)) matches++;
    else {
      for (const mw of mWords) {
        if (mw.includes(w) || w.includes(mw)) { matches += 0.5; break; }
      }
    }
  }
  return Math.min(1, matches / Math.max(qWords.size, 1));
}

function detectAmbiguityTerms(text: string): string[] {
  const lower = text.toLowerCase();
  return AMBIGUITY_TERMS.filter(term => {
    const regex = new RegExp(`\\b${term}\\b`, "i");
    return regex.test(lower);
  });
}

function hasDeadline(text: string): boolean {
  return /(\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}|q[1-4]\s*\d{4}|by\s+\d{4}|\d{4}-\d{2}-\d{2}|end of \d{4}|before \d{4})/i.test(text);
}

function hasSource(text: string, source?: string): boolean {
  if (source && source.trim().length > 5) return true;
  return /(binance|coinbase|reuters|bloomberg|bbc|cnn|ap news|fec|nba|nfl|mlb|nhl|sec|fed|ecb|on\s+\w+|according to|reported by|per\s+\w+)/i.test(text);
}

function hasSpecificMetric(text: string): boolean {
  return /(\$[\d,.]+|[\d,.]+%|[\d,.]+\s*(usd|eur|gbp|btc|eth|point|unit|seat|seat)|above|below|exceed|under|over|at least|more than|less than)/i.test(text);
}

function extractStructure(text: string, description?: string): StructuredBreakdown {
  const combined = `${text} ${description || ""}`;

  const subjectMatch = combined.match(/\b(BTC|ETH|SOL|XRP|bitcoin|ethereum|solana|S&P|fed|federal reserve|apple|tesla|nvidia|trump|biden|obama|manchester|kansas|novak|elon|openai|gpt|nvidia)\b/i);
  const metricMatch = combined.match(/\b(close above|close below|exceed|reach|fall below|drop below|price|approval rating|market cap|monthly sales|interest rate|inflation)\b/i);
  const thresholdMatch = combined.match(/(\$[\d,]+(?:\.\d+)?(?:k|m|b|t)?|[\d.]+%|\d+\s*points?|\d+,\d+\s+units?)/i);
  const sourceMatch = combined.match(/\b(binance|coinbase|bloomberg|reuters|bbc|polymarket|fec|nba|nfl)\b/i);
  const deadlineMatch = combined.match(/(by\s+\w+\s+\d{1,2}[,\s]+\d{4}|by\s+\w+\s+\d{4}|by\s+\w+\s+\d{1,2}|q[1-4]\s+\d{4}|dec(ember)?\s+\d{4}|jun(e)?\s+\d{4}|mar(ch)?\s+\d{4})/i);
  const typeMatch = combined.match(/\b(binary|scalar|categorical|range)\b/i);

  return {
    subject: subjectMatch ? subjectMatch[0] : null,
    metric: metricMatch ? metricMatch[0] : null,
    threshold: thresholdMatch ? thresholdMatch[0] : null,
    source: sourceMatch ? sourceMatch[0] : null,
    deadline: deadlineMatch ? deadlineMatch[0] : null,
    marketType: typeMatch ? typeMatch[0] : "binary",
  };
}

function generateRewrite(
  text: string,
  description?: string,
  category?: string
): string {
  const structure = extractStructure(text, description);
  const lower = text.toLowerCase();

  if (lower.includes("bitcoin") || lower.includes("btc")) {
    if (!hasDeadline(text)) {
      return "Will BTC/USD close above $95,000 on Binance by 23:59 UTC on 30 June 2026?";
    }
    const threshold = structure.threshold || "$95,000";
    return `Will BTC/USD close above ${threshold} on Binance by 23:59 UTC on 30 June 2026?`;
  }
  if (lower.includes("ethereum") || lower.includes("eth")) {
    return `Will ETH/USD close above ${structure.threshold || "$4,500"} on Binance by 23:59 UTC on 31 December 2025?`;
  }
  if (lower.includes("federal reserve") || lower.includes("fed") || lower.includes("rates")) {
    return `Will the Federal Reserve's target federal funds rate be above 4.25% as of the June 2026 FOMC meeting, per official Fed release?`;
  }
  if (lower.includes("trump") || lower.includes("president")) {
    return `Will Donald Trump's FiveThirtyEight approval rating average exceed 50% as of 23:59 UTC on 30 June 2026?`;
  }
  if (lower.includes("apple") || lower.includes("iphone")) {
    return `Will Apple Inc. announce a new AR/VR headset product at WWDC 2026, per Apple's official press release published before July 1, 2026?`;
  }

  const subject = structure.subject || "the asset";
  const metric = structure.metric || "price";
  const threshold = structure.threshold || "[specific threshold]";

  return `Will ${subject}'s ${metric} ${threshold} by 23:59 UTC on [specific date], as reported by [trusted source]?`;
}

export function analyzeMarket(
  question: string,
  description?: string,
  source?: string,
  category?: string,
  deadline?: string
): AnalysisResult {
  const text = question.trim();
  if (!text) throw new Error("Question is required");

  const ambiguousTerms = detectAmbiguityTerms(text + " " + (description || ""));
  const hasDeadlineFlag = hasDeadline(text + " " + (deadline || ""));
  const hasSourceFlag = hasSource(text + " " + (description || ""), source);
  const hasMetricFlag = hasSpecificMetric(text);

  const ambiguityScore = Math.min(100, ambiguousTerms.length * 22 + (hasMetricFlag ? 0 : 25));
  const clarityPenalty = ambiguousTerms.length * 12;
  const deadlinePenalty = hasDeadlineFlag ? 0 : 20;
  const sourcePenalty = hasSourceFlag ? 0 : 15;
  const metricPenalty = hasMetricFlag ? 0 : 20;

  const baseScore = 100 - clarityPenalty - deadlinePenalty - sourcePenalty - metricPenalty;

  const similarMarkets = MOCK_MARKETS
    .map(m => ({ ...m, similarity: computeSimilarity(text, m.title) }))
    .filter(m => m.similarity > 0.1)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3)
    .map(m => ({ title: m.title, similarity: Math.round(m.similarity * 100), category: m.category }));

  const maxSimilarity = similarMarkets.length > 0 ? similarMarkets[0].similarity : 0;
  const duplicateProbability = Math.round(maxSimilarity);

  const overallScore = Math.max(0, Math.min(100, Math.round(baseScore - (duplicateProbability > 60 ? 10 : 0))));

  const resolutionClarityScore = Math.max(0, Math.min(100,
    100 - (hasDeadlineFlag ? 0 : 30) - (hasSourceFlag ? 0 : 25) - (hasMetricFlag ? 0 : 20)
  ));

  const issues: Issue[] = [];

  if (ambiguousTerms.length > 0) {
    issues.push({
      type: "ambiguity",
      severity: ambiguousTerms.length >= 3 ? "high" : "medium",
      title: `Ambiguous language detected`,
      description: `Found ${ambiguousTerms.length} vague term${ambiguousTerms.length > 1 ? "s" : ""}: "${ambiguousTerms.slice(0, 4).join('", "')}"`,
    });
  }

  if (!hasDeadlineFlag) {
    issues.push({
      type: "deadline",
      severity: "high",
      title: "No resolution deadline",
      description: "Markets need a specific date/time for resolution. Without one, the market cannot safely close.",
    });
  }

  if (!hasSourceFlag) {
    issues.push({
      type: "source",
      severity: "medium",
      title: "No trusted source specified",
      description: "Resolution requires a named data source (e.g., Binance, Reuters, official government release).",
    });
  }

  if (!hasMetricFlag) {
    issues.push({
      type: "clarity",
      severity: "high",
      title: "Missing specific metric",
      description: "Specify an exact threshold (price, %, date) to make the outcome objectively verifiable.",
    });
  }

  if (duplicateProbability > 60) {
    issues.push({
      type: "duplicate",
      severity: "medium",
      title: "Potential duplicate market",
      description: `${duplicateProbability}% similarity to an existing market. Adjust framing or threshold to differentiate.`,
    });
  }

  const contradictions: Contradiction[] = [];
  if (duplicateProbability > 70 && similarMarkets.length > 0) {
    contradictions.push({
      description: `Closely mirrors existing market: "${similarMarkets[0].title}"`,
      conflictWith: similarMarkets[0].title,
    });
  }
  if (/not.+and.+not/i.test(text) || /never.+and.+never/i.test(text)) {
    contradictions.push({ description: "Double negation detected — outcome may be logically ambiguous" });
  }

  const verdict: "green" | "yellow" | "red" =
    overallScore >= 80 ? "green" : overallScore >= 55 ? "yellow" : "red";

  const resolutionSuggestions: string[] = [];
  if (!hasDeadlineFlag) resolutionSuggestions.push("Add a specific resolution deadline (e.g., 23:59 UTC on 30 June 2026)");
  if (!hasSourceFlag) resolutionSuggestions.push("Name a trusted resolution source (e.g., Binance spot price, official government release)");
  if (!hasMetricFlag) resolutionSuggestions.push("Specify an exact, verifiable threshold (e.g., above $95,000, exceeds 50%)");
  if (ambiguousTerms.length > 0) resolutionSuggestions.push(`Replace vague terms: "${ambiguousTerms.slice(0, 3).join('", "')}"`);
  resolutionSuggestions.push("Consider what happens if the source is unavailable on the resolution date");

  return {
    overallScore,
    verdict,
    ambiguityScore,
    duplicateProbability,
    resolutionClarityScore,
    missingSource: !hasSourceFlag,
    issues,
    contradictions,
    similarMarkets,
    rewriteSuggestion: generateRewrite(text, description, category),
    structuredBreakdown: extractStructure(text, description),
    resolutionSuggestions: resolutionSuggestions.slice(0, 4),
  };
}
