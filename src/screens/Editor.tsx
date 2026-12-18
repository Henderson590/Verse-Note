import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AssistantSheet } from '../components/AssistantSheet';
import { MarkdownView } from '../components/Markdown';
import { SongPanel } from '../components/SongPanel';
import { Btn, Chip, ChipRow, Input, Label, SwitchRow } from '../components/ui';
import type { Folder, Note, SongMeta } from '../data/types';
import { confirmAction } from '../lib/confirm';
import { Sel, applyInline, applyLinePrefix, insertAt, lineBounds, parseSections, replaceRange, syllables, wordCount } from '../lib/text';
import { noteToMarkdown, noteToText, shareText } from '../services/export';
import { friendly, generate } from '../services/gemini';
import { Action, SELECTION_ACTIONS, buildInline, temperature } from '../services/prompts';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme';

type Draft = Pick<Note, 'title' | 'body' | 'tags' | 'folderId' | 'isPinned' | 'noteType' | 'aiEnabled' | 'song'>;
type Props = {
  note: Note; folders: Folder[];
  onSave: (n: Note) => Promise<void>;
  onBack: () => void;
  onDelete: (n: Note) => void;
  onDuplicate: (n: Note) => void;
  onSavePhrase: (text: string, noteId: string) => void;
  onOpenPhrases: () => void;
  pendingInsert: string | null; onInsertConsumed: () => void;
};

const SAVE_DELAY = 500;
const FMT: { label: string; a11y: string; run: (b: string, s: Sel) => { body: string; sel: Sel } }[] = [
  { label: 'B', a11y: 'Bold', run: (b, s) => applyInline(b, s, '**') },
  { label: 'I', a11y: 'Italic', run: (b, s) => applyInline(b, s, '*') },
  { label: 'S̶', a11y: 'Strikethrough', run: (b, s) => applyInline(b, s, '~~') },
  { label: 'H1', a11y: 'Heading', run: (b, s) => applyLinePrefix(b, s, '# ') },
  { label: 'H2', a11y: 'Subheading', run: (b, s) => applyLinePrefix(b, s, '## ') },
  { label: '•', a11y: 'Bulleted list', run: (b, s) => applyLinePrefix(b, s, '- ') },
  { label: '1.', a11y: 'Numbered list', run: (b, s) => applyLinePrefix(b, s, '1. ') },
  { label: '☐', a11y: 'Checklist', run: (b, s) => applyLinePrefix(b, s, '- [ ] ') },
  { label: '❝', a11y: 'Block quote', run: (b, s) => applyLinePrefix(b, s, '> ') },
  { label: '—', a11y: 'Divider', run: (b, s) => insertAt(b, lineBounds(b, s.end).end, '\n\n---\n') },
  { label: '</>', a11y: 'Code block', run: (b, s) => applyInline(b, s, '\n```\n', '\n```\n') },
  { label: '🔗', a11y: 'Link', run: (b, s) => applyInline(b, s, '[', '](https://)') },
];

export function Editor({ note, folders, onSave, onBack, onDelete, onDuplicate, onSavePhrase, onOpenPhrases, pendingInsert, onInsertConsumed }: Props) {
  const t = useTheme();
  const { settings: st, apiKey, aiReady } = useSettings();
  const [d, setD] = useState<Draft>(() => ({
    title: note.title, body: note.body, tags: note.tags, folderId: note.folderId, isPinned: note.isPinned,
    noteType: note.noteType, aiEnabled: note.aiEnabled, song: note.song,
  }));
  const dRef = useRef(d);
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteRef = useRef(note);
  noteRef.current = note;

  const [sel, setSel] = useState<Sel>({ start: 0, end: 0 });
  const selRef = useRef(sel);
  const [forced, setForced] = useState<Sel | undefined>();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const focused = useRef(false);

  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [showFmt, setShowFmt] = useState(true);
  const [menu, setMenu] = useState(false);
  const [songOpen, setSongOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQ, setFindQ] = useState('');
  const findIdx = useRef(-1);
  const [tagDraft, setTagDraft] = useState('');
  const [undo, setUndo] = useState<{ body: string; sel: Sel } | null>(null);
  const [assistant, setAssistant] = useState<{ sel: Sel; action?: Action } | null>(null);
  const [toast, setToast] = useState('');

  // ---------- saving: debounced, flushed on blur/background/navigation ----------
  const compose = (): Note => ({ ...noteRef.current, ...dRef.current, updatedAt: Date.now() });
  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (!dirty.current) return;
    dirty.current = false;
    setStatus('saving');
    try { await onSave(compose()); setStatus('saved'); } catch { dirty.current = true; setStatus('error'); }
  }, [onSave]);

  const patch = useCallback((p: Partial<Draft>) => {
    dRef.current = { ...dRef.current, ...p };
    setD(dRef.current);
    dirty.current = true; setStatus('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const hide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', flush);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', flush); };
  }, [flush]);
  useEffect(() => () => { flush(); }, [flush]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 1800); };

  // ---------- body edits with explicit undo ----------
  const setSelection = (s: Sel) => { selRef.current = s; setSel(s); setForced(s); setTimeout(() => setForced(undefined), 80); };
  const applyEdit = (r: { body: string; sel: Sel }) => {
    setUndo({ body: dRef.current.body, sel: selRef.current });
    patch({ body: r.body });
    setSelection(r.sel);
    setTimeout(() => inputRef.current?.focus(), 0);
  };
  const doUndo = () => { if (!undo) return; patch({ body: undo.body }); setSelection(undo.sel); setUndo(null); };

  const jumpTo = (pos: number) => {
    setMode('edit');
    setTimeout(() => {
      const el: any = inputRef.current;
      setSelection({ start: pos, end: pos });
      el?.focus?.();
      try { el?.setSelectionRange?.(pos, pos); el?.blur?.(); el?.focus?.(); } catch { /* not a DOM node */ }
    }, 30);
  };

  useEffect(() => {
    if (pendingInsert) {
      const b = dRef.current.body;
      applyEdit(insertAt(b, b.length, (b && !b.endsWith('\n') ? '\n' : '') + pendingInsert + '\n'));
      onInsertConsumed();
    }
  }, [pendingInsert]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- inline suggestion (chip fallback; never edits the note by itself) ----------
  const aiOn = aiReady && d.aiEnabled;
  const [sugg, setSugg] = useState<{ text: string; at: number; base: string } | null>(null);
  const [suggBusy, setSuggBusy] = useState(false);
  const [suggErr, setSuggErr] = useState('');
  const [refresh, setRefresh] = useState(0);
  const dismissedBody = useRef<string | null>(null);
  const cache = useRef(new Map<string, string>());

  useEffect(() => {
    setSugg(null); setSuggErr('');
    const body = d.body, caret = sel.start;
    if (!aiOn || !st.inlineEnabled || mode !== 'edit' || assistant) return;
    if (sel.start !== sel.end || caret < 12 || !focused.current) return;
    if (body[caret] !== undefined && body[caret] !== '\n') return; // only at the end of a line
    if (body[caret - 1] === '\n' || /^\[.+\]$/.test(body.slice(lineBounds(body, caret).start, caret).trim())) return;
    if (refresh === 0 && dismissedBody.current === body) return;
    const ctl = new AbortController();
    const timer2 = setTimeout(async () => {
      const p = buildInline(noteRef.current && { ...noteRef.current, ...dRef.current }, body, caret, st);
      const key = `${st.model}|${st.suggestionLength}|${p.prompt}`;
      const hit = refresh === 0 ? cache.current.get(key) : undefined; // only reuse for the exact same context
      try {
        setSuggBusy(true);
        const text = hit ?? (await generate({
          apiKey, model: st.model, system: p.system, prompt: p.prompt, temperature: temperature(st),
          maxOutputTokens: p.maxOutputTokens, action: 'inline', signal: ctl.signal, budget: st.dailyBudget,
        }));
        if (ctl.signal.aborted) return;
        cache.current.set(key, text);
        setSugg({ text: text.replace(/^["“]|["”]$/g, ''), at: caret, base: body });
      } catch (e) {
        if (!ctl.signal.aborted) {
          const f = friendly(e);
          if (f.title !== 'No suggestion came back') setSuggErr(f.title);
        }
      } finally { if (!ctl.signal.aborted) setSuggBusy(false); }
    }, st.delayMs);
    return () => { clearTimeout(timer2); ctl.abort(); setSuggBusy(false); }; // stale requests are cancelled as soon as the text or cursor changes
  }, [d.body, sel.start, sel.end, aiOn, st.inlineEnabled, st.delayMs, st.model, st.suggestionLength, st.context, st.creativity, refresh, mode, !!assistant]); // eslint-disable-line react-hooks/exhaustive-deps

  const acceptSugg = () => {
    if (!sugg) return;
    const cur = dRef.current.body;
    if (cur !== sugg.base) { setSugg(null); return; } // text changed since the request: never insert stale text
    let txt = sugg.text;
    const prev = cur[sugg.at - 1];
    if (prev && !/\s/.test(prev) && /^[\p{L}\p{N}]/u.test(txt)) txt = ' ' + txt;
    const r = insertAt(cur, sugg.at, txt);
    dismissedBody.current = r.body;
    setSugg(null);
    applyEdit(r);
  };
  const dismissSugg = () => { dismissedBody.current = dRef.current.body; setSugg(null); setSuggErr(''); };

  // ---------- derived ----------
  const words = wordCount(d.body);
  const sections = useMemo(() => parseSections(d.body), [d.body]);
  const lineSyl = d.noteType === 'song' ? syllables(d.body.slice(lineBounds(d.body, sel.start).start, lineBounds(d.body, sel.start).end)) : 0;
  const hasSel = sel.end > sel.start;
  const folder = folders.find((f) => f.id === d.folderId);

  const doFind = () => {
    const q = findQ.toLowerCase();
    if (!q) return;
    const hay = d.body.toLowerCase();
    let i = hay.indexOf(q, findIdx.current + 1);
    if (i === -1) i = hay.indexOf(q);
    findIdx.current = i;
    if (i === -1) return flash('No matches');
    jumpTo(i); setTimeout(() => setSelection({ start: i, end: i + q.length }), 80);
  };
  const matchCount = findQ ? d.body.toLowerCase().split(findQ.toLowerCase()).length - 1 : 0;

  const share = async (md: boolean) => {
    const n = compose();
    const r = await shareText(n.title || 'Note', md ? noteToMarkdown(n, folders) : noteToText(n), `${(n.title || 'Note').replace(/[^\w -]/g, '')}.${md ? 'md' : 'txt'}`);
    flash(r === 'downloaded' ? 'Downloaded' : 'Shared');
  };

  const goBack = async () => { await flush(); onBack(); };

  return (
    <KeyboardAvoidingView style={[s.fill, { backgroundColor: t.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.bar}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back to notes" style={s.hit}><Text style={{ color: t.accent, fontSize: 17 }}>‹ Notes</Text></Pressable>
        <View style={s.barRight}>
          {undo && <Pressable onPress={doUndo} accessibilityRole="button" accessibilityLabel="Undo last change" style={s.hit}><Text style={{ color: t.accent, fontSize: 16 }}>↩ Undo</Text></Pressable>}
          {aiOn && <Pressable onPress={() => { setAssistant({ sel: selRef.current }); }} accessibilityRole="button" accessibilityLabel="Open AI assistant" style={s.hit}><Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>✨ AI</Text></Pressable>}
          <Pressable onPress={() => setMenu(!menu)} accessibilityRole="button" accessibilityLabel="More actions" style={s.hit}><Text style={{ color: t.accent, fontSize: 20 }}>⋯</Text></Pressable>
        </View>
      </View>

      {menu && (
        <ScrollView style={[s.menu, { backgroundColor: t.card, borderColor: t.line }]} keyboardShouldPersistTaps="handled">
          <View style={s.wrap}>
            <Btn label={d.isPinned ? 'Unpin' : 'Pin'} onPress={() => patch({ isPinned: !d.isPinned })} />
            <Btn label="Duplicate" onPress={async () => { await flush(); onDuplicate(compose()); flash('Duplicated'); }} />
            <Btn label={d.noteType === 'song' ? 'Make standard note' : 'Make song draft'} onPress={() => { patch({ noteType: d.noteType === 'song' ? 'standard' : 'song' }); if (d.noteType !== 'song') setSongOpen(true); }} />
            <Btn label="Find in note" onPress={() => setFindOpen(!findOpen)} />
          </View>
          <Label>Folder</Label>
          <ChipRow style={{ paddingHorizontal: 0 }}>
            <Chip label="None" active={!d.folderId} onPress={() => patch({ folderId: null })} />
            {folders.map((f) => <Chip key={f.id} label={f.name} active={d.folderId === f.id} onPress={() => patch({ folderId: f.id })} />)}
          </ChipRow>
          <Label>Tags</Label>
          <View style={s.wrap}>{d.tags.map((x) => <Chip key={x} label={`#${x} ✕`} a11y={`Remove tag ${x}`} onPress={() => patch({ tags: d.tags.filter((y) => y !== x) })} />)}</View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Input value={tagDraft} onChangeText={setTagDraft} placeholder="Add tag" autoCapitalize="none" style={{ flex: 1 }} onSubmitEditing={() => { const x = tagDraft.trim().replace(/^#/, ''); if (x && !d.tags.includes(x)) patch({ tags: [...d.tags, x] }); setTagDraft(''); }} />
            <Btn label="Add" disabled={!tagDraft.trim()} onPress={() => { const x = tagDraft.trim().replace(/^#/, ''); if (x && !d.tags.includes(x)) patch({ tags: [...d.tags, x] }); setTagDraft(''); }} />
          </View>
          <Label>Share / export</Label>
          <View style={s.wrap}>
            <Btn label="Markdown" onPress={() => share(true)} />
            <Btn label="Plain text" onPress={() => share(false)} />
            <Btn label="Phrase Bank" onPress={async () => { await flush(); onOpenPhrases(); }} />
            {hasSel && <Btn label="Save selection to Phrase Bank" onPress={() => { onSavePhrase(d.body.slice(sel.start, sel.end), note.id); flash('Saved to Phrase Bank'); }} />}
          </View>
          <SwitchRow label="Allow AI on this note" value={d.aiEnabled} onChange={(v) => patch({ aiEnabled: v })} />
          <View style={{ alignSelf: 'flex-start', marginBottom: 8 }}>
            <Btn label="Delete note" kind="danger" onPress={async () => { if (await confirmAction('Move this note to Recently Deleted?', 'Delete')) { await flush(); onDelete(compose()); } }} />
          </View>
        </ScrollView>
      )}

      {findOpen && (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 6, alignItems: 'center' }}>
          <Input value={findQ} onChangeText={(v) => { setFindQ(v); findIdx.current = -1; }} placeholder="Find in note" style={{ flex: 1 }} onSubmitEditing={doFind} autoCapitalize="none" />
          <Text style={{ color: t.sub }}>{findQ ? matchCount : ''}</Text>
          <Btn label="Next" onPress={doFind} />
        </View>
      )}

      <TextInput value={d.title} onChangeText={(v) => patch({ title: v })} placeholder="Title" placeholderTextColor={t.sub}
        style={[s.title, { color: t.text }]} accessibilityLabel="Note title" returnKeyType="next" />

      {d.noteType === 'song' && (
        <>
          <ChipRow>
            <Chip label={songOpen ? '▾ Song details' : '▸ Song details'} onPress={() => setSongOpen(!songOpen)} />
            {sections.map((x, i) => <Chip key={i} label={x.label} onPress={() => jumpTo(x.start)} />)}
          </ChipRow>
          {songOpen && <SongPanel song={d.song} body={d.body} caret={sel.start} onSong={(p: Partial<SongMeta>) => patch({ song: { ...dRef.current.song, ...p } })} onBody={(b) => patch({ body: b })} onJump={jumpTo} />}
        </>
      )}

      {mode === 'edit' ? (
        <TextInput
          ref={inputRef} value={d.body}
          onChangeText={(v) => patch({ body: v })}
          onSelectionChange={(e) => { const x = e.nativeEvent.selection; selRef.current = x; setSel(x); }}
          selection={forced}
          onFocus={() => { focused.current = true; }}
          onBlur={() => { focused.current = false; flush(); }}
          onKeyPress={(e: any) => {
            const k = e.nativeEvent.key;
            if (sugg && k === 'Tab') { e.preventDefault?.(); acceptSugg(); }
            else if (k === 'Escape') dismissSugg();
          }}
          placeholder={d.noteType === 'song' ? 'Start writing your song…' : 'Start writing…'} placeholderTextColor={t.sub}
          multiline textAlignVertical="top" autoFocus={!note.title && !note.body}
          style={[s.body, { color: t.text }]} accessibilityLabel="Note body" scrollEnabled
        />
      ) : (
        <ScrollView style={{ flex: 1 }}><MarkdownView source={d.body} /></ScrollView>
      )}

      {mode === 'edit' && hasSel && (
        <ChipRow>
          {aiOn && SELECTION_ACTIONS.map((a) => <Chip key={a.id} label={`✨ ${a.label}`} onPress={() => setAssistant({ sel: selRef.current, action: a })} />)}
          <Chip label="Copy" onPress={async () => { try { await navigator.clipboard.writeText(d.body.slice(sel.start, sel.end)); flash('Copied'); } catch { /* blocked */ } }} />
        </ChipRow>
      )}

      {(sugg || suggBusy || suggErr) && mode === 'edit' && !hasSel && (
        <View style={[s.sugg, { backgroundColor: t.card, borderColor: t.line }]}>
          {sugg ? (
            <>
              <Pressable onPress={acceptSugg} accessibilityRole="button" accessibilityLabel={`Accept suggestion: ${sugg.text}`} style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ color: t.sub, fontStyle: 'italic' }}>✨ {sugg.text}</Text>
              </Pressable>
              <Btn label="Accept" kind="primary" onPress={acceptSugg} />
              <Btn label="↻" a11y="Another suggestion" onPress={() => setRefresh((x) => x + 1)} />
              <Btn label="✕" a11y="Dismiss suggestion" onPress={dismissSugg} />
            </>
          ) : suggBusy ? <Text style={{ color: t.sub }}>✨ Thinking… (sending nearby text to Gemini)</Text> : <Text style={{ color: t.danger }}>✨ {suggErr}</Text>}
        </View>
      )}

      {toast ? <Text style={[s.toast, { backgroundColor: t.text, color: t.bg }]}>{toast}</Text> : null}

      <View style={[s.footer, { borderTopColor: t.line }]}>
        <ChipRow style={{ paddingVertical: 0 }}>
          <Chip label={mode === 'edit' ? 'Preview' : 'Edit'} onPress={() => setMode(mode === 'edit' ? 'preview' : 'edit')} />
          {mode === 'edit' && <Chip label={showFmt ? 'Aa ▾' : 'Aa ▸'} a11y="Toggle formatting toolbar" onPress={() => setShowFmt(!showFmt)} />}
          {mode === 'edit' && showFmt && FMT.map((f) => <Chip key={f.a11y} label={f.label} a11y={f.a11y} onPress={() => applyEdit(f.run(d.body, selRef.current))} />)}
        </ChipRow>
        <View style={s.meta}>
          <Text style={{ color: t.sub, fontSize: 13 }}>{words} words · {d.body.length} chars{d.noteType === 'song' && lineSyl ? ` · line ≈${lineSyl} syl` : ''}{folder ? ` · ${folder.name}` : ''}</Text>
          <Text style={{ color: status === 'error' ? t.danger : t.sub, fontSize: 13 }}>{status === 'saved' ? 'Saved' : status === 'saving' ? 'Saving…' : 'Save failed — will retry'}</Text>
        </View>
      </View>

      {assistant && (
        <AssistantSheet
          note={{ ...note, ...d }} body={d.body} sel={assistant.sel} initial={assistant.action}
          onClose={() => setAssistant(null)}
          onReplace={(text) => { applyEdit(replaceRange(dRef.current.body, assistant.sel, text.replace(/^\d+\.\s*/, ''))); setAssistant(null); }}
          onInsertBelow={(text) => { const at = lineBounds(dRef.current.body, assistant.sel.end).end; applyEdit(insertAt(dRef.current.body, at, '\n' + text)); setAssistant(null); }}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8 },
  barRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hit: { paddingHorizontal: 8, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  menu: { maxHeight: 360, marginHorizontal: 16, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  title: { fontSize: 28, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 8, ...({ outlineStyle: 'none' } as object) },
  body: { flex: 1, fontSize: 18, lineHeight: 26, paddingHorizontal: 16, paddingTop: 8, ...({ outlineStyle: 'none' } as object) },
  sugg: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 6, padding: 8, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  toast: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, overflow: 'hidden', marginBottom: 6 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6, paddingBottom: 10 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 4 },
});
