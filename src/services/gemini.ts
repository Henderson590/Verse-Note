// Gemini Developer API client (REST). Only talks to generativelanguage.googleapis.com.
// Free-tier only: no billing guidance, no automatic model switching, no key rotation.
import { cooldownLeft, record, setCooldown, todayCount } from './usage';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

export type ErrKind =
  | 'no_key' | 'invalid_key' | 'model_unavailable' | 'quota' | 'rate_limit' | 'offline'
  | 'timeout' | 'cancelled' | 'empty' | 'blocked' | 'budget' | 'network' | 'unknown';

export class GeminiError extends Error {
  constructor(public kind: ErrKind, message: string, public status?: number) { super(message); }
}

export function friendly(e: unknown): { title: string; hint: string } {
  const k = e instanceof GeminiError ? e.kind : 'unknown';
  switch (k) {
    case 'no_key': return { title: 'No API key', hint: 'Add your Google AI Studio key in Settings → AI.' };
    case 'invalid_key': return { title: 'Key not accepted', hint: 'Check or replace the key in Settings → AI. Make sure it was created in Google AI Studio.' };
    case 'model_unavailable': return { title: 'Model not available', hint: 'This model isn’t available to your project. Pick another model that’s free for you in Settings → AI (nothing was switched automatically).' };
    case 'quota': return { title: 'Free quota used up', hint: 'AI is paused until your quota resets. Try again later, or choose another model that’s free for you. Check Google AI Studio’s usage page for your real limits.' };
    case 'rate_limit': return { title: 'Too many requests', hint: 'Slow down and try again in a minute.' };
    case 'offline': return { title: 'You’re offline', hint: 'AI needs internet. Your notes still save locally.' };
    case 'timeout': return { title: 'Request timed out', hint: 'Try again.' };
    case 'cancelled': return { title: 'Cancelled', hint: '' };
    case 'empty': return { title: 'No suggestion came back', hint: 'Try again, or try a different model in Settings.' };
    case 'blocked': return { title: 'Response blocked', hint: 'Google’s safety filter blocked this one. Try rewording.' };
    case 'budget': return { title: 'Daily AI budget reached', hint: 'Raise your daily budget in Settings → AI, or try again tomorrow.' };
    case 'network': return { title: 'Network problem', hint: 'Check your connection and try again.' };
    default: return { title: 'Something went wrong', hint: 'Your note is safe. Try again.' };
  }
}

export type GenOpts = {
  apiKey: string; model: string; system: string; prompt: string;
  temperature: number; maxOutputTokens: number; action: string;
  signal?: AbortSignal; timeoutMs?: number; budget?: number; allowEmpty?: boolean;
};

function classify(status: number, body: any): GeminiError {
  const msg: string = body?.error?.message ?? '';
  const st: string = body?.error?.status ?? '';
  if (status === 429 || st === 'RESOURCE_EXHAUSTED') {
    return new GeminiError(/quota|per day|billing/i.test(msg) ? 'quota' : 'rate_limit', msg, status);
  }
  if (status === 404 || /not found|not supported/i.test(msg)) return new GeminiError('model_unavailable', msg, status);
  if (status === 401 || status === 403 || /API key|API_KEY/i.test(msg)) return new GeminiError('invalid_key', msg, status);
  return new GeminiError('unknown', msg, status);
}

export async function generate(o: GenOpts): Promise<string> {
  if (!o.apiKey) throw new GeminiError('no_key', 'no key');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new GeminiError('offline', 'offline');
  if (o.budget !== undefined && todayCount() >= o.budget) throw new GeminiError('budget', 'budget');
  if (cooldownLeft() > 0) throw new GeminiError('quota', 'cooling down');

  const ctl = new AbortController();
  const onAbort = () => ctl.abort('cancelled');
  o.signal?.addEventListener('abort', onAbort);
  if (o.signal?.aborted) ctl.abort('cancelled');
  const timer = setTimeout(() => ctl.abort('timeout'), o.timeoutMs ?? 20000);

  const url = `${ENDPOINT}/${encodeURIComponent(o.model)}:generateContent`;
  const init: RequestInit = {
    method: 'POST', signal: ctl.signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey }, // header, not URL, so keys don't leak into logs
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: o.system }] },
      contents: [{ role: 'user', parts: [{ text: o.prompt }] }],
      generationConfig: { temperature: o.temperature, maxOutputTokens: o.maxOutputTokens },
    }),
  };

  try {
    let attempt = 0;
    for (;;) {
      try {
        const res = await fetch(url, init);
        const json: any = await res.json().catch(() => ({}));
        if (res.status >= 500 && attempt === 0) { attempt++; await new Promise((r) => setTimeout(r, 800)); continue; }
        if (!res.ok) throw classify(res.status, json);
        const cand = json?.candidates?.[0];
        if (json?.promptFeedback?.blockReason || cand?.finishReason === 'SAFETY') throw new GeminiError('blocked', 'blocked');
        const text: string = (cand?.content?.parts ?? []).map((p: any) => p.text ?? '').join('').trim();
        record({ action: o.action, model: o.model, status: 'ok', tokens: json?.usageMetadata?.totalTokenCount });
        if (!text && !o.allowEmpty) throw new GeminiError('empty', 'empty');
        return text;
      } catch (e) {
        if (e instanceof GeminiError) throw e;
        if (ctl.signal.aborted) throw new GeminiError(ctl.signal.reason === 'timeout' ? 'timeout' : 'cancelled', 'aborted');
        if (attempt === 0) { attempt++; await new Promise((r) => setTimeout(r, 800)); continue; } // one retry for transient network errors
        throw new GeminiError(navigator.onLine === false ? 'offline' : 'network', 'network');
      }
    }
  } catch (e) {
    const k = e instanceof GeminiError ? e.kind : 'unknown';
    if (k === 'quota' || k === 'rate_limit') setCooldown(k === 'quota' ? 5 * 60_000 : 60_000);
    if (k === 'cancelled') record({ action: o.action, model: o.model, status: 'cancelled' });
    else if (k !== 'empty' && k !== 'budget' && k !== 'offline' && k !== 'no_key') record({ action: o.action, model: o.model, status: 'error', code: k });
    throw e;
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener('abort', onAbort);
  }
}

export async function testConnection(apiKey: string, model: string): Promise<void> {
  await generate({
    apiKey, model, action: 'test', system: 'Reply briefly.', prompt: 'Reply with the single word: ok',
    temperature: 0, maxOutputTokens: 32, allowEmpty: true,
  });
}
