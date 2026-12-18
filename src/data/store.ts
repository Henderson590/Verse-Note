import { deleteRecord, getAllRecords, putRecord } from './idb';
import type { Folder, Note, Phrase, SongMeta } from './types';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const emptySong = (): SongMeta => ({
  artistName: '', genre: '', mood: '', key: '', bpm: '', timeSignature: '', status: 'Idea', theme: '', scratchpad: '',
});

export function newNote(folderId: string | null = null): Note {
  const now = Date.now();
  return {
    id: uid(), title: '', body: '', noteType: 'standard', folderId, tags: [], isPinned: false,
    isDeleted: false, createdAt: now, updatedAt: now, deletedAt: null, aiEnabled: true, song: emptySong(),
  };
}

// Fills in fields missing from older saved notes / imported backups.
export function normalizeNote(raw: Partial<Note> & { id: string }): Note {
  const base = newNote();
  return {
    ...base, ...raw, kind: undefined,
    title: String(raw.title ?? ''), body: String(raw.body ?? ''),
    noteType: raw.noteType === 'song' ? 'song' : 'standard',
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    folderId: raw.folderId ?? null,
    song: { ...emptySong(), ...(raw.song ?? {}) },
  };
}

export type All = { notes: Note[]; folders: Folder[]; phrases: Phrase[] };

export async function loadAll(retentionDays: number): Promise<All> {
  const recs = await getAllRecords<any>();
  const cutoff = Date.now() - retentionDays * 86400000;
  const out: All = { notes: [], folders: [], phrases: [] };
  for (const r of recs) {
    if (r.kind === 'folder') out.folders.push(r);
    else if (r.kind === 'phrase') out.phrases.push(r);
    else {
      const n = normalizeNote(r);
      if (n.isDeleted && n.deletedAt && n.deletedAt < cutoff) await deleteRecord(n.id);
      else out.notes.push(n);
    }
  }
  out.folders.sort((a, b) => a.sortOrder - b.sortOrder);
  return out;
}

export const saveNote = (n: Note) => putRecord(n);
export const saveFolder = (f: Folder) => putRecord(f);
export const savePhrase = (p: Phrase) => putRecord(p);
export const removeRecord = (id: string) => deleteRecord(id);

export function previewTitle(n: Note): string {
  if (n.title.trim()) return n.title.trim();
  const first = n.body.split('\n').find((l) => l.trim() && !/^\[.+\]$/.test(l.trim()));
  return first ? first.trim().slice(0, 60) : 'New Note';
}

export function matches(n: Note, q: string, folderName: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const hay = [n.title, n.body, folderName, n.tags.join(' '),
    n.noteType === 'song' ? Object.values(n.song).join(' ') : ''].join('\n').toLowerCase();
  return hay.includes(s);
}
