# RAF SPACE — My Second Brain

A single, pure HTML/CSS/JavaScript "second brain" — no frameworks, no build step, no backend, no login. Everything is saved automatically to your browser's local storage and works fully offline.

## Run it locally
Just open `index.html` in a browser. (Some browsers restrict microphone access on `file://` — see note below.)

## Put it on GitHub Pages
1. Create a new GitHub repository (e.g. `raf-space`).
2. Upload every file and folder in this project, keeping the same structure (`index.html` at the repo root, `css/`, `js/`, `assets/`, `data/` alongside it).
3. In the repo, go to **Settings → Pages**, set **Source** to your default branch and root folder, and save.
4. GitHub will give you a URL like `https://yourusername.github.io/raf-space/` — open it on your phone or desktop.

## What's inside
- `index.html` — splash screen, then routes first-time visitors to onboarding or returning visitors to the Dashboard
- `onboarding.html` — first-run screen: profile photo, full name, username, bio (local account, no login)
- `dashboard.html` — widgets: quick capture, tasks, pinned topics, calendar, notes, storage, activity
- `topics.html` — every workspace ("Topic"), grid/list, tags, pinned/favorites
- `topic.html` — a single Topic workspace: Notes, Planner, Locations, Media, Links, Voice Notes, Budget, Contacts, Timeline, AI Notes, Documents
- `planner.html` — Agenda / Kanban / All-tasks views across every topic
- `calendar.html` — month grid and agenda view of every due date
- `media.html` — every image, screenshot, video and document in one searchable library
- `search.html` — compact, Spotlight/Raycast-style search with category filters and recent searches (⌘K / Ctrl+K from any page)
- `settings.html` — Profile editing, Light/Dark/System appearance, backup export/import, storage usage, reset

The profile photo, name and username appear live in the sidebar and in the account menu (click your avatar in the top-right corner of any page) — editing them in Settings updates every page instantly, since it's all read from the same local profile record.

## Data & backups
Everything lives in `localStorage` under the key `rafspace_db_v1`, scoped to the browser and device you're using — nothing syncs between devices automatically. Go to **Settings → Backup** (or the account menu's Export/Import) regularly, and especially before clearing browser data, switching browsers, or moving to a new phone.

## Notes on browser permissions
Voice recording uses the Web `MediaRecorder`/`getUserMedia` APIs, which most mobile browsers only allow on `https://` pages (not local `file://`) — this works once hosted on GitHub Pages, or over `https://localhost` in local dev.
