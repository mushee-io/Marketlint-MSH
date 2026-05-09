import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import type { Issue } from "@/utils/analysisEngine";

interface IssueCardProps {
  issue: Issue;
}

const SEVERITY_COLORS = {
  high: "#f87171",
  medium: "#fbbf24",
  low: "#a1a1aa",
};

const SEVERITY_BG = {
  high: "#1c0000",
  medium: "#1c1400",
  low: "#1c1c1f",
};

const SEVERITY_BORDER = {
  high: "#7f1d1d",
  medium: "#78350f",
  low: "#27272a",
};

const TYPE_ICONS: Record<Issue["type"], string> = {
  ambiguity: "eye-off",
  duplicate: "copy",
  contradiction: "alert-triangle",
  clarity: "crosshair",
  source: "link",
  deadline: "clock",
};

export function IssueCard({ issue }: IssueCardProps) {
  const colors = useColors();
  const severityColor = SEVERITY_COLORS[issue.severity];
  const bg = SEVERITY_BG[issue.severity];
  const border = SEVERITY_BORDER[issue.severity];

  return (
    <View style={[styles.card, { backgroundColor: bg, borderColor: border }]}>
      <View style={[styles.iconWrap, { backgroundColor: severityColor + "18" }]}>
        <Feather name={TYPE_ICONS[issue.type] as any} size={14} color={severityColor} />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.foreground }]}>{issue.title}</Text>
          <View style={[styles.severityBadge, { backgroundColor: severityColor + "15" }]}>
            <Text style={[styles.severity, { color: severityColor }]}>
              {issue.severity.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={[styles.description, { color: colors.mutedForeground }]}>
          {issue.description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  severityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  severity: {
    fontSize: 8,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
});
