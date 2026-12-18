import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Note, matches, previewTitle } from '../data/notes';
import { useTheme } from '../theme';

type Props = {
  notes: Note[];
  onOpen: (id: string) => void;
  onCreate: () => void;
  onRestore: (id: string) => void;
  onPurge: (id: string) => void;
};
type Tab = 'all' | 'pinned' | 'deleted';

const fmt = (t: number) => {
  const d = new Date(t);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString();
};

export function NoteList({ notes, onOpen, onCreate, onRestore, onPurge }: Props) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('all');

  const data = useMemo(() => {
    const base = notes.filter((n) =>
      tab === 'deleted' ? n.isDeleted : !n.isDeleted && (tab !== 'pinned' || n.isPinned));
    return base.filter((n) => matches(n, q)).sort((a, b) =>
      Number(b.isPinned) - Number(a.isPinned) || b.updatedAt - a.updatedAt);
  }, [notes, q, tab]);

  return (
    <View style={[s.fill, { backgroundColor: t.bg }]}>
      <Text style={[s.h1, { color: t.text }]}>VerseNote</Text>
      <TextInput
        value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={t.sub}
        style={[s.search, { backgroundColor: t.card, color: t.text }, { outlineStyle: 'none' } as object]}
        accessibilityLabel="Search notes"
      />
      <View style={s.tabs}>
        {(['all', 'pinned', 'deleted'] as Tab[]).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="button"
            style={[s.tab, tab === k && { backgroundColor: t.accent }]}>
            <Text style={{ color: tab === k ? '#fff' : t.text, fontWeight: '600' }}>
              {k === 'all' ? 'All Notes' : k === 'pinned' ? 'Pinned' : 'Recently Deleted'}
            </Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={data}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListEmptyComponent={
          <Text style={[s.empty, { color: t.sub }]}>
            {q ? 'No matching notes.' : tab === 'deleted' ? 'Nothing deleted.' : 'No notes yet. Tap + to start writing.'}
          </Text>
        }
        renderItem={({ item: n }) => (
          <Pressable onPress={() => (n.isDeleted ? undefined : onOpen(n.id))}
            style={[s.row, { backgroundColor: t.card }]} accessibilityRole="button">
            <Text numberOfLines={1} style={[s.title, { color: t.text }]}>
              {n.isPinned ? '📌 ' : ''}{previewTitle(n)}
            </Text>
            <Text numberOfLines={2} style={{ color: t.sub, marginTop: 2 }}>
              {fmt(n.updatedAt)}  {n.body.replace(/\s+/g, ' ').slice(0, 100) || 'No additional text'}
            </Text>
            {n.isDeleted && (
              <View style={s.actions}>
                <Pressable onPress={() => onRestore(n.id)}><Text style={{ color: t.accent, fontWeight: '600' }}>Restore</Text></Pressable>
                <Pressable onPress={() => onPurge(n.id)}><Text style={{ color: t.danger, fontWeight: '600' }}>Delete forever</Text></Pressable>
              </View>
            )}
          </Pressable>
        )}
      />
      {tab !== 'deleted' && (
        <Pressable onPress={onCreate} accessibilityLabel="New note" accessibilityRole="button"
          style={[s.fab, { backgroundColor: t.accent }]}>
          <Text style={s.fabText}>+</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  h1: { fontSize: 32, fontWeight: '700', paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8 },
  search: { marginHorizontal: 16, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  row: { padding: 14, borderRadius: 12, marginBottom: 10 },
  title: { fontSize: 17, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 20, marginTop: 10 },
  empty: { textAlign: 'center', marginTop: 60, fontSize: 16 },
  fab: { position: 'absolute', right: 20, bottom: 28, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  fabText: { color: '#fff', fontSize: 32, marginTop: -2 },
});
