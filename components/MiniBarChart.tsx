import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";

interface BarItem {
  label: string;
  value: number;
  color: string;
}

interface MiniBarChartProps {
  data: BarItem[];
  maxValue?: number;
}

export function MiniBarChart({ data, maxValue }: MiniBarChartProps) {
  const colors = useColors();
  const max = maxValue || Math.max(...data.map(d => d.value));

  return (
    <View style={styles.container}>
      {data.map((item, i) => (
        <View key={i} style={styles.row}>
          <Text style={[styles.label, { color: colors.mutedForeground }]} numberOfLines={1}>
            {item.label}
          </Text>
          <View style={styles.barContainer}>
            <View
              style={[
                styles.bar,
                {
                  width: `${(item.value / max) * 100}%`,
                  backgroundColor: item.color,
                },
              ]}
            />
          </View>
          <Text style={[styles.value, { color: colors.foreground }]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  label: {
    width: 110,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  barContainer: {
    flex: 1,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 4,
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    borderRadius: 4,
  },
  value: {
    width: 30,
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textAlign: "right",
  },
});
