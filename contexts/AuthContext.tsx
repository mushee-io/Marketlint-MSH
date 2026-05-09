import React, { createContext, useContext, useEffect, useState } from "react";
import {
  getSession,
  signIn as authSignIn,
  signUp as authSignUp,
  signOut as authSignOut,
  resetPassword as authResetPassword,
  type AuthUser,
} from "@/utils/authService";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (name: string, email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getSession().then(u => {
      setUser(u);
      setIsLoading(false);
    });
  }, []);

  const signIn = async (email: string, password: string) => {
    const result = await authSignIn(email, password);
    if (result.user) setUser(result.user);
    return { error: result.error };
  };

  const signUp = async (name: string, email: string, password: string) => {
    const result = await authSignUp(name, email, password);
    if (result.user) setUser(result.user);
    return { error: result.error };
  };

  const signOut = async () => {
    await authSignOut();
    setUser(null);
  };

  const resetPassword = async (email: string) => {
    return authResetPassword(email);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
