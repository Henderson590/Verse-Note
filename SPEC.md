# VerseNote — Product & Engineering Specification

> **Working title:** VerseNote  
> **Product type:** iOS-first notes and songwriting workspace  
> **Primary inspiration:** Apple Notes  
> **Core differentiator:** A built-in, context-aware AI writing assistant designed for songwriting  
> **Platform:** iPhone first; architecture should leave room for iPad and web/desktop later  
> **Implementation preference:** Expo + React Native + TypeScript, with a single maintainable codebase  
> **Backend preference:** No custom backend for the initial release; local-first storage

---

## 1. Product vision

Build a polished, fast, dependable notes app that feels as approachable as Apple Notes, but is especially useful for writing songs. It should work just as well for a quick thought, a lyric fragment, a complete song draft, a chord idea, or a collection of references.

The app must not feel like a complicated digital audio workstation. Its primary experience is writing. The interface should stay calm and unobtrusive, with songwriting-specific tools available when needed.

The defining feature is a built-in writing assistant that can predict and suggest the next word, finish a sentence, continue a lyric, offer alternate lines, and help the user move past writer's block. AI must be assistive, never intrusive: it must not rewrite, replace, or submit the user's words without an explicit action.

### Product principles

1. **Writing comes first.** The editor opens quickly and gives the user a clear place to type.
2. **Local-first and dependable.** Notes remain available without internet access. Saving must not depend on an AI service.
3. **AI is optional.** The app remains a fully useful notes app if no API key is configured, the network is unavailable, or free-tier limits are reached.
4. **The user owns the words.** Suggestions are previews until accepted. Never silently alter a note.
5. **Songwriting is a first-class workflow.** Lyrics, verses, choruses, bridges, rhyme ideas, song structures, and musical notes should feel native to the product.
6. **No surprise charges.** The app must not enable billing, upgrade a Google project, or fall back to a paid model automatically.

---

## 2. Target experience

A user should be able to:

- Open the app and immediately create or continue a note.
- Write freely with a clean, responsive editor.
- See an optional inline suggestion for the next word or phrase.
- Accept a suggestion, dismiss it, or ask for another one without losing their place.
- Ask AI to continue a line, brainstorm alternatives, improve flow, find rhymes, or help structure a song.
- Organize notes into folders and tags.
- Pin favorite notes, search all notes, and recover recently deleted notes.
- Work offline and trust that changes are saved locally.
- Export or share lyrics in a clean text or Markdown format.

The default experience should be familiar to anyone who has used Apple Notes. Avoid overwhelming the user with a dashboard full of controls.

---

## 3. Information architecture

### Main navigation

Use a simple navigation structure:

- **All Notes** — every active note, sorted by most recently edited by default.
- **Folders** — user-created folders and nested folders if practical.
- **Pinned** — notes the user has pinned.
- **Songwriting** — a smart collection of notes marked as songs or songwriting projects.
- **Recently Deleted** — recoverable deleted notes.
- **Settings** — appearance, editor preferences, AI configuration, data management, and about.

On iPhone, use a familiar sidebar/drawer pattern where appropriate, or a compact bottom navigation if it produces a better native-feeling experience. Do not force a sidebar onto the main writing screen.

### Note types

Support two main note modes:

1. **Standard Note**
   - Freeform rich text.
   - Checklists, headings, bullets, links, and attachments.
   - Suitable for everyday notes and quick ideas.

2. **Song Draft**
   - All standard note capabilities.
   - Optional song metadata and structured lyric sections.
   - Dedicated songwriting assistant actions.
   - Optional chords, tempo, key, mood, genre, and reference notes.

A standard note can be converted into a song draft without losing its text. A song draft can be converted back to a standard note.

---

## 4. Core notes functionality

### Note list

Each note row/card should support:

- Title, or a generated preview title if no title exists.
- A short preview of the note body.
- Last edited date/time.
- Optional folder and tag indicators.
- Pinned indicator.
- Optional song-draft indicator.
- Optional attachment indicator.

Provide list and grid layouts if both can be implemented without compromising performance. Remember the user's last-selected layout.

### Note editor

The editor is the most important screen.

Required behavior:

- Fast initial load and responsive typing.
- Automatic local saving.
- Clear title and body editing.
- Rich-text formatting.
- Undo and redo where supported.
- Text selection and standard iOS copy/paste behavior.
- Keyboard-aware layout that does not hide the current line or toolbar.
- Word count and character count, available without taking up much space.
- Last-saved indicator or subtle save status.
- Search within the current note.
- Share/export action.
- Pin, move, duplicate, and delete actions.
- Unsaved changes must never be lost during navigation, app backgrounding, or an AI request.

### Formatting

Support:

- Bold, italic, underline, and strikethrough.
- Headings and subheadings.
- Bulleted lists.
- Numbered lists.
- Checklists.
- Block quotes.
- Links.
- Dividers.
- Monospaced text or code-style blocks for reference material.
- Basic inline formatting shortcuts where practical.

Formatting controls should be contextual and compact. Do not permanently occupy a large portion of the screen.

### Attachments

Allow notes to include:

- Images from the photo library or camera.
- Audio recordings or imported audio files.
- PDFs and other documents where supported by the platform.
- Links.

For the initial version, attachments may be stored locally. Make sure deleting a note correctly handles its associated attachment references and files.

### Organization

- Create, rename, reorder, and delete folders.
- Move notes between folders.
- Add multiple tags to a note.
- Filter by folder, tag, pinned status, and note type.
- Pin/unpin notes.
- Sort by recently edited, created date, title, or manually where practical.
- Recently Deleted with a configurable retention period; default to 30 days.
- Confirm destructive actions and provide undo where practical.

### Search

Search should cover:

- Note titles.
- Note body text.
- Song metadata.
- Tags and folder names.

Search results should update quickly and highlight matching text where practical. Search must work offline.

---

## 5. Songwriting workspace

Songwriting features should enhance the note editor rather than turn the app into a full music production tool.

### Song metadata

A song draft may contain:

- Song title.
- Artist name (optional).
- Genre.
- Mood or emotional direction.
- Key.
- Tempo/BPM.
- Time signature.
- Status: Idea, Draft, In Progress, Finished.
- Tags.
- Optional collaborators.
- Optional inspiration/reference notes.

All fields are optional. The user should be able to start writing without filling out a form.

### Lyric sections

Provide optional section labels:

- Intro
- Verse 1
- Pre-Chorus
- Chorus
- Verse 2
- Bridge
- Breakdown
- Outro
- Custom section

Users can add, remove, rename, reorder, and duplicate sections. Sections should remain editable text, not locked templates.

Offer a simple section navigator for longer songs. It should be possible to write a song in one continuous document without using sections.

### Songwriting helpers

Include small, focused tools:

- **Rhyme finder:** Suggest rhymes and near-rhymes for a selected word or phrase.
- **Phrase bank:** Save interesting words, phrases, hooks, and unused lines for later.
- **Hook ideas:** Generate several possible hooks from a user-provided theme or lyric.
- **Line alternatives:** Offer alternate versions of a selected line while preserving the user's intended meaning or mood.
- **Syllable helper:** Estimate syllable counts and compare line lengths. Clearly label counts as estimates.
- **Song structure suggestions:** Suggest possible section orders based on the current draft.
- **Writing prompts:** Offer optional prompts when the user is stuck.
- **Scratchpad:** A low-friction area for loose ideas that are not yet part of the song.

These helpers should be accessible from a contextual toolbar or AI panel. They must not interrupt normal typing.

---

## 6. Built-in AI writing assistant

This is a core feature, not an optional afterthought.

### 6.1 Inline predictive writing

The assistant should be able to suggest:

- The next likely word.
- The remainder of the current sentence.
- A short continuation of the current lyric line.
- A continuation of a paragraph when the user is writing prose.

Display the suggestion as subtle, muted ghost text after the user's cursor when technically feasible. The suggestion must be visually distinct from the user's actual text.

Interaction:

- **Tab** or a clearly indicated accept gesture: accept the suggestion.
- **Dismiss/Escape** or continue typing: dismiss it.
- A small refresh action: request another suggestion.
- On touch devices, show a compact accept affordance that does not cover the text or keyboard.
- Never insert a suggestion automatically.
- Never move the cursor unexpectedly.
- Never replace text the user has already typed.

If inline ghost text is unreliable in the chosen editor, implement a small suggestion chip immediately above the keyboard or below the active line. Do not compromise text editing stability to force ghost text.

### 6.2 Suggestion behavior

Suggestions should be:

- Short by default: usually one to several words.
- Context-aware: consider the current sentence, nearby lines, note type, and selected songwriting metadata.
- Style-aware when the user has provided a genre, mood, or writing preference.
- Non-repetitive where possible.
- Low latency and cancellable.
- Debounced so the app does not send a request on every keystroke.
- Suppressed while the user is actively typing quickly, selecting text, or composing with an IME where requests could interfere.
- Requested only after a brief pause, when the cursor is at a sensible position, and when the feature is enabled.

Do not send the entire note for every next-word suggestion. Send only the minimum relevant context, with a configurable context window.

### 6.3 AI assistant panel

Provide a dedicated assistant panel or bottom sheet with actions such as:

- Continue this line.
- Continue this verse.
- Give me 5 alternatives.
- Make this line more emotional.
- Make this line more concise.
- Make it sound more natural.
- Find a rhyme for this line.
- Suggest a stronger hook.
- Improve the flow.
- Help me finish this thought.
- Explain why this line may not be working.
- Brainstorm around this theme.

Also provide a freeform prompt box so the user can ask for something not covered by preset actions.

### 6.4 Selection-aware actions

When the user selects text, offer a small contextual AI menu:

- Rewrite.
- Expand.
- Shorten.
- Continue.
- Find rhymes.
- Generate alternatives.
- Change tone.
- Explain.
- Copy.

AI output must appear in a preview area. The user can:

- Replace the selected text.
- Insert below the selection.
- Copy the result.
- Regenerate.
- Dismiss.

Replacing selected text requires an explicit user action and should be undoable.

### 6.5 Songwriting-specific AI context

When working in a Song Draft, the assistant may use:

- Current section name.
- Nearby lines.
- Song title.
- Genre and mood.
- Key/tempo if relevant.
- User-selected writing preferences.
- A short user-provided description of the song's theme.

The assistant should understand that lyrics are creative writing. It should not force every line into a conventional rhyme scheme or make every suggestion sound generic.

Add an optional **Preserve my style** preference. When enabled, the assistant should prioritize the user's vocabulary, tone, line length, rhyme habits, and phrasing rather than rewriting everything into a generic pop lyric.

### 6.6 AI controls

Settings should include:

- Enable/disable inline suggestions.
- Enable/disable AI features globally.
- Suggestion length: Short, Medium, Long.
- Suggestion delay: a few sensible presets.
- Creativity: Low, Balanced, High.
- Context amount: Minimal, Balanced, More context.
- Preserve my style toggle.
- Preferred language.
- Model selection limited to models confirmed available on the user's free tier.
- A button to test the API connection.
- Usage/error status when available.

Defaults should favor short, subtle suggestions and minimal context.

---

## 7. Google AI Studio / Gemini API integration — strict free-tier requirement

**Use Google AI Studio API keys on the free tier without enabling billing.**

This requirement is mandatory. Do not implement the app in a way that requires a paid Google Cloud billing account.

### 7.1 Billing restrictions

- The app must work with a Gemini API key created in Google AI Studio on an eligible free-tier project.
- Do not ask the user to attach a Cloud Billing account.
- Do not enable billing automatically or guide the user through a paid upgrade.
- Do not use Vertex AI paid services.
- Do not use paid-only models or features.
- Do not automatically switch to a paid model if the selected model is unavailable.
- Do not add a payment method or create paid resources.
- If the free quota is exhausted, pause AI requests and explain that the user can retry after the quota resets or choose another model that is confirmed to be available on their free tier.
- Do not describe free-tier availability as unlimited. Google controls model access and quotas, and those can change.

### 7.2 Model configuration

Do not hardcode an assumed model name throughout the app.

- Keep the model ID in one configuration location.
- Choose a text-generation model that is currently available to the user's Gemini API free tier.
- Verify model availability and quotas against Google's current documentation and the user's AI Studio project.
- Make model configuration easy to update without rewriting the editor.
- If the configured model is unavailable, show a clear error and allow the user to select another confirmed free-tier model.
- Never silently select a paid model.

### 7.3 API key setup

Provide an onboarding screen in Settings:

1. Explain that the user needs a Google AI Studio API key.
2. Provide a button/link to `https://aistudio.google.com/apikey`.
3. Explain that the user should keep the project on the free tier and must not enable billing.
4. Provide a secure input for pasting the key.
5. Include a show/hide toggle.
6. Validate the key with a small test request.
7. Show a clear success or failure state.
8. Allow the key to be replaced or removed.

Store the key using platform-secure storage (for example, iOS Keychain through an appropriate Expo-compatible secure-storage library). Never store it in ordinary AsyncStorage, a note, a log, analytics event, or source code.

### 7.4 API request architecture

For the initial no-backend version:

- Make requests directly from the app to the official Gemini Developer API using a supported SDK or REST interface.
- Keep the API integration behind a small service layer, separate from UI components.
- Use the API key only for Gemini requests.
- Do not send requests to an unapproved proxy or third-party AI provider.
- Use request timeouts, cancellation, and retry logic for transient network errors.
- Use streaming responses for longer assistant actions if supported by the selected API/model.
- Use compact prompts and context to reduce latency and stay within free quotas.
- Do not call the API for every keystroke.
- Cache safe, reusable results locally when appropriate, but never reuse a suggestion in a way that makes it appear to be based on newer text.

**Important security note:** A key embedded in a client-side mobile app can potentially be extracted by someone with access to the app package or device. Secure local storage protects the key at rest on the user's device, but it does not make a distributed client-side key impossible to extract. For a personal app, direct requests may be an acceptable initial tradeoff. Do not claim this is suitable for a public multi-user release with a shared developer key. If the app is later distributed publicly, design a secure backend/proxy and per-user authentication before shipping shared credentials.

### 7.5 Free-tier usage management

Build a small usage manager:

- Track local request counts and approximate token usage where available.
- Show recent AI activity and errors.
- Debounce inline suggestions.
- Cancel outdated requests when the cursor or text changes.
- Avoid duplicate requests for identical context.
- Limit output length for predictive suggestions.
- Provide a daily AI request budget setting controlled by the user.
- Provide a pause AI button.
- Display quota/rate-limit errors in understandable language.
- Respect HTTP 429 and other quota responses. Do not retry aggressively.
- Never attempt to bypass quotas by rotating keys, creating projects, or other workarounds.

The app's local usage count is an estimate, not an authoritative Google quota meter. Direct users to Google AI Studio's usage/rate-limit dashboard for authoritative limits.

### 7.6 Privacy and data handling

- AI is off until the user configures a key and enables it.
- Clearly explain that text sent to Gemini leaves the device and is processed by Google.
- Send only the minimum context needed for the requested task.
- Never send all notes, folders, or the entire library by default.
- Do not send unrelated notes or attachments.
- Do not send a note unless the user has enabled the relevant AI feature.
- For inline suggestions, send only a small surrounding text window.
- Provide a setting to disable AI for an individual note.
- Provide a clear indicator when AI is generating or when a request is being sent.
- Do not store AI prompts or responses in analytics.
- Do not log API keys or full note contents.
- Explain that Google's data-use terms for free-tier API usage may differ from paid-tier terms. Users should review Google's current terms before sending private or sensitive writing.

---

## 8. Local data, persistence, and offline support

The app must be local-first.

### Requirements

- Notes and edits are saved locally.
- The app opens and works without internet access.
- AI features show an offline state when the network is unavailable.
- Local search and organization work offline.
- A failed AI request must never affect the note's saved content.
- Use a structured local database rather than a single giant JSON file.
- Add database migrations so future app versions can safely evolve the schema.
- Save edits frequently and safely, while avoiding excessive disk writes.
- Handle app termination and backgrounding without losing recent changes.

### Suggested data entities

**Note**
- id
- title
- body/document representation
- noteType
- folderId
- isPinned
- isDeleted
- createdAt
- updatedAt
- deletedAt
- aiEnabled

**Folder**
- id
- name
- parentFolderId (optional)
- sortOrder
- createdAt
- updatedAt

**Tag**
- id
- name
- color (optional)

**NoteTag**
- noteId
- tagId

**SongMetadata**
- noteId
- genre
- mood
- key
- bpm
- timeSignature
- status
- theme
- artistName
- customFields (optional)

**SongSection**
- id
- noteId
- sectionType
- customLabel
- content
- sortOrder

**Attachment**
- id
- noteId
- localUri
- fileName
- mimeType
- size
- createdAt

**Phrase**
- id
- text
- sourceNoteId (optional)
- tags
- createdAt

**AIRequestLog**
- id
- actionType
- modelId
- timestamp
- approximateUsage
- status
- errorCode (optional)

Do not store API keys in these database entities.

### Backup and export

Include:

- Export one note as plain text or Markdown.
- Export a song draft with section headings.
- Share using the native iOS share sheet.
- Export all notes as a ZIP containing readable Markdown files and attachments.
- Import a VerseNote backup.
- Validate imports and avoid overwriting existing notes without confirmation.

Cloud sync is explicitly out of scope for the first release. Structure the data layer so iCloud or another sync provider could be added later without rewriting the editor.

---

## 9. Interface and visual design

### Design direction

Use Apple's design language as inspiration, not as a pixel-for-pixel copy.

The app should feel:

- Minimal.
- Premium.
- Calm.
- Modern.
- Typographic.
- Fast.
- Native to iOS.

Avoid excessive gradients, glowing neon effects, glass effects everywhere, oversized cards, or a cluttered AI dashboard. The writing surface should be the visual priority.

### Theme support

- Light mode.
- Dark mode.
- Follow system appearance.
- Optional accent color.
- Excellent text contrast in both modes.
- Respect iOS Dynamic Type and accessibility settings.

### Main screens

1. **Welcome / Setup**
   - Short introduction.
   - Explain local-first storage.
   - AI setup can be skipped.
   - No account required.

2. **Notes Home**
   - Search field.
   - New note action.
   - Pinned section.
   - Recent notes.
   - Folder navigation.
   - Clean empty states.

3. **Note Editor**
   - Title and writing area.
   - Compact formatting toolbar.
   - Save status.
   - Optional AI suggestion.
   - More/actions menu.

4. **Song Draft Editor**
   - Song title.
   - Optional metadata.
   - Section navigation.
   - Lyric writing area.
   - AI songwriting actions.
   - Word/syllable helpers.

5. **AI Assistant**
   - Context-aware actions.
   - Freeform prompt.
   - Streaming response display where available.
   - Insert/replace/copy/regenerate controls.

6. **Phrase Bank**
   - Saved hooks, phrases, rhymes, and fragments.
   - Search and tags.
   - Insert into the current song.

7. **Settings**
   - Appearance.
   - Editor preferences.
   - AI preferences.
   - Gemini API key setup.
   - Usage information.
   - Backup/export/import.
   - About and privacy information.

### Micro-interactions

- Subtle animations when opening notes and panels.
- Smooth keyboard transitions.
- Gentle feedback when accepting an AI suggestion.
- Clear loading indicators.
- Haptic feedback only for meaningful actions and only where appropriate.
- No animation that delays typing or navigation.

---

## 10. Accessibility and usability

- Support VoiceOver labels and logical focus order.
- Respect Dynamic Type.
- Maintain accessible contrast.
- Do not rely on color alone to communicate status.
- Make touch targets comfortable.
- Support reduced motion.
- Ensure the editor works with external keyboards.
- Make all AI actions reachable without precise gestures.
- Ensure suggestion text is distinguishable to users with visual impairments.
- Provide clear error messages and recovery paths.

---

## 11. Technical architecture

### Preferred stack

Use a TypeScript-first Expo / React Native application, targeting iOS first.

Suggested building blocks (choose stable, compatible versions during implementation):

- Expo and React Native.
- TypeScript with strict mode enabled.
- Expo Router or an equivalent maintainable navigation solution.
- A mature rich-text editor that works reliably in Expo and supports iOS selection, cursor behavior, and formatting.
- SQLite or another structured local database supported by Expo.
- SecureStore or an appropriate Keychain-backed secure storage solution for the API key.
- FileSystem and Sharing APIs for attachments and exports.
- Official Google Gen AI SDK if it is compatible with the Expo runtime; otherwise use a well-isolated REST client.
- A small state-management solution only if React state/context is insufficient.

Do not blindly add dependencies. Check compatibility with the chosen Expo SDK and iOS deployment target before installing packages. Avoid native modules that require an impractical development setup unless they provide essential editor functionality.

### Suggested module boundaries

- `features/notes` — note list, editor, note actions.
- `features/folders` — folder management.
- `features/search` — indexing and search UI.
- `features/songwriting` — song metadata, sections, phrase bank.
- `features/ai` — assistant UI, prompt construction, request handling, usage limits.
- `features/settings` — preferences and API key setup.
- `data` — database, repositories, migrations.
- `services/gemini` — Gemini API client and model configuration.
- `services/export` — Markdown, ZIP, import, and sharing.
- `components` — reusable UI components.
- `theme` — colors, typography, spacing, and appearance.

Keep business logic out of screen components. The editor should not directly know how Gemini requests are made.

### Editor architecture warning

Rich-text editing is a high-risk technical area. Cursor stability, selection, undo/redo, keyboard handling, and inline ghost text can become fragile if implemented from scratch.

Before building the full app, create a small editor proof of concept and verify:

- Typing is smooth.
- Cursor position remains stable.
- Selection and replacement work.
- Formatting does not corrupt text.
- The keyboard does not cover the current line.
- AI suggestions can be displayed without modifying the document.
- Accepting a suggestion inserts text at the intended cursor position.
- Undo can reverse an accepted suggestion.

If inline ghost text is not robust in the selected editor, use the suggestion-chip fallback described above.

---

## 12. Error handling

Handle these conditions gracefully:

- No API key configured.
- Invalid or revoked API key.
- Model not available to the current project.
- Free-tier quota exhausted.
- Rate limit reached.
- Network unavailable.
- Request timeout.
- Request cancelled because the user continued typing.
- Empty or malformed AI response.
- Local database error.
- Export/import failure.
- Storage unavailable or full.

AI failures must never block note editing or saving. Every failure should provide a clear explanation and a reasonable next action. Do not show raw stack traces to normal users.

---

## 13. Performance requirements

- Opening an existing note should feel immediate.
- Typing must remain responsive while background work occurs.
- Autosave should not visibly interrupt the editor.
- Search should remain responsive with a large note library.
- AI requests must run asynchronously and be cancellable.
- Avoid rerendering the entire note list on every keystroke.
- Keep image and attachment loading efficient.
- Do not load every note's full body into memory just to render the home screen.

---

## 14. Security

- Keep the Gemini API key out of source control.
- Do not commit `.env` files containing real credentials.
- Do not print keys in logs.
- Store the key in secure device storage.
- Never include note contents in crash reports or analytics.
- Use HTTPS for API requests.
- Validate imported backup files.
- Sanitize rendered links and imported rich text.
- Do not claim client-side API keys are impossible to extract.
- Do not create an account system or backend for the initial version.

---

## 15. Out of scope for the first release

Do not let these features delay the core product:

- Real-time collaboration.
- Multi-user accounts.
- Cloud synchronization.
- Public sharing pages.
- Full audio recording studio.
- Audio waveform editing.
- Automatic transcription of full songs.
- MIDI editing or music production.
- Paid AI subscriptions.
- Subscription/paywall infrastructure.
- A custom backend.
- Desktop application.

Keep the architecture extensible, but do not build speculative infrastructure before the core app works.

---

## 16. Implementation phases

Build in working, testable phases. Do not generate a huge collection of disconnected screens and claim the app is complete.

### Phase 1 — Foundation
- Create the Expo TypeScript project.
- Establish navigation, theme, and design system.
- Configure local database and migrations.
- Build note list and note editor.
- Implement reliable autosave.
- Verify offline operation.

**Acceptance:** The user can create, edit, close, reopen, search, and delete notes without losing content.

### Phase 2 — Apple Notes-style essentials
- Rich-text formatting.
- Folders and tags.
- Pinning.
- Recently Deleted.
- Search and sorting.
- Sharing and Markdown export.

**Acceptance:** Everyday note-taking feels complete and dependable without AI.

### Phase 3 — Songwriting
- Song Draft note type.
- Song metadata.
- Lyric sections.
- Phrase Bank.
- Song-specific navigation and export.

**Acceptance:** The user can draft and organize a complete song without using the AI.

### Phase 4 — Gemini integration
- API key setup and secure storage.
- Free-tier model configuration.
- Connection test.
- Assistant panel.
- Selection-aware actions.
- Error and quota handling.
- Usage controls.

**Acceptance:** AI actions work with a free-tier key, and the app never asks for or enables billing.

### Phase 5 — Inline writing assistant
- Debounced predictive requests.
- Context-window construction.
- Ghost-text implementation or suggestion-chip fallback.
- Accept, dismiss, regenerate, and cancel.
- Cursor and undo/redo testing.

**Acceptance:** Suggestions never overwrite existing text, disrupt typing, or insert themselves without the user's approval.

### Phase 6 — Polish and reliability
- Accessibility.
- Empty states.
- Loading and error states.
- Performance improvements.
- Backup and restore.
- Test on a real iPhone.
- Fix all critical editor and data-loss bugs.

**Acceptance:** The app is stable enough for everyday personal use.

---

## 17. Testing checklist

### Notes
- [ ] Create, edit, rename, duplicate, pin, move, and delete a note.
- [ ] Close and reopen the app; verify all edits remain.
- [ ] Test offline editing and search.
- [ ] Test large notes.
- [ ] Test rich-text formatting and undo/redo.
- [ ] Test folders, tags, sorting, and Recently Deleted.

### Songwriting
- [ ] Create a Song Draft.
- [ ] Add and reorder sections.
- [ ] Edit song metadata.
- [ ] Save phrases to the Phrase Bank.
- [ ] Export a song with section headings.
- [ ] Convert between Standard Note and Song Draft.

### AI
- [ ] Use a valid free-tier Gemini API key.
- [ ] Verify no billing account is required by the app.
- [ ] Test invalid key handling.
- [ ] Test model unavailable handling.
- [ ] Test quota/rate-limit handling.
- [ ] Test offline behavior.
- [ ] Test cancellation of stale suggestions.
- [ ] Test accepting and dismissing suggestions.
- [ ] Verify AI never changes note content without explicit approval.
- [ ] Verify the app does not send the entire library as context.
- [ ] Verify the key never appears in logs or ordinary storage.

### iOS usability
- [ ] Test on a real iPhone.
- [ ] Test light and dark modes.
- [ ] Test Dynamic Type and VoiceOver.
- [ ] Test external keyboard behavior.
- [ ] Test app backgrounding while editing.
- [ ] Test keyboard appearance and dismissal.
- [ ] Test low-storage and interrupted-export behavior.

---

## 18. Definition of done

The first release is complete only when:

1. It is a genuinely usable notes app without AI.
2. Notes save locally and work offline.
3. The editor is stable and pleasant for long writing sessions.
4. Song Drafts support useful lyric organization.
5. The AI assistant can generate contextual writing suggestions.
6. Inline suggestions are optional, subtle, and never inserted without approval.
7. Gemini integration works with a Google AI Studio free-tier API key.
8. The app does not require billing, use paid-only models, or silently upgrade.
9. API keys are stored securely and never logged.
10. AI requests use only the minimum necessary note context.
11. The user can export and back up their writing.
12. Critical data-loss, cursor, and editor bugs are resolved.

---

## 19. Instructions to the coding agent

Treat this document as the product contract.

- Build a complete, functioning application, not just a visual prototype.
- Prioritize the writing experience and editor reliability above decorative features.
- Do not omit features silently. If a feature is technically blocked, explain the limitation and implement the best reliable fallback.
- Do not use mock AI responses in the finished integration.
- Do not hardcode an API key.
- Do not require a backend for the first release.
- Do not enable Google Cloud billing or use a paid Gemini tier.
- Verify current Google model availability and free-tier limits rather than relying on old model names or quota numbers.
- Do not invent fixed free-tier request limits; expose errors and direct the user to Google's current usage dashboard.
- Keep all note-taking functionality available when AI is disabled.
- Use clean architecture, reusable components, strict TypeScript, and meaningful error handling.
- Test each phase before moving to the next.
- Do not claim a feature works until it has been implemented and tested.
- When finishing, provide setup instructions, including how to create a Google AI Studio key, where to enter it, and how to keep the project on the free tier without billing.

## 20. Official references

Use current official documentation during implementation because model names, API behavior, free-tier availability, and quotas can change.

- Google AI Studio: https://aistudio.google.com/
- Google AI Studio API keys: https://aistudio.google.com/apikey
- Gemini API getting started: https://ai.google.dev/gemini-api/docs
- Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Gemini API rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini API billing: https://ai.google.dev/gemini-api/docs/billing
- Expo documentation: https://docs.expo.dev/

**Final non-negotiable requirement: Use Google AI Studio API keys on the free tier without billing.**
