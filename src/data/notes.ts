import { deleteRecord, getAllRecords, putRecord } from './idb';

export type Note = {
  id: string;
  title: string;
  body: string;
  noteType: 'standard' | 'song';
  isPinned: boolean;
  isDeleted: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
  aiEnabled: boolean;
};

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newNote(): Note {
  const now = Date.now();
  return {
    id: uid(), title: '', body: '', noteType: 'standard', isPinned: false,
    isDeleted: false, createdAt: now, updatedAt: now, deletedAt: null, aiEnabled: true,
  };
}

export async function loadNotes(): Promise<Note[]> {
  const all = await getAllRecords<Note>();
  const now = Date.now();
  const keep: Note[] = [];
  for (const n of all) {
    if (n.isDeleted && n.deletedAt && now - n.deletedAt > RETENTION_MS) {
      await deleteRecord(n.id); // retention expired
    } else keep.push(n);
  }
  return keep;
}

export const saveNote = (n: Note) => putRecord(n);
export const purgeNote = (id: string) => deleteRecord(id);

export function previewTitle(n: Note): string {
  if (n.title.trim()) return n.title.trim();
  const first = n.body.split('\n').find((l) => l.trim());
  return first ? first.trim().slice(0, 60) : 'New Note';
}

export function matches(n: Note, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return n.title.toLowerCase().includes(s) || n.body.toLowerCase().includes(s);
}
