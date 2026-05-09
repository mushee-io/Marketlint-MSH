import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_KEY = "@marketlint_auth_v1";
const USERS_KEY = "@marketlint_users_v1";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

async function getUsers(): Promise<StoredUser[]> {
  try {
    const raw = await AsyncStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveUsers(users: StoredUser[]): Promise<void> {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export async function getSession(): Promise<AuthUser | null> {
  try {
    const raw = await AsyncStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function setSession(user: AuthUser | null): Promise<void> {
  if (user) {
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } else {
    await AsyncStorage.removeItem(AUTH_KEY);
  }
}

export async function signUp(
  name: string,
  email: string,
  password: string
): Promise<{ user?: AuthUser; error?: string }> {
  await new Promise(r => setTimeout(r, 1000));

  if (!name.trim() || name.trim().length < 2) {
    return { error: "Name must be at least 2 characters." };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return { error: "Please enter a valid email address." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const users = await getUsers();
  const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const newUser: StoredUser = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    createdAt: new Date().toISOString(),
  };
  await saveUsers([...users, newUser]);

  const authUser: AuthUser = { id: newUser.id, name: newUser.name, email: newUser.email, createdAt: newUser.createdAt };
  await setSession(authUser);
  return { user: authUser };
}

export async function signIn(
  email: string,
  password: string
): Promise<{ user?: AuthUser; error?: string }> {
  await new Promise(r => setTimeout(r, 1000));

  const users = await getUsers();
  const found = users.find(
    u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password
  );

  if (!found) {
    // Also check built-in demo account
    if (
      email.toLowerCase().trim() === "demo@marketlint.ai" &&
      password === "demo1234"
    ) {
      const demoUser: AuthUser = {
        id: "demo",
        name: "Demo User",
        email: "demo@marketlint.ai",
        createdAt: new Date().toISOString(),
      };
      await setSession(demoUser);
      return { user: demoUser };
    }
    return { error: "Incorrect email or password." };
  }

  const authUser: AuthUser = { id: found.id, name: found.name, email: found.email, createdAt: found.createdAt };
  await setSession(authUser);
  return { user: authUser };
}

export async function signOut(): Promise<void> {
  await setSession(null);
}

export async function resetPassword(email: string): Promise<{ error?: string }> {
  await new Promise(r => setTimeout(r, 1000));
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return { error: "Please enter a valid email address." };
  }
  // Always succeed (mock)
  return {};
}
