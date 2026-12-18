export type Sel = { start: number; end: number };

export const SECTION_RE = /^\[(.+)\]\s*$/;

export function lineBounds(body: string, pos: number): Sel {
  const start = body.lastIndexOf('\n', pos - 1) + 1;
  const nl = body.indexOf('\n', pos);
  return { start, end: nl === -1 ? body.length : nl };
}

export type Section = { label: string; start: number; end: number };

export function parseSections(body: string): Section[] {
  const out: Section[] = [];
  let idx = 0;
  for (const line of body.split('\n')) {
    const m = SECTION_RE.exec(line);
    if (m) out.push({ label: m[1], start: idx, end: body.length });
    idx += line.length + 1;
  }
  for (let i = 0; i < out.length - 1; i++) out[i].end = out[i + 1].start;
  return out;
}

export function currentSection(body: string, pos: number): string | null {
  const sections = parseSections(body).filter((s) => s.start <= pos);
  return sections.length ? sections[sections.length - 1].label : null;
}

// Rough syllable estimate (English heuristic). Always label as an estimate in the UI.
export function syllables(text: string): number {
  return (text.toLowerCase().match(/[a-z']+/g) ?? []).reduce((sum, w) => {
    const word = w.replace(/'/g, '');
    if (!word) return sum;
    let n = (word.match(/[aeiouy]+/g) ?? []).length;
    if (/[^aeiou]e$/.test(word) && !/le$/.test(word)) n--;
    if (/(ed)$/.test(word) && !/[td]ed$/.test(word)) n--;
    return sum + Math.max(1, n);
  }, 0);
}

export function applyInline(body: string, sel: Sel, open: string, close = open): { body: string; sel: Sel } {
  const chosen = body.slice(sel.start, sel.end);
  const next = body.slice(0, sel.start) + open + chosen + close + body.slice(sel.end);
  return chosen
    ? { body: next, sel: { start: sel.start + open.length, end: sel.end + open.length } }
    : { body: next, sel: { start: sel.start + open.length, end: sel.start + open.length } };
}

// Toggles a prefix on every line touched by the selection.
export function applyLinePrefix(body: string, sel: Sel, prefix: string): { body: string; sel: Sel } {
  const a = lineBounds(body, sel.start).start;
  const b = lineBounds(body, Math.max(sel.start, sel.end)).end;
  const lines = body.slice(a, b).split('\n');
  const all = lines.every((l) => l.startsWith(prefix));
  const mapped = lines.map((l) => (all ? l.slice(prefix.length) : prefix + l.replace(/^(#{1,3} |[-*] \[[ x]\] |[-*] |\d+\. |> )/, '')));
  const text = mapped.join('\n');
  return { body: body.slice(0, a) + text + body.slice(b), sel: { start: a, end: a + text.length } };
}

export function insertAt(body: string, at: number, text: string): { body: string; sel: Sel } {
  return { body: body.slice(0, at) + text + body.slice(at), sel: { start: at + text.length, end: at + text.length } };
}

export function replaceRange(body: string, sel: Sel, text: string): { body: string; sel: Sel } {
  return { body: body.slice(0, sel.start) + text + body.slice(sel.end), sel: { start: sel.start + text.length, end: sel.start + text.length } };
}

export function wordCount(s: string): number {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}
