import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Animated,
  Platform,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

// ─── market data ─────────────────────────────────────────────────────────────

export interface MarketData {
  id: string;
  q: string;
  cat: string;
  yes: number;
  vol: string;
  liq: string;
  traders: number;
  timeLeft: string;
  movement: string;
  movUp: boolean;
  status: "live" | "closing" | "new" | "resolved";
  resolver: string;
  watched?: boolean;
}

export const ALL_MARKETS: MarketData[] = [
  { id: "1", q: "Will Bitcoin hit $150,000 before December 31, 2026?", cat: "Crypto", yes: 58, vol: "$4.2M", liq: "$2.1M", traders: 8341, timeLeft: "214d", movement: "+3.2%", movUp: true, status: "live", resolver: "Binance" },
  { id: "2", q: "Will ETH/USD trade above $5,000 by Q3 2026?", cat: "Crypto", yes: 41, vol: "$2.8M", liq: "$1.4M", traders: 5621, timeLeft: "89d", movement: "-1.8%", movUp: false, status: "live", resolver: "CoinGecko" },
  { id: "3", q: "Will RAIN reach $1.00 before Q4 2026?", cat: "Crypto", yes: 63, vol: "$890k", liq: "$445k", traders: 2104, timeLeft: "162d", movement: "+5.4%", movUp: true, status: "live", resolver: "Rain Oracle" },
  { id: "4", q: "Will Arbitrum daily active users exceed 2 million this quarter?", cat: "Crypto", yes: 34, vol: "$1.1M", liq: "$550k", traders: 3287, timeLeft: "47d", movement: "+0.7%", movUp: true, status: "live", resolver: "Arbiscan" },
  { id: "5", q: "Will SOL/USD close above $400 before end of 2026?", cat: "Crypto", yes: 47, vol: "$1.6M", liq: "$780k", traders: 4102, timeLeft: "236d", movement: "-2.3%", movUp: false, status: "live", resolver: "CoinGecko" },
  { id: "6", q: "Will a Bitcoin spot ETF exceed $100B AUM before year end?", cat: "Crypto", yes: 71, vol: "$3.3M", liq: "$1.6M", traders: 6890, timeLeft: "236d", movement: "+2.1%", movUp: true, status: "live", resolver: "Bloomberg" },
  { id: "7", q: "Will XRP be listed on Coinbase Pro before June 2026?", cat: "Crypto", yes: 82, vol: "$540k", liq: "$270k", traders: 1243, timeLeft: "22d", movement: "+4.1%", movUp: true, status: "closing", resolver: "Coinbase" },
  { id: "8", q: "Will BNB surpass $1,000/USD before August 2026?", cat: "Crypto", yes: 29, vol: "$720k", liq: "$360k", traders: 1876, timeLeft: "93d", movement: "-0.9%", movUp: false, status: "live", resolver: "Binance" },
  { id: "9", q: "Will DOGEAI hit $10M market cap within 48 hours of launch?", cat: "Token Launch", yes: 44, vol: "$180k", liq: "$90k", traders: 612, timeLeft: "2h 14m", movement: "+12.4%", movUp: true, status: "closing", resolver: "Creator" },
  { id: "10", q: "Will CATSOL complete bonding curve before midnight UTC?", cat: "Token Launch", yes: 67, vol: "$94k", liq: "$47k", traders: 334, timeLeft: "4h 38m", movement: "+8.7%", movUp: true, status: "closing", resolver: "Pump.fun" },
  { id: "11", q: "Will MEMERAIN exceed 1,000 holders before bonding completes?", cat: "Token Launch", yes: 52, vol: "$61k", liq: "$30k", traders: 218, timeLeft: "11h", movement: "+3.2%", movUp: true, status: "new", resolver: "Solscan" },
  { id: "12", q: "Will RAINPEPE list on a major CEX within 72 hours of launch?", cat: "Token Launch", yes: 28, vol: "$47k", liq: "$23k", traders: 189, timeLeft: "62h", movement: "-5.1%", movUp: false, status: "new", resolver: "Creator" },
  { id: "13", q: "Will ARBDOGE reach $1M trading volume before bonding fails?", cat: "Token Launch", yes: 38, vol: "$29k", liq: "$14k", traders: 97, timeLeft: "18h", movement: "+1.4%", movUp: true, status: "live", resolver: "Arbiscan" },
  { id: "14", q: "Will the UK cut interest rates again before December 2026?", cat: "Politics", yes: 77, vol: "$920k", liq: "$460k", traders: 2341, timeLeft: "204d", movement: "+1.3%", movUp: true, status: "live", resolver: "Bank of England" },
  { id: "15", q: "Will France hold snap elections before Q3 2026?", cat: "Politics", yes: 31, vol: "$410k", liq: "$205k", traders: 987, timeLeft: "67d", movement: "-3.7%", movUp: false, status: "live", resolver: "Reuters" },
  { id: "16", q: "Will the US debt ceiling deal pass before June 2026?", cat: "Politics", yes: 88, vol: "$2.1M", liq: "$1.0M", traders: 4521, timeLeft: "14d", movement: "+0.4%", movUp: true, status: "closing", resolver: "Congress.gov" },
  { id: "17", q: "Will Argentina formally adopt Bitcoin as legal tender before 2027?", cat: "Politics", yes: 19, vol: "$290k", liq: "$145k", traders: 742, timeLeft: "380d", movement: "-1.2%", movUp: false, status: "live", resolver: "AP News" },
  { id: "18", q: "Will NATO formally expand to include another country in 2026?", cat: "Politics", yes: 42, vol: "$560k", liq: "$280k", traders: 1432, timeLeft: "295d", movement: "+0.6%", movUp: true, status: "live", resolver: "NATO.int" },
  { id: "19", q: "Will Arsenal finish in the Premier League top 4 this season?", cat: "Sports", yes: 74, vol: "$840k", liq: "$420k", traders: 2901, timeLeft: "38d", movement: "+2.8%", movUp: true, status: "live", resolver: "Premier League" },
  { id: "20", q: "Will the Golden State Warriors win the 2026 NBA Championship?", cat: "Sports", yes: 14, vol: "$1.2M", liq: "$600k", traders: 3102, timeLeft: "41d", movement: "-0.5%", movUp: false, status: "live", resolver: "NBA.com" },
  { id: "21", q: "Will Super Bowl LX achieve more than 115M US viewers?", cat: "Sports", yes: 61, vol: "$670k", liq: "$335k", traders: 1876, timeLeft: "290d", movement: "+1.1%", movUp: true, status: "new", resolver: "Nielsen" },
  { id: "22", q: "Will Tiger Woods compete in a PGA Major tournament in 2026?", cat: "Sports", yes: 39, vol: "$340k", liq: "$170k", traders: 1043, timeLeft: "180d", movement: "-2.4%", movUp: false, status: "live", resolver: "PGA Tour" },
  { id: "23", q: "Will OpenAI release GPT-5 publicly before Q3 2026?", cat: "AI", yes: 83, vol: "$3.8M", liq: "$1.9M", traders: 9214, timeLeft: "59d", movement: "+4.6%", movUp: true, status: "live", resolver: "OpenAI Blog" },
  { id: "24", q: "Will Google DeepMind announce an AGI-level milestone by 2027?", cat: "AI", yes: 22, vol: "$1.4M", liq: "$700k", traders: 4102, timeLeft: "430d", movement: "+0.3%", movUp: true, status: "new", resolver: "Nature Journal" },
  { id: "25", q: "Will an AI model pass the US bar exam with >90% score before mid-2026?", cat: "AI", yes: 69, vol: "$890k", liq: "$445k", traders: 2341, timeLeft: "42d", movement: "+3.9%", movUp: true, status: "live", resolver: "NCBE" },
  { id: "26", q: "Will Anthropic Claude surpass GPT in enterprise market share by Q4 2026?", cat: "AI", yes: 31, vol: "$540k", liq: "$270k", traders: 1654, timeLeft: "253d", movement: "-1.7%", movUp: false, status: "live", resolver: "Gartner" },
  { id: "27", q: "Will the Federal Reserve cut rates 3 or more times in 2026?", cat: "Macro", yes: 53, vol: "$5.1M", liq: "$2.5M", traders: 12401, timeLeft: "316d", movement: "+2.2%", movUp: true, status: "live", resolver: "Fed.gov" },
  { id: "28", q: "Will US CPI fall below 2.0% year-over-year by August 2026?", cat: "Macro", yes: 36, vol: "$2.9M", liq: "$1.4M", traders: 7821, timeLeft: "88d", movement: "-0.8%", movUp: false, status: "live", resolver: "BLS.gov" },
  { id: "29", q: "Will gold (XAU/USD) hit $3,500 per troy ounce before end of 2026?", cat: "Macro", yes: 48, vol: "$2.2M", liq: "$1.1M", traders: 5634, timeLeft: "236d", movement: "+1.4%", movUp: true, status: "live", resolver: "LBMA" },
  { id: "30", q: "Will the Eurozone officially enter a technical recession in 2026?", cat: "Macro", yes: 27, vol: "$1.8M", liq: "$900k", traders: 4102, timeLeft: "195d", movement: "-1.1%", movUp: false, status: "live", resolver: "Eurostat" },
];

const CATEGORIES = ["All", "Trending", "Crypto", "Token Launch", "Politics", "Sports", "AI", "Macro"];
const FILTERS = ["Volume", "Closing Soon", "Newest", "Liquidity", "Movement"];

const CAT_COLORS: Record<string, string> = {
  Crypto: "#f59e0b",
  "Token Launch": "#a78bfa",
  Politics: "#38bdf8",
  Sports: "#34d399",
  AI: "#f472b6",
  Macro: "#71717a",
};

const STATUS_MAP = {
  live: { label: "LIVE", color: "#4ade80" },
  closing: { label: "CLOSING", color: "#fbbf24" },
  new: { label: "NEW", color: "#38bdf8" },
  resolved: { label: "RESOLVED", color: "#71717a" },
};

// ─── market card ─────────────────────────────────────────────────────────────

function MarketCard({
  market,
  onPress,
  onWatch,
}: {
  market: MarketData;
  onPress: (m: MarketData) => void;
  onWatch: (id: string) => void;
}) {
  const colors = useColors();
  const catColor = CAT_COLORS[market.cat] || "#71717a";
  const status = STATUS_MAP[market.status];
  const yesW = `${market.yes}%` as any;
  const noW = `${100 - market.yes}%` as any;

  return (
    <Pressable
      style={({ pressed }) => [c.card, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
      onPress={() => onPress(market)}
    >
      {/* top row */}
      <View style={c.topRow}>
        <View style={[c.catBadge, { backgroundColor: catColor + "18", borderColor: catColor + "35" }]}>
          <Text style={[c.catText, { color: catColor }]}>{market.cat.toUpperCase()}</Text>
        </View>
        <View style={[c.statusBadge, { backgroundColor: status.color + "18", borderColor: status.color + "40" }]}>
          {market.status === "live" && <View style={[c.livePulse, { backgroundColor: status.color }]} />}
          <Text style={[c.statusText, { color: status.color }]}>{status.label}</Text>
        </View>
        <Text style={[c.timeLeft, { color: colors.mutedForeground }]}>
          <Feather name="clock" size={9} color="#52525b" /> {market.timeLeft}
        </Text>
        <Pressable style={c.watchBtn} onPress={() => onWatch(market.id)} hitSlop={8}>
          <Feather name={market.watched ? "star" : "star"} size={13} color={market.watched ? "#fbbf24" : "#3f3f46"} />
        </Pressable>
      </View>

      {/* question */}
      <Text style={[c.question, { color: colors.foreground }]} numberOfLines={2}>
        {market.q}
      </Text>

      {/* probability bar */}
      <View style={c.probRow}>
        <View style={c.probBar}>
          <View style={[c.yesBar, { width: yesW }]} />
          <View style={[c.noBar, { width: noW }]} />
        </View>
        <View style={c.oddsRow}>
          <Text style={c.yesOdds}>YES {market.yes}¢</Text>
          <Text style={c.noOdds}>NO {100 - market.yes}¢</Text>
        </View>
      </View>

      {/* footer stats */}
      <View style={c.footer}>
        <View style={c.stat}>
          <Text style={[c.statVal, { color: colors.foreground }]}>{market.vol}</Text>
          <Text style={[c.statLab, { color: colors.mutedForeground }]}>vol</Text>
        </View>
        <View style={[c.statDiv, { backgroundColor: colors.border }]} />
        <View style={c.stat}>
          <Text style={[c.statVal, { color: colors.foreground }]}>{market.liq}</Text>
          <Text style={[c.statLab, { color: colors.mutedForeground }]}>liq</Text>
        </View>
        <View style={[c.statDiv, { backgroundColor: colors.border }]} />
        <View style={c.stat}>
          <Text style={[c.statVal, { color: colors.foreground }]}>{market.traders.toLocaleString()}</Text>
          <Text style={[c.statLab, { color: colors.mutedForeground }]}>traders</Text>
        </View>
        <View style={c.movRight}>
          <Feather
            name={market.movUp ? "trending-up" : "trending-down"}
            size={11}
            color={market.movUp ? "#4ade80" : "#f87171"}
          />
          <Text style={[c.movText, { color: market.movUp ? "#4ade80" : "#f87171" }]}>
            {market.movement}
          </Text>
        </View>
        <View style={[c.resolverBadge, { borderColor: colors.border }]}>
          <Feather name="shield" size={9} color="#52525b" />
          <Text style={[c.resolverText, { color: colors.mutedForeground }]}>{market.resolver}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const c = StyleSheet.create({
  card: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  catBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  catText: { fontSize: 8, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  livePulse: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 8, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  timeLeft: { fontSize: 10, fontFamily: "Inter_400Regular" },
  watchBtn: { marginLeft: "auto" as any },
  question: { fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  probRow: { gap: 5 },
  probBar: { flexDirection: "row", height: 6, borderRadius: 3, overflow: "hidden", gap: 1 },
  yesBar: { height: "100%", backgroundColor: "#4ade80", borderRadius: 3 },
  noBar: { height: "100%", backgroundColor: "#f87171", borderRadius: 3 },
  oddsRow: { flexDirection: "row", justifyContent: "space-between" },
  yesOdds: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#4ade80" },
  noOdds: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#f87171" },
  footer: { flexDirection: "row", alignItems: "center", gap: 8 },
  stat: { gap: 1, alignItems: "center" },
  statVal: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  statLab: { fontSize: 8, fontFamily: "Inter_400Regular" },
  statDiv: { width: 1, height: 20 },
  movRight: { flexDirection: "row", alignItems: "center", gap: 3, marginLeft: "auto" as any },
  movText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  resolverBadge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  resolverText: { fontSize: 8, fontFamily: "Inter_500Medium" },
});

// ─── browse markets modal ─────────────────────────────────────────────────────

interface BrowseMarketsModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectMarket: (m: MarketData) => void;
}

export function BrowseMarketsModal({ visible, onClose, onSelectMarket }: BrowseMarketsModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 44 : insets.top;

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeFilter, setActiveFilter] = useState("Volume");
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set());

  const filtered = ALL_MARKETS
    .filter(m => activeCategory === "All" || activeCategory === "Trending" ? true : m.cat === activeCategory)
    .filter(m => search.trim() === "" || m.q.toLowerCase().includes(search.toLowerCase()))
    .map(m => ({ ...m, watched: watchlist.has(m.id) }))
    .sort((a, b) => {
      if (activeFilter === "Closing Soon") {
        return a.status === "closing" ? -1 : 1;
      }
      if (activeFilter === "Newest") return a.status === "new" ? -1 : 1;
      if (activeFilter === "Movement") return parseFloat(b.movement) - parseFloat(a.movement);
      return 0;
    });

  const toggleWatch = (id: string) => {
    setWatchlist(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const totalVol = "$42.8M";
  const liveCount = ALL_MARKETS.filter(m => m.status === "live").length;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[m.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[m.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
          <View style={m.headerTop}>
            <View style={m.headerLeft}>
              <View style={m.liveDot} />
              <Text style={[m.headerTitle, { color: colors.foreground }]}>Browse Markets</Text>
            </View>
            <Pressable style={[m.closeBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]} onPress={onClose}>
              <Feather name="x" size={15} color={colors.foreground} />
            </Pressable>
          </View>

          {/* Ecosystem stats */}
          <View style={[m.ecostat, { backgroundColor: "#0d0d0f", borderColor: colors.border }]}>
            {[
              { v: totalVol, l: "Total Vol" },
              { v: "19.3k", l: "Traders" },
              { v: `${liveCount}`, l: "Live Now" },
              { v: "98.2%", l: "Resolved" },
            ].map((s, i) => (
              <React.Fragment key={s.l}>
                <View style={m.ecoCell}>
                  <Text style={[m.ecoVal, { color: colors.foreground }]}>{s.v}</Text>
                  <Text style={[m.ecoLab, { color: colors.mutedForeground }]}>{s.l}</Text>
                </View>
                {i < 3 && <View style={[m.ecoDiv, { backgroundColor: colors.border }]} />}
              </React.Fragment>
            ))}
          </View>

          {/* Search */}
          <View style={[m.searchRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="search" size={14} color="#52525b" />
            <TextInput
              style={[m.searchInput, { color: colors.foreground }]}
              placeholder="Search markets..."
              placeholderTextColor="#3f3f46"
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x" size={13} color="#52525b" />
              </Pressable>
            )}
          </View>

          {/* Category tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={m.tabScroll} contentContainerStyle={m.tabRow}>
            {CATEGORIES.map(cat => {
              const active = cat === activeCategory;
              const catColor = CAT_COLORS[cat] || colors.foreground;
              return (
                <Pressable
                  key={cat}
                  style={[m.tab, active && [m.tabActive, { borderBottomColor: cat === "All" || cat === "Trending" ? colors.foreground : catColor }]]}
                  onPress={() => setActiveCategory(cat)}
                >
                  <Text style={[m.tabText, { color: active ? (cat === "All" || cat === "Trending" ? colors.foreground : catColor) : colors.mutedForeground }]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Filter row */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={m.filterRow}>
            <Text style={[m.filterLabel, { color: colors.mutedForeground }]}>Sort:</Text>
            {FILTERS.map(f => (
              <Pressable
                key={f}
                style={[m.filterChip, { borderColor: colors.border }, f === activeFilter && { backgroundColor: colors.foreground, borderColor: colors.foreground }]}
                onPress={() => setActiveFilter(f)}
              >
                <Text style={[m.filterText, { color: f === activeFilter ? colors.background : colors.mutedForeground }]}>{f}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Market list */}
        <ScrollView
          contentContainerStyle={[m.list, { paddingBottom: (isWeb ? 34 : insets.bottom) + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={m.listHeader}>
            <Text style={[m.listCount, { color: colors.mutedForeground }]}>
              {filtered.length} market{filtered.length !== 1 ? "s" : ""} · {activeFilter.toLowerCase()}
            </Text>
          </View>
          {filtered.map(market => (
            <MarketCard
              key={market.id}
              market={market}
              onPress={onSelectMarket}
              onWatch={toggleWatch}
            />
          ))}
          {filtered.length === 0 && (
            <View style={m.empty}>
              <Feather name="search" size={28} color="#3f3f46" />
              <Text style={[m.emptyText, { color: colors.mutedForeground }]}>No markets match your search</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const m = StyleSheet.create({
  container: { flex: 1 },
  header: { borderBottomWidth: 1, gap: 12, paddingBottom: 0 },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 4 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#4ade80" },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  closeBtn: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  ecostat: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, borderRadius: 12, borderWidth: 1, paddingVertical: 9 },
  ecoCell: { flex: 1, alignItems: "center", gap: 2 },
  ecoVal: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  ecoLab: { fontSize: 8, fontFamily: "Inter_500Medium" },
  ecoDiv: { width: 1, height: 22 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 16, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", padding: 0 },
  tabScroll: { marginTop: 4 },
  tabRow: { paddingHorizontal: 16, flexDirection: "row", gap: 2 },
  tab: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: {},
  tabText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 6 },
  filterLabel: { fontSize: 10, fontFamily: "Inter_500Medium", marginRight: 2 },
  filterChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  filterText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  list: { padding: 16, gap: 10 },
  listHeader: { paddingBottom: 4 },
  listCount: { fontSize: 10, fontFamily: "Inter_500Medium" },
  empty: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
