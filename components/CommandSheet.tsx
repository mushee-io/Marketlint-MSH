import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Animated,
  ScrollView,
  Platform,
  Dimensions,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCommandSheet } from "@/contexts/CommandSheetContext";
import { useColors } from "@/hooks/useColors";
import { useEarnLint } from "@/contexts/EarnLintContext";

const SCREEN_HEIGHT = Dimensions.get("window").height;
const RECENT_KEY = "@marketlint_cmd_recent_v1";

interface CommandAction {
  id: string;
  icon: string;
  label: string;
  desc: string;
  shortcut?: string;
  badge?: string | null;
  badgeColor?: string;
  navigate?: { tab: string; params?: Record<string, string> };
  action?: "export_sdk" | "builder_mode" | "agent_mode" | "publish_rain";
}

const PINNED: CommandAction[] = [
  {
    id: "new_check",
    icon: "activity",
    label: "New Market Check",
    desc: "Analyze a draft for Rain",
    shortcut: "⌘N",
    navigate: { tab: "/(tabs)/checker" },
  },
  {
    id: "load_demo",
    icon: "play",
    label: "Load Demo Draft",
    desc: "Try an example market",
    shortcut: "⌘D",
    navigate: { tab: "/(tabs)/checker", params: { demo: "1" } },
  },
  {
    id: "earn_lint",
    icon: "star",
    label: "Open Earn Lint",
    desc: "View tasks and balance",
    shortcut: "⌘E",
    navigate: { tab: "/(tabs)/earn" },
  },
];

const QUICK: CommandAction[] = [
  {
    id: "publish_queue",
    icon: "send",
    label: "Publish-Ready Queue",
    desc: "Markets cleared for Rain",
    navigate: { tab: "/(tabs)/drafts" },
  },
  {
    id: "recent_validations",
    icon: "clock",
    label: "Recent Validations",
    desc: "Latest analysis results",
    navigate: { tab: "/(tabs)/drafts" },
  },
  {
    id: "export_sdk",
    icon: "download",
    label: "Export to Rain SDK",
    desc: "Package for programmatic use",
    action: "export_sdk",
  },
  {
    id: "publish_rain",
    icon: "zap",
    label: "Publish to Rain",
    desc: "Submit market to the network",
    action: "publish_rain",
  },
  {
    id: "builder_mode",
    icon: "user",
    label: "Switch to Builder Mode",
    desc: "Manual review workflow",
    action: "builder_mode",
  },
  {
    id: "agent_mode",
    icon: "cpu",
    label: "Switch to Agent Mode",
    desc: "AI agent pipeline workflow",
    action: "agent_mode",
  },
  {
    id: "activity_log",
    icon: "list",
    label: "View Activity Log",
    desc: "Contribution history",
    navigate: { tab: "/(tabs)/earn" },
  },
  {
    id: "api_docs",
    icon: "code",
    label: "API Documentation",
    desc: "Integration reference",
    navigate: { tab: "/(tabs)/api" },
  },
];

function formatTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function ActionRow({
  action,
  onPress,
  isLast = false,
}: {
  action: CommandAction;
  onPress: (a: CommandAction) => void;
  isLast?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.actionRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        pressed && { backgroundColor: colors.secondary },
      ]}
      onPress={() => onPress(action)}
    >
      <View style={[styles.actionIcon, { backgroundColor: "#111113", borderColor: colors.border }]}>
        <Feather name={action.icon as any} size={15} color={colors.foreground} />
      </View>
      <View style={styles.actionBody}>
        <Text style={[styles.actionLabel, { color: colors.foreground }]}>{action.label}</Text>
        <Text style={[styles.actionDesc, { color: colors.mutedForeground }]}>{action.desc}</Text>
      </View>
      {action.badge && (
        <View style={[styles.badge, { backgroundColor: action.badgeColor + "18", borderColor: action.badgeColor + "40" }]}>
          <Text style={[styles.badgeText, { color: action.badgeColor }]}>{action.badge}</Text>
        </View>
      )}
      {action.shortcut ? (
        <View style={[styles.shortcut, { backgroundColor: "#111113", borderColor: colors.border }]}>
          <Text style={[styles.shortcutText, { color: colors.mutedForeground }]}>{action.shortcut}</Text>
        </View>
      ) : (
        <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
      )}
    </Pressable>
  );
}

export function CommandSheet() {
  const { isOpen, closeCommandSheet } = useCommandSheet();
  const colors = useColors();
  const router = useRouter();
  const { balance, streak } = useEarnLint();
  const isWeb = Platform.OS === "web";

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);
  const [recentActions, setRecentActions] = useState<{ id: string; label: string; icon: string; time: string }[]>([]);

  const allActions = [...PINNED, ...QUICK];

  const loadRecent = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(RECENT_KEY);
      if (raw) setRecentActions(JSON.parse(raw));
    } catch {}
  }, []);

  const saveRecent = async (action: CommandAction) => {
    try {
      const next = [
        { id: action.id, label: action.label, icon: action.icon, time: new Date().toISOString() },
        ...recentActions.filter(r => r.id !== action.id),
      ].slice(0, 4);
      setRecentActions(next);
      await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      loadRecent();
      setVisible(true);
      const native = Platform.OS !== "web";
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: native,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: native,
        }),
      ]).start();
    } else {
      const native = Platform.OS !== "web";
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 220,
          useNativeDriver: native,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: native,
        }),
      ]).start(() => setVisible(false));
    }
  }, [isOpen]);

  const handleClose = async () => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    closeCommandSheet();
  };

  const handleAction = async (action: CommandAction) => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await saveRecent(action);
    closeCommandSheet();

    await new Promise(r => setTimeout(r, 120));

    if (action.navigate) {
      router.push({
        pathname: action.navigate.tab as any,
        params: action.navigate.params || {},
      });
      return;
    }

    if (action.action === "export_sdk") {
      // Show feedback via alert (already closed the sheet)
      setTimeout(() => {
        const { Alert } = require("react-native");
        Alert.alert("Export to Rain SDK", "Market config packaged. Find integration docs in the API tab.");
      }, 300);
    } else if (action.action === "publish_rain") {
      setTimeout(() => {
        const { Alert } = require("react-native");
        Alert.alert("Publish to Rain", "Navigate to Checker, analyze your market, then tap 'Publish to Rain' when it passes validation.");
      }, 300);
    } else if (action.action === "builder_mode" || action.action === "agent_mode") {
      router.push({ pathname: "/(tabs)/checker" as any });
    }
  };

  const pinnedWithBadge: CommandAction[] = PINNED.map(a => {
    if (a.id === "earn_lint") {
      return { ...a, badge: `${Math.round(balance / 100) / 10}k Lint`, badgeColor: "#4ade80" };
    }
    return a;
  });

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={handleClose} statusBarTranslucent>
      {/* Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: colors.background, borderColor: colors.border },
          { transform: [{ translateY: slideAnim }] },
        ]}
        pointerEvents="box-none"
      >
        {/* Handle */}
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: "#3f3f46" }]} />
        </View>

        {/* Header */}
        <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
          <View style={styles.sheetHeaderLeft}>
            <View style={[styles.cmdIcon, { backgroundColor: "#111113", borderColor: colors.border }]}>
              <Text style={styles.cmdIconText}>⌘</Text>
            </View>
            <View>
              <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Command</Text>
              <Text style={[styles.sheetSub, { color: colors.mutedForeground }]}>Rain Market OS</Text>
            </View>
          </View>
          <Pressable
            style={({ pressed }) => [styles.closeBtn, { backgroundColor: "#111113", borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
            onPress={handleClose}
          >
            <Feather name="x" size={15} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Status bar */}
          <View style={[styles.statusBar, { backgroundColor: "#0a0a0b", borderColor: colors.border }]}>
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: "#4ade80" }]} />
              <Text style={[styles.statusText, { color: colors.mutedForeground }]}>Rain connected</Text>
            </View>
            <View style={[styles.statusDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statusItem}>
              <Feather name="star" size={10} color="#fbbf24" />
              <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
                {balance.toLocaleString()} Lint
              </Text>
            </View>
            <View style={[styles.statusDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statusItem}>
              <Feather name="zap" size={10} color={colors.mutedForeground} />
              <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
                {streak.current}d streak
              </Text>
            </View>
          </View>

          {/* Recent actions */}
          {recentActions.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>RECENT</Text>
              <View style={[styles.actionGroup, { backgroundColor: "#0d0d0f", borderColor: colors.border }]}>
                {recentActions.map((r, i) => {
                  const action = allActions.find(a => a.id === r.id) || {
                    id: r.id, icon: r.icon, label: r.label, desc: "", shortcut: undefined, navigate: undefined, action: undefined,
                  };
                  return (
                    <Pressable
                      key={r.id}
                      style={({ pressed }) => [
                        styles.recentRow,
                        i < recentActions.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                        pressed && { backgroundColor: colors.secondary },
                      ]}
                      onPress={() => handleAction(action)}
                    >
                      <View style={[styles.recentIcon, { backgroundColor: "#111113", borderColor: colors.border }]}>
                        <Feather name={r.icon as any} size={12} color={colors.mutedForeground} />
                      </View>
                      <Text style={[styles.recentLabel, { color: colors.foreground }]} numberOfLines={1}>
                        {r.label}
                      </Text>
                      <Text style={[styles.recentTime, { color: colors.mutedForeground }]}>
                        {formatTime(r.time)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Pinned */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PINNED</Text>
            <View style={[styles.actionGroup, { backgroundColor: "#0d0d0f", borderColor: colors.border }]}>
              {pinnedWithBadge.map((a, i) => (
                <ActionRow
                  key={a.id}
                  action={a}
                  onPress={handleAction}
                  isLast={i === pinnedWithBadge.length - 1}
                />
              ))}
            </View>
          </View>

          {/* Quick actions */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>QUICK ACTIONS</Text>
            <View style={[styles.actionGroup, { backgroundColor: "#0d0d0f", borderColor: colors.border }]}>
              {QUICK.map((a, i) => (
                <ActionRow
                  key={a.id}
                  action={a}
                  onPress={handleAction}
                  isLast={i === QUICK.length - 1}
                />
              ))}
            </View>
          </View>

          {/* Footer hint */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
              MarketLint · Rain Market OS · v1.0
            </Text>
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: SCREEN_HEIGHT * 0.88,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 20,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  sheetHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cmdIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cmdIconText: {
    fontSize: 18,
    color: "#fafafa",
    fontFamily: Platform.OS === "ios" ? "System" : undefined,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.4,
  },
  sheetSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetScroll: {
    flex: 1,
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 20,
  },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 0,
  },
  statusItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  statusDivider: {
    width: 1,
    height: 14,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    paddingLeft: 2,
  },
  actionGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  actionBody: {
    flex: 1,
    gap: 2,
  },
  actionLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.2,
  },
  actionDesc: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  shortcut: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  shortcutText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  recentIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  recentLabel: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  recentTime: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  footer: {
    alignItems: "center",
    paddingTop: 4,
  },
  footerText: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.3,
  },
});
