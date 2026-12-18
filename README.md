# VerseNote

Local-first notes + songwriting app (Expo / React Native / TypeScript), deployed as an installable web app (PWA) on GitHub Pages.

## What's in it
- **Notes:** autosave (flushed on background/close), search (title, body, song metadata, tags, folder names), pin, duplicate, Recently Deleted (7/30/90 days), word/char count, find-in-note.
- **Formatting:** Markdown-based toolbar (bold, italic, strikethrough, headings, lists, checklists, quote, divider, code, link) with an Edit/Preview toggle. Not WYSIWYG, no underline.
- **Organization:** folders (create/rename/reorder/delete), tags, sort by edited/created/title, filters for pinned/songs/folder/tag.
- **Songwriting:** song drafts with optional metadata, `[Section]` labels you can add/reorder/duplicate/remove, section navigator, syllable estimates, scratchpad, writing prompts, Phrase Bank, convert song ↔ standard note.
- **AI (Google Gemini, free tier):** key setup + connection test, assistant panel with preset and freeform actions, selection actions, inline suggestion chip (Tab or tap to accept), previews only — nothing changes your note without an explicit tap, and replacements are undoable. Daily request budget, pause button, activity log, friendly quota/rate-limit/offline errors, no automatic retries on 429, no automatic model switching.
- **Backup:** export all as ZIP (Markdown files + backup.json), import a backup (asks before overwriting), share/download single notes.

## Known limits (web/PWA vs. the original native-iOS spec)
- API key is kept in browser storage on your device (no Keychain on the web). Don't share the site with your key saved in it.
- Inline suggestions use a suggestion chip, not ghost text (the spec's allowed fallback).
- Not built: attachments (images/audio/PDF), WYSIWYG rich text, underline, nested folders, grid layout, search-term highlighting, streaming responses, offline rhyme dictionary (rhymes use AI), iCloud sync.
- iOS can clear website data for rarely-used sites — export a backup now and then.
- Automated checks were run in a desktop browser at phone width with mocked Gemini responses. Test on your real iPhone and against your real key.

## Gemini free tier
1. Create a key at https://aistudio.google.com/apikey. Keep the project on the free tier; never add billing.
2. In the app: Settings → AI → paste key → Save & test.
3. The model ID lives in one place (`DEFAULT_MODEL` in `src/state/settings.tsx`) and can be changed in Settings. Free-tier availability is controlled by Google and can change — check Google AI Studio's usage page for real limits. The app's counters are estimates.

## Deploy to GitHub Pages
Settings → Pages → Source: **GitHub Actions**, then push to `main`. The workflow sets `BASE_PATH=/<repo-name>` automatically.

## Install on iPhone
Open the site in **Safari** → Share → Add to Home Screen.

## Develop
    npm install
    npm run web
    npm run typecheck
    BASE_PATH=/versenote npm run build:web
