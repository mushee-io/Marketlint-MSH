import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import type { SimilarMarket } from "@/utils/analysisEngine";

interface SimilarMarketCardProps {
  market: SimilarMarket;
}

function getSimColor(similarity: number): string {
  if (similarity >= 70) return "#f87171";
  if (similarity >= 40) return "#fbbf24";
  return "#71717a";
}

export function SimilarMarketCard({ market }: SimilarMarketCardProps) {
  const colors = useColors();
  const simColor = getSimColor(market.similarity);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={[styles.catTag, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.catText, { color: colors.mutedForeground }]}>
            {market.category.toUpperCase()}
          </Text>
        </View>
        <View style={[styles.simBadge, { borderColor: simColor + "50", backgroundColor: simColor + "0e" }]}>
          <Text style={[styles.simValue, { color: simColor }]}>{market.similarity}%</Text>
          <Text style={[styles.simLabel, { color: colors.mutedForeground }]}> similar</Text>
        </View>
      </View>
      <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
        {market.title}
      </Text>
      <View style={styles.barWrap}>
        <View style={[styles.bar, { width: `${market.similarity}%` as any, backgroundColor: simColor }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
    gap: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  catText: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  simBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 100,
    borderWidth: 1,
  },
  simValue: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  simLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  title: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    lineHeight: 18,
  },
  barWrap: {
    height: 3,
    backgroundColor: "#1c1c1f",
    borderRadius: 2,
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    borderRadius: 2,
    opacity: 0.7,
  },
});
