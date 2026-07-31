# RAF SPACE — My Second Brain

A personal knowledge-management app — pure HTML/CSS/vanilla JavaScript on
the frontend (no React, no build step), backed by **Supabase** for real
accounts, private per-user data, file storage and cross-device sync.

**⚠️ Before running this anywhere**, follow **[SUPABASE_SETUP.md](./SUPABASE_SETUP.md)**
— you need your own free Supabase project, with its URL/key pasted into
`js/supabase-client.js` and `supabase/schema.sql` run once. The app will
not work until that's done (there's no data layer without it).

## Run it locally
Open `index.html` in a browser once Part 1–4 of the setup guide are done.
(Voice recording and some auth redirects need `https://`, not `file://` —
see the note at the bottom.)

## Put it on GitHub Pages
See **Part 5** of [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — upload this
folder to a repo, enable Pages, and point your Supabase project's
Site URL / Redirect URLs at the resulting address.

## What's inside
- `index.html` — splash screen, routes to `login.html` or `dashboard.html` based on your session
- `login.html` / `signup.html` / `forgot-password.html` / `reset-password.html` — real Supabase authentication (Remember Me, exact error copy, drag+zoom photo cropper on signup)
- `dashboard.html` — quick capture, stats, upcoming tasks & reminders, pinned topics, calendar, recent notes/media, profile widget, activity
- `topics.html` — every workspace ("Topic"), grid/list, tags, pinned/favorites
- `topic.html` — a single Topic workspace: Notes, Planner, Locations, Media, Links, Voice Notes, Budget, Contacts, Timeline, AI Notes, Documents
- `planner.html` — Agenda / Kanban / All-tasks views across every topic
- `calendar.html` — month grid and agenda view of every due date
- `media.html` — every image, screenshot, video and document in one searchable library
- `search.html` — compact, Spotlight/Raycast-style search with category filters and recent searches (⌘K / Ctrl+K from any page)
- `settings.html` — Profile, Account (email/password), Notifications, Appearance, Storage, Backup, Privacy, Reset
- `supabase/schema.sql` — the entire backend: tables, indexes, Row Level Security, storage buckets, triggers
- `SUPABASE_SETUP.md` — step-by-step account/project creation, schema, and deployment guide

Your profile photo, name and username appear live in the sidebar and the
account menu (click your avatar, top-right, on any page) — editing them
in Settings updates every page instantly and syncs to every other device
you're logged in on.

## Data, privacy & sync
Every table (topics, notes, tasks, locations, media, links, budget,
contacts, timeline, AI notes, voice notes, reminders, search history,
profile, settings) is a Postgres table in your Supabase project,
protected by Row Level Security — enforced by the database itself, not
just the app's code, so one account can never read or write another's
data. Changes made on one device appear on your other open devices/tabs
within moments via Supabase Realtime. `Settings → Backup` still offers a
local JSON export/import as an extra copy, on top of the cloud sync.

## Reminders & notifications
Reminders (date, time, repeat, priority, topic) trigger a browser
Notification + sound while any RAF SPACE tab is open — no email service
involved. Permission is requested once; manage it any time in
`Settings → Notifications`.

## Notes on browser permissions
Voice recording uses the Web `MediaRecorder`/`getUserMedia` APIs, and
Supabase auth redirects, which most browsers only fully support on
`https://` pages — this all works once hosted on GitHub Pages.
