import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet, truncateAddress } from "@/contexts/WalletContext";
import { useEarnLint } from "@/contexts/EarnLintContext";
import { WalletSheet } from "@/components/WalletSheet";
import { getDrafts, type DraftMarket } from "@/utils/storage";

// ─── mock live market data ────────────────────────────────────────────────────

const LIVE_MARKETS = [
  {
    id: "m1", cat: "MACRO",
    q: "Will the Fed cut rates at the May 2025 FOMC meeting?",
    yes: 67, vol: "$184k", vol24h: "+$12k", up: true, traders: 847, liq: "$94k",
  },
  {
    id: "m2", cat: "CRYPTO",
    q: "Will BTC/USD close above $120,000 by Dec 31, 2025?",
    yes: 43, vol: "$892k", vol24h: "+$38k", up: true, traders: 2341, liq: "$440k",
  },
  {
    id: "m3", cat: "POLITICS",
    q: "Will an executive order on crypto be signed before July 2025?",
    yes: 81, vol: "$341k", vol24h: "-$8k", up: false, traders: 1204, liq: "$172k",
  },
  {
    id: "m4", cat: "CRYPTO",
    q: "Will Ethereum spot ETF net inflows exceed $1B in April 2025?",
    yes: 34, vol: "$218k", vol24h: "+$21k", up: true, traders: 673, liq: "$108k",
  },
  {
    id: "m5", cat: "MACRO",
    q: "Will the S&P 500 reach 6,500 before June 30, 2025?",
    yes: 28, vol: "$156k", vol24h: "-$3k", up: false, traders: 412, liq: "$78k",
  },
  {
    id: "m6", cat: "CRYPTO",
    q: "Will Solana (SOL) outperform ETH by market cap growth in Q2 2025?",
    yes: 52, vol: "$97k", vol24h: "+$5k", up: true, traders: 289, liq: "$48k",
  },
  {
    id: "m7", cat: "TECH",
    q: "Will Apple ship a new AR/VR product at WWDC 2025?",
    yes: 61, vol: "$73k", vol24h: "+$9k", up: true, traders: 218, liq: "$36k",
  },
  {
    id: "m8", cat: "SPORTS",
    q: "Will the Golden State Warriors make the 2025 NBA Playoffs?",
    yes: 74, vol: "$48k", vol24h: "+$2k", up: true, traders: 156, liq: "$24k",
  },
  {
    id: "m9", cat: "POLITICS",
    q: "Will the UK general election produce a Labour majority in 2025?",
    yes: 58, vol: "$112k", vol24h: "-$4k", up: false, traders: 384, liq: "$56k",
  },
  {
    id: "m10", cat: "MACRO",
    q: "Will US CPI fall below 2.5% year-over-year by August 2025?",
    yes: 39, vol: "$203k", vol24h: "+$17k", up: true, traders: 591, liq: "$102k",
  },
];

const CAT_COLORS: Record<string, string> = {
  CRYPTO: "#f59e0b",
  MACRO: "#71717a",
  POLITICS: "#a78bfa",
  SPORTS: "#34d399",
  TECH: "#38bdf8",
};

const CATEGORIES = ["ALL", "CRYPTO", "MACRO", "POLITICS", "SPORTS", "TECH"];

function formatLint(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return ""; }
}

// ─── market row ───────────────────────────────────────────────────────────────

function MarketRow({
  market,
  isLast,
}: {
  market: typeof LIVE_MARKETS[0];
  isLast?: boolean;
}) {
  const colors = useColors();
  const catColor = CAT_COLORS[market.cat] || "#71717a";
  const yesBarWidth = `${market.yes}%` as any;
  const noBarWidth = `${100 - market.yes}%` as any;

  return (
    <Pressable
      style={({ pressed }) => [
        mkt.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        pressed && { backgroundColor: "#111113" },
      ]}
    >
      {/* top meta row */}
      <View style={mkt.metaRow}>
        <View style={[mkt.catBadge, { backgroundColor: catColor + "18", borderColor: catColor + "40" }]}>
          <Text style={[mkt.catText, { color: catColor }]}>{market.cat}</Text>
        </View>
        <Text style={[mkt.traders, { color: colors.mutedForeground }]}>
          {market.traders.toLocaleString()} traders
        </Text>
        <Text style={[mkt.liq, { color: colors.mutedForeground }]}>
          {market.liq} liq
        </Text>
        <View style={[mkt.trendBadge, { backgroundColor: market.up ? "#052e1620" : "#1c000020" }]}>
          <Feather
            name={market.up ? "trending-up" : "trending-down"}
            size={9}
            color={market.up ? "#4ade80" : "#f87171"}
          />
          <Text style={[mkt.trendText, { color: market.up ? "#4ade80" : "#f87171" }]}>
            {market.vol24h}
          </Text>
        </View>
      </View>

      {/* question */}
      <Text style={[mkt.question, { color: colors.foreground }]} numberOfLines={2}>
        {market.q}
      </Text>

      {/* probability bar + volume */}
      <View style={mkt.probRow}>
        <View style={mkt.probWrap}>
          <View style={mkt.probBar}>
            <View style={[mkt.yesBar, { width: yesBarWidth }]} />
            <View style={[mkt.noBar, { width: noBarWidth }]} />
          </View>
          <View style={mkt.probLabels}>
            <Text style={mkt.yesLabel}>YES {market.yes}¢</Text>
            <Text style={mkt.noLabel}>NO {100 - market.yes}¢</Text>
          </View>
        </View>
        <View style={mkt.volWrap}>
          <Text style={[mkt.volVal, { color: colors.foreground }]}>{market.vol}</Text>
          <Text style={[mkt.volLabel, { color: colors.mutedForeground }]}>vol</Text>
        </View>
      </View>
    </Pressable>
  );
}

const mkt = StyleSheet.create({
  row: { paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  catBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  catText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.4 },
  traders: { fontSize: 10, fontFamily: "Inter_400Regular" },
  liq: { fontSize: 10, fontFamily: "Inter_400Regular" },
  trendBadge: { marginLeft: "auto" as any, flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  trendText: { fontSize: 9, fontFamily: "Inter_600SemiBold" },
  question: { fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  probRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  probWrap: { flex: 1, gap: 4 },
  probBar: { flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", gap: 1 },
  yesBar: { height: "100%", backgroundColor: "#4ade80", borderRadius: 3 },
  noBar: { height: "100%", backgroundColor: "#f87171", borderRadius: 3 },
  probLabels: { flexDirection: "row", justifyContent: "space-between" },
  yesLabel: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#4ade80" },
  noLabel: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#f87171" },
  volWrap: { alignItems: "flex-end" },
  volVal: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  volLabel: { fontSize: 9, fontFamily: "Inter_400Regular" },
});

// ─── main screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { wallet } = useWallet();
  const { balance, streak, tasks, reputation } = useEarnLint();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const botPad = isWeb ? 34 : insets.bottom;

  const [walletSheetOpen, setWalletSheetOpen] = useState(false);
  const [recentDrafts, setRecentDrafts] = useState<DraftMarket[]>([]);
  const [activeCategory, setActiveCategory] = useState("ALL");

  useFocusEffect(useCallback(() => {
    getDrafts().then(d => setRecentDrafts(d.slice(0, 4)));
  }, []));

  const activeTasks = tasks.filter(t => !t.completed);
  const filteredMarkets = activeCategory === "ALL"
    ? LIVE_MARKETS
    : LIVE_MARKETS.filter(m => m.cat === activeCategory);

  const readyCount = recentDrafts.filter(d => d.status === "publish_ready").length;

  return (
    <>
      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 4, paddingBottom: botPad + 110 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Top bar ──────────────────────────────────── */}
        <View style={styles.topBar}>
          <View style={styles.logoRow}>
            <Image
              source={require("@/assets/images/mushee-logo.jpeg")}
              style={styles.logoImg}
            />
            <View>
              <Text style={[styles.appName, { color: colors.foreground }]}>MarketLint</Text>
              <Text style={[styles.appSub, { color: colors.mutedForeground }]}>Rain · Arbitrum</Text>
            </View>
          </View>
          <View style={styles.topRight}>
            {wallet.connected ? (
              <Pressable
                style={[styles.walletPill, { borderColor: colors.border }]}
                onPress={() => setWalletSheetOpen(true)}
              >
                <View style={styles.walletDot} />
                <Text style={[styles.walletPillText, { color: colors.mutedForeground }]}>
                  {wallet.address ? truncateAddress(wallet.address) : ""}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                style={[styles.connectPill, { borderColor: colors.border }]}
                onPress={() => setWalletSheetOpen(true)}
              >
                <Feather name="link" size={11} color={colors.mutedForeground} />
                <Text style={[styles.walletPillText, { color: colors.mutedForeground }]}>Connect</Text>
              </Pressable>
            )}
            <Pressable
              style={[styles.avatarBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              onPress={signOut}
            >
              <Text style={[styles.avatarText, { color: colors.foreground }]}>
                {user?.name?.[0]?.toUpperCase() || "?"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ── Platform stats strip ─────────────────────── */}
        <View style={[styles.statsStrip, { backgroundColor: "#0d0d0f", borderColor: colors.border }]}>
          {[
            { label: "Markets", value: "14,287" },
            { label: "24h Vol", value: "$2.4M" },
            { label: "Active", value: "847" },
            { label: "Traders", value: "43.2k" },
          ].map((s, i) => (
            <React.Fragment key={s.label}>
              <View style={styles.statCell}>
                <Text style={[styles.statVal, { color: colors.foreground }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
              {i < 3 && <View style={[styles.statDiv, { backgroundColor: colors.border }]} />}
            </React.Fragment>
          ))}
        </View>

        {/* ── Category filter ──────────────────────────── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catRow}>
          {CATEGORIES.map(cat => {
            const active = cat === activeCategory;
            const catColor = cat === "ALL" ? "#fafafa" : (CAT_COLORS[cat] || "#fafafa");
            return (
              <Pressable
                key={cat}
                style={[
                  styles.catPill,
                  { borderColor: active ? catColor + "80" : colors.border },
                  active && { backgroundColor: catColor + "14" },
                ]}
                onPress={() => setActiveCategory(cat)}
              >
                {cat !== "ALL" && (
                  <View style={[styles.catDot, { backgroundColor: active ? catColor : "#3f3f46" }]} />
                )}
                <Text style={[styles.catPillText, { color: active ? catColor : colors.mutedForeground }]}>
                  {cat}
                </Text>
                {cat !== "ALL" && (
                  <Text style={[styles.catCount, { color: active ? catColor + "99" : "#3f3f46" }]}>
                    {LIVE_MARKETS.filter(m => m.cat === cat).length}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        {/* ── Live markets feed ────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <View style={styles.sectionLeft}>
              <View style={styles.liveDot} />
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>LIVE MARKETS</Text>
            </View>
            <Text style={[styles.sectionCount, { color: colors.mutedForeground }]}>
              {filteredMarkets.length} showing
            </Text>
          </View>
          <View style={[styles.marketTable, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {filteredMarkets.map((m, i) => (
              <MarketRow key={m.id} market={m} isLast={i === filteredMarkets.length - 1} />
            ))}
          </View>
        </View>

        {/* ── Analyze CTA ──────────────────────────────── */}
        <Pressable
          style={({ pressed }) => [styles.analyzeBtn, { backgroundColor: colors.foreground, opacity: pressed ? 0.85 : 1 }]}
          onPress={() => router.push("/(tabs)/checker")}
        >
          <Feather name="activity" size={14} color={colors.background} />
          <Text style={[styles.analyzeBtnText, { color: colors.background }]}>Validate a Market Draft</Text>
          <View style={[styles.analyzeBadge, { backgroundColor: "#00000020" }]}>
            <Text style={[styles.analyzeBadgeText, { color: colors.background }]}>MarketLint</Text>
          </View>
        </Pressable>

        {/* ── My drafts ────────────────────────────────── */}
        {recentDrafts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>MY DRAFTS</Text>
              <Pressable onPress={() => router.push("/(tabs)/drafts")}>
                <Text style={[styles.viewAll, { color: colors.mutedForeground }]}>View all →</Text>
              </Pressable>
            </View>
            <View style={[styles.draftTable, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {/* header */}
              <View style={[styles.draftTableHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.draftColLabel, { flex: 1, color: colors.mutedForeground }]}>MARKET</Text>
                <Text style={[styles.draftColLabel, { width: 48, textAlign: "right", color: colors.mutedForeground }]}>SCORE</Text>
                <Text style={[styles.draftColLabel, { width: 60, textAlign: "right", color: colors.mutedForeground }]}>STATUS</Text>
              </View>
              {recentDrafts.map((d, i) => {
                const isLast = i === recentDrafts.length - 1;
                const statusColor = d.status === "publish_ready" ? "#4ade80" : d.status === "rejected" ? "#f87171" : "#f59e0b";
                return (
                  <Pressable
                    key={d.id}
                    style={({ pressed }) => [
                      styles.draftTableRow,
                      !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
                      pressed && { backgroundColor: "#111113" },
                    ]}
                    onPress={() => router.push(`/draft/${d.id}`)}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.draftQ, { color: colors.foreground }]} numberOfLines={1}>
                        {d.question}
                      </Text>
                      <Text style={[styles.draftMeta, { color: colors.mutedForeground }]}>
                        {formatDate(d.updatedAt)}{d.category ? ` · ${d.category}` : ""}
                      </Text>
                    </View>
                    <Text style={[styles.draftScore, { color: d.analysis ? colors.foreground : colors.mutedForeground, width: 48, textAlign: "right" }]}>
                      {d.analysis ? d.analysis.overallScore : "—"}
                    </Text>
                    <View style={{ width: 60, alignItems: "flex-end" }}>
                      <View style={[styles.statusBadge, { borderColor: statusColor + "50", backgroundColor: statusColor + "14" }]}>
                        <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                          {d.status === "publish_ready" ? "Ready" : d.status === "rejected" ? "Fail" : "Draft"}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* ── Earn Lint + account row ───────────────────── */}
        <View style={styles.bottomRow}>
          <Pressable
            style={[styles.earnTile, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push("/(tabs)/earn")}
          >
            <View style={styles.earnTop}>
              <Feather name="star" size={12} color="#fbbf24" />
              <Text style={[styles.earnLabel, { color: colors.mutedForeground }]}>EARN LINT</Text>
              <View style={[styles.streakBadge, { backgroundColor: "#052e1620", borderColor: "#14532d50" }]}>
                <Feather name="zap" size={9} color="#4ade80" />
                <Text style={styles.streakText}>{streak.current}d</Text>
              </View>
            </View>
            <Text style={[styles.earnBal, { color: colors.foreground }]}>{formatLint(balance)}</Text>
            <Text style={[styles.earnSub, { color: colors.mutedForeground }]}>
              {activeTasks.length} tasks · {reputation}% rep
            </Text>
          </Pressable>

          <View style={[styles.accountTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.accountAvatar, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
              <Text style={[styles.accountAvatarText, { color: colors.foreground }]}>
                {user?.name?.[0]?.toUpperCase() || "?"}
              </Text>
            </View>
            <Text style={[styles.accountName, { color: colors.foreground }]} numberOfLines={1}>
              {user?.name?.split(" ")[0] || "User"}
            </Text>
            <Text style={[styles.accountEmail, { color: colors.mutedForeground }]} numberOfLines={1}>
              {user?.email || ""}
            </Text>
            <Pressable
              style={[styles.signOutBtn, { borderColor: colors.border }]}
              onPress={signOut}
            >
              <Feather name="log-out" size={12} color={colors.mutedForeground} />
              <Text style={[styles.signOutText, { color: colors.mutedForeground }]}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <WalletSheet visible={walletSheetOpen} onClose={() => setWalletSheetOpen(false)} />
    </>
  );
}

// ─── styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },

  // Top bar
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  logoImg: { width: 28, height: 28, borderRadius: 8, overflow: "hidden" },
  appName: { fontSize: 15, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  appSub: { fontSize: 9, fontFamily: "Inter_400Regular", marginTop: 1 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  walletPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, borderWidth: 1, backgroundColor: "#0d0d0f" },
  connectPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  walletDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#4ade80" },
  walletPillText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  avatarBtn: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 12, fontFamily: "Inter_700Bold" },

  // Stats strip
  statsStrip: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingVertical: 10 },
  statCell: { flex: 1, alignItems: "center", gap: 2 },
  statVal: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.4 },
  statLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  statDiv: { width: 1, height: 28 },

  // Category filter
  catScroll: { marginHorizontal: -16 },
  catRow: { paddingHorizontal: 16, flexDirection: "row", gap: 6, paddingVertical: 2 },
  catPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  catDot: { width: 5, height: 5, borderRadius: 3 },
  catPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
  catCount: { fontSize: 9, fontFamily: "Inter_400Regular" },

  // Section
  section: { gap: 8 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ade80" },
  sectionLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  sectionCount: { fontSize: 9, fontFamily: "Inter_400Regular" },
  viewAll: { fontSize: 10, fontFamily: "Inter_500Medium" },

  // Market table
  marketTable: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },

  // Analyze CTA
  analyzeBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12 },
  analyzeBtnText: { flex: 1, fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  analyzeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  analyzeBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold", opacity: 0.7 },

  // Draft table
  draftTable: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  draftTableHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  draftColLabel: { fontSize: 8, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  draftTableRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 11, gap: 8 },
  draftQ: { fontSize: 12, fontFamily: "Inter_500Medium" },
  draftMeta: { fontSize: 10, fontFamily: "Inter_400Regular" },
  draftScore: { fontSize: 13, fontFamily: "Inter_700Bold" },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  statusBadgeText: { fontSize: 9, fontFamily: "Inter_600SemiBold" },

  // Bottom row
  bottomRow: { flexDirection: "row", gap: 10 },
  earnTile: { flex: 1, padding: 14, borderRadius: 14, borderWidth: 1, gap: 4 },
  earnTop: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4 },
  earnLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, flex: 1 },
  streakBadge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  streakText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#4ade80" },
  earnBal: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.8 },
  earnSub: { fontSize: 10, fontFamily: "Inter_400Regular" },
  accountTile: { flex: 1, padding: 14, borderRadius: 14, borderWidth: 1, gap: 4 },
  accountAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  accountAvatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  accountName: { fontSize: 13, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  accountEmail: { fontSize: 10, fontFamily: "Inter_400Regular" },
  signOutBtn: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1 },
  signOutText: { fontSize: 11, fontFamily: "Inter_500Medium" },
});
