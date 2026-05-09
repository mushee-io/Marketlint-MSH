import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  RefreshControl,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { getDrafts, deleteDraft, type DraftMarket } from "@/utils/storage";

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diff = Math.floor((now.getTime() - d.getTime()) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    if (diff < 7) return `${diff}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return ""; }
}

const CAT_COLORS: Record<string, string> = {
  Crypto: "#f59e0b", crypto: "#f59e0b",
  Politics: "#a78bfa", politics: "#a78bfa",
  Sports: "#34d399", sports: "#34d399",
  Macro: "#71717a", macro: "#71717a",
  Tech: "#38bdf8", tech: "#38bdf8",
  Product: "#38bdf8", product: "#38bdf8",
  Other: "#6b7280",
};

function scoreColor(score: number): string {
  if (score >= 70) return "#4ade80";
  if (score >= 50) return "#fbbf24";
  return "#f87171";
}

function DraftRow({
  draft,
  onDelete,
  onOpen,
  isLast,
}: {
  draft: DraftMarket;
  onDelete: (id: string) => void;
  onOpen: (draft: DraftMarket) => void;
  isLast?: boolean;
}) {
  const colors = useColors();
  const score = draft.analysis?.overallScore;
  const catColor = draft.category ? CAT_COLORS[draft.category] || "#6b7280" : null;

  const statusColor = draft.status === "publish_ready" ? "#4ade80"
    : draft.status === "rejected" ? "#f87171" : "#f59e0b";
  const statusLabel = draft.status === "publish_ready" ? "Ready"
    : draft.status === "rejected" ? "Fail" : "Draft";

  return (
    <Pressable
      style={({ pressed }) => [
        row.wrap,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        pressed && { backgroundColor: "#111113" },
      ]}
      onPress={() => onOpen(draft)}
    >
      {/* Status indicator */}
      <View style={[row.statusBar, { backgroundColor: statusColor }]} />

      {/* Main content */}
      <View style={row.body}>
        {/* Top meta */}
        <View style={row.meta}>
          <View style={[row.statusChip, { borderColor: statusColor + "50", backgroundColor: statusColor + "14" }]}>
            <Text style={[row.statusText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
          {catColor && draft.category && (
            <View style={[row.catChip, { backgroundColor: catColor + "18" }]}>
              <Text style={[row.catText, { color: catColor }]}>
                {draft.category.charAt(0).toUpperCase() + draft.category.slice(1)}
              </Text>
            </View>
          )}
          <Text style={[row.date, { color: colors.mutedForeground }]}>{formatDate(draft.updatedAt)}</Text>
        </View>

        {/* Question */}
        <Text style={[row.question, { color: colors.foreground }]} numberOfLines={2}>
          {draft.question}
        </Text>

        {/* Footer */}
        {score !== undefined && draft.analysis ? (
          <View style={row.footer}>
            <View style={row.scoreWrap}>
              <View style={[row.scoreBar, { backgroundColor: "#1c1c1f" }]}>
                <View style={[row.scoreFill, { width: `${score}%` as any, backgroundColor: scoreColor(score) }]} />
              </View>
              <Text style={[row.scoreNum, { color: scoreColor(score) }]}>{score}</Text>
              <Text style={[row.scoreOf, { color: colors.mutedForeground }]}>/100</Text>
            </View>
            {draft.analysis.issues && draft.analysis.issues.length > 0 && (
              <View style={row.issueCount}>
                <Feather name="alert-triangle" size={10} color="#f87171" />
                <Text style={[row.issueText, { color: colors.mutedForeground }]}>
                  {draft.analysis.issues.length} issue{draft.analysis.issues.length !== 1 ? "s" : ""}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={row.footer}>
            <View style={row.noAnalysis}>
              <Feather name="clock" size={10} color="#52525b" />
              <Text style={[row.noAnalysisText, { color: colors.mutedForeground }]}>Not yet validated</Text>
            </View>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={row.actions}>
        <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
        <Pressable
          hitSlop={10}
          onPress={e => { e.stopPropagation?.(); onDelete(draft.id); }}
        >
          <Feather name="trash-2" size={13} color="#ef444450" />
        </Pressable>
      </View>
    </Pressable>
  );
}

const row = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "stretch" },
  statusBar: { width: 3, borderRadius: 2, marginVertical: 12, marginLeft: 12 },
  body: { flex: 1, paddingVertical: 12, paddingLeft: 10, paddingRight: 6, gap: 6 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  statusText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.3 },
  catChip: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  catText: { fontSize: 9, fontFamily: "Inter_600SemiBold" },
  date: { fontSize: 10, fontFamily: "Inter_400Regular", marginLeft: "auto" as any },
  question: { fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  footer: { flexDirection: "row", alignItems: "center", gap: 10 },
  scoreWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  scoreBar: { width: 56, height: 3, borderRadius: 2, overflow: "hidden" },
  scoreFill: { height: "100%", borderRadius: 2 },
  scoreNum: { fontSize: 12, fontFamily: "Inter_700Bold" },
  scoreOf: { fontSize: 10, fontFamily: "Inter_400Regular" },
  issueCount: { flexDirection: "row", alignItems: "center", gap: 4 },
  issueText: { fontSize: 10, fontFamily: "Inter_400Regular" },
  noAnalysis: { flexDirection: "row", alignItems: "center", gap: 5 },
  noAnalysisText: { fontSize: 10, fontFamily: "Inter_400Regular" },
  actions: { paddingRight: 12, paddingVertical: 12, gap: 12, alignItems: "center", justifyContent: "center" },
});

export default function DraftsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isWeb = Platform.OS === "web";
  const botPad = isWeb ? 34 : insets.bottom;

  const [drafts, setDrafts] = useState<DraftMarket[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"all" | "ready" | "draft">("all");

  const loadDrafts = useCallback(async () => {
    const d = await getDrafts();
    setDrafts(d);
  }, []);

  useFocusEffect(useCallback(() => { loadDrafts(); }, [loadDrafts]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDrafts();
    setRefreshing(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Draft", "Cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => { await deleteDraft(id); loadDrafts(); } },
    ]);
  };

  const readyCount = drafts.filter(d => d.status === "publish_ready").length;
  const draftCount = drafts.filter(d => d.status === "draft").length;
  const analyzedCount = drafts.filter(d => d.analysis).length;
  const avgScore = analyzedCount > 0
    ? Math.round(drafts.filter(d => d.analysis).reduce((s, d) => s + (d.analysis?.overallScore || 0), 0) / analyzedCount)
    : null;

  const filtered = filter === "ready" ? drafts.filter(d => d.status === "publish_ready")
    : filter === "draft" ? drafts.filter(d => d.status === "draft")
    : drafts;

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: botPad + 110 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#fafafa" />}
      >
        {/* Header */}
        <View style={s.header}>
          <View style={s.headerTop}>
            <View>
              <Text style={[s.title, { color: colors.foreground }]}>Draft Queue</Text>
              <Text style={[s.subtitle, { color: colors.mutedForeground }]}>
                {drafts.length} markets · {analyzedCount} validated
              </Text>
            </View>
            <Pressable
              style={[s.newBtn, { backgroundColor: colors.foreground }]}
              onPress={() => router.push("/(tabs)/checker")}
            >
              <Feather name="plus" size={14} color={colors.background} />
              <Text style={[s.newBtnText, { color: colors.background }]}>New</Text>
            </Pressable>
          </View>
        </View>

        {/* Stats strip */}
        <View style={[s.statsRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {[
            { label: "Total", value: drafts.length, color: colors.foreground },
            { label: "Ready", value: readyCount, color: "#4ade80" },
            { label: "Drafts", value: draftCount, color: "#f59e0b" },
            { label: "Avg Score", value: avgScore !== null ? `${avgScore}` : "—", color: colors.foreground },
          ].map((s2, i) => (
            <React.Fragment key={s2.label}>
              <View style={s.statCell}>
                <Text style={[s.statVal, { color: s2.color }]}>{s2.value}</Text>
                <Text style={[s.statLabel, { color: colors.mutedForeground }]}>{s2.label}</Text>
              </View>
              {i < 3 && <View style={[s.statDiv, { backgroundColor: colors.border }]} />}
            </React.Fragment>
          ))}
        </View>

        {/* Filter tabs */}
        <View style={[s.filterRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {(["all", "ready", "draft"] as const).map(f => (
            <Pressable
              key={f}
              style={[s.filterTab, filter === f && [s.filterTabActive, { borderBottomColor: colors.foreground }]]}
              onPress={() => setFilter(f)}
            >
              <Text style={[s.filterTabText, { color: filter === f ? colors.foreground : colors.mutedForeground }]}>
                {f === "all" ? `All (${drafts.length})` : f === "ready" ? `Ready (${readyCount})` : `Draft (${draftCount})`}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Draft list */}
        {filtered.length === 0 ? (
          <View style={s.empty}>
            <View style={[s.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="inbox" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={[s.emptyTitle, { color: colors.foreground }]}>
              {filter === "ready" ? "No publish-ready markets" : filter === "draft" ? "No pending drafts" : "No drafts yet"}
            </Text>
            <Text style={[s.emptyDesc, { color: colors.mutedForeground }]}>
              Validate a market in the Checker tab to build your queue.
            </Text>
            <Pressable style={[s.emptyBtn, { backgroundColor: colors.foreground }]} onPress={() => router.push("/(tabs)/checker")}>
              <Feather name="activity" size={13} color={colors.background} />
              <Text style={[s.emptyBtnText, { color: colors.background }]}>Open Checker</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[s.table, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {filtered.map((d, i) => (
              <DraftRow
                key={d.id}
                draft={d}
                onDelete={handleDelete}
                onOpen={dr => router.push(`/draft/${dr.id}`)}
                isLast={i === filtered.length - 1}
              />
            ))}
          </View>
        )}

        {/* Publish queue hint */}
        {readyCount > 0 && (
          <View style={[s.publishHint, { backgroundColor: "#052e1610", borderColor: "#14532d30" }]}>
            <View style={s.publishDot} />
            <Text style={[s.publishHintText, { color: "#4ade80" }]}>
              {readyCount} market{readyCount !== 1 ? "s" : ""} cleared for Arbitrum publish
            </Text>
            <Feather name="arrow-right" size={13} color="#4ade80" />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 20, gap: 12 },
  header: { gap: 0 },
  headerTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9 },
  newBtnText: { fontSize: 13, fontFamily: "Inter_700Bold" },

  statsRow: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingVertical: 10 },
  statCell: { flex: 1, alignItems: "center", gap: 2 },
  statVal: { fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: -0.4 },
  statLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  statDiv: { width: 1, height: 24 },

  filterRow: { flexDirection: "row", borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  filterTab: { flex: 1, alignItems: "center", paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: "transparent" },
  filterTabActive: {},
  filterTabText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  table: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },

  empty: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyIcon: { width: 60, height: 60, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 19, paddingHorizontal: 24 },
  emptyBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, marginTop: 4 },
  emptyBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  publishHint: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  publishDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ade80" },
  publishHintText: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium" },
});
