import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Settings = {
  aiEnabled: boolean;        // global AI switch; off until a key is saved and tested
  paused: boolean;           // "Pause AI" button
  inlineEnabled: boolean;
  suggestionLength: 'short' | 'medium' | 'long';
  delayMs: number;
  creativity: 'low' | 'balanced' | 'high';
  context: 'minimal' | 'balanced' | 'more';
  preserveStyle: boolean;
  language: string;
  model: string;             // single source of truth for the model ID (see DEFAULT_MODEL)
  dailyBudget: number;       // user-controlled daily request cap (local estimate)
  retentionDays: number;
};

// Keep the model ID in ONE place. Verify availability on your free tier in Google AI Studio;
// the app never switches models on its own.
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite';
export const MODEL_PRESETS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite'];

export const DEFAULTS: Settings = {
  aiEnabled: false, paused: false, inlineEnabled: true, suggestionLength: 'short', delayMs: 1200,
  creativity: 'balanced', context: 'minimal', preserveStyle: true, language: 'English',
  model: DEFAULT_MODEL, dailyBudget: 100, retentionDays: 30,
};

const SETTINGS_KEY = 'versenote.settings.v1';
const KEY_KEY = 'versenote.apiKey.v1';

function read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, v: string | null) {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch { /* storage blocked */ }
}

export function loadSettings(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(read(SETTINGS_KEY) ?? '{}') }; } catch { return DEFAULTS; }
}

type Ctx = {
  settings: Settings; update: (p: Partial<Settings>) => void;
  apiKey: string; setApiKey: (k: string) => void; // empty string removes the key
  aiReady: boolean;
};
const C = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [apiKey, setKey] = useState<string>(() => read(KEY_KEY) ?? '');
  useEffect(() => { write(SETTINGS_KEY, JSON.stringify(settings)); }, [settings]);
  const update = useCallback((p: Partial<Settings>) => setSettings((s) => ({ ...s, ...p })), []);
  const setApiKey = useCallback((k: string) => {
    const v = k.trim();
    setKey(v); write(KEY_KEY, v || null);
    if (!v) setSettings((s) => ({ ...s, aiEnabled: false }));
  }, []);
  const aiReady = settings.aiEnabled && !!apiKey && !settings.paused;
  return <C.Provider value={{ settings, update, apiKey, setApiKey, aiReady }}>{children}</C.Provider>;
}

export function useSettings(): Ctx {
  const c = useContext(C);
  if (!c) throw new Error('SettingsProvider missing');
  return c;
}
