import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 60 : insets.top;
  const botPad = isWeb ? 40 : insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: botPad + 20 }]}>
      {/* Background grid lines */}
      <View style={styles.gridOverlay} pointerEvents="none">
        {Array.from({ length: 8 }).map((_, i) => (
          <View key={i} style={[styles.gridLine, { top: `${i * 14}%` as any }]} />
        ))}
      </View>

      {/* Top branding */}
      <View style={styles.top}>
        <View style={styles.logoRow}>
          <Image
            source={require("@/assets/images/mushee-logo.jpeg")}
            style={styles.logoMark}
          />
          <Text style={styles.appName}>MarketLint</Text>
        </View>
        <View style={styles.versionBadge}>
          <Text style={styles.versionText}>v1.0 · BETA</Text>
        </View>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.taglineBlock}>
          <Text style={styles.tagline}>Lint your markets{"\n"}before they{"\n"}go live.</Text>
        </View>

        <View style={styles.valueRow}>
          {["Clearer", "Safer", "Liquid"].map((v, i) => (
            <View key={i} style={styles.valuePill}>
              <View style={styles.valueDot} />
              <Text style={styles.valuePillText}>{v}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sub}>
          Pre-launch intelligence for prediction markets on Rain. Built for builders and AI agents.
        </Text>
      </View>

      {/* Feature strips */}
      <View style={styles.features}>
        {[
          { icon: "activity", label: "Ambiguity detection" },
          { icon: "copy", label: "Duplicate check" },
          { icon: "edit-3", label: "AI rewrites" },
          { icon: "bar-chart-2", label: "Quality scoring" },
        ].map((f, i) => (
          <View key={i} style={styles.featureChip}>
            <Feather name={f.icon as any} size={11} color="#71717a" />
            <Text style={styles.featureText}>{f.label}</Text>
          </View>
        ))}
      </View>

      {/* CTA buttons */}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, { opacity: pressed ? 0.85 : 1 }]}
          onPress={() => router.push("/auth/sign-in")}
        >
          <Text style={styles.primaryBtnText}>Sign In</Text>
          <Feather name="arrow-right" size={16} color="#09090b" />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.7 : 1 }]}
          onPress={() => router.push("/auth/create-account")}
        >
          <Text style={styles.secondaryBtnText}>Create Account</Text>
        </Pressable>

        <Text style={styles.demoHint}>
          Mushee Foundation
        </Text>
      </View>

      {/* Footer */}
      <Text style={styles.footer}>
        For Rain prediction market builders and AI agents
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#09090b",
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  gridLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "#fafafa08",
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  logoMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    overflow: "hidden",
  },
  appName: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: "#fafafa",
    letterSpacing: -0.4,
  },
  versionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  versionText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: "#71717a",
    letterSpacing: 0.5,
  },
  hero: {
    gap: 20,
    paddingTop: 20,
  },
  taglineBlock: {},
  tagline: {
    fontSize: 46,
    fontFamily: "Inter_700Bold",
    color: "#fafafa",
    lineHeight: 50,
    letterSpacing: -2,
  },
  valueRow: {
    flexDirection: "row",
    gap: 8,
  },
  valuePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  valueDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#fafafa",
  },
  valuePillText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#a1a1aa",
  },
  sub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#71717a",
    lineHeight: 21,
  },
  features: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  featureChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#1c1c1f",
  },
  featureText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#71717a",
  },
  actions: {
    gap: 10,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#fafafa",
    paddingVertical: 16,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#09090b",
    letterSpacing: -0.3,
  },
  secondaryBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  secondaryBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#a1a1aa",
  },
  demoHint: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3f3f46",
    marginTop: 4,
  },
  footer: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3f3f46",
    paddingBottom: 8,
  },
});
