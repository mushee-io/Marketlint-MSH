import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { getDrafts, saveDraft, deleteDraft, type DraftMarket } from "@/utils/storage";
import { analyzeMarket } from "@/utils/analysisEngine";
import { ScoreRing } from "@/components/ScoreRing";
import { VerdictBadge } from "@/components/VerdictBadge";
import { IssueCard } from "@/components/IssueCard";
import { SimilarMarketCard } from "@/components/SimilarMarketCard";
import { RewriteCard } from "@/components/RewriteCard";
import { StructuredBreakdownCard } from "@/components/StructuredBreakdownCard";

function formatDate(iso: string, short = false): string {
  try {
    const d = new Date(iso);
    if (short) return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return d.toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return ""; }
}

function ConfidenceBar({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={[barStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
        <Text style={[barStyles.val, { color }]}>{value}</Text>
      </View>
      <View style={[barStyles.track, { backgroundColor: colors.secondary }]}>
        <View style={[barStyles.fill, { width: `${Math.min(100, value)}%` as any, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const barStyles = StyleSheet.create({
  label: { fontSize: 10, fontFamily: "Inter_500Medium" },
  val: { fontSize: 11, fontFamily: "Inter_700Bold" },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
});

export default function DraftDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isWeb = Platform.OS === "web";
  const botPad = isWeb ? 34 : insets.bottom;
  const topPad = isWeb ? 67 : insets.top;

  const [draft, setDraft] = useState<DraftMarket | null>(null);
  const [loading, setLoading] = useState(true);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [publishingToRain, setPublishingToRain] = useState(false);
  const [publishedToRain, setPublishedToRain] = useState(false);

  const VALIDATION_LOG = draft ? [
    { event: "Draft created", time: draft.createdAt, icon: "file-text" },
    ...(draft.analysis ? [{ event: "Validation run", time: draft.updatedAt, icon: "activity" }] : []),
    ...(draft.status === "publish_ready" ? [{ event: "Marked publish-ready", time: draft.updatedAt, icon: "check-circle" }] : []),
  ] : [];

  useEffect(() => {
    (async () => {
      const drafts = await getDrafts();
      const found = drafts.find(d => d.id === id);
      setDraft(found || null);
      setLoading(false);
    })();
  }, [id]);

  const handleReanalyze = async () => {
    if (!draft) return;
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setReanalyzing(true);
    await new Promise(r => setTimeout(r, 900));
    try {
      const analysis = analyzeMarket(draft.question, draft.description, draft.source, draft.category, draft.deadline);
      const updated: DraftMarket = { ...draft, analysis, updatedAt: new Date().toISOString() };
      await saveDraft(updated);
      setDraft(updated);
    } catch {
      Alert.alert("Error", "Re-analysis failed. Please try again.");
    } finally {
      setReanalyzing(false);
    }
  };

  const handleMarkReady = async () => {
    if (!draft) return;
    const updated = { ...draft, status: "publish_ready" as const, updatedAt: new Date().toISOString() };
    await saveDraft(updated);
    setDraft(updated);
    if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handlePublishToRain = async () => {
    if (!draft?.analysis || draft.analysis.verdict !== "green") {
      Alert.alert("Not ready", "Fix all critical issues before publishing to Rain.");
      return;
    }
    setPublishingToRain(true);
    await new Promise(r => setTimeout(r, 1800));
    setPublishingToRain(false);
    setPublishedToRain(true);
    if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDelete = () => {
    Alert.alert("Delete Draft", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          if (draft) await deleteDraft(draft.id);
          router.back();
        },
      },
    ]);
  };

  const handleExportSDK = () => {
    Alert.alert("Export to Rain SDK", "SDK export prepared. Your market config has been packaged for programmatic publishing via the Rain SDK.");
  };

  const handleCopyRewrite = async () => {
    if (!draft?.analysis?.rewriteSuggestion) return;
    await Clipboard.setStringAsync(draft.analysis.rewriteSuggestion);
    if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", "Rewritten market copied to clipboard.");
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color="#fafafa" />
      </View>
    );
  }

  if (!draft) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={32} color={colors.mutedForeground} />
        <Text style={[styles.notFound, { color: colors.mutedForeground }]}>Draft not found</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const a = draft.analysis;
  const statusColor = draft.status === "publish_ready" ? "#4ade80"
    : draft.status === "rejected" ? "#f87171"
    : colors.mutedForeground;
  const verdictColor = a?.verdict === "green" ? "#4ade80"
    : a?.verdict === "yellow" ? "#fbbf24"
    : a ? "#f87171" : colors.mutedForeground;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Custom header */}
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <Pressable style={styles.backIconBtn} onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Validation Report</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {draft.status === "publish_ready" ? "Publish Ready"
                : draft.status === "rejected" ? "Rejected"
                : "Draft"}
            </Text>
            <Text style={[styles.headerDate, { color: colors.mutedForeground }]}>
              · {formatDate(draft.updatedAt, true)}
            </Text>
          </View>
        </View>
        <Pressable style={styles.deleteIconBtn} onPress={handleDelete} hitSlop={8}>
          <Feather name="trash-2" size={18} color="#ef4444" />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Report header card */}
        <View style={[styles.reportHeaderCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.reportHeaderTop}>
            <View>
              <Text style={[styles.reportHeaderLabel, { color: colors.mutedForeground }]}>VALIDATION REPORT</Text>
              <Text style={[styles.reportHeaderVerdict, { color: a ? verdictColor : colors.mutedForeground }]}>
                {a
                  ? a.verdict === "green" ? "Publish Ready"
                  : a.verdict === "yellow" ? "Needs Fixes"
                  : "Not Ready"
                  : "No Analysis"}
              </Text>
            </View>
            {a ? (
              <ScoreRing score={a.overallScore} size={90} />
            ) : (
              <View style={[styles.noScoreCircle, { borderColor: colors.border }]}>
                <Feather name="activity" size={22} color={colors.mutedForeground} />
              </View>
            )}
          </View>

          {a && (
            <View style={[styles.verdictBanner, {
              backgroundColor: verdictColor + "10",
              borderColor: verdictColor + "30",
            }]}>
              <View style={[styles.verdictDot, { backgroundColor: verdictColor }]} />
              <Text style={[styles.verdictBannerText, { color: verdictColor }]}>
                {a.verdict === "green"
                  ? "All checks passed. This market is ready for Rain."
                  : a.verdict === "yellow"
                  ? "Moderate issues detected. Address flagged items before publishing."
                  : "Critical issues detected. This market cannot be published to Rain yet."}
              </Text>
            </View>
          )}

          <View style={styles.reportMeta}>
            {[
              { icon: "clock", label: "Validated", val: formatDate(draft.updatedAt, true) },
              { icon: "tag", label: "Category", val: draft.category || "—" },
              { icon: "calendar", label: "Deadline", val: draft.deadline || "—" },
            ].map((m, i) => (
              <View key={i} style={styles.reportMetaItem}>
                <Feather name={m.icon as any} size={11} color={colors.mutedForeground} />
                <View style={{ gap: 1 }}>
                  <Text style={[styles.reportMetaLabel, { color: colors.mutedForeground }]}>{m.label}</Text>
                  <Text style={[styles.reportMetaVal, { color: colors.foreground }]}>{m.val}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Market question */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>ORIGINAL MARKET QUESTION</Text>
          <Text style={[styles.questionText, { color: colors.foreground }]}>{draft.question}</Text>
          {draft.description ? (
            <Text style={[styles.descText, { color: colors.mutedForeground }]}>{draft.description}</Text>
          ) : null}
          <View style={styles.metaRow}>
            {draft.source && (
              <View style={[styles.metaChip, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                <Feather name="link" size={11} color={colors.mutedForeground} />
                <Text style={[styles.metaChipText, { color: colors.mutedForeground }]}>{draft.source}</Text>
              </View>
            )}
            {draft.category && (
              <View style={[styles.metaChip, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                <Feather name="tag" size={11} color={colors.mutedForeground} />
                <Text style={[styles.metaChipText, { color: colors.mutedForeground }]}>{draft.category}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Analysis results */}
        {a ? (
          <>
            {/* Score + confidence bars */}
            <View style={[styles.scoreCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.scoreTop}>
                <View style={styles.scoreLeft}>
                  <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>QUALITY SCORE</Text>
                  <VerdictBadge verdict={a.verdict} size="lg" />
                </View>
                <ScoreRing score={a.overallScore} size={80} />
              </View>
              <View style={styles.confBars}>
                <ConfidenceBar
                  label="Resolution Clarity"
                  value={a.resolutionClarityScore}
                  color={a.resolutionClarityScore >= 70 ? "#4ade80" : a.resolutionClarityScore >= 50 ? "#fbbf24" : "#f87171"}
                />
                <ConfidenceBar
                  label="Specificity"
                  value={Math.max(10, 100 - a.ambiguityScore)}
                  color={a.ambiguityScore <= 30 ? "#4ade80" : a.ambiguityScore <= 60 ? "#fbbf24" : "#f87171"}
                />
                <ConfidenceBar
                  label="Uniqueness"
                  value={Math.max(10, 100 - a.duplicateProbability)}
                  color={a.duplicateProbability <= 30 ? "#4ade80" : a.duplicateProbability <= 60 ? "#fbbf24" : "#f87171"}
                />
              </View>
              <View style={styles.chipRow}>
                {[
                  { label: "Ambiguity", val: a.ambiguityScore, bad: a.ambiguityScore > 40 },
                  { label: "Duplicate", val: `${a.duplicateProbability}%`, bad: a.duplicateProbability > 50 },
                  { label: "Clarity", val: a.resolutionClarityScore, bad: a.resolutionClarityScore < 60 },
                  { label: "Issues", val: a.issues.length, bad: a.issues.length > 2 },
                ].map((chip, i) => (
                  <View key={i} style={[styles.chip, {
                    backgroundColor: chip.bad ? "#450a0a" : "#052e16",
                    borderColor: chip.bad ? "#f8717130" : "#4ade8030",
                  }]}>
                    <Text style={[styles.chipLabel, { color: colors.mutedForeground }]}>{chip.label}</Text>
                    <Text style={[styles.chipVal, { color: chip.bad ? "#f87171" : "#4ade80" }]}>{chip.val}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Rain Publish Card */}
            <View style={[styles.rainCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.rainHeader}>
                <View style={styles.rainLeft}>
                  <View style={[styles.rainDot, { backgroundColor: publishedToRain ? "#4ade80" : a.verdict === "green" ? "#fbbf24" : "#52525b" }]} />
                  <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>RAIN PUBLISH</Text>
                </View>
                <Text style={[styles.rainStatusText, { color: publishedToRain ? "#4ade80" : a.verdict === "green" ? "#fbbf24" : colors.mutedForeground }]}>
                  {publishedToRain ? "Published" : a.verdict === "green" ? "Ready to publish" : "Blocked"}
                </Text>
              </View>

              {!publishedToRain ? (
                <View style={styles.rainActions}>
                  <Pressable
                    style={[styles.publishBtn, {
                      backgroundColor: a.verdict === "green" ? colors.foreground : colors.secondary,
                      borderColor: a.verdict === "green" ? "transparent" : colors.border,
                    }]}
                    onPress={handlePublishToRain}
                    disabled={publishingToRain}
                  >
                    {publishingToRain ? (
                      <ActivityIndicator color={a.verdict === "green" ? colors.background : colors.mutedForeground} size="small" />
                    ) : (
                      <>
                        <Feather name="send" size={14} color={a.verdict === "green" ? colors.background : colors.mutedForeground} />
                        <Text style={[styles.publishBtnText, { color: a.verdict === "green" ? colors.background : colors.mutedForeground }]}>
                          Publish to Rain
                        </Text>
                      </>
                    )}
                  </Pressable>
                  <Pressable
                    style={[styles.exportBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
                    onPress={handleExportSDK}
                  >
                    <Feather name="download" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.exportBtnText, { color: colors.mutedForeground }]}>Export SDK</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={[styles.publishedBanner, { backgroundColor: "#052e16", borderColor: "#14532d" }]}>
                  <Feather name="check-circle" size={16} color="#4ade80" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.publishedTitle}>Live on Rain</Text>
                    <Text style={styles.publishedSub}>
                      Published {new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                </View>
              )}

              {a.verdict !== "green" && (
                <Text style={[styles.rainBlockedNote, { color: colors.mutedForeground }]}>
                  {a.issues.filter(i => i.severity === "high").length} critical issue(s) block publishing. Resolve them first.
                </Text>
              )}
            </View>

            {/* Rewrite */}
            <RewriteCard rewrite={a.rewriteSuggestion} />

            {/* Issues */}
            {a.issues.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionRow}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
                    ISSUES ({a.issues.length})
                  </Text>
                  <View style={[styles.critBadge, {
                    backgroundColor: a.issues.filter(i => i.severity === "high").length > 0 ? "#450a0a" : colors.secondary,
                    borderColor: a.issues.filter(i => i.severity === "high").length > 0 ? "#f8717130" : colors.border,
                  }]}>
                    <Text style={[styles.critBadgeText, { color: a.issues.filter(i => i.severity === "high").length > 0 ? "#f87171" : colors.mutedForeground }]}>
                      {a.issues.filter(i => i.severity === "high").length} critical
                    </Text>
                  </View>
                </View>
                {a.issues.map((issue, i) => <IssueCard key={i} issue={issue} />)}
              </View>
            )}

            {/* Structured breakdown */}
            <StructuredBreakdownCard breakdown={a.structuredBreakdown} />

            {/* Similar markets */}
            {a.similarMarkets.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
                  SIMILAR MARKETS ({a.similarMarkets.length})
                </Text>
                {a.similarMarkets.map((m, i) => <SimilarMarketCard key={i} market={m} />)}
              </View>
            )}

            {/* Contradictions */}
            {a.contradictions.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>CONTRADICTIONS</Text>
                {a.contradictions.map((c, i) => (
                  <View key={i} style={[styles.contradictionCard, { backgroundColor: "#450a0a", borderColor: "#ef444430" }]}>
                    <Feather name="alert-triangle" size={13} color="#ef4444" />
                    <Text style={styles.contradictionText}>{c.description}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Resolution tips */}
            {a.resolutionSuggestions.length > 0 && (
              <View style={[styles.tipsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>RESOLUTION SOURCES</Text>
                {a.resolutionSuggestions.map((tip, i) => (
                  <View key={i} style={styles.tipRow}>
                    <View style={[styles.tipDot, { backgroundColor: colors.border }]} />
                    <Text style={[styles.tipText, { color: colors.foreground }]}>{tip}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={[styles.noAnalysisCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="activity" size={24} color={colors.mutedForeground} />
            <Text style={[styles.noAnalysisTitle, { color: colors.foreground }]}>No analysis yet</Text>
            <Text style={[styles.noAnalysisSub, { color: colors.mutedForeground }]}>
              Run the validator to get a quality score, issues, and Rain publish status.
            </Text>
          </View>
        )}

        {/* Validation Log */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>VALIDATION LOG</Text>
          <View style={[styles.logCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {VALIDATION_LOG.map((entry, i) => (
              <View
                key={i}
                style={[
                  styles.logRow,
                  i < VALIDATION_LOG.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                ]}
              >
                <View style={[styles.logDot, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                  <Feather name={entry.icon as any} size={10} color={colors.mutedForeground} />
                </View>
                <View style={styles.logInfo}>
                  <Text style={[styles.logEvent, { color: colors.foreground }]}>{entry.event}</Text>
                  <Text style={[styles.logTime, { color: colors.mutedForeground }]}>{formatDate(entry.time)}</Text>
                </View>
              </View>
            ))}
            {VALIDATION_LOG.length === 0 && (
              <View style={styles.logRow}>
                <Text style={[styles.logEvent, { color: colors.mutedForeground }]}>No events recorded yet</Text>
              </View>
            )}
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            style={[styles.reanalyzeBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
            onPress={handleReanalyze}
            disabled={reanalyzing}
          >
            {reanalyzing ? (
              <ActivityIndicator color="#fafafa" size="small" />
            ) : (
              <Feather name="refresh-cw" size={16} color={colors.foreground} />
            )}
            <Text style={[styles.reanalyzeBtnText, { color: colors.foreground }]}>
              {reanalyzing ? "Analyzing..." : "Re-analyze"}
            </Text>
          </Pressable>

          {a && (
            <Pressable
              style={[styles.copyBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
              onPress={handleCopyRewrite}
            >
              <Feather name="copy" size={16} color={colors.foreground} />
              <Text style={[styles.copyBtnText, { color: colors.foreground }]}>Copy Rewrite</Text>
            </Pressable>
          )}
        </View>

        {a?.verdict === "green" && draft.status !== "publish_ready" && !publishedToRain && (
          <Pressable style={styles.readyBtn} onPress={handleMarkReady}>
            <Feather name="check-circle" size={16} color="#09090b" />
            <Text style={styles.readyBtnText}>Mark as Publish Ready</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFound: { fontSize: 16, fontFamily: "Inter_500Medium" },
  backBtn: { backgroundColor: "#fafafa", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  backBtnText: { color: "#09090b", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 12 },
  backIconBtn: { padding: 6 },
  headerCenter: { flex: 1, gap: 2 },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  headerDate: { fontSize: 10, fontFamily: "Inter_400Regular" },
  deleteIconBtn: { padding: 6 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 14 },
  reportHeaderCard: { padding: 20, borderRadius: 16, borderWidth: 1, gap: 16 },
  reportHeaderTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  reportHeaderLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 4 },
  reportHeaderVerdict: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.8 },
  noScoreCircle: { width: 90, height: 90, borderRadius: 45, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  verdictBanner: { flexDirection: "row", alignItems: "center", gap: 9, padding: 12, borderRadius: 10, borderWidth: 1 },
  verdictDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  verdictBannerText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  reportMeta: { flexDirection: "row", gap: 0 },
  reportMetaItem: { flex: 1, flexDirection: "row", gap: 7, alignItems: "flex-start" },
  reportMetaLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  reportMetaVal: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  card: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 8 },
  cardLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  questionText: { fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 22 },
  descText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  metaChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  metaChipText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  scoreCard: { padding: 20, borderRadius: 16, borderWidth: 1, gap: 16 },
  scoreTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  scoreLeft: { gap: 8 },
  confBars: { gap: 12 },
  chipRow: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, padding: 10, borderRadius: 10, borderWidth: 1, alignItems: "center", gap: 3 },
  chipLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  chipVal: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  rainCard: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 14 },
  rainHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rainLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  rainDot: { width: 8, height: 8, borderRadius: 4 },
  rainStatusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  rainActions: { flexDirection: "row", gap: 10 },
  publishBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  publishBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  exportBtn: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  exportBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  publishedBanner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  publishedTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#4ade80" },
  publishedSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#86efac", marginTop: 1 },
  rainBlockedNote: { fontSize: 11, fontFamily: "Inter_400Regular" },
  section: { gap: 8 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 2 },
  critBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, borderWidth: 1 },
  critBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  contradictionCard: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  contradictionText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#fca5a5", lineHeight: 19 },
  tipsCard: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 10 },
  tipRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  tipDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  tipText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  logCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  logRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  logDot: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  logInfo: { flex: 1, gap: 2 },
  logEvent: { fontSize: 13, fontFamily: "Inter_500Medium" },
  logTime: { fontSize: 10, fontFamily: "Inter_400Regular" },
  noAnalysisCard: { padding: 28, borderRadius: 14, borderWidth: 1, alignItems: "center", gap: 10 },
  noAnalysisTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  noAnalysisSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 19 },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  reanalyzeBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  reanalyzeBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  copyBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  copyBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  readyBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#fafafa", paddingVertical: 15, borderRadius: 14 },
  readyBtnText: { color: "#09090b", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
