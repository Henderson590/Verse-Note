import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Note, loadNotes, newNote, purgeNote, saveNote } from './src/data/notes';
import { Editor } from './src/screens/Editor';
import { NoteList } from './src/screens/NoteList';
import { useTheme } from './src/theme';

export default function App() {
  const t = useTheme();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => { loadNotes().then(setNotes).catch(() => setNotes([])); }, []);

  const upsert = useCallback(async (n: Note) => {
    await saveNote(n); // throws on failure so the editor can show it
    setNotes((cur) => {
      const rest = (cur ?? []).filter((x) => x.id !== n.id);
      return [n, ...rest];
    });
  }, []);

  if (!notes) {
    return <View style={[s.fill, { backgroundColor: t.bg }]}><Text style={{ color: t.sub, margin: 40 }}>Loading…</Text></View>;
  }

  const open = notes.find((n) => n.id === openId);

  return (
    <SafeAreaView style={[s.fill, { backgroundColor: t.bg }]}>
      <StatusBar barStyle="default" />
      {open ? (
        <Editor
          key={open.id}
          note={open}
          onSave={upsert}
          onBack={() => setOpenId(null)}
          onTogglePin={(n) => upsert({ ...n, updatedAt: Date.now() })}
          onDelete={async (n) => { await upsert({ ...n, isDeleted: true, deletedAt: Date.now() }); setOpenId(null); }}
        />
      ) : (
        <NoteList
          notes={notes}
          onOpen={setOpenId}
          onCreate={async () => { const n = newNote(); await upsert(n); setOpenId(n.id); }}
          onRestore={(id) => { const n = notes.find((x) => x.id === id); if (n) upsert({ ...n, isDeleted: false, deletedAt: null }); }}
          onPurge={async (id) => { await purgeNote(id); setNotes((c) => (c ?? []).filter((x) => x.id !== id)); }}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({ fill: { flex: 1 } });
