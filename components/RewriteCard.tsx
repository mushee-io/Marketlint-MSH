import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface RewriteCardProps {
  rewrite: string;
  onUseRewrite?: (text: string) => void;
}

export function RewriteCard({ rewrite, onUseRewrite }: RewriteCardProps) {
  const colors = useColors();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(rewrite);
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={[styles.card, { backgroundColor: "#0d1f0d", borderColor: "#14532d" }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Feather name="zap" size={12} color="#4ade80" />
          <Text style={styles.label}>AI REWRITE SUGGESTION</Text>
        </View>
        <View style={styles.actions}>
          {onUseRewrite && (
            <Pressable
              style={[styles.actionBtn, { backgroundColor: "#4ade8018" }]}
              onPress={() => onUseRewrite(rewrite)}
            >
              <Text style={styles.useText}>Use this</Text>
            </Pressable>
          )}
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.secondary }]}
            onPress={handleCopy}
          >
            <Feather
              name={copied ? "check" : "copy"}
              size={13}
              color={copied ? "#4ade80" : "#71717a"}
            />
          </Pressable>
        </View>
      </View>
      <Text style={styles.rewrite}>{rewrite}</Text>
      {copied && (
        <Text style={styles.copiedHint}>Copied to clipboard</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  label: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    color: "#4ade80",
    letterSpacing: 1,
  },
  actions: {
    flexDirection: "row",
    gap: 6,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  useText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#4ade80",
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  rewrite: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#bbf7d0",
    lineHeight: 21,
  },
  copiedHint: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#4ade80",
  },
});
