import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useWallet, truncateAddress } from "@/contexts/WalletContext";

const WALLETS = [
  { id: "MetaMask", icon: "🦊", desc: "Browser extension & mobile" },
  { id: "WalletConnect", icon: "🔗", desc: "Scan QR · 170+ wallets" },
  { id: "Coinbase", icon: "🔵", desc: "Coinbase Wallet app" },
];

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function WalletSheet({ visible, onClose }: Props) {
  const { wallet, connecting, connect, disconnect } = useWallet();
  const [connectingId, setConnectingId] = useState<string | null>(null);

  const handleConnect = async (provider: string) => {
    setConnectingId(provider);
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    await connect(provider);
    setConnectingId(null);
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleCopy = async () => {
    if (wallet.address) {
      await Clipboard.setStringAsync(wallet.address);
      if (Platform.OS !== "web") {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert("Copied", "Wallet address copied.");
    }
  };

  const handleDisconnect = () => {
    Alert.alert("Disconnect Wallet", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect", style: "destructive",
        onPress: async () => {
          await disconnect();
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        {/* Handle */}
        <View style={styles.handle} />

        {/* Header */}
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>
            {wallet.connected ? "Connected Wallet" : "Connect Wallet"}
          </Text>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Feather name="x" size={18} color="#71717a" />
          </Pressable>
        </View>

        {wallet.connected ? (
          /* Connected state */
          <View style={styles.connectedState}>
            <View style={styles.connectedCard}>
              <View style={styles.connectedBadge}>
                <View style={styles.connectedDot} />
                <Text style={styles.connectedBadgeText}>Connected</Text>
              </View>
              <Text style={styles.connectedProvider}>{wallet.provider}</Text>
              <Text style={styles.connectedAddress}>
                {wallet.address ? truncateAddress(wallet.address) : ""}
              </Text>
              <Text style={styles.connectedBalance}>{wallet.balance}</Text>
            </View>

            <View style={styles.connectedActions}>
              <Pressable style={styles.copyAddrBtn} onPress={handleCopy}>
                <Feather name="copy" size={14} color="#a1a1aa" />
                <Text style={styles.copyAddrText}>Copy Address</Text>
              </Pressable>
              <Pressable style={styles.disconnectBtn} onPress={handleDisconnect}>
                <Feather name="log-out" size={14} color="#f87171" />
                <Text style={styles.disconnectText}>Disconnect</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          /* Wallet list */
          <View style={styles.walletList}>
            <Text style={styles.walletListLabel}>SELECT WALLET PROVIDER</Text>
            {WALLETS.map((w) => (
              <Pressable
                key={w.id}
                style={({ pressed }) => [
                  styles.walletOption,
                  { opacity: pressed || connectingId !== null ? 0.7 : 1 },
                ]}
                onPress={() => handleConnect(w.id)}
                disabled={connectingId !== null}
              >
                <Text style={styles.walletEmoji}>{w.icon}</Text>
                <View style={styles.walletOptionText}>
                  <Text style={styles.walletOptionName}>{w.id}</Text>
                  <Text style={styles.walletOptionDesc}>{w.desc}</Text>
                </View>
                {connectingId === w.id ? (
                  <ActivityIndicator color="#fafafa" size="small" />
                ) : (
                  <Feather name="chevron-right" size={16} color="#52525b" />
                )}
              </Pressable>
            ))}
            <Text style={styles.walletDisclaimer}>
              Mock connection — no real transaction required
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#000000aa",
  },
  sheet: {
    backgroundColor: "#111113",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: "#27272a",
    paddingHorizontal: 24,
    paddingBottom: 40,
    minHeight: 320,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3f3f46",
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#fafafa",
    letterSpacing: -0.4,
  },
  closeBtn: {
    padding: 4,
  },
  connectedState: {
    gap: 16,
    paddingTop: 8,
  },
  connectedCard: {
    backgroundColor: "#1c1c1f",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#27272a",
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  connectedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#052e16",
    borderWidth: 1,
    borderColor: "#14532d",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    marginBottom: 4,
  },
  connectedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#4ade80",
  },
  connectedBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#4ade80",
  },
  connectedProvider: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#fafafa",
    letterSpacing: -0.4,
  },
  connectedAddress: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#71717a",
  },
  connectedBalance: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#a1a1aa",
    marginTop: 4,
  },
  connectedActions: {
    flexDirection: "row",
    gap: 10,
  },
  copyAddrBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#27272a",
    backgroundColor: "#1c1c1f",
  },
  copyAddrText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#a1a1aa",
  },
  disconnectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#7f1d1d",
    backgroundColor: "#1c0000",
  },
  disconnectText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#f87171",
  },
  walletList: {
    gap: 8,
    paddingTop: 4,
  },
  walletListLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    color: "#52525b",
    letterSpacing: 1,
    marginBottom: 4,
  },
  walletOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#1c1c1f",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#27272a",
    padding: 16,
  },
  walletEmoji: {
    fontSize: 24,
    width: 34,
    textAlign: "center",
  },
  walletOptionText: {
    flex: 1,
  },
  walletOptionName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fafafa",
  },
  walletOptionDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#71717a",
    marginTop: 1,
  },
  walletDisclaimer: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3f3f46",
    marginTop: 8,
  },
});
