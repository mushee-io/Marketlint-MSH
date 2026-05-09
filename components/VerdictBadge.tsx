import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

interface VerdictBadgeProps {
  verdict: "green" | "yellow" | "red";
  size?: "sm" | "md" | "lg";
}

const VERDICT_CONFIG = {
  green: {
    label: "Publish Ready",
    color: "#4ade80",
    bg: "#052e16",
    border: "#14532d",
    icon: "check-circle" as const,
  },
  yellow: {
    label: "Needs Work",
    color: "#fbbf24",
    bg: "#1c1400",
    border: "#78350f",
    icon: "alert-circle" as const,
  },
  red: {
    label: "Unsafe Draft",
    color: "#f87171",
    bg: "#1c0000",
    border: "#7f1d1d",
    icon: "x-circle" as const,
  },
};

export function VerdictBadge({ verdict, size = "md" }: VerdictBadgeProps) {
  const config = VERDICT_CONFIG[verdict];
  const isLg = size === "lg";
  const isSm = size === "sm";

  return (
    <View style={[
      styles.badge,
      { backgroundColor: config.bg, borderColor: config.border },
      isLg && styles.badgeLg,
      isSm && styles.badgeSm,
    ]}>
      <Feather
        name={config.icon}
        size={isSm ? 11 : isLg ? 16 : 13}
        color={config.color}
      />
      <Text style={[
        styles.label,
        { color: config.color },
        isLg && styles.labelLg,
        isSm && styles.labelSm,
      ]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
    borderWidth: 1,
  },
  badgeLg: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  badgeSm: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.1,
  },
  labelLg: {
    fontSize: 14,
  },
  labelSm: {
    fontSize: 10,
  },
});
