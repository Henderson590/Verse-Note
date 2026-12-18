import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Btn, Chip, ChipRow, Input } from '../components/ui';
import { matches, previewTitle } from '../data/store';
import type { Folder, Note } from '../data/types';
import { useTheme } from '../theme';

type Props = {
  notes: Note[]; folders: Folder[];
  onOpen: (id: string) => void; onCreate: (folderId: string | null, song: boolean) => void;
  onRestore: (id: string) => void; onPurge: (id: string) => void;
  onSettings: () => void; onPhrases: () => void; onFolders: () => void;
  aiBadge: string;
};
type Filter = 'all' | 'pinned' | 'songs' | 'deleted' | { folder: string };
type Sort = 'edited' | 'created' | 'title';

const fmt = (t: number) => {
  const d = new Date(t);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString();
};

export function NoteList({ notes, folders, onOpen, onCreate, onRestore, onPurge, onSettings, onPhrases, onFolders, aiBadge }: Props) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('edited');
  const [tag, setTag] = useState<string | null>(null);
  const [fabMenu, setFabMenu] = useState(false);

  const folderName = (id: string | null) => folders.find((f) => f.id === id)?.name ?? '';
  const allTags = useMemo(() => [...new Set(notes.filter((n) => !n.isDeleted).flatMap((n) => n.tags))].sort(), [notes]);
  const isF = (k: string) => filter === k;
  const folderId = typeof filter === 'object' ? filter.folder : null;

  const data = useMemo(() => {
    const base = notes.filter((n) => {
      if (filter === 'deleted') return n.isDeleted;
      if (n.isDeleted) return false;
      if (filter === 'pinned') return n.isPinned;
      if (filter === 'songs') return n.noteType === 'song';
      if (typeof filter === 'object') return n.folderId === filter.folder;
      return true;
    }).filter((n) => !tag || n.tags.includes(tag)).filter((n) => matches(n, q, folderName(n.folderId)));
    const cmp = {
      edited: (a: Note, b: Note) => b.updatedAt - a.updatedAt,
      created: (a: Note, b: Note) => b.createdAt - a.createdAt,
      title: (a: Note, b: Note) => previewTitle(a).localeCompare(previewTitle(b)),
    }[sort];
    return base.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || cmp(a, b));
  }, [notes, q, filter, sort, tag, folders]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[s.fill, { backgroundColor: t.bg }]}>
      <View style={s.head}>
        <Text style={[s.h1, { color: t.text }]}>VerseNote</Text>
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          {aiBadge ? <Text style={{ color: t.sub, fontSize: 12 }}>{aiBadge}</Text> : null}
          <Pressable onPress={onPhrases} accessibilityRole="button" accessibilityLabel="Phrase Bank" style={s.icon}><Text style={{ fontSize: 20 }}>💬</Text></Pressable>
          <Pressable onPress={onSettings} accessibilityRole="button" accessibilityLabel="Settings" style={s.icon}><Text style={{ fontSize: 20 }}>⚙️</Text></Pressable>
        </View>
      </View>
      <Input value={q} onChangeText={setQ} placeholder="Search notes, lyrics, tags" style={{ marginHorizontal: 16 }} accessibilityLabel="Search notes" />
      <ChipRow>
        <Chip label="All Notes" active={isF('all')} onPress={() => setFilter('all')} />
        <Chip label="Pinned" active={isF('pinned')} onPress={() => setFilter('pinned')} />
        <Chip label="Songwriting" active={isF('songs')} onPress={() => setFilter('songs')} />
        {folders.map((f) => <Chip key={f.id} label={`📁 ${f.name}`} active={folderId === f.id} onPress={() => setFilter({ folder: f.id })} />)}
        <Chip label="Manage folders" onPress={onFolders} />
        <Chip label="Recently Deleted" active={isF('deleted')} onPress={() => setFilter('deleted')} />
      </ChipRow>
      <ChipRow style={{ paddingTop: 0 }}>
        <Text style={{ color: t.sub }}>Sort:</Text>
        {(['edited', 'created', 'title'] as Sort[]).map((k) => <Chip key={k} label={k === 'edited' ? 'Edited' : k === 'created' ? 'Created' : 'Title'} active={sort === k} onPress={() => setSort(k)} />)}
        {allTags.map((x) => <Chip key={x} label={`#${x}`} active={tag === x} onPress={() => setTag(tag === x ? null : x)} />)}
      </ChipRow>
      {filter === 'deleted' && <Text style={{ color: t.sub, paddingHorizontal: 16 }}>Deleted notes are kept for a while, then removed for good.</Text>}

      <FlatList
        data={data} keyExtractor={(n) => n.id} contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        ListEmptyComponent={
          <Text style={[s.empty, { color: t.sub }]}>
            {q || tag ? 'No matching notes.' : filter === 'deleted' ? 'Nothing deleted.' : 'No notes yet. Tap + to start writing.'}
          </Text>
        }
        renderItem={({ item: n }) => (
          <Pressable onPress={() => (n.isDeleted ? undefined : onOpen(n.id))} style={[s.row, { backgroundColor: t.card }]} accessibilityRole="button" accessibilityLabel={`Open ${previewTitle(n)}`}>
            <Text numberOfLines={1} style={[s.title, { color: t.text }]}>{n.isPinned ? '📌 ' : ''}{n.noteType === 'song' ? '🎵 ' : ''}{previewTitle(n)}</Text>
            <Text numberOfLines={2} style={{ color: t.sub, marginTop: 2 }}>
              {fmt(n.updatedAt)}  {n.body.replace(/\[.+?\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100) || 'No additional text'}
            </Text>
            {(n.folderId || n.tags.length > 0) && (
              <Text numberOfLines={1} style={{ color: t.accent, marginTop: 4, fontSize: 13 }}>
                {n.folderId ? `📁 ${folderName(n.folderId)}  ` : ''}{n.tags.map((x) => `#${x}`).join(' ')}
              </Text>
            )}
            {n.isDeleted && (
              <View style={s.actions}>
                <Btn label="Restore" onPress={() => onRestore(n.id)} />
                <Btn label="Delete forever" kind="danger" onPress={() => onPurge(n.id)} />
              </View>
            )}
          </Pressable>
        )}
      />
      {filter !== 'deleted' && (
        <View style={s.fabWrap}>
          {fabMenu && (
            <View style={{ gap: 8, alignItems: 'flex-end' }}>
              <Btn label="🎵 Song draft" kind="primary" onPress={() => { setFabMenu(false); onCreate(folderId, true); }} />
              <Btn label="📝 Note" kind="primary" onPress={() => { setFabMenu(false); onCreate(folderId, false); }} />
            </View>
          )}
          <Pressable onPress={() => setFabMenu(!fabMenu)} accessibilityLabel="New note" accessibilityRole="button" style={[s.fab, { backgroundColor: t.accent }]}>
            <Text style={s.fabText}>{fabMenu ? '×' : '+'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  h1: { fontSize: 32, fontWeight: '700' },
  icon: { padding: 8, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  row: { padding: 14, borderRadius: 12, marginBottom: 10 },
  title: { fontSize: 17, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  empty: { textAlign: 'center', marginTop: 60, fontSize: 16 },
  fabWrap: { position: 'absolute', right: 20, bottom: 28, alignItems: 'flex-end', gap: 10 },
  fab: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  fabText: { color: '#fff', fontSize: 32, marginTop: -2 },
});
