import type { Settings } from '../state/settings';
import type { Note } from '../data/types';
import { currentSection } from '../lib/text';

export type ActionId =
  | 'continueLine' | 'continueVerse' | 'alternatives' | 'emotional' | 'concise' | 'natural' | 'rhyme'
  | 'hook' | 'flow' | 'finishThought' | 'explain' | 'brainstorm'
  | 'rewrite' | 'expand' | 'shorten' | 'continue' | 'rhymes' | 'tone' | 'structure';

export type Action = { id: ActionId; label: string; instr: string; song?: boolean };

export const PANEL_ACTIONS: Action[] = [
  { id: 'continueLine', label: 'Continue this line', instr: 'Continue the target line naturally. Return only the continuation text that should follow it.' },
  { id: 'continueVerse', label: 'Continue this verse', instr: 'Continue this section with 2-4 new lines that follow on from it. Return only the new lines.' },
  { id: 'alternatives', label: '5 alternatives', instr: 'Give 5 alternative versions of the target line, preserving its meaning and mood. Return a numbered list, one per line.' },
  { id: 'emotional', label: 'More emotional', instr: 'Rewrite the target to be more emotionally resonant without changing its meaning. Return only the rewrite.' },
  { id: 'concise', label: 'More concise', instr: 'Rewrite the target to be tighter and more concise. Return only the rewrite.' },
  { id: 'natural', label: 'More natural', instr: 'Rewrite the target so it sounds more natural and conversational. Return only the rewrite.' },
  { id: 'rhyme', label: 'Find a rhyme', instr: 'Suggest 6 lines (or words, if the target is a single word) that rhyme or near-rhyme with the end of the target. Return a numbered list.' },
  { id: 'hook', label: 'Stronger hook', instr: 'Suggest 4 stronger hook ideas based on the target/theme. Return a numbered list.' },
  { id: 'flow', label: 'Improve the flow', instr: 'Improve the rhythm and flow of the target, keeping the words as close to the original as possible. Return only the revision.' },
  { id: 'finishThought', label: 'Finish this thought', instr: 'Finish the thought the target begins. Return only the text that completes it.' },
  { id: 'explain', label: 'Why isn’t this working?', instr: 'Briefly explain (3-5 sentences) why the target may not be working and what to try. Do not rewrite it.' },
  { id: 'brainstorm', label: 'Brainstorm theme', instr: 'Brainstorm 8 fresh images, angles or phrases around the theme of the target. Return a bulleted list.' },
  { id: 'structure', label: 'Song structure', instr: 'Based on the draft, suggest 2-3 possible section orders and say what each would emphasise. Keep it short.', song: true },
];

export const SELECTION_ACTIONS: Action[] = [
  { id: 'rewrite', label: 'Rewrite', instr: 'Rewrite the target, keeping its meaning. Return only the rewrite.' },
  { id: 'expand', label: 'Expand', instr: 'Expand the target with more detail or imagery. Return only the expanded text.' },
  { id: 'shorten', label: 'Shorten', instr: 'Shorten the target, keeping its core meaning. Return only the shorter text.' },
  { id: 'continue', label: 'Continue', instr: 'Continue after the target. Return only the new text.' },
  { id: 'rhymes', label: 'Rhymes', instr: 'Suggest 8 rhymes and near-rhymes for the target. Return a numbered list.' },
  { id: 'alternatives', label: 'Alternatives', instr: 'Give 5 alternative versions of the target. Return a numbered list.' },
  { id: 'tone', label: 'Change tone', instr: 'Rewrite the target in a noticeably different tone (warmer, or more wistful if already warm). Return only the rewrite.' },
  { id: 'explain', label: 'Explain', instr: 'Explain briefly what the target says and how it reads. Do not rewrite it.' },
];

const CTX = { minimal: 600, balanced: 1500, more: 4000 } as const;
const INLINE_CTX = { minimal: 300, balanced: 800, more: 2000 } as const;
const LENGTH = {
  short: { words: '1 to 6 words', tokens: 64 },
  medium: { words: 'up to about 15 words', tokens: 110 },
  long: { words: 'one to two sentences or lines', tokens: 180 },
} as const;
const TEMP = { low: 0.4, balanced: 0.8, high: 1.1 } as const;

export const temperature = (s: Settings) => TEMP[s.creativity];

function songLine(note: Note, section: string | null): string {
  if (note.noteType !== 'song') return '';
  const m = note.song;
  const bits = [
    note.title && `Title: ${note.title}`, m.genre && `Genre: ${m.genre}`, m.mood && `Mood: ${m.mood}`,
    m.key && `Key: ${m.key}`, m.bpm && `Tempo: ${m.bpm} BPM`, m.theme && `Theme: ${m.theme}`, section && `Current section: ${section}`,
  ].filter(Boolean);
  return bits.length ? `Song info — ${bits.join('; ')}.` : '';
}

const baseSystem = (s: Settings, note: Note) =>
  [
    note.noteType === 'song'
      ? 'You are a songwriting assistant inside a notes app. Lyrics are creative writing: do not force conventional rhyme schemes or generic pop phrasing.'
      : 'You are a writing assistant inside a notes app.',
    s.preserveStyle ? 'Preserve the writer’s own vocabulary, tone, line length, rhyme habits and phrasing.' : '',
    `Write in ${s.language}.`,
    'Never add preamble, labels or quotation marks unless asked for a list.',
  ].filter(Boolean).join(' ');

export function buildInline(note: Note, body: string, caret: number, s: Settings) {
  const before = body.slice(Math.max(0, caret - INLINE_CTX[s.context]), caret);
  const len = LENGTH[s.suggestionLength];
  return {
    system: `${baseSystem(s, note)} You are an autocomplete engine. Continue the text from exactly where it stops. Output ONLY the continuation (${len.words}), no quotes or explanation. Assume the last word of the text is complete; never finish a partial word.`,
    prompt: `${songLine(note, currentSection(body, caret))}\n\nText so far:\n${before}`.trim(),
    maxOutputTokens: len.tokens,
  };
}

export function buildAssistant(opts: {
  note: Note; body: string; sel: { start: number; end: number }; s: Settings;
  action?: Action; freeform?: string;
}) {
  const { note, body, sel, s, action, freeform } = opts;
  const half = Math.floor(CTX[s.context] / 2);
  const hasSel = sel.end > sel.start;
  let target = body.slice(sel.start, sel.end);
  if (!hasSel) {
    const a = body.lastIndexOf('\n', sel.start - 1) + 1;
    const nl = body.indexOf('\n', sel.start);
    target = body.slice(a, nl === -1 ? body.length : nl);
  }
  const before = body.slice(Math.max(0, sel.start - half), sel.start);
  const after = body.slice(sel.end, sel.end + half);
  const instr = freeform ? `The user asks: ${freeform}` : action!.instr;
  return {
    system: baseSystem(s, note),
    prompt: [songLine(note, currentSection(body, sel.start)), `Task: ${instr}`,
      `Target:\n${target || '(nothing selected — use the surrounding text)'}`,
      before && `Text before the target:\n${before}`, after && `Text after the target:\n${after}`,
    ].filter(Boolean).join('\n\n'),
    target,
    maxOutputTokens: 700,
  };
}

export const WRITING_PROMPTS = [
  'Write about a door you never opened.', 'Start with the last thing someone said to you.',
  'Describe a place using only sounds.', 'Write a chorus that is one honest sentence.',
  'Turn a regret into a question.', 'Write the second verse first.',
  'Name a colour and let it feel something.', 'Write a line you’d be embarrassed to sing, then make it true.',
  'What does the city look like at 4 a.m.?', 'Write a goodbye that never says goodbye.',
];
