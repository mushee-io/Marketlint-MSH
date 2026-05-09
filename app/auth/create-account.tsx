import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";

export default function CreateAccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 60 : insets.top;
  const botPad = isWeb ? 40 : insets.bottom;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState<string | null>(null);

  const passwordStrength = (): { label: string; color: string; width: string } => {
    const len = password.length;
    if (len === 0) return { label: "", color: "#27272a", width: "0%" };
    if (len < 6) return { label: "Weak", color: "#f87171", width: "25%" };
    if (len < 10) return { label: "Fair", color: "#fbbf24", width: "55%" };
    if (len < 14) return { label: "Good", color: "#4ade80", width: "80%" };
    return { label: "Strong", color: "#4ade80", width: "100%" };
  };

  const strength = passwordStrength();

  const handleCreate = async () => {
    setError("");
    if (!name.trim() || !email.trim() || !password || !confirm) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    const result = await signUp(name, email, password);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    }
  };

  const field = (
    key: string,
    label: string,
    placeholder: string,
    value: string,
    onChange: (v: string) => void,
    extra?: {
      secure?: boolean;
      showToggle?: boolean;
      onToggle?: () => void;
      keyboardType?: any;
    }
  ) => (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputWrap, focused === key && styles.inputFocused]}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#3f3f46"
          value={value}
          onChangeText={v => { onChange(v); setError(""); }}
          secureTextEntry={extra?.secure && !extra?.showToggle}
          keyboardType={extra?.keyboardType || "default"}
          autoCapitalize={key === "email" ? "none" : key === "name" ? "words" : "none"}
          autoCorrect={false}
          onFocus={() => setFocused(key)}
          onBlur={() => setFocused(null)}
        />
        {extra?.onToggle && (
          <Pressable onPress={extra.onToggle} style={styles.eyeBtn}>
            <Feather name={extra.showToggle ? "eye-off" : "eye"} size={15} color="#52525b" />
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.container, { paddingTop: topPad, paddingBottom: botPad + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color="#a1a1aa" />
        </Pressable>

        <View style={styles.header}>
          <View style={styles.logoMark}>
            <Feather name="check" size={13} color="#09090b" />
          </View>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join MarketLint — lint before you launch.</Text>
        </View>

        <View style={styles.form}>
          {error ? (
            <View style={styles.errorBanner}>
              <Feather name="alert-circle" size={13} color="#f87171" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {field("name", "FULL NAME", "Alex Chen", name, setName)}
          {field("email", "EMAIL", "you@example.com", email, setEmail, { keyboardType: "email-address" })}
          {field("password", "PASSWORD", "Min. 8 characters", password, setPassword, {
            secure: true,
            showToggle: showPassword,
            onToggle: () => setShowPassword(v => !v),
          })}

          {password.length > 0 && (
            <View style={styles.strengthRow}>
              <View style={styles.strengthBar}>
                <View style={[styles.strengthFill, { width: strength.width as any, backgroundColor: strength.color }]} />
              </View>
              {strength.label ? (
                <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
              ) : null}
            </View>
          )}

          {field("confirm", "CONFIRM PASSWORD", "Repeat your password", confirm, setConfirm, { secure: true })}

          <Pressable
            style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
            onPress={handleCreate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#09090b" size="small" />
            ) : (
              <>
                <Text style={styles.submitBtnText}>Create Account</Text>
                <Feather name="arrow-right" size={16} color="#09090b" />
              </>
            )}
          </Pressable>

          <Text style={styles.termsText}>
            By creating an account you agree to our Terms of Service and Privacy Policy.
          </Text>
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <Pressable onPress={() => router.push("/auth/sign-in")}>
            <Text style={styles.footerLink}>Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#09090b" },
  scroll: { flex: 1, backgroundColor: "#09090b" },
  container: {
    paddingHorizontal: 28,
    gap: 28,
  },
  backBtn: {
    alignSelf: "flex-start",
    padding: 4,
    marginBottom: -8,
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
  },
  form: {
    gap: 14,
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
  },
  inputFocused: {
    borderColor: "#fafafa",
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#fafafa",
  },
  eyeBtn: {
    padding: 4,
    marginLeft: 8,
  },
  strengthRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: -4,
  },
  strengthBar: {
    flex: 1,
    height: 3,
    backgroundColor: "#1c1c1f",
    borderRadius: 2,
    overflow: "hidden",
  },
  strengthFill: {
    height: "100%",
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    width: 44,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#fafafa",
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 4,
    height: 56,
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#09090b",
    letterSpacing: -0.3,
  },
  termsText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3f3f46",
    textAlign: "center",
    lineHeight: 16,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  footerText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#71717a",
  },
  footerLink: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fafafa",
  },
});
