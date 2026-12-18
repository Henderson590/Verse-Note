import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SongMeta, SongStatus } from '../data/types';
import { confirmAction } from '../lib/confirm';
import { SECTION_RE, lineBounds, parseSections, syllables } from '../lib/text';
import { WRITING_PROMPTS } from '../services/prompts';
import { useTheme } from '../theme';
import { Btn, Chip, ChipRow, Input, Label } from './ui';

const TYPES = ['Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Breakdown', 'Outro'];
const STATUSES: SongStatus[] = ['Idea', 'Draft', 'In Progress', 'Finished'];

type Props = {
  song: SongMeta; body: string; caret: number;
  onSong: (p: Partial<SongMeta>) => void;
  onBody: (body: string) => void;
  onJump: (pos: number) => void;
};

export function SongPanel({ song, body, caret, onSong, onBody, onJump }: Props) {
  const t = useTheme();
  const [custom, setCustom] = useState('');
  const [prompt, setPrompt] = useState('');
  const sections = useMemo(() => parseSections(body), [body]);

  // Reordering works on plain text blocks, so sections stay fully editable text.
  const rebuild = (blocks: string[], pre: string) =>
    onBody((pre.trimEnd() ? pre.trimEnd() + '\n\n' : '') + blocks.map((b) => b.trimEnd()).join('\n\n') + '\n');
  const parts = () => ({ pre: sections.length ? body.slice(0, sections[0].start) : body, blocks: sections.map((x) => body.slice(x.start, x.end)) });

  const addSection = (label: string) => {
    const base = body.trimEnd();
    onBody((base ? base + '\n\n' : '') + `[${label}]\n`);
  };
  const addType = (type: string) => {
    const n = type === 'Verse' ? sections.filter((x) => /^Verse/i.test(x.label)).length + 1 : 0;
    addSection(n ? `${type} ${n}` : type);
  };
  const move = (i: number, dir: -1 | 1) => {
    const { pre, blocks } = parts(); const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
    rebuild(blocks, pre);
  };
  const dup = (i: number) => { const { pre, blocks } = parts(); blocks.splice(i + 1, 0, blocks[i]); rebuild(blocks, pre); };
  const remove = async (i: number) => {
    if (!(await confirmAction(`Remove section “${sections[i].label}” and its lyrics?`, 'Remove'))) return;
    const { pre, blocks } = parts(); blocks.splice(i, 1); rebuild(blocks, pre);
  };

  const here = lineBounds(body, caret);
  const secIdx = [...sections].reverse().findIndex((x) => x.start <= caret);
  const cur = secIdx === -1 ? null : sections[sections.length - 1 - secIdx];
  const lines = (cur ? body.slice(cur.start, cur.end) : body.slice(here.start, here.end)).split('\n').filter((l) => l.trim() && !SECTION_RE.test(l));
  const counts = lines.map((l) => syllables(l));

  return (
    <ScrollView style={[s.panel, { backgroundColor: t.card, borderColor: t.line }]} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
      <Label>Song details (all optional)</Label>
      <View style={s.grid}>
        <Input style={s.half} value={song.artistName} onChangeText={(v) => onSong({ artistName: v })} placeholder="Artist" />
        <Input style={s.half} value={song.genre} onChangeText={(v) => onSong({ genre: v })} placeholder="Genre" />
        <Input style={s.half} value={song.mood} onChangeText={(v) => onSong({ mood: v })} placeholder="Mood" />
        <Input style={s.half} value={song.key} onChangeText={(v) => onSong({ key: v })} placeholder="Key" />
        <Input style={s.half} value={song.bpm} onChangeText={(v) => onSong({ bpm: v.replace(/[^0-9]/g, '') })} placeholder="BPM" keyboardType="number-pad" />
        <Input style={s.half} value={song.timeSignature} onChangeText={(v) => onSong({ timeSignature: v })} placeholder="Time sig (4/4)" />
      </View>
      <Input value={song.theme} onChangeText={(v) => onSong({ theme: v })} placeholder="Theme — what is this song about?" style={{ marginTop: 8 }} />
      <ChipRow style={{ paddingHorizontal: 0, marginTop: 6 }}>
        {STATUSES.map((x) => <Chip key={x} label={x} active={song.status === x} onPress={() => onSong({ status: x })} />)}
      </ChipRow>

      <Label>Sections</Label>
      {sections.length === 0 && <Text style={{ color: t.sub, marginBottom: 6 }}>Optional — you can write in one continuous document.</Text>}
      {sections.map((x, i) => (
        <View key={i} style={s.secRow}>
          <Text onPress={() => onJump(x.start)} accessibilityRole="button" style={{ color: t.accent, fontWeight: '700', flex: 1, fontSize: 16 }}>{x.label}</Text>
          <Btn label="↑" a11y="Move section up" onPress={() => move(i, -1)} disabled={i === 0} />
          <Btn label="↓" a11y="Move section down" onPress={() => move(i, 1)} disabled={i === sections.length - 1} />
          <Btn label="⧉" a11y="Duplicate section" onPress={() => dup(i)} />
          <Btn label="✕" a11y="Remove section" kind="danger" onPress={() => remove(i)} />
        </View>
      ))}
      <ChipRow style={{ paddingHorizontal: 0 }}>
        {TYPES.map((x) => <Chip key={x} label={`+ ${x}`} onPress={() => addType(x)} />)}
      </ChipRow>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        <Input value={custom} onChangeText={setCustom} placeholder="Custom section name" style={{ flex: 1 }} />
        <Btn label="Add" disabled={!custom.trim()} onPress={() => { addSection(custom.trim()); setCustom(''); }} />
      </View>
      <Text style={{ color: t.sub, fontSize: 12, marginTop: 6 }}>To rename a section, edit its [label] line in the lyrics.</Text>

      <Label>Syllables (estimate)</Label>
      {lines.length === 0 ? <Text style={{ color: t.sub }}>Write a line to see counts.</Text> : (
        <View>
          {lines.slice(0, 12).map((l, i) => (
            <Text key={i} numberOfLines={1} style={{ color: t.text, fontSize: 14 }}>
              <Text style={{ color: t.accent, fontWeight: '700' }}>≈{counts[i]}  </Text>{l}
            </Text>
          ))}
          <Text style={{ color: t.sub, fontSize: 12, marginTop: 4 }}>Counts are rough estimates{cur ? ` for ${cur.label}` : ''}.</Text>
        </View>
      )}

      <Label>Scratchpad</Label>
      <Input value={song.scratchpad} onChangeText={(v) => onSong({ scratchpad: v })} placeholder="Loose ideas that aren’t in the song yet…" multiline style={{ minHeight: 80 }} />

      <Label>Stuck?</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Btn label="Writing prompt" onPress={() => setPrompt(WRITING_PROMPTS[Math.floor(Math.random() * WRITING_PROMPTS.length)])} />
        <Text style={{ color: t.text, flex: 1 }}>{prompt}</Text>
      </View>
      <View style={{ height: 12 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  panel: { maxHeight: 340, marginHorizontal: 16, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { flexGrow: 1, flexBasis: '45%' },
  secRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
});
