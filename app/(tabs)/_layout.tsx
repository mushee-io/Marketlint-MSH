import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { SymbolView } from "expo-symbols";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useCommandSheet } from "@/contexts/CommandSheetContext";

function NativeTabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "house", selected: "house.fill" }} />
        <Label>Home</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="checker">
        <Icon sf={{ default: "checkmark.shield", selected: "checkmark.shield.fill" }} />
        <Label>Checker</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="drafts">
        <Icon sf={{ default: "bookmark", selected: "bookmark.fill" }} />
        <Label>Drafts</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="earn">
        <Icon sf={{ default: "star", selected: "star.fill" }} />
        <Label>Earn</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="api">
        <Icon sf={{ default: "terminal", selected: "terminal.fill" }} />
        <Label>API</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function CommandTrigger() {
  const { openCommandSheet } = useCommandSheet();
  return (
    <Pressable
      onPress={openCommandSheet}
      style={({ pressed }) => [cmdStyles.btn, { opacity: pressed ? 0.6 : 1 }]}
      hitSlop={8}
    >
      <View style={cmdStyles.inner}>
        <Text style={cmdStyles.symbol}>⌘</Text>
      </View>
    </Pressable>
  );
}

const cmdStyles = StyleSheet.create({
  btn: { marginRight: 14 },
  inner: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#111113",
    borderWidth: 1,
    borderColor: "#27272a",
    alignItems: "center",
    justifyContent: "center",
  },
  symbol: {
    fontSize: 15,
    color: "#a1a1aa",
    fontFamily: Platform.OS === "ios" ? "System" : undefined,
  },
});

function ClassicTabLayout() {
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#fafafa",
        tabBarInactiveTintColor: "#52525b",
        headerShown: true,
        headerStyle: { backgroundColor: "#09090b" },
        headerTintColor: "#fafafa",
        headerTitleStyle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
        headerShadowVisible: false,
        headerRight: () => <CommandTrigger />,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: isIOS ? "transparent" : "#09090b",
          borderTopWidth: 1,
          borderTopColor: "#1c1c1f",
          elevation: 0,
          ...(isWeb ? { height: 84 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
          ) : isWeb ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "#09090b" }]} />
          ) : null,
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 10,
          letterSpacing: 0.2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarLabel: "Home",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="house" tintColor={color} size={22} />
            ) : (
              <Feather name="home" size={20} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="checker"
        options={{
          title: "Checker",
          tabBarLabel: "Checker",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="checkmark.shield" tintColor={color} size={22} />
            ) : (
              <Feather name="activity" size={20} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="drafts"
        options={{
          title: "Drafts",
          tabBarLabel: "Drafts",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="bookmark" tintColor={color} size={22} />
            ) : (
              <Feather name="bookmark" size={20} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="earn"
        options={{
          title: "Earn Lint",
          tabBarLabel: "Earn",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="star" tintColor={color} size={22} />
            ) : (
              <Feather name="star" size={20} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="api"
        options={{
          title: "API",
          tabBarLabel: "API",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="terminal" tintColor={color} size={22} />
            ) : (
              <Feather name="code" size={20} color={color} />
            ),
        }}
      />
      <Tabs.Screen name="insights" options={{ href: null }} />
    </Tabs>
  );
}

export default function TabLayout() {
  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}
