export type SongStatus = 'Idea' | 'Draft' | 'In Progress' | 'Finished';

export type SongMeta = {
  artistName: string; genre: string; mood: string; key: string; bpm: string;
  timeSignature: string; status: SongStatus; theme: string; scratchpad: string;
};

export type Note = {
  kind?: 'note';
  id: string; title: string; body: string;
  noteType: 'standard' | 'song';
  folderId: string | null;
  tags: string[];
  isPinned: boolean; isDeleted: boolean;
  createdAt: number; updatedAt: number; deletedAt: number | null;
  aiEnabled: boolean;
  song: SongMeta;
};

export type Folder = { kind: 'folder'; id: string; name: string; sortOrder: number; createdAt: number; updatedAt: number };
export type Phrase = { kind: 'phrase'; id: string; text: string; tags: string[]; sourceNoteId: string | null; createdAt: number };
