import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { confirmAction } from '../lib/confirm';
import { exportAllZip, parseBackup, pickFile } from '../services/export';
import { friendly, testConnection } from '../services/gemini';
import { clearLog, recentLog, todayCount, todayTokens } from '../services/usage';
import { MODEL_PRESETS, useSettings } from '../state/settings';
import { useTheme } from '../theme';
import { Btn, Chip, Input, Label, Seg, SwitchRow } from '../components/ui';
import type { Folder, Note, Phrase } from '../data/types';

type Props = {
  notes: Note[]; folders: Folder[]; phrases: Phrase[];
  onBack: () => void;
  onImport: (p: { notes: Note[]; folders: Folder[]; phrases: Phrase[] }) => Promise<string>;
};

export function Settings({ notes, folders, phrases, onBack, onImport }: Props) {
  const t = useTheme();
  const { settings: st, update, apiKey, setApiKey } = useSettings();
  const [draft, setDraft] = useState('');
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [customModel, setCustomModel] = useState(MODEL_PRESETS.includes(st.model) ? '' : st.model);

  const test = async (key: string) => {
    setBusy(true); setMsg(null);
    try {
      await testConnection(key, st.model);
      setMsg({ ok: true, text: `Connected. “${st.model}” responded.` });
      return true;
    } catch (e) {
      const f = friendly(e);
      setMsg({ ok: false, text: `${f.title}. ${f.hint}` });
      return false;
    } finally { setBusy(false); setTick((x) => x + 1); }
  };

  const saveKey = async () => {
    const k = draft.trim();
    if (!k) return;
    if (await test(k)) { setApiKey(k); update({ aiEnabled: true }); setDraft(''); }
  };

  const importFile = async () => {
    const f = await pickFile('.json,.zip,application/json,application/zip');
    if (!f) return;
    try {
      const parsed = parseBackup(f.bytes, f.name);
      setMsg({ ok: true, text: await onImport(parsed) });
    } catch (e: any) { setMsg({ ok: false, text: e?.message ?? 'Import failed.' }); }
  };

  const log = recentLog(8);
  void tick;

  return (
    <View style={[s.fill, { backgroundColor: t.bg }]}>
      <View style={s.bar}><Pressable onPress={onBack} accessibilityRole="button"><Text style={{ color: t.accent, fontSize: 17 }}>‹ Notes</Text></Pressable></View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        <Text style={[s.h1, { color: t.text }]}>Settings</Text>

        <Label>Appearance</Label>
        <Text style={{ color: t.sub }}>Follows your phone’s light/dark setting and text size.</Text>

        <Label>AI — Google Gemini (free tier)</Label>
        <Text style={{ color: t.sub, lineHeight: 20 }}>
          1. Create a free key in Google AI Studio.{'\n'}2. Keep the project on the free tier — never add billing.{'\n'}3. Paste the key below.
        </Text>
        <View style={{ marginTop: 8, alignSelf: 'flex-start' }}>
          <Btn label="Open Google AI Studio ↗" onPress={() => Linking.openURL('https://aistudio.google.com/apikey')} />
        </View>
        <Text style={{ color: t.sub, marginTop: 10, lineHeight: 20 }}>
          Privacy: text you send to AI leaves your device and is processed by Google. Free-tier data terms can differ from paid terms — check Google’s current terms before sending private writing. Only the text needed for each request is sent, never your whole library. AI stays off until you add a key.
        </Text>
        <Text style={{ color: t.sub, marginTop: 10, lineHeight: 20 }}>
          Your key is stored in this browser on this device only (the web has no Keychain). Anyone with access to your unlocked phone could find it, so don’t share this site with your key saved in it.
        </Text>

        {apiKey ? (
          <View style={{ marginTop: 12, gap: 8 }}>
            <Text style={{ color: t.text }}>Key saved: ••••{apiKey.slice(-4)}</Text>
            <View style={s.wrap}>
              <Btn label={busy ? 'Testing…' : 'Test connection'} onPress={() => test(apiKey)} disabled={busy} />
              <Btn label="Remove key" kind="danger" onPress={async () => { if (await confirmAction('Remove your API key from this device?', 'Remove')) { setApiKey(''); setMsg(null); } }} />
            </View>
          </View>
        ) : (
          <View style={{ marginTop: 12, gap: 8 }}>
            <Input value={draft} onChangeText={setDraft} placeholder="Paste Gemini API key" secureTextEntry={!show}
              autoCapitalize="none" autoCorrect={false} accessibilityLabel="Gemini API key" />
            <View style={s.wrap}>
              <Btn label={show ? 'Hide' : 'Show'} onPress={() => setShow(!show)} />
              <Btn label={busy ? 'Testing…' : 'Save & test'} kind="primary" onPress={saveKey} disabled={busy || !draft.trim()} />
            </View>
          </View>
        )}
        {msg && <Text style={{ color: msg.ok ? t.accent : t.danger, marginTop: 10, lineHeight: 20 }}>{msg.ok ? '✓ ' : '⚠ '}{msg.text}</Text>}

        <SwitchRow label="Enable AI features" sub={apiKey ? undefined : 'Add and test a key first'} value={st.aiEnabled && !!apiKey} onChange={(v) => apiKey && update({ aiEnabled: v })} />
        <SwitchRow label="Pause AI" sub="Stops all requests until you resume" value={st.paused} onChange={(v) => update({ paused: v })} />
        <SwitchRow label="Inline suggestions" sub="Shows a suggestion chip after you pause typing" value={st.inlineEnabled} onChange={(v) => update({ inlineEnabled: v })} />

        <Label>Suggestion length</Label>
        <Seg value={st.suggestionLength} onChange={(v) => update({ suggestionLength: v })} options={[{ v: 'short', label: 'Short' }, { v: 'medium', label: 'Medium' }, { v: 'long', label: 'Long' }]} />
        <Label>Suggestion delay</Label>
        <Seg value={String(st.delayMs)} onChange={(v) => update({ delayMs: Number(v) })} options={[{ v: '800', label: '0.8s' }, { v: '1200', label: '1.2s' }, { v: '2000', label: '2s' }, { v: '3000', label: '3s' }]} />
        <Label>Creativity</Label>
        <Seg value={st.creativity} onChange={(v) => update({ creativity: v })} options={[{ v: 'low', label: 'Low' }, { v: 'balanced', label: 'Balanced' }, { v: 'high', label: 'High' }]} />
        <Label>Context sent to AI</Label>
        <Seg value={st.context} onChange={(v) => update({ context: v })} options={[{ v: 'minimal', label: 'Minimal' }, { v: 'balanced', label: 'Balanced' }, { v: 'more', label: 'More' }]} />
        <SwitchRow label="Preserve my style" sub="Keep my vocabulary, tone and line length" value={st.preserveStyle} onChange={(v) => update({ preserveStyle: v })} />
        <Label>Language</Label>
        <Input value={st.language} onChangeText={(v) => update({ language: v })} placeholder="English" />

        <Label>Model</Label>
        <Text style={{ color: t.sub, marginBottom: 8, lineHeight: 20 }}>
          Pick a model that’s free for your project in AI Studio. The app never switches models on its own. Free-tier availability is controlled by Google and can change.
        </Text>
        <View style={s.wrap}>
          {MODEL_PRESETS.map((m) => <Chip key={m} label={m} active={st.model === m} onPress={() => { update({ model: m }); setCustomModel(''); }} />)}
        </View>
        <Input value={customModel} onChangeText={(v) => { setCustomModel(v); if (v.trim()) update({ model: v.trim() }); }} placeholder="Or type another model ID" autoCapitalize="none" autoCorrect={false} style={{ marginTop: 8 }} />
        <Text style={{ color: t.sub, marginTop: 6 }}>In use: {st.model}</Text>

        <Label>Daily AI request budget</Label>
        <Seg value={String(st.dailyBudget)} onChange={(v) => update({ dailyBudget: Number(v) })} options={[{ v: '25', label: '25' }, { v: '50', label: '50' }, { v: '100', label: '100' }, { v: '250', label: '250' }]} />
        <Text style={{ color: t.text, marginTop: 10 }}>Today: {todayCount()} requests (~{todayTokens()} tokens)</Text>
        <Text style={{ color: t.sub, marginTop: 4, lineHeight: 20 }}>This is a local estimate, not Google’s meter. Your real limits are on Google AI Studio’s usage page.</Text>
        {log.length > 0 && (
          <View style={{ marginTop: 8 }}>
            {log.map((e) => (
              <Text key={e.id} style={{ color: e.status === 'ok' ? t.sub : t.danger, fontSize: 13 }}>
                {new Date(e.ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {e.action} · {e.status}{e.code ? ` (${e.code})` : ''}
              </Text>
            ))}
            <View style={{ marginTop: 6, alignSelf: 'flex-start' }}><Btn label="Clear activity" onPress={() => { clearLog(); setTick((x) => x + 1); }} /></View>
          </View>
        )}

        <Label>Recently Deleted</Label>
        <Seg value={String(st.retentionDays)} onChange={(v) => update({ retentionDays: Number(v) })} options={[{ v: '7', label: '7 days' }, { v: '30', label: '30 days' }, { v: '90', label: '90 days' }]} />

        <Label>Backup</Label>
        <View style={s.wrap}>
          <Btn label="Export all (ZIP)" onPress={() => exportAllZip(notes, folders, phrases)} />
          <Btn label="Import backup" onPress={importFile} />
        </View>
        <Text style={{ color: t.sub, marginTop: 8, lineHeight: 20 }}>The ZIP has readable Markdown files plus a backup.json you can import later. Export now and then — iOS can clear website storage.</Text>

        <Label>About</Label>
        <Text style={{ color: t.sub, lineHeight: 20 }}>VerseNote · notes stay on this device · no account, no sync.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 }, bar: { padding: 16 }, h1: { fontSize: 32, fontWeight: '700' }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
