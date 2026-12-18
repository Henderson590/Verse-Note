import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Note } from '../data/types';
import { friendly, generate } from '../services/gemini';
import { Action, PANEL_ACTIONS, buildAssistant, temperature } from '../services/prompts';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme';
import { Btn, Chip, Input, Label } from './ui';
import type { Sel } from '../lib/text';

type Props = {
  note: Note; body: string; sel: Sel; initial?: Action;
  onClose: () => void;
  onReplace: (text: string) => void;
  onInsertBelow: (text: string) => void;
};

export function AssistantSheet({ note, body, sel, initial, onClose, onReplace, onInsertBelow }: Props) {
  const t = useTheme();
  const { settings, apiKey } = useSettings();
  const [result, setResult] = useState('');
  const [err, setErr] = useState<{ title: string; hint: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [free, setFree] = useState('');
  const [last, setLast] = useState<{ action?: Action; freeform?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const hasSel = sel.end > sel.start;

  const run = useCallback(async (q: { action?: Action; freeform?: string }) => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setLast(q); setBusy(true); setErr(null); setResult('');
    try {
      const p = buildAssistant({ note, body, sel, s: settings, ...q });
      const text = await generate({
        apiKey, model: settings.model, system: p.system, prompt: p.prompt, temperature: temperature(settings),
        maxOutputTokens: p.maxOutputTokens, action: q.action?.id ?? 'freeform', signal: c.signal, timeoutMs: 30000, budget: settings.dailyBudget,
      });
      if (!c.signal.aborted) setResult(text);
    } catch (e) {
      if (!c.signal.aborted) setErr(friendly(e));
    } finally { if (!c.signal.aborted) setBusy(false); }
  }, [note, body, sel, settings, apiKey]);

  useEffect(() => { if (initial) run({ action: initial }); return () => ctl.current?.abort(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = async () => {
    try { await navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };
  const actions = PANEL_ACTIONS.filter((a) => !a.song || note.noteType === 'song');

  return (
    <View style={s.overlay}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close assistant" />
      <View style={[s.sheet, { backgroundColor: t.bg, borderColor: t.line }]}>
        <View style={s.head}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>Assistant</Text>
          <Btn label="Close" onPress={() => { ctl.current?.abort(); onClose(); }} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 0 }}>
          <Text style={{ color: t.sub, fontSize: 13 }}>
            {hasSel ? `Working on your selection (“${body.slice(sel.start, Math.min(sel.end, sel.start + 40))}${sel.end - sel.start > 40 ? '…' : ''}”)` : 'Working on the current line. Select text to target something specific.'}
          </Text>
          <View style={s.wrap}>
            {actions.map((a) => <Chip key={a.id} label={a.label} active={last?.action?.id === a.id} onPress={() => run({ action: a })} />)}
          </View>
          <Label>Ask for something else</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input value={free} onChangeText={setFree} placeholder="e.g. make the second line darker" style={{ flex: 1 }} accessibilityLabel="Freeform prompt" />
            <Btn label="Ask" kind="primary" disabled={!free.trim() || busy} onPress={() => run({ freeform: free.trim() })} />
          </View>

          {busy && (
            <View style={s.status}>
              <ActivityIndicator color={t.accent} />
              <Text style={{ color: t.sub, flex: 1 }}>Sending this text to Google Gemini…</Text>
              <Btn label="Cancel" onPress={() => { ctl.current?.abort(); setBusy(false); }} />
            </View>
          )}
          {err && (
            <View style={[s.box, { borderColor: t.danger }]}>
              <Text style={{ color: t.danger, fontWeight: '700' }}>{err.title}</Text>
              {err.hint ? <Text style={{ color: t.text, marginTop: 4 }}>{err.hint}</Text> : null}
            </View>
          )}
          {!!result && (
            <View style={[s.box, { borderColor: t.line, backgroundColor: t.card }]}>
              <Text selectable style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{result}</Text>
              <Text style={{ color: t.sub, fontSize: 12, marginTop: 8 }}>Preview only — nothing changes in your note until you choose.</Text>
              <View style={s.wrap}>
                {hasSel && <Btn label="Replace selection" kind="primary" onPress={() => onReplace(result)} />}
                <Btn label="Insert below" kind={hasSel ? 'plain' : 'primary'} onPress={() => onInsertBelow(result)} />
                <Btn label={copied ? 'Copied ✓' : 'Copy'} onPress={copy} />
                <Btn label="Regenerate" onPress={() => last && run(last)} disabled={busy} />
                <Btn label="Dismiss" onPress={() => setResult('')} />
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', zIndex: 50 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: '#0006' },
  sheet: { maxHeight: '82%', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingBottom: Platform.OS === 'web' ? 12 : 0 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  box: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 14 },
});
