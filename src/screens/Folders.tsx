import React, { useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Btn, Input } from '../components/ui';
import type { Folder, Note } from '../data/types';
import { confirmAction } from '../lib/confirm';
import { useTheme } from '../theme';

type Props = {
  folders: Folder[]; notes: Note[]; onBack: () => void;
  onCreate: (name: string) => void; onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void; onMove: (id: string, dir: -1 | 1) => void;
};

export function Folders({ folders, notes, onBack, onCreate, onRename, onDelete, onMove }: Props) {
  const t = useTheme();
  const [name, setName] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ padding: 16 }}><Text style={{ color: t.accent, fontSize: 17 }}>‹ Notes</Text></Pressable>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: t.text, fontSize: 32, fontWeight: '700', marginBottom: 12 }}>Folders</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input value={name} onChangeText={setName} placeholder="New folder name" style={{ flex: 1 }} accessibilityLabel="New folder name" />
          <Btn label="Add" kind="primary" disabled={!name.trim()} onPress={() => { onCreate(name.trim()); setName(''); }} />
        </View>
        {folders.length === 0 && <Text style={{ color: t.sub, marginTop: 24 }}>No folders yet.</Text>}
        {folders.map((f, i) => (
          <View key={f.id} style={{ backgroundColor: t.card, borderRadius: 12, padding: 12, marginTop: 12, gap: 8 }}>
            <Input defaultValue={f.name} onEndEditing={(e) => { const v = e.nativeEvent.text.trim(); if (v && v !== f.name) onRename(f.id, v); }} accessibilityLabel={`Rename folder ${f.name}`} />
            <Text style={{ color: t.sub }}>{notes.filter((n) => n.folderId === f.id && !n.isDeleted).length} notes</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Btn label="↑" a11y="Move up" disabled={i === 0} onPress={() => onMove(f.id, -1)} />
              <Btn label="↓" a11y="Move down" disabled={i === folders.length - 1} onPress={() => onMove(f.id, 1)} />
              <Btn label="Delete" kind="danger" onPress={async () => { if (await confirmAction(`Delete folder “${f.name}”? Its notes will move to All Notes (not deleted).`, 'Delete')) onDelete(f.id); }} />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
