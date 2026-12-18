import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, KeyboardAvoidingView } from 'react-native';
import { Note } from '../data/notes';
import { useTheme } from '../theme';

type Props = {
  note: Note;
  onSave: (n: Note) => Promise<void>;
  onBack: () => void;
  onTogglePin: (n: Note) => void;
  onDelete: (n: Note) => void;
};

const SAVE_DELAY = 500;

export function Editor({ note, onSave, onBack, onTogglePin, onDelete }: Props) {
  const t = useTheme();
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const latest = useRef({ title, body });
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (!dirty.current) return;
    dirty.current = false;
    setStatus('saving');
    try {
      await onSave({ ...note, ...latest.current, updatedAt: Date.now() });
      setStatus('saved');
    } catch {
      dirty.current = true;
      setStatus('error');
    }
  }, [note, onSave]);

  const change = (next: Partial<{ title: string; body: string }>) => {
    latest.current = { ...latest.current, ...next };
    dirty.current = true;
    setStatus('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  };

  // Never lose edits when the tab/app is backgrounded or closed.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, [flush]);
  useEffect(() => () => { flush(); }, [flush]);

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const goBack = async () => { await flush(); onBack(); };

  return (
    <KeyboardAvoidingView style={[s.fill, { backgroundColor: t.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.bar}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back to notes">
          <Text style={{ color: t.accent, fontSize: 17 }}>‹ Notes</Text>
        </Pressable>
        <View style={s.barRight}>
          <Pressable onPress={() => onTogglePin({ ...note, isPinned: !note.isPinned })} accessibilityLabel={note.isPinned ? 'Unpin' : 'Pin'}>
            <Text style={{ color: t.accent, fontSize: 17 }}>{note.isPinned ? 'Unpin' : 'Pin'}</Text>
          </Pressable>
          <Pressable onPress={async () => { await flush(); onDelete(note); }} accessibilityLabel="Delete note">
            <Text style={{ color: t.danger, fontSize: 17 }}>Delete</Text>
          </Pressable>
        </View>
      </View>
      <TextInput
        value={title}
        onChangeText={(v) => { setTitle(v); change({ title: v }); }}
        placeholder="Title" placeholderTextColor={t.sub}
        style={[s.title, { color: t.text }]} accessibilityLabel="Note title"
      />
      <TextInput
        value={body}
        onChangeText={(v) => { setBody(v); change({ body: v }); }}
        placeholder="Start writing…" placeholderTextColor={t.sub}
        multiline textAlignVertical="top" autoFocus={!note.title && !note.body}
        style={[s.body, { color: t.text }]} accessibilityLabel="Note body"
      />
      <View style={[s.footer, { borderTopColor: t.line }]}>
        <Text style={{ color: t.sub }}>{words} words · {body.length} chars</Text>
        <Text style={{ color: status === 'error' ? t.danger : t.sub }}>
          {status === 'saved' ? 'Saved' : status === 'saving' ? 'Saving…' : 'Save failed — retrying on next edit'}
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  barRight: { flexDirection: 'row', gap: 20 },
  title: { fontSize: 28, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 8, ...({ outlineStyle: 'none' } as object) },
  body: { flex: 1, fontSize: 18, lineHeight: 26, paddingHorizontal: 16, paddingTop: 8, ...({ outlineStyle: 'none' } as object) },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, paddingBottom: 20, borderTopWidth: StyleSheet.hairlineWidth },
});
