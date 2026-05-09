import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

interface TrendPoint {
  date: string;
  score: number;
}

interface SparklineChartProps {
  data: TrendPoint[];
  height?: number;
  color?: string;
}

export function SparklineChart({ data, height = 60, color = "#4f8ef7" }: SparklineChartProps) {
  const colors = useColors();
  const width = 280;

  if (data.length === 0) return null;

  const minVal = Math.min(...data.map(d => d.score)) - 5;
  const maxVal = Math.max(...data.map(d => d.score)) + 5;
  const range = maxVal - minVal;

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((d.score - minVal) / range) * height;
    return `${x},${y}`;
  }).join(" ");

  return (
    <View style={styles.container}>
      <Svg width={width} height={height}>
        <Polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <View style={styles.labels}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>{data[0].date}</Text>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>{data[data.length - 1].date}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
});
