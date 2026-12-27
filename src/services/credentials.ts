import type { TaddyCredentials } from "../types";

const STORAGE_KEY = "taddy-podcast-search-credentials";

export function loadCredentials(): TaddyCredentials | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { userId?: string; apiKey?: string };
    const userId = parsed.userId?.trim();
    const apiKey = parsed.apiKey?.trim();
    if (!userId || !apiKey) return null;
    return { userId, apiKey };
  } catch {
    return null;
  }
}

export function saveCredentials(credentials: TaddyCredentials): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      userId: credentials.userId.trim(),
      apiKey: credentials.apiKey.trim(),
    }),
  );
}

export function clearCredentials(): void {
  localStorage.removeItem(STORAGE_KEY);
}
