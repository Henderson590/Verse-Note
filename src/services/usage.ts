// Local usage manager. These counts are ESTIMATES, not Google's quota meter.
const KEY = 'versenote.usage.v1';

export type LogEntry = { id: string; action: string; model: string; ts: number; status: 'ok' | 'error' | 'cancelled'; code?: string; tokens?: number };
type Data = { log: LogEntry[] };

function load(): Data { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Data; } catch { return { log: [] }; } }
function save(d: Data) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } }

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const todayCount = (): number => load().log.filter((e) => e.ts >= startOfToday() && e.status !== 'cancelled').length;
export const todayTokens = (): number => load().log.filter((e) => e.ts >= startOfToday()).reduce((s, e) => s + (e.tokens ?? 0), 0);
export const recentLog = (n = 12): LogEntry[] => load().log.slice(-n).reverse();

export function record(e: Omit<LogEntry, 'id' | 'ts'>) {
  const d = load();
  d.log.push({ ...e, id: Math.random().toString(36).slice(2), ts: Date.now() });
  d.log = d.log.slice(-200); // metadata only — never prompts, responses or note text
  save(d);
}

export const clearLog = () => save({ log: [] });

// Set when Google returns a quota/rate-limit response, so we stop sending until it's safe.
let cooldownUntil = 0;
export const setCooldown = (ms: number) => { cooldownUntil = Date.now() + ms; };
export const cooldownLeft = () => Math.max(0, cooldownUntil - Date.now());
