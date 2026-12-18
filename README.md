# VerseNote

Local-first notes + songwriting app (Expo / React Native / TypeScript), deployed as an installable web app (PWA) on GitHub Pages.

**Status:** Phase 1 of `SPEC.md` — notes list, editor with autosave, search, pin, Recently Deleted (30-day retention), offline support. Not yet built: rich text, folders/tags, song drafts, Gemini AI, export/import.

## Deploy to GitHub Pages
1. Create a GitHub repo and push this project to the `main` branch.
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` (or run the workflow manually in the Actions tab). The site appears at `https://<user>.github.io/<repo>/`.

The workflow sets `BASE_PATH=/<repo-name>` automatically.

## Install on iPhone
1. Open the Pages URL in **Safari** (must be Safari for iOS install).
2. Tap **Share → Add to Home Screen → Add**.
3. Launch from the home-screen icon. Notes are stored on that device and work offline after first load.

Note: iOS can clear website storage for sites unused for a long time. Until export/backup is built, don't treat it as your only copy of important writing.

## Develop
    npm install
    npm run web          # dev server
    npm run typecheck
    BASE_PATH=/versenote npm run build:web   # production export into dist/
