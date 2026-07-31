# RAF SPACE — Supabase & Deployment Setup Guide

This walks you through everything needed to go from "just downloaded the
code" to "live on the internet with real accounts, private per-user data,
and sync across every device." No prior Supabase experience assumed.

Total time: about 15–20 minutes.

---

## Part 1 — Create your Supabase project

1. Go to **https://supabase.com** and click **Start your project** (sign up
   with GitHub or email — it's free for this use case).
2. Click **New project**.
   - **Name**: anything, e.g. `raf-space`
   - **Database password**: generate/save a strong one (you won't need it
     day-to-day — Supabase manages the connection for you)
   - **Region**: pick whichever is closest to you
3. Wait ~1–2 minutes while Supabase provisions the project.

## Part 2 — Run the database schema

1. In your new project, open the left sidebar → **SQL Editor**.
2. Click **New query**.
3. Open `supabase/schema.sql` from this project folder, copy its **entire**
   contents, and paste it into the SQL Editor.
4. Click **Run** (or press Ctrl/Cmd+Enter).
5. You should see "Success. No rows returned." This one file creates:
   - Every table (`topics`, `notes`, `tasks`, `locations`, `media`, `links`,
     `budget_entries`, `contacts`, `timeline`, `ai_notes`, `voice_notes`,
     `reminders`, `profiles`, `settings`, `search_history`)
   - Indexes on every foreign key / commonly-filtered column
   - Row Level Security policies so each user only ever sees their own rows
   - The `avatars` and `media` Storage buckets + their access policies
   - A trigger that auto-creates a profile row when someone signs up
   - The `email_exists()` helper used by the Login page's error messages
   - Realtime enabled on every table, for cross-device sync

You can re-run this file safely later if you ever need to (it won't
duplicate anything).

## Part 3 — Configure authentication

1. Left sidebar → **Authentication** → **Providers**. Confirm **Email** is
   enabled (it is by default).
2. **Authentication** → **Settings** (or **URL Configuration**):
   - **Site URL**: set this to where you'll host the site, e.g.
     `https://yourusername.github.io/raf-space/` (see Part 5). You can
     update this later once you know your exact GitHub Pages URL.
   - **Redirect URLs**: add the same URL, plus
     `https://yourusername.github.io/raf-space/reset-password.html`
     (this is where the "forgot password" email link sends people).
3. Optional but recommended for a smoother demo: **Authentication** →
   **Providers** → **Email** → you can turn **Confirm email** OFF while
   you're testing, so new accounts work immediately without checking an
   inbox. Turn it back ON before sharing the site publicly.

## Part 4 — Connect the website to your project

1. In Supabase: left sidebar → **Project Settings** (gear icon) → **API**.
2. Copy the **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`).
3. Copy the **anon public** key (a long string starting with `eyJ...`).
   This key is safe to put in client-side code — it only ever does what
   Row Level Security allows.
4. Open `js/supabase-client.js` in this project and paste them in at the
   top:
   ```js
   const SUPABASE_URL = 'https://xxxxxxxxxxxx.supabase.co';
   const SUPABASE_ANON_KEY = 'eyJ...your-anon-key...';
   ```
5. Save the file.

That's it for the backend — the whole app (auth, every table, file
uploads) now talks to your project.

## Part 5 — Deploy to GitHub Pages

1. Create a new GitHub repository (e.g. `raf-space`) — public or private
   both work with GitHub Pages on a paid plan; public repos get Pages free.
2. Upload every file and folder from this project into the repo root,
   keeping the structure intact (`index.html` at the root, alongside
   `css/`, `js/`, `supabase/`, etc.).
   - You do **not** need to upload `node_modules` or run any build step —
     this is plain HTML/CSS/JS, nothing to compile.
3. In the repo: **Settings → Pages**.
   - **Source**: "Deploy from a branch"
   - **Branch**: your default branch (e.g. `main`), folder `/ (root)`
   - Save.
4. GitHub gives you a URL like `https://yourusername.github.io/raf-space/`.
   It can take a minute or two to go live the first time.
5. Go back to Supabase → **Authentication → Settings** and update the
   **Site URL** and **Redirect URLs** (Part 3) to match this exact URL if
   you hadn't already.

Open the URL, click **Sign up**, and you should land on your own private
dashboard. Open the same URL on your phone and log in with the same
account — you'll see the same data, live.

## Part 6 — Everyday use

- **All relative paths**: every link in the site (`css/style.css`,
  `js/app.js`, `dashboard.html`, ...) is relative, so this works whether
  it's hosted at a domain root or in a subfolder like
  `/raf-space/` on GitHub Pages. No `localhost` references anywhere.
- **Updating the schema later**: if you add a feature that needs a new
  column, write the `ALTER TABLE ...` yourself in the SQL Editor, or ask
  for it and re-run an updated `schema.sql`.
- **Costs**: Supabase's free tier comfortably covers personal use of RAF
  SPACE (database, auth, storage and realtime are all included).

---

## Troubleshooting

**"Supabase JS library did not load"** in the browser console — the CDN
`<script>` tag couldn't reach `cdn.jsdelivr.net`. Check your internet
connection; if your network blocks that CDN, download
`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js`
and host it yourself under `js/vendor/supabase.js`, then update the
`<script src="...">` tags in every `.html` file to point at it instead.

**Login says "Account not found" for an account you just made** — if you
left **Confirm email** ON (Part 3), the account isn't usable until the
confirmation link is clicked. Check the inbox (and spam folder) for the
confirmation email.

**Photos/images don't show up** — double check `supabase/schema.sql` ran
successfully (Part 2) so the `avatars` and `media` Storage buckets exist,
and that `SUPABASE_URL`/`SUPABASE_ANON_KEY` in `js/supabase-client.js` are
exactly what's shown in your project's API settings (no extra spaces).

**Nothing syncs between two tabs/devices** — realtime relies on a live
WebSocket connection; check the browser console for errors, and confirm
Part 2's schema ran fully (it enables Realtime on every table at the
bottom of the script).

**A note on privacy of uploaded files**: `schema.sql` creates the
`avatars` and `media` Storage buckets as **public**, so images load with
a plain URL (fast, simple, no extra requests). This means anyone with the
*exact* file URL (a random, unguessable path) could view that one file
even while signed out — it is not the same guarantee as the database
tables, which are fully private per user via Row Level Security. If you'd
like stricter file privacy (signed, expiring URLs instead), that's a
follow-up change to `js/supabase-client.js` and the bucket policies —
ask and it can be added.
