import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useWallet, truncateAddress } from "@/contexts/WalletContext";
import { WalletSheet } from "@/components/WalletSheet";
import { BrowseMarketsModal, type MarketData } from "@/components/BrowseMarketsModal";
import { MarketDetailModal } from "@/components/MarketDetailModal";

// ─── types ────────────────────────────────────────────────────────────────────

type FlowStep = 1 | 2 | 3 | 4;
type ValidationState = "idle" | "validating" | "done";
type PublishState = "idle" | "publishing" | "published";

interface ValidationResult {
  score: number;
  verdict: "green" | "yellow" | "red";
  publishReady: boolean;
  issues: { type: string; severity: "high" | "medium" | "low"; title: string; desc: string }[];
  rewrite?: string;
}

interface MarketForm {
  question: string;
  description: string;
  category: string;
  outcomeType: string;
  deadline: string;
  visibility: "public" | "private";
  liquidity: string;
}

// ─── constants ────────────────────────────────────────────────────────────────

const CHAINS = [
  { id: "arbitrum", label: "Arbitrum", icon: "⬡", active: true },
  { id: "ethereum", label: "Ethereum", icon: "◈", active: false },
  { id: "avalanche", label: "Avalanche", icon: "▲", active: false },
  { id: "bnb", label: "BNB Chain", icon: "◉", active: false },
];

const CATEGORIES = ["Crypto", "Finance", "Politics", "Sports", "Tech", "Science", "Other"];

const OUTCOME_TYPES = [
  { id: "yesno", label: "Yes / No", desc: "Binary outcome" },
  { id: "price", label: "Price Threshold", desc: "Asset crosses a price level" },
  { id: "multi", label: "Multi-outcome", desc: "Multiple competing options" },
  { id: "event", label: "Event Outcome", desc: "Specific event result" },
];

const RESOLUTION_SOURCES = [
  { id: "creator", icon: "user", label: "Creator-resolved", desc: "You manually resolve after the deadline" },
  { id: "ai", icon: "cpu", label: "AI-assisted", desc: "MarketLint AI verifies against trusted data sources" },
  { id: "trusted", icon: "shield", label: "Trusted Source Template", desc: "Use a pre-vetted oracle template" },
  { id: "exchange", icon: "bar-chart-2", label: "Exchange / Official Feed", desc: "Price feed from Binance, CoinGecko, etc." },
  { id: "custom", icon: "link", label: "Custom Source URL", desc: "Supply your own resolution endpoint" },
];

const VAGUE_TERMS = ["soon", "pump", "moon", "maybe", "good", "bad", "big", "huge", "massive", "when", "eventually", "probably", "might"];

// ─── validation engine ────────────────────────────────────────────────────────

function runValidation(form: MarketForm, resolutionSource: string): ValidationResult {
  const q = form.question.trim().toLowerCase();
  const issues: ValidationResult["issues"] = [];

  const vagueFound = VAGUE_TERMS.filter(t => q.includes(t));
  if (vagueFound.length > 0) {
    issues.push({ type: "ambiguity", severity: "high", title: "Ambiguous language", desc: `Vague terms: ${vagueFound.slice(0, 3).join(", ")}` });
  }
  if (form.question.trim().length < 30) {
    issues.push({ type: "clarity", severity: "medium", title: "Question too brief", desc: "Add more specificity for clean resolution" });
  }
  if (!form.question.includes("?")) {
    issues.push({ type: "format", severity: "low", title: "Missing question mark", desc: "Market questions should end with ?" });
  }
  if (!resolutionSource) {
    issues.push({ type: "source", severity: "high", title: "No resolution source", desc: "Choose how this market resolves" });
  }
  if (!form.deadline) {
    issues.push({ type: "deadline", severity: "high", title: "No resolution deadline", desc: "Set a clear expiration date" });
  }

  const highCount = issues.filter(i => i.severity === "high").length;
  const medCount = issues.filter(i => i.severity === "medium").length;
  const score = Math.max(10, 90 - highCount * 22 - medCount * 10);
  const verdict: ValidationResult["verdict"] = score >= 70 ? "green" : score >= 50 ? "yellow" : "red";
  const publishReady = score >= 65;

  let rewrite: string | undefined;
  if (score < 65 && form.question.trim().length > 5) {
    const subject = form.question.replace(/\?/g, "").split(" ").slice(0, 5).join(" ");
    rewrite = `Will ${subject} resolve by a verifiable outcome on ${resolutionSource === "exchange" ? "Binance / CoinGecko price feed" : "the selected source"} by 23:59 UTC on the deadline date?`;
  }

  return { score, verdict, publishReady, issues, rewrite };
}

// ─── sub-components ───────────────────────────────────────────────────────────

function FlowTracker({ step }: { step: FlowStep }) {
  const STEPS = ["Draft", "Resolver", "Validate", "Publish"];
  return (
    <View style={ft.row}>
      {STEPS.map((label, i) => {
        const s = (i + 1) as FlowStep;
        const done = step > s;
        const active = step === s;
        return (
          <React.Fragment key={label}>
            <View style={ft.stepWrap}>
              <View style={[ft.dot, done && ft.dotDone, active && ft.dotActive]}>
                {done ? (
                  <Feather name="check" size={9} color="#09090b" />
                ) : (
                  <Text style={[ft.dotNum, active && ft.dotNumActive]}>{s}</Text>
                )}
              </View>
              <Text style={[ft.label, active && ft.labelActive]}>{label}</Text>
            </View>
            {i < STEPS.length - 1 && (
              <View style={[ft.line, done && ft.lineDone]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const ft = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
  stepWrap: { alignItems: "center", gap: 5 },
  dot: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: "#1c1c1f", borderWidth: 1, borderColor: "#3f3f46",
    alignItems: "center", justifyContent: "center",
  },
  dotActive: { backgroundColor: "#fafafa", borderColor: "#fafafa" },
  dotDone: { backgroundColor: "#fafafa", borderColor: "#fafafa" },
  dotNum: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#52525b" },
  dotNumActive: { color: "#09090b" },
  label: { fontSize: 9, fontFamily: "Inter_500Medium", color: "#52525b", letterSpacing: 0.3 },
  labelActive: { color: "#fafafa" },
  line: { flex: 1, height: 1, backgroundColor: "#27272a", marginBottom: 14, marginHorizontal: 4 },
  lineDone: { backgroundColor: "#fafafa" },
});

function SectionHeader({ label, note }: { label: string; note?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Text style={{ fontSize: 9, fontFamily: "Inter_600SemiBold", color: "#52525b", letterSpacing: 1 }}>
        {label}
      </Text>
      {note && (
        <Text style={{ fontSize: 9, fontFamily: "Inter_400Regular", color: "#3f3f46" }}>{note}</Text>
      )}
    </View>
  );
}

function Chip({
  label, selected, disabled, onPress,
}: { label: string; selected: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[
        chipSt.base,
        selected && chipSt.selected,
        disabled && chipSt.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[chipSt.label, selected && chipSt.labelSelected, disabled && chipSt.labelDisabled]}>
        {label}
      </Text>
    </Pressable>
  );
}

const chipSt = StyleSheet.create({
  base: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10,
    backgroundColor: "#111113", borderWidth: 1, borderColor: "#27272a",
  },
  selected: { backgroundColor: "#fafafa", borderColor: "#fafafa" },
  disabled: { opacity: 0.35 },
  label: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#a1a1aa" },
  labelSelected: { color: "#09090b", fontFamily: "Inter_600SemiBold" },
  labelDisabled: { color: "#3f3f46" },
});

// ─── main component ───────────────────────────────────────────────────────────

export function ResolverLayer() {
  const colors = useColors();
  const { wallet } = useWallet();
  const [walletSheetOpen, setWalletSheetOpen] = useState(false);
  const [browseVisible, setBrowseVisible] = useState(false);
  const [detailMarket, setDetailMarket] = useState<MarketData | null>(null);
  const [step, setStep] = useState<FlowStep>(1);
  const [selectedChain] = useState("arbitrum");
  const [resolutionSource, setResolutionSource] = useState("");
  const [validationState, setValidationState] = useState<ValidationState>("idle");
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [publishState, setPublishState] = useState<PublishState>("idle");
  const [deployStep, setDeployStep] = useState(0);

  useEffect(() => {
    if (publishState === "publishing") {
      setDeployStep(0);
      const steps = [300, 600, 1000, 1400, 1700, 2100, 2500];
      const timers = steps.map((ms, i) => setTimeout(() => setDeployStep(i + 1), ms));
      return () => timers.forEach(clearTimeout);
    }
    if (publishState === "published") setDeployStep(7);
  }, [publishState]);

  const [form, setForm] = useState<MarketForm>({
    question: "",
    description: "",
    category: "",
    outcomeType: "yesno",
    deadline: "",
    visibility: "public",
    liquidity: "",
  });

  const handleHaptic = useCallback(async () => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const updateForm = (key: keyof MarketForm, val: string) => {
    setForm(prev => ({ ...prev, [key]: val }));
    if (validationState === "done") {
      setValidationState("idle");
      setValidationResult(null);
    }
  };

  const handleValidate = async () => {
    await handleHaptic();
    setValidationState("validating");
    setStep(3);
    await new Promise(r => setTimeout(r, 1800));
    const result = runValidation(form, resolutionSource);
    setValidationResult(result);
    setValidationState("done");
    if (result.publishReady) setStep(4);
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(
        result.publishReady
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      );
    }
  };

  const handlePublish = async () => {
    if (!wallet.connected) {
      setWalletSheetOpen(true);
      return;
    }
    await handleHaptic();
    setPublishState("publishing");
    await new Promise(r => setTimeout(r, 2500));
    setPublishState("published");
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const canValidate = form.question.trim().length > 5;
  const canPublish = wallet.connected && validationResult?.publishReady && publishState === "idle";

  const verdictColor = validationResult?.verdict === "green" ? "#4ade80" : validationResult?.verdict === "yellow" ? "#fbbf24" : "#f87171";

  return (
    <View style={rl.wrap}>
      {/* ── RL Header ──────────────────────────────────────────── */}
      <View style={[rl.header, { borderColor: colors.border }]}>
        <View style={rl.headerTop}>
          <View style={[rl.rlBadge, { backgroundColor: "#111113", borderColor: colors.border }]}>
            <View style={rl.rlDot} />
            <Text style={rl.rlBadgeText}>RL</Text>
          </View>
          <View style={[rl.arbBadge, { borderColor: colors.border }]}>
            <Text style={rl.arbText}>Arbitrum</Text>
          </View>
          <View style={[rl.liveBadge, { backgroundColor: "#052e1620", borderColor: "#14532d40" }]}>
            <View style={rl.liveDot} />
            <Text style={rl.liveText}>Live</Text>
          </View>
        </View>
        <Text style={[rl.title, { color: colors.foreground }]}>Resolver Layer</Text>

        {/* Ecosystem stats */}
        <View style={[rl.ecoStrip, { backgroundColor: "#111113", borderColor: colors.border }]}>
          {[
            { v: "$42.8M", l: "Total Vol" },
            { v: "842", l: "Deployments" },
            { v: "2,401", l: "Resolved" },
            { v: "98.2%", l: "Clean Rate" },
          ].map((s, i) => (
            <React.Fragment key={s.l}>
              <View style={rl.ecoCell}>
                <Text style={[rl.ecoVal, { color: colors.foreground }]}>{s.v}</Text>
                <Text style={[rl.ecoLab, { color: colors.mutedForeground }]}>{s.l}</Text>
              </View>
              {i < 3 && <View style={[rl.ecoDiv, { backgroundColor: colors.border }]} />}
            </React.Fragment>
          ))}
        </View>

        <View style={rl.flowWrap}>
          <FlowTracker step={step} />
        </View>
      </View>

      {/* ── Browse Markets CTA ──────────────────────────────────── */}
      <Pressable
        style={({ pressed }) => [rl.browseBtn, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
        onPress={() => setBrowseVisible(true)}
      >
        <View style={rl.browseBtnLeft}>
          <View style={rl.browseLiveDot} />
          <View>
            <Text style={[rl.browseBtnTitle, { color: colors.foreground }]}>Browse Live Markets</Text>
            <Text style={[rl.browseBtnSub, { color: colors.mutedForeground }]}>30 markets · $42.8M volume · Kalshi/Polymarket style</Text>
          </View>
        </View>
        <Feather name="arrow-right" size={16} color={colors.mutedForeground} />
      </Pressable>

      {/* ── Wallet Card ─────────────────────────────────────────── */}
      <View style={rl.section}>
        <SectionHeader label="WALLET" />
        <Pressable
          style={({ pressed }) => [rl.walletCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
          onPress={() => setWalletSheetOpen(true)}
        >
          <View style={[rl.walletIconWrap, { backgroundColor: "#1c1c1f" }]}>
            <Feather name="wallet" size={16} color={wallet.connected ? "#4ade80" : colors.mutedForeground} />
          </View>
          {wallet.connected ? (
            <View style={rl.walletInfo}>
              <View style={rl.walletConnectedRow}>
                <View style={rl.connectedDot} />
                <Text style={[rl.walletProvider, { color: colors.foreground }]}>{wallet.provider}</Text>
              </View>
              <Text style={[rl.walletAddress, { color: colors.mutedForeground }]}>
                {wallet.address ? truncateAddress(wallet.address) : ""}
              </Text>
            </View>
          ) : (
            <View style={rl.walletInfo}>
              <Text style={[rl.walletConnectLabel, { color: colors.foreground }]}>Connect Wallet</Text>
              <Text style={[rl.walletConnectSub, { color: colors.mutedForeground }]}>Required to publish</Text>
            </View>
          )}
          {wallet.connected ? (
            <View style={rl.walletRight}>
              <Text style={[rl.walletBalance, { color: colors.mutedForeground }]}>{wallet.balance}</Text>
              <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
            </View>
          ) : (
            <View style={[rl.connectBtn, { backgroundColor: "#fafafa" }]}>
              <Text style={rl.connectBtnText}>Connect</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* ── Chain Selector ──────────────────────────────────────── */}
      <View style={rl.section}>
        <SectionHeader label="NETWORK" note="· Arbitrum only for now" />
        <View style={[rl.chainGrid, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {CHAINS.map((chain, i) => (
            <View
              key={chain.id}
              style={[
                rl.chainRow,
                i < CHAINS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                chain.id === selectedChain && { backgroundColor: "#111113" },
                !chain.active && { opacity: 0.45 },
              ]}
            >
              <Text style={[rl.chainIcon, { color: chain.active ? colors.foreground : colors.mutedForeground }]}>
                {chain.icon}
              </Text>
              <Text style={[rl.chainName, { color: chain.active ? colors.foreground : colors.mutedForeground }]}>
                {chain.label}
              </Text>
              {chain.id === selectedChain ? (
                <View style={rl.activeChainBadge}>
                  <View style={rl.activeDot} />
                  <Text style={rl.activeChainText}>Live</Text>
                </View>
              ) : (
                <View style={[rl.comingSoonBadge, { borderColor: colors.border }]}>
                  <Text style={[rl.comingSoonText, { color: colors.mutedForeground }]}>Soon</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </View>

      {/* ── Market Form ─────────────────────────────────────────── */}
      <View style={rl.section}>
        <SectionHeader label="DRAFT MARKET" />
        <View style={[rl.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Question */}
          <View style={[rl.fieldWrap, { borderBottomColor: colors.border }]}>
            <Text style={[rl.fieldLabel, { color: colors.mutedForeground }]}>MARKET QUESTION</Text>
            <TextInput
              style={[rl.input, { color: colors.foreground }]}
              placeholder="Will Bitcoin close above $100,000 on Binance by 31 Dec 2025?"
              placeholderTextColor="#3f3f46"
              value={form.question}
              onChangeText={v => updateForm("question", v)}
              multiline
              onFocus={() => step === 1 && setStep(1)}
            />
          </View>

          {/* Description */}
          <View style={[rl.fieldWrap, { borderBottomColor: colors.border }]}>
            <Text style={[rl.fieldLabel, { color: colors.mutedForeground }]}>DESCRIPTION (optional)</Text>
            <TextInput
              style={[rl.input, { color: colors.foreground }]}
              placeholder="Additional context for resolvers..."
              placeholderTextColor="#3f3f46"
              value={form.description}
              onChangeText={v => updateForm("description", v)}
              multiline
            />
          </View>

          {/* Category */}
          <View style={[rl.fieldWrap, { borderBottomColor: colors.border }]}>
            <Text style={[rl.fieldLabel, { color: colors.mutedForeground }]}>CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {CATEGORIES.map(cat => (
                  <Chip
                    key={cat}
                    label={cat}
                    selected={form.category === cat}
                    onPress={() => { handleHaptic(); updateForm("category", cat); }}
                  />
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Outcome type */}
          <View style={[rl.fieldWrap, { borderBottomColor: colors.border }]}>
            <Text style={[rl.fieldLabel, { color: colors.mutedForeground }]}>OUTCOME TYPE</Text>
            <View style={{ gap: 6, marginTop: 8 }}>
              {OUTCOME_TYPES.map(ot => (
                <Pressable
                  key={ot.id}
                  style={[
                    rl.outcomeRow,
                    { borderColor: colors.border },
                    form.outcomeType === ot.id && rl.outcomeRowSelected,
                  ]}
                  onPress={() => { handleHaptic(); updateForm("outcomeType", ot.id); }}
                >
                  <View style={[rl.outcomeRadio, form.outcomeType === ot.id && rl.outcomeRadioSelected]}>
                    {form.outcomeType === ot.id && <View style={rl.outcomeRadioDot} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[rl.outcomeName, { color: colors.foreground }]}>{ot.label}</Text>
                    <Text style={[rl.outcomeDesc, { color: colors.mutedForeground }]}>{ot.desc}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Deadline */}
          <View style={[rl.fieldWrap, { borderBottomColor: colors.border }]}>
            <Text style={[rl.fieldLabel, { color: colors.mutedForeground }]}>RESOLUTION DEADLINE</Text>
            <TextInput
              style={[rl.input, { color: colors.foreground }]}
              placeholder="e.g. 31 Dec 2025"
              placeholderTextColor="#3f3f46"
              value={form.deadline}
              onChangeText={v => updateForm("deadline", v)}
            />
          </View>

          {/* Visibility */}
          <View style={rl.fieldWrap}>
            <Text style={[rl.fieldLabel, { color: colors.mutedForeground }]}>VISIBILITY</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <Chip label="Public" selected={form.visibility === "public"} onPress={() => { handleHaptic(); updateForm("visibility", "public"); }} />
              <Chip label="Private" selected={form.visibility === "private"} onPress={() => { handleHaptic(); updateForm("visibility", "private"); }} />
            </View>
          </View>
        </View>
      </View>

      {/* ── Resolution Source ────────────────────────────────────── */}
      <View style={rl.section}>
        <SectionHeader label="RESOLUTION SOURCE" note="· How does this market resolve?" />
        <View style={[rl.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {RESOLUTION_SOURCES.map((src, i) => (
            <Pressable
              key={src.id}
              style={[
                rl.sourceRow,
                i < RESOLUTION_SOURCES.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                resolutionSource === src.id && { backgroundColor: "#111113" },
              ]}
              onPress={() => {
                handleHaptic();
                setResolutionSource(src.id);
                if (step < 2) setStep(2);
                if (validationState === "done") { setValidationState("idle"); setValidationResult(null); }
              }}
            >
              <View style={[rl.sourceIcon, { backgroundColor: "#1c1c1f", borderColor: colors.border }]}>
                <Feather name={src.icon as any} size={13} color={resolutionSource === src.id ? colors.foreground : colors.mutedForeground} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[rl.sourceName, { color: colors.foreground }]}>{src.label}</Text>
                <Text style={[rl.sourceDesc, { color: colors.mutedForeground }]}>{src.desc}</Text>
              </View>
              {resolutionSource === src.id && (
                <View style={rl.sourceTick}>
                  <Feather name="check" size={12} color="#09090b" />
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* ── Validate Button ──────────────────────────────────────── */}
      <Pressable
        style={({ pressed }) => [
          rl.validateBtn,
          { opacity: (!canValidate || validationState === "validating") ? 0.45 : pressed ? 0.8 : 1 },
        ]}
        onPress={handleValidate}
        disabled={!canValidate || validationState === "validating"}
      >
        {validationState === "validating" ? (
          <>
            <ActivityIndicator color="#09090b" size="small" />
            <Text style={rl.validateBtnText}>Validating market...</Text>
          </>
        ) : (
          <>
            <Feather name="check-circle" size={16} color="#09090b" />
            <Text style={rl.validateBtnText}>
              {validationState === "done" ? "Re-validate with MarketLint" : "Validate with MarketLint"}
            </Text>
          </>
        )}
      </Pressable>

      {/* ── Validation Results ───────────────────────────────────── */}
      {validationResult && validationState === "done" && (
        <View style={rl.section}>
          <SectionHeader label="VALIDATION RESULTS" />
          <View style={[rl.resultCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {/* Score row */}
            <View style={[rl.resultTop, { borderBottomColor: colors.border }]}>
              <View style={rl.scoreWrap}>
                <Text style={[rl.scoreNum, { color: verdictColor }]}>{validationResult.score}</Text>
                <Text style={[rl.scoreLabel, { color: colors.mutedForeground }]}>/ 100</Text>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={[rl.verdictBadge, { borderColor: verdictColor + "40", backgroundColor: verdictColor + "18" }]}>
                  <View style={[rl.verdictDot, { backgroundColor: verdictColor }]} />
                  <Text style={[rl.verdictText, { color: verdictColor }]}>
                    {validationResult.publishReady ? "Publish-ready" : validationResult.verdict === "yellow" ? "Review needed" : "Not ready"}
                  </Text>
                </View>
                {/* Score bar */}
                <View style={[rl.scoreBarBg, { backgroundColor: "#1c1c1f" }]}>
                  <View style={[rl.scoreBarFill, { width: `${validationResult.score}%` as any, backgroundColor: verdictColor }]} />
                </View>
              </View>
            </View>

            {/* Issues */}
            {validationResult.issues.length > 0 && (
              <View style={[rl.issueList, { borderBottomColor: colors.border }]}>
                {validationResult.issues.map((iss, i) => {
                  const c = iss.severity === "high" ? "#f87171" : iss.severity === "medium" ? "#fbbf24" : "#71717a";
                  return (
                    <View key={i} style={rl.issueRow}>
                      <Feather name="alert-triangle" size={12} color={c} />
                      <View style={{ flex: 1 }}>
                        <Text style={[rl.issueTitle, { color: colors.foreground }]}>{iss.title}</Text>
                        <Text style={[rl.issueDesc, { color: colors.mutedForeground }]}>{iss.desc}</Text>
                      </View>
                      <View style={[rl.severityBadge, { borderColor: c + "40", backgroundColor: c + "12" }]}>
                        <Text style={[rl.severityText, { color: c }]}>{iss.severity}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Rewrite suggestion */}
            {validationResult.rewrite && (
              <View style={[rl.rewriteWrap, { borderBottomColor: colors.border }]}>
                <View style={rl.rewriteHeader}>
                  <Feather name="edit-3" size={12} color="#a1a1aa" />
                  <Text style={[rl.rewriteLabel, { color: colors.mutedForeground }]}>REWRITE SUGGESTION</Text>
                </View>
                <Text style={[rl.rewriteText, { color: colors.foreground }]}>{validationResult.rewrite}</Text>
              </View>
            )}

            {/* Summary line */}
            <View style={rl.resultFooter}>
              <Feather
                name={validationResult.publishReady ? "check-circle" : "x-circle"}
                size={13}
                color={validationResult.publishReady ? "#4ade80" : "#f87171"}
              />
              <Text style={[rl.resultFooterText, { color: colors.mutedForeground }]}>
                {validationResult.publishReady
                  ? "Cleared for Arbitrum publish. Review chain settings and confirm."
                  : `${validationResult.issues.length} issue${validationResult.issues.length !== 1 ? "s" : ""} must be resolved before publishing.`}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ── Publish Card ─────────────────────────────────────────── */}
      <View style={rl.section}>
        <SectionHeader label="PUBLISH TO ARBITRUM" />
        <View style={[rl.publishCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Status rows */}
          {[
            {
              label: "Network",
              value: "Arbitrum",
              icon: "zap",
              ok: true,
            },
            {
              label: "Wallet",
              value: wallet.connected ? `${truncateAddress(wallet.address!)} · ${wallet.balance}` : "Not connected",
              icon: "wallet",
              ok: wallet.connected,
            },
            {
              label: "Validation",
              value: validationResult
                ? validationResult.publishReady ? `Score ${validationResult.score} · Publish-ready` : `Score ${validationResult.score} · Issues found`
                : "Not yet validated",
              icon: "check-circle",
              ok: !!validationResult?.publishReady,
            },
            {
              label: "Est. fee",
              value: "~$0.02 on Arbitrum",
              icon: "credit-card",
              ok: true,
            },
          ].map((row, i) => (
            <View
              key={row.label}
              style={[
                rl.publishRow,
                i < 3 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <Feather name={row.icon as any} size={13} color={row.ok ? "#4ade80" : "#52525b"} />
              <Text style={[rl.publishRowLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
              <Text style={[rl.publishRowValue, { color: colors.foreground }]} numberOfLines={1}>
                {row.value}
              </Text>
            </View>
          ))}

          {/* Publish actions */}
          <View style={rl.publishActions}>
            {publishState === "published" ? (
              <View style={rl.successBanner}>
                <Feather name="check-circle" size={18} color="#4ade80" />
                <View>
                  <Text style={rl.successTitle}>Published to Arbitrum</Text>
                  <Text style={[rl.successSub, { color: colors.mutedForeground }]}>
                    Your market is now live on the network.
                  </Text>
                </View>
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  rl.publishBtn,
                  { backgroundColor: canPublish ? "#fafafa" : "#1c1c1f", borderColor: canPublish ? "#fafafa" : "#27272a" },
                  { opacity: publishState === "publishing" ? 0.7 : pressed ? 0.85 : 1 },
                ]}
                onPress={handlePublish}
                disabled={publishState === "publishing"}
              >
                {publishState === "publishing" ? (
                  <>
                    <ActivityIndicator color={canPublish ? "#09090b" : "#52525b"} size="small" />
                    <Text style={[rl.publishBtnText, { color: canPublish ? "#09090b" : "#52525b" }]}>
                      Publishing to Arbitrum...
                    </Text>
                  </>
                ) : (
                  <>
                    <Feather name="zap" size={15} color={canPublish ? "#09090b" : "#52525b"} />
                    <Text style={[rl.publishBtnText, { color: canPublish ? "#09090b" : "#52525b" }]}>
                      {!wallet.connected ? "Connect Wallet to Publish" : !validationResult ? "Validate First" : !validationResult.publishReady ? "Fix Issues to Publish" : "Publish to Arbitrum"}
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            {/* Deployment timeline */}
            {(publishState === "publishing" || publishState === "published") && (
              <View style={[rl.deployTimeline, { backgroundColor: "#0d0d0f", borderColor: colors.border }]}>
                <Text style={[rl.deployTimelineTitle, { color: colors.mutedForeground }]}>DEPLOYMENT PIPELINE</Text>
                {[
                  "Validating market draft",
                  "Checking resolution source",
                  "Preparing Arbitrum config",
                  "Estimating gas",
                  "Awaiting on-chain confirmation",
                  "Indexing market",
                  "Market live",
                ].map((label, i) => {
                  const done = deployStep > i;
                  const active = deployStep === i;
                  return (
                    <View key={i} style={rl.deployStep}>
                      <View style={[rl.deployDot, done ? rl.deployDotDone : active ? rl.deployDotActive : rl.deployDotPending]}>
                        {done && <Feather name="check" size={8} color="#09090b" />}
                        {active && <ActivityIndicator size={8} color="#fbbf24" />}
                      </View>
                      <Text style={[rl.deployLabel, { color: done ? colors.foreground : active ? "#fbbf24" : colors.mutedForeground }]}>
                        {label}
                      </Text>
                      {done && i === 6 && (
                        <View style={rl.deployLive}>
                          <View style={rl.deployLiveDot} />
                          <Text style={rl.deployLiveText}>LIVE</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            <View style={rl.secondaryActions}>
              <Pressable
                style={({ pressed }) => [rl.secondaryBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                onPress={() => {
                  handleHaptic();
                  Alert.alert("Export Market Config", "Market config JSON copied to clipboard.");
                }}
              >
                <Feather name="download" size={13} color={colors.mutedForeground} />
                <Text style={[rl.secondaryBtnText, { color: colors.mutedForeground }]}>Export Config</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [rl.secondaryBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                onPress={() => {
                  handleHaptic();
                  Alert.alert("Draft Saved", "Market draft saved to your drafts.");
                }}
              >
                <Feather name="save" size={13} color={colors.mutedForeground} />
                <Text style={[rl.secondaryBtnText, { color: colors.mutedForeground }]}>Save Draft</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [rl.secondaryBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                onPress={() => {
                  handleHaptic();
                  Alert.alert("Rain Builder Flow", "Opening Rain SDK builder pipeline...");
                }}
              >
                <Feather name="send" size={13} color={colors.mutedForeground} />
                <Text style={[rl.secondaryBtnText, { color: colors.mutedForeground }]}>Rain Flow</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* ── Live Activity Feed ────────────────────────────────────── */}
      <View style={rl.section}>
        <SectionHeader label="LIVE ACTIVITY" note="· Resolve Layer network" />
        <View style={[rl.activityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {[
            { user: "bohemac.eth", action: "opened YES on BTC $70k", badge: "Rain Builder", ago: "2m", icon: "trending-up" as const },
            { user: "0x8a...2b9f", action: "added liquidity to RAIN $1", badge: null, ago: "7m", icon: "plus-circle" as const },
            { user: "MarketLint", action: "flagged duplicate in ETH market", badge: "ML Engine", ago: "14m", icon: "alert-triangle" as const },
            { user: "rainbuilder_01", action: "deployed via Resolver Layer", badge: "Rain Builder", ago: "21m", icon: "zap" as const },
            { user: "Whale", action: "entered NO on CATSOL bonding", badge: null, ago: "38m", icon: "trending-down" as const },
            { user: "mushee.eth", action: "verified BTC market resolution source", badge: "Trusted Source", ago: "44m", icon: "shield" as const },
            { user: "Arbitrum", action: "confirmed market #847 — indexed", badge: null, ago: "1h", icon: "check-circle" as const },
            { user: "rainbuilder_01", action: "activated revenue share for market", badge: "Rain Builder", ago: "2h", icon: "star" as const },
          ].map((a, i, arr) => (
            <View
              key={i}
              style={[
                rl.actRow,
                i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <View style={[rl.actIconWrap, { backgroundColor: "#1c1c1f" }]}>
                <Feather name={a.icon} size={11} color={colors.mutedForeground} />
              </View>
              <View style={rl.actBody}>
                <View style={rl.actTop}>
                  <Text style={[rl.actUser, { color: colors.foreground }]}>{a.user}</Text>
                  {a.badge && (
                    <View style={[rl.actBadge, { backgroundColor: "#fbbf2415", borderColor: "#fbbf2430" }]}>
                      <Text style={rl.actBadgeText}>{a.badge}</Text>
                    </View>
                  )}
                </View>
                <Text style={[rl.actAction, { color: colors.mutedForeground }]}>{a.action}</Text>
              </View>
              <Text style={[rl.actAgo, { color: colors.mutedForeground }]}>{a.ago}</Text>
            </View>
          ))}
        </View>
      </View>

      <WalletSheet visible={walletSheetOpen} onClose={() => setWalletSheetOpen(false)} />
      <BrowseMarketsModal
        visible={browseVisible}
        onClose={() => setBrowseVisible(false)}
        onSelectMarket={m => { setBrowseVisible(false); setDetailMarket(m); }}
      />
      <MarketDetailModal
        visible={!!detailMarket}
        market={detailMarket}
        onClose={() => setDetailMarket(null)}
      />
    </View>
  );
}

// ─── styles ───────────────────────────────────────────────────────────────────

const rl = StyleSheet.create({
  wrap: { gap: 20 },

  // Header
  header: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    backgroundColor: "#0d0d0f",
  },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  rlBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1,
  },
  rlDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#fafafa" },
  rlBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fafafa", letterSpacing: 0.5 },
  arbBadge: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1,
  },
  arbText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#52525b", letterSpacing: 0.3 },
  liveBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, borderWidth: 1,
  },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#4ade80" },
  liveText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#4ade80", letterSpacing: 0.4 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  // Ecosystem strip
  ecoStrip: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1, paddingVertical: 10,
  },
  ecoCell: { flex: 1, alignItems: "center", gap: 2 },
  ecoVal: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  ecoLab: { fontSize: 8, fontFamily: "Inter_500Medium" },
  ecoDiv: { width: 1, height: 22 },
  flowWrap: { paddingTop: 4 },
  // Browse markets CTA
  browseBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 14, borderRadius: 14, borderWidth: 1, backgroundColor: "#0d0d0f",
  },
  browseBtnLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  browseLiveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#4ade80" },
  browseBtnTitle: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  browseBtnSub: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2 },
  // Deploy timeline
  deployTimeline: {
    borderRadius: 12, borderWidth: 1, padding: 12, gap: 0,
  },
  deployTimelineTitle: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 10 },
  deployStep: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  deployDot: {
    width: 18, height: 18, borderRadius: 9, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  deployDotDone: { backgroundColor: "#4ade80", borderColor: "#4ade80" },
  deployDotActive: { backgroundColor: "#fbbf2420", borderColor: "#fbbf24" },
  deployDotPending: { backgroundColor: "#1c1c1f", borderColor: "#27272a" },
  deployLabel: { flex: 1, fontSize: 11, fontFamily: "Inter_500Medium" },
  deployLive: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5,
    backgroundColor: "#052e1620", borderWidth: 1, borderColor: "#14532d40",
  },
  deployLiveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#4ade80" },
  deployLiveText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#4ade80" },
  // Activity feed
  activityCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  actRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  actIconWrap: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  actBody: { flex: 1, gap: 2 },
  actTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  actUser: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  actBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, borderWidth: 1 },
  actBadgeText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#fbbf24" },
  actAction: { fontSize: 11, fontFamily: "Inter_400Regular" },
  actAgo: { fontSize: 10, fontFamily: "Inter_400Regular" },

  section: { gap: 10 },

  // Wallet
  walletCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 16, borderRadius: 16, borderWidth: 1,
  },
  walletIconWrap: {
    width: 42, height: 42, borderRadius: 13,
    alignItems: "center", justifyContent: "center",
  },
  walletInfo: { flex: 1, gap: 2 },
  walletConnectedRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  connectedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ade80" },
  walletProvider: { fontSize: 14, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  walletAddress: { fontSize: 12, fontFamily: "Inter_400Regular" },
  walletConnectLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  walletConnectSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  walletRight: { alignItems: "flex-end", gap: 4 },
  walletBalance: { fontSize: 12, fontFamily: "Inter_500Medium" },
  connectBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
  },
  connectBtnText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#09090b" },

  // Chain
  chainGrid: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  chainRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
  },
  chainIcon: { fontSize: 16, width: 24, textAlign: "center" },
  chainName: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  activeChainBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
    backgroundColor: "#052e1630", borderWidth: 1, borderColor: "#14532d",
  },
  activeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#4ade80" },
  activeChainText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#4ade80" },
  comingSoonBadge: {
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1,
  },
  comingSoonText: { fontSize: 9, fontFamily: "Inter_500Medium", letterSpacing: 0.3 },

  // Form
  formCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  fieldWrap: { padding: 14, borderBottomWidth: 1, gap: 4 },
  fieldLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  input: {
    fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, marginTop: 4,
    minHeight: 32,
  },

  // Outcome
  outcomeRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 12, borderRadius: 12, borderWidth: 1,
  },
  outcomeRowSelected: { backgroundColor: "#111113", borderColor: "#3f3f46" },
  outcomeRadio: {
    width: 18, height: 18, borderRadius: 9, borderWidth: 1.5,
    borderColor: "#3f3f46", alignItems: "center", justifyContent: "center",
  },
  outcomeRadioSelected: { borderColor: "#fafafa" },
  outcomeRadioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#fafafa" },
  outcomeName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  outcomeDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },

  // Resolution source
  sourceRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  sourceIcon: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  sourceName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sourceDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  sourceTick: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: "#fafafa",
    alignItems: "center", justifyContent: "center",
  },

  // Validate button
  validateBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#fafafa", borderRadius: 16, paddingVertical: 16,
  },
  validateBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#09090b" },

  // Validation result
  resultCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  resultTop: {
    flexDirection: "row", alignItems: "center", gap: 16,
    padding: 18, borderBottomWidth: 1,
  },
  scoreWrap: { flexDirection: "row", alignItems: "baseline", gap: 3 },
  scoreNum: { fontSize: 36, fontFamily: "Inter_700Bold", letterSpacing: -1 },
  scoreLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  verdictBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1,
    alignSelf: "flex-start",
  },
  verdictDot: { width: 6, height: 6, borderRadius: 3 },
  verdictText: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.2 },
  scoreBarBg: { height: 4, borderRadius: 2, overflow: "hidden" },
  scoreBarFill: { height: 4, borderRadius: 2 },

  issueList: { borderBottomWidth: 1, gap: 0 },
  issueRow: {
    flexDirection: "row", alignItems: "flex-start", gap: 10,
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: "#1c1c1f",
  },
  issueTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  issueDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  severityBadge: {
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7, borderWidth: 1,
  },
  severityText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.3 },

  rewriteWrap: { padding: 16, borderBottomWidth: 1, gap: 8 },
  rewriteHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  rewriteLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  rewriteText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20, fontStyle: "italic" },

  resultFooter: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    padding: 14,
  },
  resultFooterText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },

  // Publish
  publishCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  publishRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 16, paddingVertical: 13,
  },
  publishRowLabel: { fontSize: 12, fontFamily: "Inter_500Medium", width: 80 },
  publishRowValue: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  publishActions: { padding: 14, gap: 10 },
  publishBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 16, borderRadius: 14, borderWidth: 1,
  },
  publishBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  secondaryActions: { flexDirection: "row", gap: 8 },
  secondaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 11, borderRadius: 11, borderWidth: 1,
    backgroundColor: "#0d0d0f",
  },
  secondaryBtnText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  successBanner: {
    flexDirection: "row", alignItems: "center", gap: 14,
    padding: 16, borderRadius: 14, backgroundColor: "#052e1620",
    borderWidth: 1, borderColor: "#14532d40",
  },
  successTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#4ade80" },
  successSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
});
