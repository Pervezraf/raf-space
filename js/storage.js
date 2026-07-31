/* ============================================================
   RAF SPACE — storage.js
   ------------------------------------------------------------
   Data layer. Every collection (topics, notes, tasks, ...) is a
   Postgres table in Supabase, protected by Row Level Security so
   each signed-in user only ever sees their own rows.

   IMPORTANT — this file keeps the exact same RAF.all/find/add/
   update/remove/... API the rest of the app already used when it
   was LocalStorage-only. That's deliberate: it means dashboard.js,
   topic.js, planner.js etc. did not need to be rewritten — they
   still read/write a synchronous in-memory `db` object. What's new
   is that every add/update/remove ALSO fires an async write to
   Supabase in the background (optimistic UI), and a realtime
   subscription keeps the cache in sync when other devices/tabs
   change something.

   Every page must `await RAF.init()` once before using RAF.* —
   see initShell() in app.js, which every page calls first.
   ============================================================ */

function uid(prefix='id'){
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}
function newId(){
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (uid('row') + '-' + uid('x'));
}
function nowISO(){ return new Date().toISOString(); }

/* ---------------- camelCase (JS) <-> snake_case (Postgres) ----------------
   Generic conversion handles most fields (topicId <-> topic_id,
   dueDate <-> due_date, createdAt <-> created_at, ...). A few fields
   are renamed on purpose (see FIELD_ALIASES) because the JS side
   keeps a friendlier name than the DB column. */
function camelToSnake(str){ return str.replace(/[A-Z]/g, m => '_' + m.toLowerCase()); }
function snakeToCamel(str){ return str.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase()); }

const FIELD_ALIASES = {
  // collection: { jsField: dbColumn }
  media: { dataUrl: 'url' },
  voiceNotes: { dataUrl: 'url' },
  profile: { photo: 'avatar_url' },
};

function toDbRow(collection, obj){
  const alias = FIELD_ALIASES[collection] || {};
  const row = {};
  Object.entries(obj).forEach(([k, v]) => {
    if(v === undefined) return;
    const dbKey = alias[k] || camelToSnake(k);
    row[dbKey] = v;
  });
  return row;
}
function fromDbRow(collection, row){
  if(!row) return row;
  const alias = FIELD_ALIASES[collection] || {};
  const reverse = {}; Object.entries(alias).forEach(([k,v]) => reverse[v] = k);
  const obj = {};
  Object.entries(row).forEach(([k, v]) => {
    const jsKey = reverse[k] || snakeToCamel(k);
    obj[jsKey] = v;
  });
  return obj;
}

// Maps the JS collection name RAF.* is called with to its Postgres table name.
const TABLES = {
  topics: 'topics', notes: 'notes', tasks: 'tasks', locations: 'locations',
  media: 'media', links: 'links', budgetEntries: 'budget_entries', contacts: 'contacts',
  timeline: 'timeline', aiNotes: 'ai_notes', voiceNotes: 'voice_notes', reminders: 'reminders'
};

const RAF = (function(){

  function emptyDB(){
    const d = { profile: null, searchHistory: [], settings: { theme:'system', view:'grid' } };
    Object.keys(TABLES).forEach(col => d[col] = []);
    return d;
  }

  let db = emptyDB();
  let currentUserRef = null;
  let changeListeners = [];
  let realtimeChannels = [];
  let initPromise = null;

  /* ---------------- Init: load everything for the signed-in user ---------------- */
  function init(){
    if(initPromise) return initPromise; // idempotent — safe to call on every page
    initPromise = (async () => {
      const user = await authGetUser();
      currentUserRef = user;
      if(!user){ db = emptyDB(); return; }

      const client = getSupabaseClient();
      const [profileRes, settingsRes, searchRes, ...collectionResults] = await Promise.all([
        client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        client.from('settings').select('*').eq('user_id', user.id).maybeSingle(),
        client.from('search_history').select('*').eq('user_id', user.id).order('created_at', { ascending:false }).limit(10),
        ...Object.values(TABLES).map(table => dbSelectAll(table))
      ]);

      db = emptyDB();
      db.profile = profileRes.data ? fromDbRow('profile', profileRes.data) : null;
      db.settings = settingsRes.data ? { theme: settingsRes.data.theme || 'system', view: settingsRes.data.view || 'grid' } : { theme:'system', view:'grid' };
      db.searchHistory = (searchRes.data || []).map(r => r.term);
      Object.keys(TABLES).forEach((col, i) => { db[col] = collectionResults[i].map(row => fromDbRow(col, row)); });

      subscribeRealtime(user.id);
    })();
    return initPromise;
  }

  /* ---------------- Realtime: keep every open tab/device in sync ---------------- */
  function subscribeRealtime(userId){
    realtimeChannels.forEach(ch => { try{ getSupabaseClient().removeChannel(ch); }catch(e){} });
    realtimeChannels = [];
    Object.entries(TABLES).forEach(([col, table]) => {
      const ch = subscribeToTable(table, userId, async () => {
        db[col] = (await dbSelectAll(table)).map(row => fromDbRow(col, row));
        notifyChange();
      });
      realtimeChannels.push(ch);
    });
  }
  function onChange(cb){ changeListeners.push(cb); }
  function notifyChange(){ changeListeners.forEach(cb => { try{ cb(); }catch(e){ console.error(e); } }); }

  /* ---------------- Generic collection helpers (same shape as before) ---------------- */
  function all(collection){ return db[collection] || []; }
  function find(collection, id){ return all(collection).find(x => x.id === id); }
  function byTopic(collection, topicId){ return all(collection).filter(x => x.topicId === topicId); }

  // Optimistic add: updates the local cache (and therefore the UI) instantly,
  // then persists to Supabase in the background.
  function add(collection, obj){
    const id = obj.id || newId();
    const createdAt = obj.createdAt || nowISO();
    const full = Object.assign({}, obj, { id, createdAt, updatedAt: createdAt, userId: currentUserRef ? currentUserRef.id : null });
    db[collection] = db[collection] || [];
    db[collection].push(full);
    const table = TABLES[collection];
    if(table && currentUserRef) dbInsert(table, toDbRow(collection, full)).catch(e => console.error(e));
    return full;
  }
  function update(collection, id, patch){
    const item = find(collection, id);
    if(!item) return null;
    const updatedAt = nowISO();
    Object.assign(item, patch, { updatedAt });
    const table = TABLES[collection];
    if(table){
      const row = toDbRow(collection, Object.assign({}, patch, { updatedAt }));
      delete row.id; delete row.user_id; delete row.created_at;
      dbUpdate(table, id, row).catch(e => console.error(e));
    }
    return item;
  }
  function remove(collection, id){
    db[collection] = all(collection).filter(x => x.id !== id);
    const table = TABLES[collection];
    if(table) dbDelete(table, id).catch(e => console.error(e));
  }

  /* ---------------- Timeline logging ---------------- */
  function logEvent(topicId, type, text){
    if(!topicId) return;
    add('timeline', { topicId, type, text });
  }

  /* ---------------- Topics ---------------- */
  function createTopic(data){
    const t = add('topics', {
      name: data.name || 'Untitled Topic',
      icon: data.icon || '📁',
      color: data.color || '#4F46E5',
      description: data.description || '',
      tags: data.tags || [],
      pinned: false,
      favorite: false
    });
    logEvent(t.id, 'created', `Topic "${t.name}" was created`);
    return t;
  }
  function topicStats(topicId){
    const tasks = byTopic('tasks', topicId);
    const notes = byTopic('notes', topicId);
    const media = byTopic('media', topicId);
    const done = tasks.filter(t => t.status === 'done').length;
    return {
      taskCount: tasks.length, taskDone: done, noteCount: notes.length, mediaCount: media.length,
      progress: tasks.length ? Math.round((done/tasks.length)*100) : 0
    };
  }

  /* ---------------- Search across everything ---------------- */
  function globalSearch(query){
    const q = (query||'').trim().toLowerCase();
    if(!q) return {};
    const results = {};
    const topicName = id => (find('topics', id)||{}).name || '';

    results.topics = all('topics').filter(t =>
      t.name.toLowerCase().includes(q) || (t.description||'').toLowerCase().includes(q) ||
      (t.tags||[]).some(tag => tag.toLowerCase().includes(q))
    );
    results.notes = all('notes').filter(n => (n.title||'').toLowerCase().includes(q) || (n.body||'').toLowerCase().includes(q))
      .map(n => ({...n, topicName: topicName(n.topicId)}));
    results.tasks = all('tasks').filter(t => (t.title||'').toLowerCase().includes(q))
      .map(t => ({...t, topicName: topicName(t.topicId)}));
    results.locations = all('locations').filter(l => (l.name||'').toLowerCase().includes(q) || (l.address||'').toLowerCase().includes(q))
      .map(l => ({...l, topicName: topicName(l.topicId)}));
    results.links = all('links').filter(l => (l.title||'').toLowerCase().includes(q) || (l.url||'').toLowerCase().includes(q))
      .map(l => ({...l, topicName: topicName(l.topicId)}));
    const mediaMatches = all('media').filter(m => (m.name||'').toLowerCase().includes(q) || (m.caption||'').toLowerCase().includes(q));
    results.media = mediaMatches.filter(m => m.type==='image' || m.type==='screenshot').map(m => ({...m, topicName: topicName(m.topicId)}));
    results.videos = mediaMatches.filter(m => m.type==='video').map(m => ({...m, topicName: topicName(m.topicId)}));
    results.documents = mediaMatches.filter(m => m.type==='document').map(m => ({...m, topicName: topicName(m.topicId)}));
    results.budget = all('budgetEntries').filter(b => (b.category||'').toLowerCase().includes(q) || (b.note||'').toLowerCase().includes(q))
      .map(b => ({...b, topicName: topicName(b.topicId)}));
    results.contacts = all('contacts').filter(c => (c.name||'').toLowerCase().includes(q));
    return results;
  }

  /* ---------------- Recent search history ---------------- */
  function addSearchHistory(term){
    term = (term||'').trim();
    if(!term || !currentUserRef) return;
    db.searchHistory = db.searchHistory.filter(t => t.toLowerCase() !== term.toLowerCase());
    db.searchHistory.unshift(term);
    db.searchHistory = db.searchHistory.slice(0, 10);
    dbInsert('search_history', { user_id: currentUserRef.id, term }).catch(()=>{});
    // trim old rows in the background so the table doesn't grow forever
    const client = getSupabaseClient();
    client.from('search_history').select('id').eq('user_id', currentUserRef.id).order('created_at', { ascending:false })
      .then(({data}) => { if(data && data.length > 10) data.slice(10).forEach(r => dbDelete('search_history', r.id)); });
  }
  function getSearchHistory(){ return db.searchHistory || []; }
  function clearSearchHistory(){
    db.searchHistory = [];
    if(currentUserRef) getSupabaseClient().from('search_history').delete().eq('user_id', currentUserRef.id).then(()=>{});
  }
  function removeSearchHistoryItem(term){
    db.searchHistory = (db.searchHistory||[]).filter(t => t.toLowerCase() !== (term||'').toLowerCase());
    if(currentUserRef) getSupabaseClient().from('search_history').delete().eq('user_id', currentUserRef.id).eq('term', term).then(()=>{});
  }

  /* ---------------- User profile ---------------- */
  function getProfile(){ return db.profile; }
  function hasProfile(){ return !!(db.profile && db.profile.username); }
  function currentUser(){ return currentUserRef; }
  function saveProfile(patch){
    db.profile = Object.assign({}, db.profile, patch);
    if(currentUserRef){
      const row = toDbRow('profile', patch);
      dbUpdate('profiles', currentUserRef.id, row).catch(e => console.error(e));
    }
    return db.profile;
  }

  /* ---------------- Export / Import (backup) ---------------- */
  function exportJSON(){
    return JSON.stringify(db, null, 2);
  }
  // Imports a backup by upserting every row into Supabase (keeping their original ids),
  // then reloading the cache from the server so everything — including other open tabs — matches.
  async function importJSON(json){
    try{
      const parsed = JSON.parse(json);
      if(!currentUserRef) return false;
      const uidVal = currentUserRef.id;
      const jobs = [];
      Object.entries(TABLES).forEach(([col, table]) => {
        (parsed[col]||[]).forEach(item => {
          const row = toDbRow(col, Object.assign({}, item, { userId: uidVal }));
          jobs.push(dbUpsert(table, row));
        });
      });
      if(parsed.profile) jobs.push(dbUpsert('profiles', Object.assign(toDbRow('profile', parsed.profile), { id: uidVal })));
      if(parsed.settings) jobs.push(dbUpsert('settings', Object.assign(toDbRow('settings', parsed.settings), { user_id: uidVal })));
      await Promise.all(jobs);
      initPromise = null; // force a fresh reload of the cache
      await init();
      return true;
    }catch(e){
      console.error('Import failed', e);
      return false;
    }
  }

  // Erases every row this user owns (topics, notes, tasks, everything) but keeps
  // their login/profile intact — this is "Reset Website", not "Delete Account".
  async function resetAll(){
    if(!currentUserRef) return;
    const uidVal = currentUserRef.id;
    const client = getSupabaseClient();
    await Promise.all([
      ...Object.values(TABLES).map(table => client.from(table).delete().eq('user_id', uidVal)),
      client.from('search_history').delete().eq('user_id', uidVal),
      client.from('settings').delete().eq('user_id', uidVal),
    ]);
    initPromise = null;
    await init();
  }

  // Rough "how much data is synced" indicator — not literal browser storage anymore
  // now that everything lives in Supabase, but kept as the same function name/shape
  // so dashboard.js / settings.js don't need to change how they call it.
  function storageBytes(){
    return JSON.stringify(db).length * 2;
  }

  function daysFromNow(n){
    const d = new Date();
    d.setDate(d.getDate()+n);
    return d.toISOString().slice(0,10);
  }

  return {
    init, currentUser, onChange,
    all, find, add, update, remove, byTopic,
    createTopic, topicStats, logEvent, globalSearch,
    exportJSON, importJSON, resetAll, storageBytes,
    addSearchHistory, getSearchHistory, clearSearchHistory, removeSearchHistoryItem,
    getProfile, hasProfile, saveProfile,
    uid, nowISO, daysFromNow,
    get settings(){ return db.settings; },
    saveSettings(patch){
      db.settings = Object.assign({}, db.settings, patch);
      if(currentUserRef) dbUpsert('settings', Object.assign(toDbRow('settings', db.settings), { user_id: currentUserRef.id })).catch(()=>{});
    }
  };
})();
