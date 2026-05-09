import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { StructuredBreakdown } from "@/utils/analysisEngine";

interface Props {
  breakdown: StructuredBreakdown;
}

const FIELDS: { key: keyof StructuredBreakdown; label: string; icon: string }[] = [
  { key: "subject", label: "Subject", icon: "◆" },
  { key: "metric", label: "Metric", icon: "◆" },
  { key: "threshold", label: "Threshold", icon: "◆" },
  { key: "source", label: "Source", icon: "◆" },
  { key: "deadline", label: "Deadline", icon: "◆" },
  { key: "marketType", label: "Type", icon: "◆" },
];

export function StructuredBreakdownCard({ breakdown }: Props) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>STRUCTURED PARSE</Text>
      <View style={styles.grid}>
        {FIELDS.map(({ key, label }) => {
          const value = breakdown[key];
          const filled = !!value;
          return (
            <View key={key} style={[styles.field, { borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
              <Text style={[
                styles.value,
                { color: filled ? colors.foreground : colors.mutedForeground + "60" },
              ]}>
                {value || "—"}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  cardTitle: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  grid: {
    gap: 2,
  },
  field: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  value: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    maxWidth: "60%",
    textAlign: "right",
  },
});
