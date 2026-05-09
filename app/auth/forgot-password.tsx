import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { resetPassword } = useAuth();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 60 : insets.top;

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [focused, setFocused] = useState(false);

  const handleReset = async () => {
    setError("");
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setLoading(true);
    const result = await resetPassword(email);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      setSent(true);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <Pressable style={styles.backBtn} onPress={() => router.back()}>
        <Feather name="arrow-left" size={20} color="#a1a1aa" />
      </Pressable>

      <View style={styles.main}>
        {sent ? (
          <View style={styles.successState}>
            <View style={styles.successIcon}>
              <Feather name="check" size={24} color="#4ade80" />
            </View>
            <Text style={styles.successTitle}>Check your inbox</Text>
            <Text style={styles.successSub}>
              If an account exists for{" "}
              <Text style={{ color: "#fafafa" }}>{email}</Text>, a reset link has been sent.
            </Text>
            <Pressable
              style={styles.backToSignIn}
              onPress={() => router.push("/auth/sign-in")}
            >
              <Text style={styles.backToSignInText}>Back to Sign In</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.logoMark}>
                <Feather name="lock" size={16} color="#09090b" />
              </View>
              <Text style={styles.title}>Reset password</Text>
              <Text style={styles.subtitle}>
                Enter your email and we'll send you a reset link.
              </Text>
            </View>

            <View style={styles.form}>
              {error ? (
                <View style={styles.errorBanner}>
                  <Feather name="alert-circle" size={13} color="#f87171" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>EMAIL</Text>
                <View style={[styles.inputWrap, focused && styles.inputFocused]}>
                  <Feather name="mail" size={15} color="#52525b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="you@example.com"
                    placeholderTextColor="#3f3f46"
                    value={email}
                    onChangeText={t => { setEmail(t); setError(""); }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                  />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
                onPress={handleReset}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#09090b" size="small" />
                ) : (
                  <Text style={styles.submitBtnText}>Send Reset Link</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#09090b",
    paddingHorizontal: 28,
  },
  backBtn: {
    alignSelf: "flex-start",
    padding: 4,
    marginBottom: 32,
  },
  main: {
    flex: 1,
    gap: 32,
  },
  header: {
    gap: 10,
  },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: "#fafafa",
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#71717a",
    lineHeight: 22,
  },
  form: {
    gap: 16,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1c0000",
    borderWidth: 1,
    borderColor: "#7f1d1d",
    padding: 12,
    borderRadius: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#f87171",
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    color: "#52525b",
    letterSpacing: 1,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111113",
    borderWidth: 1,
    borderColor: "#27272a",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
  },
  inputFocused: {
    borderColor: "#fafafa",
  },
  inputIcon: {},
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#fafafa",
  },
  submitBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fafafa",
    paddingVertical: 16,
    borderRadius: 14,
    height: 56,
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#09090b",
  },
  successState: {
    alignItems: "center",
    gap: 16,
    paddingTop: 20,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "#052e16",
    borderWidth: 1,
    borderColor: "#14532d",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#fafafa",
    letterSpacing: -0.8,
  },
  successSub: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#71717a",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  backToSignIn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  backToSignInText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#a1a1aa",
  },
});
