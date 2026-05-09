import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Redirect, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { WalletProvider } from "@/contexts/WalletContext";
import { EarnLintProvider } from "@/contexts/EarnLintContext";
import { CommandSheetProvider } from "@/contexts/CommandSheetContext";
import { CommandSheet } from "@/components/CommandSheet";
import { seedDemoDataIfNeeded } from "@/utils/seedData";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function AuthGate() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();

  if (isLoading) return null;

  const inAuthGroup = segments[0] === "auth";
  const inTabsGroup = segments[0] === "(tabs)";

  if (!user && !inAuthGroup) {
    return <Redirect href="/auth/welcome" />;
  }
  if (user && inAuthGroup) {
    return <Redirect href="/(tabs)" />;
  }

  return null;
}

function RootLayoutNav() {
  return (
    <>
      <AuthGate />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: "#09090b" },
          headerStyle: { backgroundColor: "#09090b" },
          headerTintColor: "#fafafa",
          headerTitleStyle: { fontFamily: "Inter_600SemiBold", color: "#fafafa" },
          headerShadowVisible: false,
          animation: "fade",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth/welcome" options={{ headerShown: false, animation: "fade" }} />
        <Stack.Screen name="auth/sign-in" options={{ headerShown: false, animation: "slide_from_right" }} />
        <Stack.Screen name="auth/create-account" options={{ headerShown: false, animation: "slide_from_right" }} />
        <Stack.Screen name="auth/forgot-password" options={{ headerShown: false, animation: "slide_from_right" }} />
        <Stack.Screen name="draft/[id]" options={{ headerShown: false, animation: "slide_from_right" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      seedDemoDataIfNeeded();
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={styles.gestureRoot}>
            <View style={styles.webStage}>
              <View style={styles.phoneFrame}>
                <KeyboardProvider>
                  <AuthProvider>
                    <WalletProvider>
                      <EarnLintProvider>
                        <CommandSheetProvider>
                          <RootLayoutNav />
                          <CommandSheet />
                        </CommandSheetProvider>
                      </EarnLintProvider>
                    </WalletProvider>
                  </AuthProvider>
                </KeyboardProvider>
              </View>
            </View>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
    backgroundColor: "#050506",
  },
  webStage: {
    flex: 1,
    backgroundColor: "#050506",
    alignItems: Platform.OS === "web" ? "center" : "stretch",
    justifyContent: Platform.OS === "web" ? "center" : "flex-start",
    paddingVertical: Platform.OS === "web" ? 18 : 0,
    paddingHorizontal: Platform.OS === "web" ? 12 : 0,
  },
  phoneFrame: {
    flex: 1,
    width: "100%",
    maxWidth: Platform.OS === "web" ? 430 : undefined,
    maxHeight: Platform.OS === "web" ? 932 : undefined,
    backgroundColor: "#09090b",
    overflow: "hidden",
    borderRadius: Platform.OS === "web" ? 34 : 0,
    borderWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: "rgba(255,255,255,0.10)",
    shadowColor: "#000",
    shadowOpacity: Platform.OS === "web" ? 0.55 : 0,
    shadowRadius: Platform.OS === "web" ? 40 : 0,
    shadowOffset: { width: 0, height: 24 },
  },
});
