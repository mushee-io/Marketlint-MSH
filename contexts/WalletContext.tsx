import React, { createContext, useContext, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const WALLET_KEY = "@marketlint_wallet_v1";

export interface WalletState {
  connected: boolean;
  address: string | null;
  provider: string | null;
  balance: string | null;
}

interface WalletContextType {
  wallet: WalletState;
  connecting: boolean;
  connect: (provider: string) => Promise<void>;
  disconnect: () => Promise<void>;
}

const MOCK_ADDRESSES: Record<string, string> = {
  MetaMask: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  WalletConnect: "0x2932b7A2355D6fecc4b5c0B6BD44cC31df247a2E",
  Coinbase: "0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199",
};

const MOCK_BALANCES: Record<string, string> = {
  MetaMask: "1.4821 ETH",
  WalletConnect: "0.7350 ETH",
  Coinbase: "2.1090 ETH",
};

function truncateAddress(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

const defaultWallet: WalletState = {
  connected: false,
  address: null,
  provider: null,
  balance: null,
};

const WalletContext = createContext<WalletContextType | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<WalletState>(defaultWallet);
  const [connecting, setConnecting] = useState(false);

  const connect = async (provider: string) => {
    setConnecting(true);
    await new Promise(r => setTimeout(r, 1500));
    const address = MOCK_ADDRESSES[provider] || "0xUnknown";
    const balance = MOCK_BALANCES[provider] || "0.0000 ETH";
    const newWallet: WalletState = { connected: true, address, provider, balance };
    setWallet(newWallet);
    await AsyncStorage.setItem(WALLET_KEY, JSON.stringify(newWallet));
    setConnecting(false);
  };

  const disconnect = async () => {
    setWallet(defaultWallet);
    await AsyncStorage.removeItem(WALLET_KEY);
  };

  return (
    <WalletContext.Provider value={{ wallet, connecting, connect, disconnect }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be inside WalletProvider");
  return ctx;
}

export { truncateAddress };
