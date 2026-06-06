"use client";

import {
  AppSettings,
  Chat,
  DEFAULT_MODELS,
  DEFAULT_SYSTEM_PROMPT,
  FeatureSettings,
} from "./types";

const CHATS_KEY = "byok-local-chat:chats";
const SETTINGS_KEY = "byok-local-chat:settings";

export const defaultFeatures = (webSearch = false): FeatureSettings => ({
  webSearch,
  systemPrompt: true,
  reasoning: "medium",
  temperature: 0.7,
  maxOutputTokens: undefined,
});

export const defaultSettings: AppSettings = {
  apiKey: "",
  defaultModel: DEFAULT_MODELS[0],
  customModels: [],
  defaultSystemPrompt: DEFAULT_SYSTEM_PROMPT,
  defaultWebSearch: false,
};

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

export function loadSettings(): AppSettings {
  if (!canUseStorage()) return defaultSettings;

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: AppSettings) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadChats(): Chat[] {
  if (!canUseStorage()) return [];

  try {
    const raw = window.localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const chats = JSON.parse(raw);
    return Array.isArray(chats) ? chats : [];
  } catch {
    return [];
  }
}

export function saveChats(chats: Chat[]) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
}

export function clearAllLocalData() {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(CHATS_KEY);
}

export function exportPayload(chats: Chat[], settings: AppSettings) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    chats,
    settings: {
      ...settings,
      apiKey: "",
    },
  };
}

export function importPayload(value: unknown): { chats: Chat[]; settings?: Partial<AppSettings> } {
  if (!value || typeof value !== "object") {
    throw new Error("Import file is not valid JSON.");
  }

  const candidate = value as { chats?: unknown; settings?: unknown };
  if (!Array.isArray(candidate.chats)) {
    throw new Error("Import JSON must include a chats array.");
  }

  return {
    chats: candidate.chats as Chat[],
    settings:
      candidate.settings && typeof candidate.settings === "object"
        ? (candidate.settings as Partial<AppSettings>)
        : undefined,
  };
}

export function newChat(settings: AppSettings): Chat {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    createdAt: now,
    updatedAt: now,
    model: settings.defaultModel,
    features: defaultFeatures(settings.defaultWebSearch),
    messages: [],
  };
}

export function titleFromMessage(message: string) {
  const words = message.trim().replace(/\s+/g, " ").split(" ").slice(0, 8);
  const title = words.join(" ");
  if (!title) return "New chat";
  return title.length > 72 ? `${title.slice(0, 69)}...` : title;
}
