import React, { useState } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useEarnLint } from "@/contexts/EarnLintContext";
import { LEADERBOARD, type LintTask } from "@/utils/earnLintService";

function formatLint(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function formatTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const TASK_ICONS: Record<string, string> = {
  review_flagged: "flag",
  confirm_duplicate: "copy",
  vote_rewrite: "thumbs-up",
  rank_source: "database",
  stake_readiness: "check-square",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "#4ade80",
  medium: "#fbbf24",
  hard: "#f87171",
};

function TaskCard({ task, onComplete }: { task: LintTask; onComplete: (id: string) => Promise<void> }) {
  const colors = useColors();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(task.completed || false);
  const diffColor = DIFFICULTY_COLORS[task.difficulty];

  const handle = async () => {
    setLoading(true);
    await onComplete(task.id);
    setDone(true);
    setLoading(false);
    Alert.alert("Lint Earned", `+${task.reward} Lint — ${task.title}`);
  };

  return (
    <View style={[styles.taskCard, { backgroundColor: colors.card, borderColor: done ? "#27272a" : colors.border, opacity: done ? 0.5 : 1 }]}>
      <View style={styles.taskTop}>
        <View style={[styles.taskIconWrap, { backgroundColor: colors.secondary }]}>
          <Feather name={TASK_ICONS[task.type] as any} size={16} color={done ? "#52525b" : colors.foreground} />
        </View>
        <View style={styles.taskInfo}>
          <Text style={[styles.taskTitle, { color: colors.foreground }]}>{task.title}</Text>
          <View style={styles.taskMeta}>
            <View style={[styles.diffBadge, { backgroundColor: diffColor + "18", borderColor: diffColor + "50" }]}>
              <Text style={[styles.diffText, { color: diffColor }]}>{task.difficulty}</Text>
            </View>
            <Text style={[styles.timeEst, { color: colors.mutedForeground }]}>· {task.timeEstimate}</Text>
          </View>
        </View>
        <View style={styles.rewardBadge}>
          <Text style={[styles.rewardAmount, { color: colors.foreground }]}>+{task.reward}</Text>
          <Text style={[styles.rewardUnit, { color: colors.mutedForeground }]}>Lint</Text>
        </View>
      </View>
      <Text style={[styles.taskDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
        {task.description}
      </Text>
      <View style={[styles.taskMarket, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        <Feather name="activity" size={11} color={colors.mutedForeground} />
        <Text style={[styles.taskMarketText, { color: colors.mutedForeground }]} numberOfLines={1}>
          {task.market}
        </Text>
        {task.marketScore !== undefined && (
          <View style={[styles.taskScore, { borderColor: colors.border }]}>
            <Text style={[styles.taskScoreText, { color: colors.foreground }]}>{task.marketScore}</Text>
          </View>
        )}
      </View>
      {!done && (
        <Pressable
          style={({ pressed }) => [styles.taskCta, { backgroundColor: colors.foreground, opacity: pressed || loading ? 0.8 : 1 }]}
          onPress={handle}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.background} size="small" />
          ) : (
            <>
              <Text style={[styles.taskCtaText, { color: colors.background }]}>Complete Task</Text>
              <Feather name="arrow-right" size={14} color={colors.background} />
            </>
          )}
        </Pressable>
      )}
      {done && (
        <View style={styles.doneRow}>
          <Feather name="check-circle" size={14} color="#4ade80" />
          <Text style={styles.doneText}>Completed — Lint earned</Text>
        </View>
      )}
    </View>
  );
}

export default function EarnScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const botPad = isWeb ? 34 : insets.bottom;
  const { balance, history, streak, tasks, reputation, isLoading, completeTask } = useEarnLint();

  const activeTasks = tasks.filter(t => !t.completed);
  const completedCount = tasks.filter(t => t.completed).length;

  const handleCompleteTask = async (taskId: string) => {
    await completeTask(taskId);
  };

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: botPad + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.pageHeader}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Earn Lint</Text>
          <Text style={[styles.pageSub, { color: colors.mutedForeground }]}>
            Contribute to market quality. Earn reputation.
          </Text>
        </View>
        <View style={[styles.lintChip, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.lintChipVal, { color: colors.foreground }]}>{formatLint(balance)}</Text>
          <Text style={[styles.lintChipLabel, { color: colors.mutedForeground }]}>Lint</Text>
        </View>
      </View>

      {/* Balance + Reputation + Streak */}
      <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {/* Balance */}
        <View style={styles.heroMain}>
          <View>
            <Text style={[styles.heroLabel, { color: colors.mutedForeground }]}>LINT BALANCE</Text>
            <Text style={[styles.heroBalance, { color: colors.foreground }]}>
              {balance.toLocaleString()}
            </Text>
          </View>
          <View style={[styles.repCircle, { borderColor: colors.border }]}>
            <Text style={[styles.repScore, { color: colors.foreground }]}>{reputation}</Text>
            <Text style={[styles.repLabel, { color: colors.mutedForeground }]}>Rep</Text>
          </View>
        </View>

        {/* Reputation bar */}
        <View style={styles.repBarWrap}>
          <View style={[styles.repBar, { backgroundColor: colors.secondary }]}>
            <View style={[styles.repBarFill, { width: `${reputation}%` as any }]} />
          </View>
          <Text style={[styles.repBarLabel, { color: colors.mutedForeground }]}>Quality Reputation Score</Text>
        </View>

        <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />

        {/* Stats row */}
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={[styles.heroStatVal, { color: colors.foreground }]}>{streak.current}</Text>
            <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>Day streak</Text>
          </View>
          <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.heroStat}>
            <Text style={[styles.heroStatVal, { color: colors.foreground }]}>{streak.best}</Text>
            <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>Best streak</Text>
          </View>
          <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.heroStat}>
            <Text style={[styles.heroStatVal, { color: colors.foreground }]}>{completedCount}</Text>
            <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>Tasks done</Text>
          </View>
          <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.heroStat}>
            <Text style={[styles.heroStatVal, { color: "#4ade80" }]}>{streak.current > 0 ? "Active" : "Inactive"}</Text>
            <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>Status</Text>
          </View>
        </View>
      </View>

      {/* What is Earn Lint */}
      <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.infoHeader}>
          <View style={[styles.infoIcon, { backgroundColor: colors.secondary }]}>
            <Feather name="info" size={14} color={colors.foreground} />
          </View>
          <Text style={[styles.infoTitle, { color: colors.foreground }]}>What is Earn Lint?</Text>
        </View>
        <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
          Earn Lint rewards you for helping improve market quality before launch on Rain. This is{" "}
          <Text style={{ color: colors.foreground }}>curation, not clicking</Text> — every action
          you take makes prediction markets cleaner, clearer, and more liquid.
        </Text>
        <View style={styles.infoFeatures}>
          {[
            "Review flagged markets for ambiguity",
            "Confirm or reject duplicate matches",
            "Vote on the clearest rewrite suggestion",
            "Rank trusted resolution sources",
            "Stake your reputation on publish-readiness",
          ].map((f, i) => (
            <View key={i} style={styles.infoFeatureRow}>
              <Feather name="check" size={11} color="#4ade80" />
              <Text style={[styles.infoFeatureText, { color: colors.mutedForeground }]}>{f}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Active Tasks */}
      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ACTIVE TASKS</Text>
          <View style={[styles.taskCount, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            <Text style={[styles.taskCountText, { color: colors.foreground }]}>{activeTasks.length} available</Text>
          </View>
        </View>

        {isLoading ? (
          <View style={[styles.loadingBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ActivityIndicator color={colors.foreground} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Loading tasks...</Text>
          </View>
        ) : activeTasks.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="check-circle" size={28} color="#4ade80" />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>All caught up</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>New tasks refresh every 24 hours</Text>
          </View>
        ) : (
          activeTasks.map(task => (
            <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} />
          ))
        )}
      </View>

      {/* Contribution categories */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CONTRIBUTION CATEGORIES</Text>
        <View style={styles.catGrid}>
          {[
            { icon: "flag", label: "Market Review", desc: "40 Lint/task", color: "#f87171" },
            { icon: "copy", label: "Duplicate Check", desc: "25 Lint/task", color: "#fbbf24" },
            { icon: "thumbs-up", label: "Rewrite Vote", desc: "15 Lint/task", color: "#4ade80" },
            { icon: "database", label: "Source Ranking", desc: "20 Lint/task", color: "#a1a1aa" },
            { icon: "check-square", label: "Readiness Stake", desc: "30 Lint/task", color: "#fafafa" },
          ].map((c, i) => (
            <View key={i} style={[styles.catTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.catIcon, { backgroundColor: c.color + "18" }]}>
                <Feather name={c.icon as any} size={14} color={c.color} />
              </View>
              <Text style={[styles.catLabel, { color: colors.foreground }]}>{c.label}</Text>
              <Text style={[styles.catDesc, { color: colors.mutedForeground }]}>{c.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Recent earned */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>RECENT EARNINGS</Text>
        <View style={[styles.historyList, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {history.slice(0, 6).map((entry, i) => (
            <View
              key={entry.id}
              style={[
                styles.historyRow,
                i < Math.min(5, history.length - 1) && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.historyLeft}>
                <Text style={[styles.historyAction, { color: colors.foreground }]}>{entry.action}</Text>
                <Text style={[styles.historyMarket, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {entry.market}
                </Text>
              </View>
              <View style={styles.historyRight}>
                <Text style={[styles.historyAmount, { color: "#4ade80" }]}>+{entry.amount}</Text>
                <Text style={[styles.historyTime, { color: colors.mutedForeground }]}>{formatTime(entry.timestamp)}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Leaderboard */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>QUALITY LEADERBOARD</Text>
        <View style={[styles.leaderboard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {LEADERBOARD.map((entry, i) => (
            <View
              key={entry.rank}
              style={[
                styles.leaderRow,
                (entry as any).isUser && { backgroundColor: colors.secondary },
                i < LEADERBOARD.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <Text style={[
                styles.leaderRank,
                { color: entry.rank <= 3 ? colors.foreground : colors.mutedForeground },
              ]}>
                {entry.rank <= 3 ? ["①", "②", "③"][entry.rank - 1] : `${entry.rank}`}
              </Text>
              <Text style={[
                styles.leaderName,
                { color: (entry as any).isUser ? colors.foreground : colors.foreground },
                (entry as any).isUser && { fontFamily: "Inter_700Bold" },
              ]}>
                {entry.name}
                {(entry as any).isUser ? " (you)" : ""}
              </Text>
              <View style={styles.leaderRight}>
                <Text style={[styles.leaderLint, { color: colors.foreground }]}>{formatLint(entry.lint)}</Text>
                <Text style={[styles.leaderRep, { color: colors.mutedForeground }]}>/{entry.rep}%</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Trusted Validator badge */}
      <View style={[styles.validatorCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.validatorLeft}>
          <View style={[styles.validatorBadge, { backgroundColor: "#27272a" }]}>
            <Feather name="shield" size={18} color={colors.foreground} />
          </View>
          <View>
            <Text style={[styles.validatorTitle, { color: colors.foreground }]}>Trusted Validator</Text>
            <Text style={[styles.validatorSub, { color: colors.mutedForeground }]}>
              {reputation >= 80 ? "Status achieved" : `Need ${80 - reputation} more rep pts`}
            </Text>
          </View>
        </View>
        <View style={[styles.validatorStatus, {
          backgroundColor: reputation >= 80 ? "#052e16" : colors.secondary,
          borderColor: reputation >= 80 ? "#14532d" : colors.border,
        }]}>
          <Text style={[styles.validatorStatusText, { color: reputation >= 80 ? "#4ade80" : colors.mutedForeground }]}>
            {reputation >= 80 ? "✓ Active" : "Pending"}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 20,
  },
  pageHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  pageSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  lintChip: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  lintChipVal: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  lintChipLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  heroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  heroMain: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  heroLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroBalance: {
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    letterSpacing: -2,
    lineHeight: 46,
  },
  repCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  repScore: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  repLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  repBarWrap: {
    gap: 6,
  },
  repBar: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  repBarFill: {
    height: "100%",
    backgroundColor: "#fafafa",
    borderRadius: 2,
  },
  repBarLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  heroDivider: {
    height: 1,
  },
  heroStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroStat: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  heroStatVal: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  heroStatLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  heroStatDivider: {
    width: 1,
    height: 30,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  infoText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  infoFeatures: {
    gap: 6,
    paddingTop: 4,
  },
  infoFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoFeatureText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  section: {
    gap: 10,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  taskCount: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  taskCountText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  loadingBox: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  emptyBox: {
    alignItems: "center",
    gap: 10,
    padding: 32,
    borderRadius: 14,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  taskCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  taskTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  taskIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  taskInfo: {
    flex: 1,
    gap: 5,
  },
  taskTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.2,
  },
  taskMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  diffBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  diffText: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  timeEst: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  rewardBadge: {
    alignItems: "flex-end",
    gap: 1,
  },
  rewardAmount: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  rewardUnit: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  taskDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  taskMarket: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  taskMarketText: {
    flex: 1,
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  taskScore: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  taskScoreText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },
  taskCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    height: 48,
  },
  taskCtaText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.2,
  },
  doneRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  doneText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#4ade80",
  },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  catTile: {
    width: "47%",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  catIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  catLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.1,
  },
  catDesc: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  historyList: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    gap: 12,
  },
  historyLeft: {
    flex: 1,
    gap: 2,
  },
  historyAction: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  historyMarket: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  historyRight: {
    alignItems: "flex-end",
    gap: 2,
  },
  historyAmount: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  historyTime: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  leaderboard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  leaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  leaderRank: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    width: 24,
    textAlign: "center",
  },
  leaderName: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  leaderRight: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  leaderLint: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  leaderRep: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  validatorCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  validatorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  validatorBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  validatorTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  validatorSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  validatorStatus: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  validatorStatusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});
