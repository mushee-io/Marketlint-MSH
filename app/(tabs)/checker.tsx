import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  Platform,
  Alert,
  Animated,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { analyzeMarket, type AnalysisResult } from "@/utils/analysisEngine";
import { saveDraft, generateId, type DraftMarket } from "@/utils/storage";
import { DEMO_MARKETS } from "@/utils/mockInsights";
import { useEarnLint } from "@/contexts/EarnLintContext";
import { ScoreRing } from "@/components/ScoreRing";
import { VerdictBadge } from "@/components/VerdictBadge";
import { IssueCard } from "@/components/IssueCard";
import { SimilarMarketCard } from "@/components/SimilarMarketCard";
import { RewriteCard } from "@/components/RewriteCard";
import { StructuredBreakdownCard } from "@/components/StructuredBreakdownCard";

const CATEGORIES = ["Crypto", "Macro", "Politics", "Sports", "Product", "Other"];

type AgentMode = "builder" | "agent";

function ConfidenceBar({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <View style={barStyles.wrap}>
      <View style={barStyles.top}>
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
  wrap: { gap: 5 },
  top: { flexDirection: "row", justifyContent: "space-between" },
  label: { fontSize: 10, fontFamily: "Inter_500Medium" },
  val: { fontSize: 11, fontFamily: "Inter_700Bold" },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
});

export default function CheckerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const { tasks, completeTask } = useEarnLint();
  const isWeb = Platform.OS === "web";
  const botPad = isWeb ? 34 : insets.bottom;

  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [category, setCategory] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [isPublishReady, setIsPublishReady] = useState(false);
  const [demoIndex, setDemoIndex] = useState(0);
  const [agentMode, setAgentMode] = useState<AgentMode>("builder");
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);
  const [rewriteVoted, setRewriteVoted] = useState(false);
  const [publishingToRain, setPublishingToRain] = useState(false);
  const [publishedToRain, setPublishedToRain] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const scoreAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (demo === "1") loadDemo();
  }, [demo]);

  const loadDemo = () => {
    const d = DEMO_MARKETS[demoIndex % DEMO_MARKETS.length];
    setQuestion(d.question);
    setDescription(d.description || "");
    setSource(d.source || "");
    setCategory(d.category || "");
    setDeadline(d.deadline || "");
    setResult(null);
    setSavedId(null);
    setIsPublishReady(false);
    setDuplicateConfirmed(false);
    setRewriteVoted(false);
    setPublishedToRain(false);
    setDemoIndex(i => i + 1);
  };

  const handleAnalyze = async () => {
    if (!question.trim()) {
      Alert.alert("Empty question", "Please enter a market question to analyze.");
      return;
    }
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setResult(null);
    setSavedId(null);
    setIsPublishReady(false);
    setDuplicateConfirmed(false);
    setRewriteVoted(false);
    setPublishedToRain(false);
    scoreAnim.setValue(0);
    await new Promise(r => setTimeout(r, 1100));
    try {
      const analysis = analyzeMarket(question, description, source, category, deadline);
      setResult(analysis);
      Animated.spring(scoreAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 10 }).start();
      setTimeout(() => scrollRef.current?.scrollTo({ y: 500, animated: true }), 300);
    } catch {
      Alert.alert("Analysis failed", "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    const id = savedId || generateId();
    const draft: DraftMarket = {
      id, question, description, source, category, deadline,
      analysis: result || undefined,
      status: isPublishReady ? "publish_ready" : "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveDraft(draft);
    setSavedId(id);
    if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Saved", "Draft saved to your drafts.");
  };

  const handleMarkPublishReady = async () => {
    setIsPublishReady(true);
    await handleSaveDraft();
  };

  const handlePublishToRain = async () => {
    if (!result || result.verdict !== "green") {
      Alert.alert("Not ready", "Fix all critical issues before publishing to Rain.");
      return;
    }
    setPublishingToRain(true);
    await new Promise(r => setTimeout(r, 1800));
    setPublishingToRain(false);
    setPublishedToRain(true);
    if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleConfirmDuplicate = async () => {
    const duplicateTask = tasks.find(t => t.type === "confirm_duplicate" && !t.completed);
    if (duplicateTask) {
      try {
        const { reward } = await completeTask(duplicateTask.id);
        setDuplicateConfirmed(true);
        Alert.alert("Duplicate confirmed", `+${reward} Lint earned for your contribution.`);
      } catch {
        setDuplicateConfirmed(true);
      }
    } else {
      setDuplicateConfirmed(true);
      Alert.alert("Duplicate confirmed", "+25 Lint earned for your contribution.");
    }
  };

  const handleVoteRewrite = async () => {
    const rewriteTask = tasks.find(t => t.type === "vote_rewrite" && !t.completed);
    if (rewriteTask) {
      try {
        const { reward } = await completeTask(rewriteTask.id);
        setRewriteVoted(true);
        Alert.alert("Vote submitted", `+${reward} Lint earned for your contribution.`);
      } catch {
        setRewriteVoted(true);
      }
    } else {
      setRewriteVoted(true);
      Alert.alert("Vote submitted", "+15 Lint earned for your contribution.");
    }
  };

  const handleUseRewrite = (text: string) => {
    setQuestion(text);
    setResult(null);
    setSavedId(null);
    setIsPublishReady(false);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleClear = () => {
    setQuestion(""); setDescription(""); setSource(""); setCategory(""); setDeadline("");
    setResult(null); setSavedId(null); setIsPublishReady(false);
    setDuplicateConfirmed(false); setRewriteVoted(false); setPublishedToRain(false);
  };

  const verdictColor = result
    ? result.verdict === "green" ? "#4ade80"
    : result.verdict === "yellow" ? "#fbbf24" : "#f87171"
    : colors.foreground;

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: botPad + 110 }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Market Checker</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            Validate your draft before it goes live on Rain
          </Text>
        </View>
        <Pressable
          style={[styles.demoBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
          onPress={loadDemo}
        >
          <Feather name="play" size={13} color="#a1a1aa" />
          <Text style={[styles.demoBtnText, { color: "#a1a1aa" }]}>Demo</Text>
        </Pressable>
      </View>

      {/* Mode toggle */}
      <View style={[styles.modeToggle, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {(["builder", "agent"] as AgentMode[]).map(mode => (
          <Pressable
            key={mode}
            style={[styles.modeBtn, agentMode === mode && { backgroundColor: colors.foreground }]}
            onPress={() => setAgentMode(mode)}
          >
            <Feather
              name={mode === "builder" ? "user" : "cpu"}
              size={13}
              color={agentMode === mode ? colors.background : colors.mutedForeground}
            />
            <Text style={[styles.modeBtnText, { color: agentMode === mode ? colors.background : colors.mutedForeground }]}>
              {mode === "builder" ? "Builder Mode" : "Agent Mode"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Input form */}
      <View style={styles.form}>
        <View style={[styles.inputGroup, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>MARKET QUESTION *</Text>
          <TextInput
            style={[styles.textArea, { color: colors.foreground }]}
            placeholder="Will BTC/USD close above $95,000 on Binance by 30 June 2026?"
            placeholderTextColor={colors.mutedForeground + "60"}
            value={question}
            onChangeText={setQuestion}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
          {question.length > 0 && (
            <Pressable style={styles.clearBtn} onPress={() => setQuestion("")}>
              <Feather name="x" size={14} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        <View style={[styles.inputGroup, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>DESCRIPTION (optional)</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Additional context or resolution criteria"
            placeholderTextColor={colors.mutedForeground + "60"}
            value={description}
            onChangeText={setDescription}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.flex, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>SOURCE</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="e.g. Binance"
              placeholderTextColor={colors.mutedForeground + "60"}
              value={source}
              onChangeText={setSource}
            />
          </View>
          <View style={[styles.inputGroup, styles.flex, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>DEADLINE</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="e.g. Jun 30, 2026"
              placeholderTextColor={colors.mutedForeground + "60"}
              value={deadline}
              onChangeText={setDeadline}
            />
          </View>
        </View>

        <View style={styles.catRow}>
          {CATEGORIES.map(cat => (
            <Pressable
              key={cat}
              style={[styles.catChip, {
                backgroundColor: category === cat ? "#fafafa15" : colors.card,
                borderColor: category === cat ? "#fafafa" : colors.border,
              }]}
              onPress={() => setCategory(category === cat ? "" : cat)}
            >
              <Text style={[styles.catText, { color: category === cat ? "#fafafa" : colors.mutedForeground }]}>
                {cat}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [styles.analyzeBtn, { opacity: pressed || loading ? 0.8 : 1 }]}
          onPress={handleAnalyze}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#09090b" size="small" />
          ) : (
            <>
              <Feather name="activity" size={16} color="#09090b" />
              <Text style={styles.analyzeBtnText}>Analyze Market</Text>
            </>
          )}
        </Pressable>
      </View>

      {/* Loading */}
      {loading && (
        <View style={[styles.loadingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ActivityIndicator color="#fafafa" />
          <View>
            <Text style={[styles.loadingTitle, { color: colors.foreground }]}>Running validation checks...</Text>
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
              Ambiguity · Duplicates · Resolution clarity · Source verification
            </Text>
          </View>
        </View>
      )}

      {/* Results */}
      {result && !loading && (
        <Animated.View style={[styles.results, { opacity: scoreAnim, transform: [{ translateY: scoreAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>

          {/* Validation Summary Header */}
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.summaryTop}>
              <View>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>VALIDATION RESULT</Text>
                <Text style={[styles.summaryVerdictText, { color: verdictColor }]}>
                  {result.verdict === "green" ? "Publish Ready" : result.verdict === "yellow" ? "Needs Fixes" : "Not Ready"}
                </Text>
                <Text style={[styles.summaryTimestamp, { color: colors.mutedForeground }]}>
                  {new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
              <ScoreRing score={result.overallScore} size={100} />
            </View>

            {/* Verdict detail */}
            <View style={[styles.summaryVerdict, {
              backgroundColor: verdictColor + "10",
              borderColor: verdictColor + "30",
            }]}>
              <View style={[styles.summaryDot, { backgroundColor: verdictColor }]} />
              <Text style={[styles.summaryVerdictDesc, { color: verdictColor }]}>
                {result.verdict === "green"
                  ? "This market passes all quality checks and is ready for Rain."
                  : result.verdict === "yellow"
                  ? "This market has moderate issues. Fix flagged items before publishing."
                  : "This market has critical issues that prevent publishing to Rain."}
              </Text>
            </View>

            {/* Confidence bars */}
            <View style={styles.confBars}>
              <ConfidenceBar
                label="Resolution Clarity"
                value={result.resolutionClarityScore}
                color={result.resolutionClarityScore >= 70 ? "#4ade80" : result.resolutionClarityScore >= 50 ? "#fbbf24" : "#f87171"}
              />
              <ConfidenceBar
                label="Specificity"
                value={Math.max(10, 100 - result.ambiguityScore)}
                color={result.ambiguityScore <= 30 ? "#4ade80" : result.ambiguityScore <= 60 ? "#fbbf24" : "#f87171"}
              />
              <ConfidenceBar
                label="Uniqueness"
                value={Math.max(10, 100 - result.duplicateProbability)}
                color={result.duplicateProbability <= 30 ? "#4ade80" : result.duplicateProbability <= 60 ? "#fbbf24" : "#f87171"}
              />
            </View>

            {/* Sub-score chips */}
            <View style={styles.chipRow}>
              {[
                { label: "Ambiguity", val: result.ambiguityScore, bad: result.ambiguityScore > 40 },
                { label: "Duplicate", val: `${result.duplicateProbability}%`, bad: result.duplicateProbability > 50 },
                { label: "Clarity", val: result.resolutionClarityScore, bad: result.resolutionClarityScore < 60 },
                { label: "Issues", val: result.issues.length, bad: result.issues.length > 2 },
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

          {/* Rain publish flow */}
          <View style={[styles.rainCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rainHeader}>
              <View style={styles.rainLeft}>
                <View style={[styles.rainDot, { backgroundColor: publishedToRain ? "#4ade80" : result.verdict === "green" ? "#fbbf24" : "#52525b" }]} />
                <Text style={[styles.rainLabel, { color: colors.mutedForeground }]}>RAIN PUBLISH STATUS</Text>
              </View>
              <Text style={[styles.rainStatus, { color: publishedToRain ? "#4ade80" : result.verdict === "green" ? "#fbbf24" : colors.mutedForeground }]}>
                {publishedToRain ? "Published" : result.verdict === "green" ? "Ready" : "Blocked"}
              </Text>
            </View>

            {!publishedToRain ? (
              <View style={styles.rainActions}>
                <Pressable
                  style={({ pressed }) => [styles.publishBtn, {
                    backgroundColor: result.verdict === "green" ? colors.foreground : colors.secondary,
                    borderColor: result.verdict === "green" ? "transparent" : colors.border,
                    opacity: pressed || publishingToRain ? 0.8 : 1,
                  }]}
                  onPress={handlePublishToRain}
                  disabled={publishingToRain || result.verdict !== "green"}
                >
                  {publishingToRain ? (
                    <ActivityIndicator color={result.verdict === "green" ? colors.background : colors.mutedForeground} size="small" />
                  ) : (
                    <>
                      <Feather name="send" size={14} color={result.verdict === "green" ? colors.background : colors.mutedForeground} />
                      <Text style={[styles.publishBtnText, { color: result.verdict === "green" ? colors.background : colors.mutedForeground }]}>
                        Publish to Rain
                      </Text>
                    </>
                  )}
                </Pressable>
                <Pressable
                  style={[styles.exportBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
                  onPress={() => Alert.alert("Export to Rain SDK", "SDK export package prepared. Integration docs available in the API tab.")}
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
                  <Text style={styles.publishedSub}>Market submitted to the Rain prediction market network</Text>
                </View>
              </View>
            )}

            {result.verdict !== "green" && (
              <Text style={[styles.rainBlockedNote, { color: colors.mutedForeground }]}>
                {result.issues.filter(i => i.severity === "high").length} critical issue(s) must be resolved before publishing.
              </Text>
            )}
          </View>

          {/* AI Rewrite */}
          <View>
            <View style={styles.rewriteHeader}>
              <RewriteCard rewrite={result.rewriteSuggestion} onUseRewrite={handleUseRewrite} />
            </View>
            {!rewriteVoted && (
              <Pressable
                style={[styles.earnAction, { backgroundColor: colors.secondary, borderColor: colors.border }]}
                onPress={handleVoteRewrite}
              >
                <Feather name="thumbs-up" size={13} color="#fbbf24" />
                <Text style={[styles.earnActionText, { color: colors.foreground }]}>Vote on best rewrite</Text>
                <View style={[styles.earnBadge, { backgroundColor: "#fbbf2418", borderColor: "#fbbf2440" }]}>
                  <Text style={styles.earnBadgeText}>+15 Lint</Text>
                </View>
              </Pressable>
            )}
            {rewriteVoted && (
              <View style={styles.earnDone}>
                <Feather name="check" size={12} color="#4ade80" />
                <Text style={styles.earnDoneText}>Vote submitted · +15 Lint earned</Text>
              </View>
            )}
          </View>

          {/* Issues */}
          {result.issues.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionRow}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
                  ISSUES ({result.issues.length})
                </Text>
                <View style={[styles.criticalCount, {
                  backgroundColor: result.issues.filter(i => i.severity === "high").length > 0 ? "#450a0a" : colors.secondary,
                  borderColor: result.issues.filter(i => i.severity === "high").length > 0 ? "#f8717130" : colors.border,
                }]}>
                  <Text style={[styles.criticalCountText, { color: result.issues.filter(i => i.severity === "high").length > 0 ? "#f87171" : colors.mutedForeground }]}>
                    {result.issues.filter(i => i.severity === "high").length} critical
                  </Text>
                </View>
              </View>
              {result.issues.map((issue, i) => <IssueCard key={i} issue={issue} />)}
            </View>
          )}

          {/* Structured breakdown */}
          <StructuredBreakdownCard breakdown={result.structuredBreakdown} />

          {/* Similar markets + duplicate action */}
          {result.similarMarkets.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
                SIMILAR MARKETS ({result.similarMarkets.length})
              </Text>
              {result.similarMarkets.map((m, i) => <SimilarMarketCard key={i} market={m} />)}
              {!duplicateConfirmed ? (
                <Pressable
                  style={[styles.earnAction, { backgroundColor: colors.secondary, borderColor: colors.border }]}
                  onPress={handleConfirmDuplicate}
                >
                  <Feather name="copy" size={13} color="#4ade80" />
                  <Text style={[styles.earnActionText, { color: colors.foreground }]}>Confirm duplicate match</Text>
                  <View style={[styles.earnBadge, { backgroundColor: "#4ade8018", borderColor: "#4ade8040" }]}>
                    <Text style={[styles.earnBadgeText, { color: "#4ade80" }]}>+25 Lint</Text>
                  </View>
                </Pressable>
              ) : (
                <View style={styles.earnDone}>
                  <Feather name="check" size={12} color="#4ade80" />
                  <Text style={styles.earnDoneText}>Duplicate confirmed · +25 Lint earned</Text>
                </View>
              )}
            </View>
          )}

          {/* Contradictions */}
          {result.contradictions.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>CONTRADICTIONS</Text>
              {result.contradictions.map((c, i) => (
                <View key={i} style={[styles.contradictionCard, { backgroundColor: "#450a0a", borderColor: "#ef444430" }]}>
                  <Feather name="alert-triangle" size={14} color="#ef4444" />
                  <Text style={styles.contradictionText}>{c.description}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Resolution + source tips */}
          {result.resolutionSuggestions.length > 0 && (
            <View style={[styles.resCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.sectionRow}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>RESOLUTION SOURCES</Text>
                <Feather name="database" size={13} color={colors.mutedForeground} />
              </View>
              {result.resolutionSuggestions.map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <View style={[styles.tipDot, { backgroundColor: colors.border }]} />
                  <Text style={[styles.tipText, { color: colors.foreground }]}>{tip}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Action row */}
          <View style={styles.actionRow}>
            <Pressable
              style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
              onPress={handleSaveDraft}
            >
              <Feather name="bookmark" size={16} color={colors.foreground} />
              <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>
                {savedId ? "Saved ✓" : "Save Draft"}
              </Text>
            </Pressable>
            {result.verdict === "green" && !publishedToRain && (
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: "#fafafa", opacity: isPublishReady ? 0.5 : 1 }]}
                onPress={handleMarkPublishReady}
                disabled={isPublishReady}
              >
                <Feather name="check-circle" size={16} color="#09090b" />
                <Text style={styles.primaryBtnText}>
                  {isPublishReady ? "Marked Ready" : "Mark Ready"}
                </Text>
              </Pressable>
            )}
          </View>

          <Pressable
            style={[styles.reanalyzeBtn, { borderColor: colors.border }]}
            onPress={handleAnalyze}
          >
            <Feather name="refresh-cw" size={14} color={colors.mutedForeground} />
            <Text style={[styles.reanalyzeText, { color: colors.mutedForeground }]}>Re-analyze</Text>
          </Pressable>

          <Pressable style={styles.clearAllBtn} onPress={handleClear}>
            <Text style={[styles.clearAllText, { color: colors.mutedForeground }]}>Clear & Reset</Text>
          </Pressable>
        </Animated.View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingTop: 4 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  demoBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  demoBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modeToggle: { flexDirection: "row", padding: 4, borderRadius: 12, borderWidth: 1, gap: 4 },
  modeBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 9 },
  modeBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  form: { gap: 10 },
  inputGroup: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, position: "relative" },
  inputLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 6 },
  textArea: { fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 64, lineHeight: 21 },
  input: { fontSize: 14, fontFamily: "Inter_400Regular", height: 28 },
  clearBtn: { position: "absolute", right: 12, top: 12, padding: 4 },
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  catRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, borderWidth: 1 },
  catText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  analyzeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#fafafa", paddingVertical: 15, borderRadius: 14, marginTop: 4 },
  analyzeBtnText: { color: "#09090b", fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  loadingCard: { padding: 20, borderRadius: 14, borderWidth: 1, gap: 12, flexDirection: "row", alignItems: "center" },
  loadingTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  loadingText: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  results: { gap: 12 },
  summaryCard: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 16 },
  summaryTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  summaryLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 4 },
  summaryVerdictText: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.8 },
  summaryTimestamp: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 4 },
  summaryVerdict: { flexDirection: "row", alignItems: "center", gap: 9, padding: 12, borderRadius: 10, borderWidth: 1 },
  summaryDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  summaryVerdictDesc: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  confBars: { gap: 12 },
  chipRow: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, padding: 10, borderRadius: 10, borderWidth: 1, alignItems: "center", gap: 3 },
  chipLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  chipVal: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  rainCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 14 },
  rainHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rainLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  rainDot: { width: 8, height: 8, borderRadius: 4 },
  rainLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  rainStatus: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  rainActions: { flexDirection: "row", gap: 10 },
  publishBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  publishBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  exportBtn: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  exportBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  publishedBanner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  publishedTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#4ade80" },
  publishedSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#86efac", marginTop: 1 },
  rainBlockedNote: { fontSize: 11, fontFamily: "Inter_400Regular" },
  rewriteHeader: {},
  earnAction: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, marginTop: 8 },
  earnActionText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  earnBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 7, borderWidth: 1 },
  earnBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fbbf24" },
  earnDone: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 8, paddingLeft: 4 },
  earnDoneText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#4ade80" },
  section: { gap: 8 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 2 },
  criticalCount: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7, borderWidth: 1 },
  criticalCountText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  contradictionCard: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  contradictionText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#fca5a5", lineHeight: 19 },
  resCard: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 10 },
  tipRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  tipDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  tipText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  secondaryBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  secondaryBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  primaryBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12 },
  primaryBtnText: { color: "#09090b", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reanalyzeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  reanalyzeText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  clearAllBtn: { alignItems: "center", paddingVertical: 8 },
  clearAllText: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
