import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import type { MarketData } from "./BrowseMarketsModal";

// ─── mock activity feed ───────────────────────────────────────────────────────

function getActivity(marketId: string) {
  const base = [
    { id: "a1", user: "bohemac.eth", action: "opened YES position", amount: "$2,400", ago: "2m", badge: "Rain Builder" },
    { id: "a2", user: "0x8a...2b9f", action: "added liquidity", amount: "$8,000", ago: "7m", badge: null },
    { id: "a3", user: "mushee.eth", action: "verified resolution source", amount: null, ago: "14m", badge: "Trusted Source" },
    { id: "a4", user: "rainbuilder_01", action: "opened NO position", amount: "$950", ago: "21m", badge: "Rain Builder" },
    { id: "a5", user: "oraclewatcher", action: "flagged for MarketLint review", amount: null, ago: "38m", badge: null },
    { id: "a6", user: "arbtrader", action: "opened YES position", amount: "$560", ago: "44m", badge: null },
    { id: "a7", user: "0xf3...8c12", action: "added liquidity", amount: "$3,200", ago: "1h", badge: null },
    { id: "a8", user: "mushee.eth", action: "deployed via Resolver Layer", amount: null, ago: "2h", badge: "Trusted Source" },
  ];
  return base;
}

const MOCK_COMMENTS = [
  { user: "bohemac.eth", text: "Resolution source looks clean. Binance feed is reliable for this.", ago: "4m", badge: "Rain Builder" },
  { user: "oraclewatcher", text: "Deadline wording needs attention — specify 23:59 UTC explicitly.", ago: "12m", badge: null },
  { user: "arbtrader", text: "Liquidity picked up significantly after the last price move.", ago: "28m", badge: null },
  { user: "mushee.eth", text: "This market is in borderline duplicate territory with #14 — check it.", ago: "1h", badge: "Trusted Source" },
  { user: "0x8a...2b9f", text: "Large YES position entered 10 mins ago. Watch for movement.", ago: "2h", badge: null },
];

const DEPLOY_STEPS = [
  { label: "Draft validated", done: true },
  { label: "Resolution source verified", done: true },
  { label: "Arbitrum config prepared", done: true },
  { label: "Gas estimated", done: true },
  { label: "On-chain confirmation", done: true },
  { label: "Market indexed", done: true },
  { label: "Market live", done: true },
];

const CAT_COLORS: Record<string, string> = {
  Crypto: "#f59e0b",
  "Token Launch": "#a78bfa",
  Politics: "#38bdf8",
  Sports: "#34d399",
  AI: "#f472b6",
  Macro: "#71717a",
};

// ─── sparkline ────────────────────────────────────────────────────────────────

function Sparkline({ yes, movUp }: { yes: number; movUp: boolean }) {
  const color = movUp ? "#4ade80" : "#f87171";
  const points = [yes - 8, yes - 4, yes + 2, yes - 1, yes + 5, yes - 2, yes + 3, yes];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const W = 80;
  const H = 28;

  const pts = points.map((p, i) => {
    const x = (i / (points.length - 1)) * W;
    const y = H - ((p - min) / range) * H;
    return `${x},${y}`;
  }).join(" ");

  return (
    <View style={{ width: W, height: H, overflow: "hidden" }}>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
        {points.map((p, i) => {
          if (i === 0) return null;
          const x1 = ((i - 1) / (points.length - 1)) * W;
          const x2 = (i / (points.length - 1)) * W;
          const y1 = H - ((points[i - 1] - min) / range) * H;
          const y2 = H - ((p - min) / range) * H;
          return (
            <View
              key={i}
              style={{
                position: "absolute",
                left: x1,
                top: Math.min(y1, y2),
                width: x2 - x1,
                height: Math.max(1, Math.abs(y2 - y1)),
                backgroundColor: color,
                opacity: 0.8,
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

// ─── main component ───────────────────────────────────────────────────────────

interface MarketDetailModalProps {
  visible: boolean;
  market: MarketData | null;
  onClose: () => void;
}

export function MarketDetailModal({ visible, market, onClose }: MarketDetailModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 44 : insets.top;

  const [side, setSide] = useState<"yes" | "no">("yes");
  const [amount, setAmount] = useState("100");
  const [positioned, setPositioned] = useState(false);

  if (!market) return null;

  const catColor = CAT_COLORS[market.cat] || "#71717a";
  const activity = getActivity(market.id);
  const estReturn = side === "yes"
    ? `$${((Number(amount) / (market.yes / 100)) - Number(amount)).toFixed(0)}`
    : `$${((Number(amount) / ((100 - market.yes) / 100)) - Number(amount)).toFixed(0)}`;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[d.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[d.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
          <View style={d.headerRow}>
            <View style={[d.catChip, { backgroundColor: catColor + "18", borderColor: catColor + "35" }]}>
              <Text style={[d.catText, { color: catColor }]}>{market.cat.toUpperCase()}</Text>
            </View>
            <View style={d.headerRight}>
              <View style={[d.liveDot, { backgroundColor: "#4ade80" }]} />
              <Text style={[d.liveText, { color: "#4ade80" }]}>LIVE</Text>
              <Text style={[d.timeLeft, { color: colors.mutedForeground }]}>{market.timeLeft} left</Text>
            </View>
            <Pressable style={[d.closeBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]} onPress={onClose}>
              <Feather name="x" size={15} color={colors.foreground} />
            </Pressable>
          </View>
          <Text style={[d.question, { color: colors.foreground }]}>{market.q}</Text>
        </View>

        <ScrollView contentContainerStyle={[d.scroll, { paddingBottom: (isWeb ? 34 : insets.bottom) + 24 }]} showsVerticalScrollIndicator={false}>

          {/* Probability display */}
          <View style={[d.probCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={d.probMain}>
              <View style={d.probSide}>
                <Text style={d.probYes}>{market.yes}¢</Text>
                <Text style={[d.probLabel, { color: "#4ade80" }]}>YES</Text>
              </View>
              <View style={d.probCenter}>
                <View style={d.probBarLg}>
                  <View style={[d.yesBarLg, { width: `${market.yes}%` as any }]} />
                  <View style={[d.noBarLg, { width: `${100 - market.yes}%` as any }]} />
                </View>
                <View style={d.sparkRow}>
                  <Sparkline yes={market.yes} movUp={market.movUp} />
                  <View style={d.movChip}>
                    <Feather name={market.movUp ? "trending-up" : "trending-down"} size={11} color={market.movUp ? "#4ade80" : "#f87171"} />
                    <Text style={[d.movText, { color: market.movUp ? "#4ade80" : "#f87171" }]}>{market.movement} 1h</Text>
                  </View>
                </View>
              </View>
              <View style={d.probSide}>
                <Text style={d.probNo}>{100 - market.yes}¢</Text>
                <Text style={[d.probLabel, { color: "#f87171" }]}>NO</Text>
              </View>
            </View>

            {/* Market stats */}
            <View style={[d.statsRow, { borderTopColor: colors.border }]}>
              {[
                { l: "Volume", v: market.vol },
                { l: "Liquidity", v: market.liq },
                { l: "Traders", v: market.traders.toLocaleString() },
              ].map((s, i) => (
                <React.Fragment key={s.l}>
                  <View style={d.stat}>
                    <Text style={[d.statVal, { color: colors.foreground }]}>{s.v}</Text>
                    <Text style={[d.statLab, { color: colors.mutedForeground }]}>{s.l}</Text>
                  </View>
                  {i < 2 && <View style={[d.statDivider, { backgroundColor: colors.border }]} />}
                </React.Fragment>
              ))}
            </View>
          </View>

          {/* Position panel */}
          <View style={[d.posCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[d.posTitle, { color: colors.foreground }]}>Open Position</Text>

            {/* YES / NO toggle */}
            <View style={[d.sideToggle, { backgroundColor: "#111113", borderColor: colors.border }]}>
              <Pressable
                style={[d.sideBtn, side === "yes" && { backgroundColor: "#4ade8025", borderColor: "#4ade8060" }]}
                onPress={() => setSide("yes")}
              >
                <Text style={[d.sideBtnText, { color: side === "yes" ? "#4ade80" : colors.mutedForeground }]}>
                  YES · {market.yes}¢
                </Text>
              </Pressable>
              <Pressable
                style={[d.sideBtn, side === "no" && { backgroundColor: "#f8717125", borderColor: "#f8717160" }]}
                onPress={() => setSide("no")}
              >
                <Text style={[d.sideBtnText, { color: side === "no" ? "#f87171" : colors.mutedForeground }]}>
                  NO · {100 - market.yes}¢
                </Text>
              </Pressable>
            </View>

            {/* Amount */}
            <View style={[d.amountRow, { borderColor: colors.border, backgroundColor: "#111113" }]}>
              <Text style={[d.amountCurrency, { color: colors.mutedForeground }]}>$</Text>
              <TextInput
                style={[d.amountInput, { color: colors.foreground }]}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor="#3f3f46"
              />
              {["25", "50", "100", "250"].map(v => (
                <Pressable
                  key={v}
                  style={[d.quickAmt, { borderColor: colors.border }]}
                  onPress={() => setAmount(v)}
                >
                  <Text style={[d.quickAmtText, { color: colors.mutedForeground }]}>${v}</Text>
                </Pressable>
              ))}
            </View>

            {/* Return estimate */}
            <View style={[d.returnRow, { borderColor: colors.border }]}>
              <View>
                <Text style={[d.returnLabel, { color: colors.mutedForeground }]}>Est. profit if {side.toUpperCase()}</Text>
                <Text style={[d.returnVal, { color: "#4ade80" }]}>{estReturn}</Text>
              </View>
              <View style={d.feeNote}>
                <Feather name="info" size={10} color="#52525b" />
                <Text style={[d.feeText, { color: colors.mutedForeground }]}>0.5% protocol fee</Text>
              </View>
            </View>

            {/* Confirm button */}
            {positioned ? (
              <View style={[d.confirmedRow, { backgroundColor: "#052e1620", borderColor: "#4ade8030" }]}>
                <Feather name="check-circle" size={16} color="#4ade80" />
                <Text style={[d.confirmedText, { color: "#4ade80" }]}>Position opened on {side.toUpperCase()}</Text>
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [d.confirmBtn, { opacity: pressed ? 0.85 : 1, backgroundColor: side === "yes" ? "#4ade80" : "#f87171" }]}
                onPress={() => setPositioned(true)}
              >
                <Text style={[d.confirmBtnText, { color: "#09090b" }]}>
                  Confirm {side.toUpperCase()} · ${amount}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Resolver + rules */}
          <View style={[d.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={d.infoRow}>
              <Feather name="shield" size={13} color={colors.mutedForeground} />
              <Text style={[d.infoLabel, { color: colors.mutedForeground }]}>Resolver</Text>
              <Text style={[d.infoVal, { color: colors.foreground }]}>{market.resolver}</Text>
            </View>
            <View style={[d.infoDivider, { backgroundColor: colors.border }]} />
            <View style={d.infoRow}>
              <Feather name="file-text" size={13} color={colors.mutedForeground} />
              <Text style={[d.infoLabel, { color: colors.mutedForeground }]}>Rules</Text>
              <Text style={[d.infoVal, { color: colors.foreground }]} numberOfLines={2}>
                Resolution based on official source at 23:59 UTC on deadline date. Disputes reviewed within 48h.
              </Text>
            </View>
            <View style={[d.infoDivider, { backgroundColor: colors.border }]} />
            <View style={d.infoRow}>
              <Feather name="clock" size={13} color={colors.mutedForeground} />
              <Text style={[d.infoLabel, { color: colors.mutedForeground }]}>Closes</Text>
              <Text style={[d.infoVal, { color: colors.foreground }]}>{market.timeLeft} remaining</Text>
            </View>
          </View>

          {/* Deployment timeline */}
          <View style={[d.deployCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[d.deployTitle, { color: colors.mutedForeground }]}>DEPLOYMENT HISTORY</Text>
            {DEPLOY_STEPS.map((step, i) => (
              <View key={i} style={d.deployStep}>
                <View style={[d.deployDot, step.done && { backgroundColor: "#4ade80" }]} />
                {i < DEPLOY_STEPS.length - 1 && <View style={[d.deployLine, { backgroundColor: step.done ? "#4ade8040" : colors.border }]} />}
                <Text style={[d.deployLabel, { color: step.done ? colors.foreground : colors.mutedForeground }]}>{step.label}</Text>
                {step.done && <Feather name="check" size={11} color="#4ade80" style={{ marginLeft: "auto" as any }} />}
              </View>
            ))}
          </View>

          {/* Activity feed */}
          <View style={d.section}>
            <Text style={[d.sectionLabel, { color: colors.mutedForeground }]}>RECENT ACTIVITY</Text>
            <View style={[d.activityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {activity.map((a, i) => (
                <View key={a.id} style={[d.actRow, i < activity.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                  <View style={[d.actAvatar, { backgroundColor: "#1c1c1f" }]}>
                    <Text style={d.actAvatarText}>{a.user[0].toUpperCase()}</Text>
                  </View>
                  <View style={d.actBody}>
                    <View style={d.actTop}>
                      <Text style={[d.actUser, { color: colors.foreground }]}>{a.user}</Text>
                      {a.badge && (
                        <View style={[d.actBadge, { backgroundColor: "#fbbf2415", borderColor: "#fbbf2430" }]}>
                          <Text style={d.actBadgeText}>{a.badge}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[d.actAction, { color: colors.mutedForeground }]}>
                      {a.action}{a.amount ? ` · ${a.amount}` : ""}
                    </Text>
                  </View>
                  <Text style={[d.actAgo, { color: colors.mutedForeground }]}>{a.ago}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Comments */}
          <View style={d.section}>
            <Text style={[d.sectionLabel, { color: colors.mutedForeground }]}>DISCUSSION</Text>
            <View style={[d.activityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {MOCK_COMMENTS.map((comment, i) => (
                <View key={i} style={[d.commentRow, i < MOCK_COMMENTS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                  <View style={[d.actAvatar, { backgroundColor: "#1c1c1f" }]}>
                    <Text style={d.actAvatarText}>{comment.user[0].toUpperCase()}</Text>
                  </View>
                  <View style={d.actBody}>
                    <View style={d.actTop}>
                      <Text style={[d.actUser, { color: colors.foreground }]}>{comment.user}</Text>
                      {comment.badge && (
                        <View style={[d.actBadge, { backgroundColor: "#fbbf2415", borderColor: "#fbbf2430" }]}>
                          <Text style={d.actBadgeText}>{comment.badge}</Text>
                        </View>
                      )}
                      <Text style={[d.actAgo, { color: colors.mutedForeground, marginLeft: "auto" as any }]}>{comment.ago}</Text>
                    </View>
                    <Text style={[d.commentText, { color: colors.mutedForeground }]}>{comment.text}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const d = StyleSheet.create({
  container: { flex: 1 },
  header: { borderBottomWidth: 1, gap: 10, paddingHorizontal: 16, paddingBottom: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  catChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  catText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 5 },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  timeLeft: { fontSize: 10, fontFamily: "Inter_400Regular" },
  closeBtn: { marginLeft: "auto" as any, width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  question: { fontSize: 16, fontFamily: "Inter_600SemiBold", lineHeight: 22, letterSpacing: -0.3 },
  scroll: { padding: 16, gap: 12 },

  // Probability card
  probCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  probMain: { flexDirection: "row", alignItems: "center", padding: 16, gap: 12 },
  probSide: { alignItems: "center", gap: 4, width: 44 },
  probYes: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#4ade80", letterSpacing: -0.5 },
  probNo: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#f87171", letterSpacing: -0.5 },
  probLabel: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  probCenter: { flex: 1, gap: 8 },
  probBarLg: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", gap: 1 },
  yesBarLg: { height: "100%", backgroundColor: "#4ade80", borderRadius: 4 },
  noBarLg: { height: "100%", backgroundColor: "#f87171", borderRadius: 4 },
  sparkRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  movChip: { flexDirection: "row", alignItems: "center", gap: 4 },
  movText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  statsRow: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, paddingVertical: 12 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statVal: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  statLab: { fontSize: 9, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1, height: 24 },

  // Position panel
  posCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  posTitle: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  sideToggle: { flexDirection: "row", borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  sideBtn: { flex: 1, paddingVertical: 10, alignItems: "center", borderWidth: 1, borderColor: "transparent", borderRadius: 9 },
  sideBtnText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  amountRow: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  amountCurrency: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  amountInput: { fontSize: 18, fontFamily: "Inter_700Bold", flex: 1, letterSpacing: -0.4 },
  quickAmt: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, borderWidth: 1 },
  quickAmtText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  returnRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingTop: 8, borderTopWidth: 1 },
  returnLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  returnVal: { fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  feeNote: { flexDirection: "row", alignItems: "center", gap: 4 },
  feeText: { fontSize: 9, fontFamily: "Inter_400Regular" },
  confirmBtn: { paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  confirmBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  confirmedRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1 },
  confirmedText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // Info card
  infoCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12 },
  infoLabel: { fontSize: 11, fontFamily: "Inter_500Medium", width: 60 },
  infoVal: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  infoDivider: { height: 1, marginHorizontal: 12 },

  // Deployment
  deployCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 0 },
  deployTitle: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 12 },
  deployStep: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  deployDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#27272a", borderWidth: 1, borderColor: "#3f3f46" },
  deployLine: { position: "absolute" as any, left: 3, top: 20, width: 2, height: 16 },
  deployLabel: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },

  // Activity
  section: { gap: 8 },
  sectionLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  activityCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  actRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  actAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  actAvatarText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fafafa" },
  actBody: { flex: 1, gap: 2 },
  actTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  actUser: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  actBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, borderWidth: 1 },
  actBadgeText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#fbbf24" },
  actAction: { fontSize: 11, fontFamily: "Inter_400Regular" },
  actAgo: { fontSize: 10, fontFamily: "Inter_400Regular" },
  commentRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12 },
  commentText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 3 },
});
