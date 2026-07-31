/* ============================================================
   RAF SPACE — supabase-client.js
   ------------------------------------------------------------
   This is the ONLY file where your Supabase project credentials
   go. Everything else in the app talks to Supabase through the
   helpers exported here.

   HOW TO CONNECT YOUR OWN SUPABASE PROJECT (see SUPABASE_SETUP.md
   for the full walkthrough with screenshconfig-free steps):
     1. Create a project at https://supabase.com
     2. Project Settings -> API -> copy "Project URL" and "anon public" key
     3. Paste them into SUPABASE_URL / SUPABASE_ANON_KEY below
     4. Run supabase/schema.sql in the Supabase SQL editor
     5. Create the "avatars" and "media" Storage buckets (schema.sql
        also creates these for you via SQL, so this is usually automatic)
   ============================================================ */

// ---------------------------------------------------------------
// 1) YOUR PROJECT CREDENTIALS — replace these two placeholder values
// ---------------------------------------------------------------
const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR-ANON-PUBLIC-KEY';

// The anon key is safe to expose in client-side code — it only ever
// acts within the permissions granted by Row Level Security (see
// supabase/schema.sql). It is NOT a secret/service key.

/* ---------------- "Remember me" storage adapter ----------------
   Supabase persists the session in whatever `storage` object we
   give it. If the user unchecks "Remember me" at login we swap in
   sessionStorage so the session disappears when the browser/tab is
   closed; otherwise we use localStorage so they stay logged in
   until they explicitly log out (per the "keep logged in" requirement). */
const REMEMBER_FLAG_KEY = 'rafspace_remember_me';
function shouldRememberSession(){
  const v = localStorage.getItem(REMEMBER_FLAG_KEY);
  return v === null ? true : v === 'true'; // default: remembered
}
function setRememberSession(remember){
  localStorage.setItem(REMEMBER_FLAG_KEY, remember ? 'true' : 'false');
}

let sb = null;
function getSupabaseClient(){
  if(sb) return sb;
  if(typeof window.supabase === 'undefined'){
    console.error('Supabase JS library did not load — check your internet connection / the CDN <script> tag in <head>.');
    return null;
  }
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: shouldRememberSession() ? window.localStorage : window.sessionStorage,
      storageKey: 'rafspace-auth'
    }
  });
  return sb;
}

/* ================= AUTH ================= */

// Sign up a brand new user + create their profile row in one step.
async function authSignUp({ email, password, fullName, username, bio }){
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signUp({
    email, password,
    options: { data: { full_name: fullName, username, bio: bio || '' } } // also stored on the auth user so the DB trigger can create the profile row immediately
  });
  if(error) return { error: friendlyAuthError(error) };

  // If email confirmation is OFF in your Supabase project, data.session is already set
  // and we can create the profile row immediately. If confirmation is ON, the profile
  // is created the first time they log in (see ensureProfileExists below).
  if(data.session){
    await ensureProfileExists(data.user, { fullName, username, bio });
  }
  return { data };
}

// Creates a profile row if one doesn't exist yet (handles both the
// "email confirmation off" and "email confirmation on" signup paths).
async function ensureProfileExists(user, extra){
  const client = getSupabaseClient();
  const { data: existing } = await client.from('profiles').select('id').eq('id', user.id).maybeSingle();
  if(existing) return;
  await client.from('profiles').insert({
    id: user.id,
    full_name: (extra && extra.fullName) || user.user_metadata?.full_name || '',
    username: (extra && extra.username) || user.user_metadata?.username || user.email.split('@')[0],
    bio: (extra && extra.bio) || '',
    avatar_url: null
  });
}

async function authSignIn({ email, password, rememberMe }){
  setRememberSession(rememberMe !== false);
  sb = null; // force the client to rebuild with the correct storage adapter for this login
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if(error) return { error: friendlyAuthError(error) };
  await ensureProfileExists(data.user, {});
  return { data };
}

async function authSignOut(){
  const client = getSupabaseClient();
  await client.auth.signOut();
}

async function authGetUser(){
  const client = getSupabaseClient();
  const { data } = await client.auth.getUser();
  return data ? data.user : null;
}

async function authSendPasswordReset(email){
  const client = getSupabaseClient();
  // redirectTo must be an absolute URL back to this site's reset-password page (GitHub Pages friendly: uses the current origin+path)
  const redirectTo = new URL('reset-password.html', window.location.href).toString();
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
  if(error) return { error: friendlyAuthError(error) };
  return { data: true };
}

// Used on the Reset Password page (arrived via the emailed link) and
// on the Settings "Change Password" form (while already logged in).
async function authUpdatePassword(newPassword){
  const client = getSupabaseClient();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if(error) return { error: friendlyAuthError(error) };
  return { data: true };
}

async function authUpdateEmail(newEmail){
  const client = getSupabaseClient();
  const { error } = await client.auth.updateUser({ email: newEmail });
  if(error) return { error: friendlyAuthError(error) };
  return { data: true };
}

// Maps Supabase's raw error messages to the exact copy requested in the brief.
function friendlyAuthError(error){
  const msg = (error && error.message || '').toLowerCase();
  if(msg.includes('invalid login credentials')){
    // Supabase intentionally doesn't tell us whether it was the email or the password that
    // was wrong (to avoid leaking which emails are registered), so we do a light lookup
    // ourselves further down the call chain (see login.js) to decide which message to show.
    return { code:'invalid_credentials', message:'Incorrect password. Please try again.' };
  }
  if(msg.includes('user already registered')) return { code:'exists', message:'An account with this email already exists.' };
  if(msg.includes('email not confirmed')) return { code:'unconfirmed', message:'Please confirm your email before logging in — check your inbox.' };
  if(msg.includes('password should be at least')) return { code:'weak_password', message: error.message };
  if(msg.includes('database error') || msg.includes('duplicate key') || msg.includes('unique constraint')){
    return { code:'username_taken', message:'That username is already taken — please choose another.' };
  }
  return { code:'unknown', message: error.message || 'Something went wrong. Please try again.' };
}

/* ================= GENERIC TABLE CRUD =================
   Every table is scoped to the signed-in user by Row Level Security
   (see supabase/schema.sql) — we still pass user_id explicitly on
   inserts because Postgres needs a value for the column. */
async function dbSelectAll(table){
  const client = getSupabaseClient();
  const { data, error } = await client.from(table).select('*').order('created_at', { ascending: true });
  if(error){ console.error(`Supabase select failed for ${table}:`, error.message); return []; }
  return data || [];
}
async function dbInsert(table, row){
  const client = getSupabaseClient();
  const { data, error } = await client.from(table).insert(row).select().single();
  if(error){ console.error(`Supabase insert failed for ${table}:`, error.message); return null; }
  return data;
}
async function dbUpdate(table, id, patch){
  const client = getSupabaseClient();
  const { data, error } = await client.from(table).update(patch).eq('id', id).select().single();
  if(error){ console.error(`Supabase update failed for ${table}:`, error.message); return null; }
  return data;
}
async function dbDelete(table, id){
  const client = getSupabaseClient();
  const { error } = await client.from(table).delete().eq('id', id);
  if(error){ console.error(`Supabase delete failed for ${table}:`, error.message); return false; }
  return true;
}
async function dbUpsert(table, row){
  const client = getSupabaseClient();
  const { data, error } = await client.from(table).upsert(row).select().single();
  if(error){ console.error(`Supabase upsert failed for ${table}:`, error.message); return null; }
  return data;
}

/* ================= STORAGE (files: avatars, media, documents, voice notes) ================= */
async function storageUpload(bucket, path, fileOrBlob){
  const client = getSupabaseClient();
  const { error } = await client.storage.from(bucket).upload(path, fileOrBlob, { upsert: true });
  if(error){ console.error(`Supabase storage upload failed (${bucket}/${path}):`, error.message); return null; }
  const { data } = client.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
async function storageRemove(bucket, path){
  const client = getSupabaseClient();
  await client.storage.from(bucket).remove([path]);
}

/* ================= Realtime (cross-device / cross-tab sync) =================
   Subscribes to every change on `table` for the current user and
   invokes `onChange` — used by storage.js to keep the in-memory
   cache (and therefore every open tab/device) up to date live. */
function subscribeToTable(table, userId, onChange){
  const client = getSupabaseClient();
  return client.channel(`${table}-changes-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` }, onChange)
    .subscribe();
}
