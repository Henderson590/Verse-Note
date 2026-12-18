import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { Platform } from 'react-native';
import { normalizeNote } from '../data/store';
import type { Folder, Note, Phrase } from '../data/types';
import { SECTION_RE } from '../lib/text';

export function noteToMarkdown(n: Note, folders: Folder[] = []): string {
  const title = n.title.trim() || 'Untitled';
  const lines: string[] = [`# ${title}`, ''];
  if (n.noteType === 'song') {
    const m = n.song;
    const meta = [m.artistName, m.genre, m.mood, m.key && `Key ${m.key}`, m.bpm && `${m.bpm} BPM`, m.timeSignature, m.status].filter(Boolean);
    if (meta.length) lines.push(`*${meta.join(' · ')}*`, '');
    if (m.theme) lines.push(`> Theme: ${m.theme}`, '');
  }
  const folder = folders.find((f) => f.id === n.folderId);
  if (folder || n.tags.length) lines.push(`${[folder && `Folder: ${folder.name}`, n.tags.length && `Tags: ${n.tags.join(', ')}`].filter(Boolean).join(' | ')}`, '');
  const body = n.noteType === 'song'
    ? n.body.split('\n').map((l) => { const m = SECTION_RE.exec(l); return m ? `## ${m[1]}` : l; }).join('\n')
    : n.body;
  lines.push(body);
  return lines.join('\n').trimEnd() + '\n';
}

export const noteToText = (n: Note): string => `${n.title.trim() || 'Untitled'}\n\n${n.body}`.trimEnd() + '\n';

const safeName = (s: string) => (s.trim() || 'Untitled').replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 60) || 'Untitled';

export function downloadFile(name: string, data: Uint8Array | string, type: string) {
  if (Platform.OS !== 'web') return;
  const blob = new Blob([typeof data === 'string' ? data : (data as unknown as BlobPart)], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareText(title: string, text: string, filename: string): Promise<'shared' | 'downloaded'> {
  const nav: any = typeof navigator !== 'undefined' ? navigator : null;
  if (nav?.share) {
    try { await nav.share({ title, text }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return 'shared'; }
  }
  downloadFile(filename, text, 'text/markdown');
  return 'downloaded';
}

export type Backup = { app: 'VerseNote'; version: 1; exportedAt: number; notes: Note[]; folders: Folder[]; phrases: Phrase[] };

export const makeBackup = (notes: Note[], folders: Folder[], phrases: Phrase[]): Backup =>
  ({ app: 'VerseNote', version: 1, exportedAt: Date.now(), notes, folders, phrases });

export function exportAllZip(notes: Note[], folders: Folder[], phrases: Phrase[]) {
  const files: Record<string, Uint8Array> = {};
  const used = new Set<string>();
  for (const n of notes.filter((x) => !x.isDeleted)) {
    const folder = folders.find((f) => f.id === n.folderId);
    let base = `${folder ? safeName(folder.name) + '/' : ''}${safeName(n.title || n.body.split('\n')[0])}`;
    let name = base, i = 2;
    while (used.has(name)) name = `${base} ${i++}`;
    used.add(name);
    files[`${name}.md`] = strToU8(noteToMarkdown(n, folders));
  }
  files['backup.json'] = strToU8(JSON.stringify(makeBackup(notes, folders, phrases)));
  const date = new Date().toISOString().slice(0, 10);
  downloadFile(`VerseNote-backup-${date}.zip`, zipSync(files), 'application/zip');
}

export type ParsedBackup = { notes: Note[]; folders: Folder[]; phrases: Phrase[] };

export function parseBackup(bytes: Uint8Array, filename: string): ParsedBackup {
  let text: string;
  if (/\.zip$/i.test(filename)) {
    const entry = unzipSync(bytes)['backup.json'];
    if (!entry) throw new Error('This ZIP has no backup.json — it isn’t a VerseNote backup.');
    text = strFromU8(entry);
  } else text = strFromU8(bytes);
  let data: any;
  try { data = JSON.parse(text); } catch { throw new Error('That file isn’t valid JSON.'); }
  if (!data || data.app !== 'VerseNote' || !Array.isArray(data.notes)) throw new Error('That file isn’t a VerseNote backup.');
  const notes = data.notes
    .filter((n: any) => n && typeof n.id === 'string' && n.id)
    .map((n: any) => normalizeNote(n));
  const folders: Folder[] = (Array.isArray(data.folders) ? data.folders : [])
    .filter((f: any) => f && typeof f.id === 'string' && typeof f.name === 'string')
    .map((f: any, i: number) => ({ kind: 'folder' as const, id: f.id, name: String(f.name), sortOrder: Number(f.sortOrder ?? i), createdAt: Number(f.createdAt ?? Date.now()), updatedAt: Number(f.updatedAt ?? Date.now()) }));
  const phrases: Phrase[] = (Array.isArray(data.phrases) ? data.phrases : [])
    .filter((p: any) => p && typeof p.id === 'string' && typeof p.text === 'string')
    .map((p: any) => ({ kind: 'phrase' as const, id: p.id, text: String(p.text), tags: Array.isArray(p.tags) ? p.tags.map(String) : [], sourceNoteId: p.sourceNoteId ?? null, createdAt: Number(p.createdAt ?? Date.now()) }));
  return { notes, folders, phrases };
}

export function pickFile(accept: string): Promise<{ name: string; bytes: Uint8Array } | null> {
  return new Promise((resolve) => {
    if (Platform.OS !== 'web') return resolve(null);
    const input = document.createElement('input');
    input.type = 'file'; input.accept = accept;
    input.onchange = async () => {
      const f = input.files?.[0];
      resolve(f ? { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) } : null);
    };
    input.click();
  });
}
