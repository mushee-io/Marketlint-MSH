import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AnalysisResult } from "./analysisEngine";

export interface DraftMarket {
  id: string;
  question: string;
  description?: string;
  source?: string;
  category?: string;
  deadline?: string;
  analysis?: AnalysisResult;
  status: "draft" | "publish_ready" | "rejected";
  createdAt: string;
  updatedAt: string;
}

const DRAFTS_KEY = "@marketlint_drafts";

export async function getDrafts(): Promise<DraftMarket[]> {
  try {
    const raw = await AsyncStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as DraftMarket[];
  } catch {
    return [];
  }
}

export async function saveDraft(draft: DraftMarket): Promise<void> {
  const drafts = await getDrafts();
  const idx = drafts.findIndex(d => d.id === draft.id);
  if (idx >= 0) {
    drafts[idx] = draft;
  } else {
    drafts.unshift(draft);
  }
  await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
}

export async function deleteDraft(id: string): Promise<void> {
  const drafts = await getDrafts();
  const filtered = drafts.filter(d => d.id !== id);
  await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(filtered));
}

export async function updateDraftStatus(id: string, status: DraftMarket["status"]): Promise<void> {
  const drafts = await getDrafts();
  const idx = drafts.findIndex(d => d.id === id);
  if (idx >= 0) {
    drafts[idx].status = status;
    drafts[idx].updatedAt = new Date().toISOString();
    await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  }
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}
