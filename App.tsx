import React, { useCallback, useEffect, useState } from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Btn } from './src/components/ui';
import { Folder, Note, Phrase } from './src/data/types';
import { All, loadAll, newNote, removeRecord, saveFolder, saveNote, savePhrase, uid } from './src/data/store';
import { confirmAction } from './src/lib/confirm';
import { Editor } from './src/screens/Editor';
import { Folders } from './src/screens/Folders';
import { NoteList } from './src/screens/NoteList';
import { PhraseBank } from './src/screens/PhraseBank';
import { Settings } from './src/screens/Settings';
import { SettingsProvider, loadSettings, useSettings } from './src/state/settings';
import { useTheme } from './src/theme';

type Screen = 'list' | 'editor' | 'settings' | 'phrases' | 'folders';
const WELCOME_KEY = 'versenote.welcomed';

// iOS Safari's keyboard overlays the page; track the visible height so the toolbar stays above it.
function useVisibleHeight(): number | undefined {
  const [h, setH] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (Platform.OS !== 'web' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const on = () => { setH(vv.height); window.scrollTo(0, 0); };
    on();
    vv.addEventListener('resize', on); vv.addEventListener('scroll', on);
    return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); };
  }, []);
  return h;
}

function Shell() {
  const t = useTheme();
  const { settings, aiReady } = useSettings();
  const vh = useVisibleHeight();
  const [data, setData] = useState<All | null>(null);
  const [screen, setScreen] = useState<Screen>('list');
  const [openId, setOpenId] = useState<string | null>(null);
  const [pendingInsert, setPendingInsert] = useState<string | null>(null);
  const [welcome, setWelcome] = useState(() => { try { return !localStorage.getItem(WELCOME_KEY); } catch { return false; } });

  useEffect(() => { loadAll(loadSettings().retentionDays).then(setData).catch(() => setData({ notes: [], folders: [], phrases: [] })); }, []);

  const upsert = useCallback(async (n: Note) => {
    await saveNote(n); // throws on failure so the editor can show it
    setData((d) => d && { ...d, notes: [n, ...d.notes.filter((x) => x.id !== n.id)] });
  }, []);
  const upFolder = async (f: Folder) => { await saveFolder(f); setData((d) => d && { ...d, folders: [...d.folders.filter((x) => x.id !== f.id), f].sort((a, b) => a.sortOrder - b.sortOrder) }); };

  if (!data) return <View style={[s.fill, { backgroundColor: t.bg }]}><Text style={{ color: t.sub, margin: 40 }}>Loading…</Text></View>;

  const open = data.notes.find((n) => n.id === openId);

  if (welcome) {
    return (
      <SafeAreaView style={[s.fill, { backgroundColor: t.bg, padding: 24, justifyContent: 'center' }]}>
        <Text style={{ color: t.text, fontSize: 36, fontWeight: '700' }}>VerseNote</Text>
        <Text style={{ color: t.text, fontSize: 18, marginTop: 12, lineHeight: 26 }}>A calm place to write notes and songs.</Text>
        <Text style={{ color: t.sub, fontSize: 16, marginTop: 12, lineHeight: 24 }}>
          Everything is stored on this device and works offline. No account needed.{'\n\n'}
          Optional: add a free Google AI Studio key in Settings for writing suggestions. You can skip this and use VerseNote as a normal notes app.
        </Text>
        <View style={{ marginTop: 24, gap: 10 }}>
          <Btn label="Start writing" kind="primary" onPress={() => { try { localStorage.setItem(WELCOME_KEY, '1'); } catch { /* ignore */ } setWelcome(false); }} />
          <Btn label="Set up AI first" onPress={() => { try { localStorage.setItem(WELCOME_KEY, '1'); } catch { /* ignore */ } setWelcome(false); setScreen('settings'); }} />
        </View>
      </SafeAreaView>
    );
  }

  const goList = () => { setScreen('list'); setOpenId(null); };

  const importData = async (p: { notes: Note[]; folders: Folder[]; phrases: Phrase[] }): Promise<string> => {
    const ids = new Set(data.notes.map((n) => n.id));
    const conflicts = p.notes.filter((n) => ids.has(n.id));
    let replace = false;
    if (conflicts.length) replace = await confirmAction(`${conflicts.length} note(s) in this backup already exist here. Replace them with the backup versions? (Cancel keeps your current versions and skips them.)`, 'Replace');
    let added = 0, replaced = 0;
    for (const n of p.notes) {
      const exists = ids.has(n.id);
      if (exists && !replace) continue;
      await upsert(n); exists ? replaced++ : added++;
    }
    for (const f of p.folders) if (!data.folders.some((x) => x.id === f.id)) await upFolder(f);
    for (const ph of p.phrases) if (!data.phrases.some((x) => x.id === ph.id)) { await savePhrase(ph); setData((d) => d && { ...d, phrases: [ph, ...d.phrases] }); }
    return `Imported ${added} new note(s)${replaced ? `, replaced ${replaced}` : ''}${conflicts.length && !replace ? `, skipped ${conflicts.length} existing` : ''}.`;
  };

  return (
    <SafeAreaView style={[s.fill, { backgroundColor: t.bg }, vh ? { height: vh, flex: undefined } : null]}>
      <StatusBar barStyle="default" />
      {screen === 'editor' && open ? (
        <Editor
          key={open.id} note={open} folders={data.folders} onSave={upsert} onBack={goList}
          onDelete={async (n) => { await upsert({ ...n, isDeleted: true, deletedAt: Date.now() }); goList(); }}
          onDuplicate={async (n) => { const c = { ...newNote(n.folderId), ...n, id: uid(), title: (n.title || 'Untitled') + ' copy', createdAt: Date.now(), updatedAt: Date.now(), isPinned: false }; await upsert(c); }}
          onSavePhrase={async (text, noteId) => { const p: Phrase = { kind: 'phrase', id: uid(), text, tags: [], sourceNoteId: noteId, createdAt: Date.now() }; await savePhrase(p); setData((d) => d && { ...d, phrases: [p, ...d.phrases] }); }}
          onOpenPhrases={() => setScreen('phrases')}
          pendingInsert={pendingInsert} onInsertConsumed={() => setPendingInsert(null)}
        />
      ) : screen === 'settings' ? (
        <Settings notes={data.notes} folders={data.folders} phrases={data.phrases} onBack={goList} onImport={importData} />
      ) : screen === 'phrases' ? (
        <PhraseBank
          phrases={data.phrases} onBack={() => (openId ? setScreen('editor') : goList())}
          onAdd={async (text, tags) => { const p: Phrase = { kind: 'phrase', id: uid(), text, tags, sourceNoteId: openId, createdAt: Date.now() }; await savePhrase(p); setData((d) => d && { ...d, phrases: [p, ...d.phrases] }); }}
          onDelete={async (id) => { await removeRecord(id); setData((d) => d && { ...d, phrases: d.phrases.filter((p) => p.id !== id) }); }}
          onInsert={openId ? (text) => { setPendingInsert(text); setScreen('editor'); } : undefined}
        />
      ) : screen === 'folders' ? (
        <Folders
          folders={data.folders} notes={data.notes} onBack={goList}
          onCreate={(name) => upFolder({ kind: 'folder', id: uid(), name, sortOrder: data.folders.length, createdAt: Date.now(), updatedAt: Date.now() })}
          onRename={(id, name) => { const f = data.folders.find((x) => x.id === id); if (f) upFolder({ ...f, name, updatedAt: Date.now() }); }}
          onDelete={async (id) => {
            for (const n of data.notes.filter((x) => x.folderId === id)) await upsert({ ...n, folderId: null });
            await removeRecord(id); setData((d) => d && { ...d, folders: d.folders.filter((f) => f.id !== id) });
          }}
          onMove={async (id, dir) => {
            const arr = [...data.folders]; const i = arr.findIndex((f) => f.id === id); const j = i + dir;
            if (j < 0 || j >= arr.length) return;
            [arr[i], arr[j]] = [arr[j], arr[i]];
            for (let k = 0; k < arr.length; k++) await upFolder({ ...arr[k], sortOrder: k });
          }}
        />
      ) : (
        <NoteList
          notes={data.notes} folders={data.folders}
          aiBadge={settings.paused ? 'AI paused' : aiReady ? 'AI on' : ''}
          onOpen={(id) => { setOpenId(id); setScreen('editor'); }}
          onCreate={async (folderId, song) => { const n = newNote(folderId); if (song) n.noteType = 'song'; await upsert(n); setOpenId(n.id); setScreen('editor'); }}
          onRestore={(id) => { const n = data.notes.find((x) => x.id === id); if (n) upsert({ ...n, isDeleted: false, deletedAt: null }); }}
          onPurge={async (id) => { if (await confirmAction('Delete this note forever? This can’t be undone.', 'Delete')) { await removeRecord(id); setData((d) => d && { ...d, notes: d.notes.filter((x) => x.id !== id) }); } }}
          onSettings={() => setScreen('settings')} onPhrases={() => { setOpenId(null); setScreen('phrases'); }} onFolders={() => setScreen('folders')}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SettingsProvider><Shell /></SettingsProvider>;
}

const s = StyleSheet.create({ fill: { flex: 1 } });
