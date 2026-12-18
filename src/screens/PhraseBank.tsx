import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Btn, Input } from '../components/ui';
import type { Phrase } from '../data/types';
import { confirmAction } from '../lib/confirm';
import { useTheme } from '../theme';

type Props = {
  phrases: Phrase[]; onBack: () => void; onAdd: (text: string, tags: string[]) => void;
  onDelete: (id: string) => void; onInsert?: (text: string) => void;
};

export function PhraseBank({ phrases, onBack, onAdd, onDelete, onInsert }: Props) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return phrases.filter((p) => !s || p.text.toLowerCase().includes(s) || p.tags.some((x) => x.toLowerCase().includes(s))).sort((a, b) => b.createdAt - a.createdAt);
  }, [phrases, q]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ padding: 16 }}>
        <Text style={{ color: t.accent, fontSize: 17 }}>{onInsert ? '‹ Back to note' : '‹ Notes'}</Text>
      </Pressable>
      <Text style={{ color: t.text, fontSize: 32, fontWeight: '700', paddingHorizontal: 16 }}>Phrase Bank</Text>
      <View style={{ padding: 16, gap: 8 }}>
        <Input value={text} onChangeText={setText} placeholder="Save a hook, phrase or fragment…" multiline accessibilityLabel="New phrase" />
        <Input value={tags} onChangeText={setTags} placeholder="Tags (comma separated)" autoCapitalize="none" />
        <View style={{ alignSelf: 'flex-start' }}>
          <Btn label="Save phrase" kind="primary" disabled={!text.trim()} onPress={() => { onAdd(text.trim(), tags.split(',').map((x) => x.trim()).filter(Boolean)); setText(''); setTags(''); }} />
        </View>
        <Input value={q} onChangeText={setQ} placeholder="Search phrases and tags" accessibilityLabel="Search phrases" />
      </View>
      <FlatList data={list} keyExtractor={(p) => p.id} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}
        ListEmptyComponent={<Text style={{ color: t.sub, textAlign: 'center', marginTop: 40 }}>No phrases yet. Save lines you don’t want to lose.</Text>}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: t.card, padding: 14, borderRadius: 12, marginBottom: 10 }}>
            <Text selectable style={{ color: t.text, fontSize: 17 }}>{item.text}</Text>
            {item.tags.length > 0 && <Text style={{ color: t.sub, marginTop: 4 }}>{item.tags.map((x) => `#${x}`).join(' ')}</Text>}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {onInsert && <Btn label="Insert into note" kind="primary" onPress={() => onInsert(item.text)} />}
              <Btn label="Delete" kind="danger" onPress={async () => { if (await confirmAction('Delete this phrase?', 'Delete')) onDelete(item.id); }} />
            </View>
          </View>
        )} />
    </View>
  );
}
