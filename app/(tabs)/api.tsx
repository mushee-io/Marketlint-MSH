import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { ResolverLayer } from "@/components/ResolverLayer";
import { BrowseMarketsModal, type MarketData } from "@/components/BrowseMarketsModal";
import { MarketDetailModal } from "@/components/MarketDetailModal";

const SAMPLE_KEY = "mlint_live_k7x2m9p3q8r1n5t4w6y0j";

const ENDPOINTS = [
  { method: "POST", path: "/v1/analyze", desc: "Full market quality analysis and scoring" },
  { method: "GET", path: "/v1/markets", desc: "List similar existing markets from database" },
  { method: "POST", path: "/v1/rewrite", desc: "AI-powered market rewrite suggestion" },
  { method: "GET", path: "/v1/ambiguity-terms", desc: "Retrieve ambiguity detection vocabulary" },
  { method: "GET", path: "/v1/health", desc: "Check API availability and version status" },
];

const SAMPLE_RESPONSE = `{
  "score": 43,
  "verdict": "red",
  "ambiguityScore": 88,
  "duplicateProbability": 12,
  "resolutionClarityScore": 30,
  "missingSource": true,
  "issues": [
    {
      "type": "ambiguity",
      "severity": "high",
      "title": "Ambiguous language",
      "description": "Found 4 vague terms"
    },
    {
      "type": "deadline",
      "severity": "high",
      "title": "No resolution deadline"
    }
  ],
  "rewriteSuggestion": "Will BTC/USD close above $95,000 on Binance by 23:59 UTC on 30 June 2026?",
  "structuredBreakdown": {
    "subject": "BTC",
    "metric": "close above",
    "threshold": null,
    "source": null,
    "deadline": null,
    "marketType": "binary"
  }
}`;

function CodeBlock({ children, label }: { children: string; label?: string }) {
  const colors = useColors();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(children);
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={[styles.codeBlock, { backgroundColor: "#0a0a0a", borderColor: colors.border }]}>
      {label && (
        <View style={[styles.codeHeader, { borderBottomColor: colors.border }]}>
          <Text style={styles.codeLabel}>{label}</Text>
          <Pressable onPress={handleCopy} hitSlop={8}>
            <Feather
              name={copied ? "check" : "copy"}
              size={13}
              color={copied ? "#4ade80" : "#52525b"}
            />
          </Pressable>
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text style={styles.code}>{children}</Text>
      </ScrollView>
    </View>
  );
}

export default function ApiScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const botPad = isWeb ? 34 : insets.bottom;
  const [keyCopied, setKeyCopied] = useState(false);
  const [browseVisible, setBrowseVisible] = useState(false);
  const [detailMarket, setDetailMarket] = useState<MarketData | null>(null);

  const handleCopyKey = async () => {
    await Clipboard.setStringAsync(SAMPLE_KEY);
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setKeyCopied(true);
    setTimeout(() => setKeyCopied(false), 2000);
  };

  return (
    <>
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: botPad + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* ─── Browse Markets hero ──────────────────────────── */}
      <Pressable
        style={({ pressed }) => [styles.browseHero, { borderColor: "#27272a", opacity: pressed ? 0.85 : 1 }]}
        onPress={() => setBrowseVisible(true)}
      >
        <View style={styles.browseHeroLeft}>
          <View style={styles.browseHeroStats}>
            <View style={styles.browseHeroDot} />
            <Text style={styles.browseHeroLive}>LIVE</Text>
            <Text style={[styles.browseHeroStat, { color: "#52525b" }]}>30 markets</Text>
            <View style={[styles.browseHeroDiv, { backgroundColor: "#27272a" }]} />
            <Text style={[styles.browseHeroStat, { color: "#52525b" }]}>$42.8M vol</Text>
            <View style={[styles.browseHeroDiv, { backgroundColor: "#27272a" }]} />
            <Text style={[styles.browseHeroStat, { color: "#52525b" }]}>19.3k traders</Text>
          </View>
          <Text style={styles.browseHeroTitle}>Browse Live Markets</Text>
          <Text style={styles.browseHeroSub}>Real-time prediction markets · YES/NO · Volume · Liquidity</Text>
        </View>
        <View style={[styles.browseHeroArrow, { backgroundColor: "#fafafa" }]}>
          <Feather name="arrow-right" size={16} color="#09090b" />
        </View>
      </Pressable>

      {/* ─── RL section ─────────────────────────────────── */}
      <ResolverLayer />

      {/* ─── Divider ─────────────────────────────────────────── */}
      <View style={[styles.divider, { borderColor: colors.border }]}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <View style={[styles.dividerBadge, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <Feather name="code" size={10} color={colors.mutedForeground} />
          <Text style={[styles.dividerText, { color: colors.mutedForeground }]}>API & DEVELOPER TOOLS</Text>
        </View>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      {/* ─── API header ──────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>API Access</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Integrate MarketLint into your AI agent pipelines and builder tools.
        </Text>
      </View>

      {/* API Key card */}
      <View style={[styles.keyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.keyTop}>
          <View style={styles.keyIconWrap}>
            <Feather name="key" size={14} color={colors.foreground} />
          </View>
          <Text style={[styles.keyTitle, { color: colors.foreground }]}>API Key</Text>
          <View style={[styles.sandboxBadge, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            <View style={[styles.sandboxDot, { backgroundColor: "#4ade80" }]} />
            <Text style={[styles.sandboxText, { color: colors.mutedForeground }]}>SANDBOX</Text>
          </View>
        </View>
        <Pressable
          style={[styles.keyRow, { backgroundColor: "#0a0a0a", borderColor: colors.border }]}
          onPress={handleCopyKey}
        >
          <Text style={[styles.keyText, { color: colors.mutedForeground }]} numberOfLines={1}>
            {SAMPLE_KEY}
          </Text>
          <Feather name={keyCopied ? "check" : "copy"} size={14} color={keyCopied ? "#4ade80" : "#52525b"} />
        </Pressable>
        <Text style={[styles.keyHint, { color: colors.mutedForeground }]}>
          For production use, generate a key from your account dashboard.
        </Text>
      </View>

      {/* Base URL */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>BASE URL</Text>
        <CodeBlock label="Endpoint">{"https://api.marketlint.rain.build/v1"}</CodeBlock>
      </View>

      {/* Authentication */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>AUTHENTICATION</Text>
        <CodeBlock label="Authorization header">{'Authorization: Bearer <your_api_key>'}</CodeBlock>
      </View>

      {/* Endpoints */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>ENDPOINTS</Text>
        <View style={[styles.endpointsList, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {ENDPOINTS.map((ep, i) => (
            <View
              key={i}
              style={[
                styles.endpointRow,
                i < ENDPOINTS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <View style={[
                styles.methodTag,
                { backgroundColor: ep.method === "POST" ? "#fafafa18" : "#fafafa0a" },
              ]}>
                <Text style={[styles.methodText, { color: colors.foreground }]}>{ep.method}</Text>
              </View>
              <View style={styles.endpointInfo}>
                <Text style={[styles.endpointPath, { color: colors.foreground }]}>{ep.path}</Text>
                <Text style={[styles.endpointDesc, { color: colors.mutedForeground }]}>{ep.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Sample request */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SAMPLE REQUEST</Text>
        <CodeBlock label="curl">
          {`curl -X POST https://api.marketlint.rain.build/v1/analyze \\\n  -H "Authorization: Bearer ${SAMPLE_KEY}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"question":"Will Bitcoin pump soon?"}'`}
        </CodeBlock>
      </View>

      {/* Sample response */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SAMPLE RESPONSE</Text>
        <CodeBlock label="200 OK · application/json">{SAMPLE_RESPONSE}</CodeBlock>
      </View>

      {/* AI agent section */}
      <View style={[styles.agentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.agentHeader}>
          <View style={[styles.agentIconWrap, { backgroundColor: colors.secondary }]}>
            <Feather name="cpu" size={16} color={colors.foreground} />
          </View>
          <Text style={[styles.agentTitle, { color: colors.foreground }]}>AI Agent Integration</Text>
        </View>
        <Text style={[styles.agentDesc, { color: colors.mutedForeground }]}>
          MarketLint is designed to work inside autonomous AI agent pipelines. Agents can submit draft
          questions, receive structured quality verdicts, and iterate on rewrites before publishing
          to Rain — all via a single API call.
        </Text>
        <View style={[styles.featuresGrid, { borderTopColor: colors.border }]}>
          {[
            { icon: "layers", label: "Structured JSON" },
            { icon: "eye-off", label: "Ambiguity flags" },
            { icon: "edit-3", label: "Auto rewrites" },
            { icon: "copy", label: "Duplicate scores" },
            { icon: "check-circle", label: "Clarity index" },
            { icon: "zap", label: "Sub-100ms" },
          ].map((f, i) => (
            <View key={i} style={styles.featureTile}>
              <Feather name={f.icon as any} size={13} color={colors.mutedForeground} />
              <Text style={[styles.featureLabel, { color: colors.mutedForeground }]}>{f.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Pricing hint */}
      <View style={[styles.pricingCard, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        <Feather name="info" size={14} color={colors.mutedForeground} />
        <Text style={[styles.pricingText, { color: colors.mutedForeground }]}>
          Sandbox usage is free. Production API access requires a Rain builder account.{" "}
          <Text style={{ color: colors.foreground }}>rain.build/marketlint</Text>
        </Text>
      </View>
    </ScrollView>
    <BrowseMarketsModal
      visible={browseVisible}
      onClose={() => setBrowseVisible(false)}
      onSelectMarket={m => { setBrowseVisible(false); setDetailMarket(m); }}
    />
    <MarketDetailModal
      visible={!!detailMarket}
      market={detailMarket}
      onClose={() => setDetailMarket(null)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 16,
  },
  // Browse Markets hero card
  browseHero: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 16, borderRadius: 16, borderWidth: 1, backgroundColor: "#0d0d0f", gap: 12,
  },
  browseHeroLeft: { flex: 1, gap: 6 },
  browseHeroStats: { flexDirection: "row", alignItems: "center", gap: 6 },
  browseHeroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ade80" },
  browseHeroLive: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#4ade80", letterSpacing: 0.5 },
  browseHeroStat: { fontSize: 10, fontFamily: "Inter_400Regular" },
  browseHeroDiv: { width: 1, height: 10 },
  browseHeroTitle: { fontSize: 17, fontFamily: "Inter_700Bold", letterSpacing: -0.4, color: "#fafafa" },
  browseHeroSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#71717a" },
  browseHeroArrow: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  dividerText: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  header: {
    gap: 4,
    paddingTop: 4,
  },
  title: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  keyCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  keyTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  keyIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#1c1c1f",
    alignItems: "center",
    justifyContent: "center",
  },
  keyTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    letterSpacing: -0.2,
  },
  sandboxBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  sandboxDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  sandboxText: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  keyRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  keyText: {
    flex: 1,
    fontSize: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  keyHint: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  codeBlock: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  codeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  codeLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    color: "#52525b",
    letterSpacing: 0.5,
  },
  code: {
    fontSize: 11,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    color: "#a1a1aa",
    padding: 14,
    lineHeight: 18,
  },
  endpointsList: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  endpointRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
  },
  methodTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    minWidth: 44,
    alignItems: "center",
    marginTop: 1,
  },
  methodText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  endpointInfo: {
    flex: 1,
    gap: 2,
  },
  endpointPath: {
    fontSize: 13,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    letterSpacing: -0.2,
  },
  endpointDesc: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  agentCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  agentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  agentIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  agentTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  agentDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  featuresGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  featureTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1c1c1f",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  featureLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  pricingCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  pricingText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});
