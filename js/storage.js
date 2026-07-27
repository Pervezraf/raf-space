/* ============================================================
   RAF SPACE — storage.js
   LocalStorage data layer. No backend. Everything offline.
   ============================================================ */

const DB_KEY = 'rafspace_db_v1';

function uid(prefix='id'){
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}
function nowISO(){ return new Date().toISOString(); }

const RAF = (function(){

  function emptyDB(){
    return {
      topics: [],
      notes: [],
      tasks: [],
      locations: [],
      media: [],
      links: [],
      budgetEntries: [],
      contacts: [],
      timeline: [],
      aiNotes: [],
      voiceNotes: [],
      profile: null,                 // { photo, fullName, username, bio } — set during onboarding
      searchHistory: [],             // array of recent search strings, most recent first
      settings: { theme: 'system', view: 'grid' },
      meta: { createdAt: nowISO(), seeded: false }
    };
  }

  function load(){
    try{
      const raw = localStorage.getItem(DB_KEY);
      if(!raw) return null;
      return JSON.parse(raw);
    }catch(e){
      console.error('RAF SPACE: failed to parse DB', e);
      return null;
    }
  }

  function save(db){
    try{
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      return true;
    }catch(e){
      console.error('RAF SPACE: failed to save DB (storage may be full)', e);
      return false;
    }
  }

  let db = load();
  if(!db){
    db = emptyDB();
    save(db);
  }
  // ensure all collections exist (forward-compat if new fields added later)
  const base = emptyDB();
  Object.keys(base).forEach(k => { if(!(k in db)) db[k] = base[k]; });

  function persist(){ save(db); }

  /* ---------------- Generic collection helpers ---------------- */
  function all(collection){ return db[collection] || []; }
  function find(collection, id){ return all(collection).find(x => x.id === id); }
  function add(collection, obj){
    obj.id = obj.id || uid(collection.slice(0,-1) || 'item');
    obj.createdAt = obj.createdAt || nowISO();
    obj.updatedAt = nowISO();
    db[collection].push(obj);
    persist();
    return obj;
  }
  function update(collection, id, patch){
    const item = find(collection, id);
    if(!item) return null;
    Object.assign(item, patch, { updatedAt: nowISO() });
    persist();
    return item;
  }
  function remove(collection, id){
    db[collection] = all(collection).filter(x => x.id !== id);
    persist();
  }
  function byTopic(collection, topicId){
    return all(collection).filter(x => x.topicId === topicId);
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
      taskCount: tasks.length,
      taskDone: done,
      noteCount: notes.length,
      mediaCount: media.length,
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
    results.notes = all('notes').filter(n =>
      (n.title||'').toLowerCase().includes(q) || (n.body||'').toLowerCase().includes(q)
    ).map(n => ({...n, topicName: topicName(n.topicId)}));
    results.tasks = all('tasks').filter(t => (t.title||'').toLowerCase().includes(q))
      .map(t => ({...t, topicName: topicName(t.topicId)}));
    results.locations = all('locations').filter(l => (l.name||'').toLowerCase().includes(q) || (l.address||'').toLowerCase().includes(q))
      .map(l => ({...l, topicName: topicName(l.topicId)}));
    results.links = all('links').filter(l => (l.title||'').toLowerCase().includes(q) || (l.url||'').toLowerCase().includes(q))
      .map(l => ({...l, topicName: topicName(l.topicId)}));
    // media is split into three result groups so the Search page can filter them independently
    const mediaMatches = all('media').filter(m => (m.name||'').toLowerCase().includes(q) || (m.caption||'').toLowerCase().includes(q));
    results.media = mediaMatches.filter(m => m.type === 'image' || m.type === 'screenshot').map(m => ({...m, topicName: topicName(m.topicId)}));
    results.videos = mediaMatches.filter(m => m.type === 'video').map(m => ({...m, topicName: topicName(m.topicId)}));
    results.documents = mediaMatches.filter(m => m.type === 'document').map(m => ({...m, topicName: topicName(m.topicId)}));
    results.budget = all('budgetEntries').filter(b => (b.category||'').toLowerCase().includes(q) || (b.note||'').toLowerCase().includes(q))
      .map(b => ({...b, topicName: topicName(b.topicId)}));
    results.contacts = all('contacts').filter(c => (c.name||'').toLowerCase().includes(q));
    return results;
  }

  /* ---------------- Recent search history ---------------- */
  // Stores up to 10 recent search terms (most recent first), deduplicated case-insensitively.
  function addSearchHistory(term){
    term = (term||'').trim();
    if(!term) return;
    db.searchHistory = db.searchHistory.filter(t => t.toLowerCase() !== term.toLowerCase());
    db.searchHistory.unshift(term);
    db.searchHistory = db.searchHistory.slice(0, 10);
    persist();
  }
  function getSearchHistory(){ return db.searchHistory || []; }
  function clearSearchHistory(){ db.searchHistory = []; persist(); }
  function removeSearchHistoryItem(term){
    db.searchHistory = (db.searchHistory||[]).filter(t => t.toLowerCase() !== (term||'').toLowerCase());
    persist();
  }

  /* ---------------- User profile (local account, no login) ---------------- */
  function getProfile(){ return db.profile; }
  function hasProfile(){ return !!(db.profile && db.profile.username); }
  function saveProfile(patch){
    db.profile = Object.assign({}, db.profile, patch);
    persist();
    return db.profile;
  }

  /* ---------------- Export / Import ---------------- */
  function exportJSON(){
    return JSON.stringify(db, null, 2);
  }
  function importJSON(json){
    try{
      const parsed = JSON.parse(json);
      db = parsed;
      persist();
      return true;
    }catch(e){
      console.error('Import failed', e);
      return false;
    }
  }
  function resetAll(){
    db = emptyDB();
    persist();
  }
  function storageBytes(){
    let bytes = 0;
    for(let k in localStorage){ if(localStorage.hasOwnProperty(k)) bytes += (localStorage[k].length + k.length)*2; }
    return bytes;
  }

  /* ---------------- Sample data seeding ---------------- */
  function seedIfEmpty(){
    if(db.meta.seeded || db.topics.length > 0) return;
    db.meta.seeded = true;

    const t1 = createTopic({ name:'Kolli Hills — Worst Rated Places', icon:'🏔️', color:'#4F46E5',
      description:'Documenting under-rated & poorly reviewed spots around Kolli Hills for the YouTube series.',
      tags:['Travel','YouTube','Video'] });
    const t2 = createTopic({ name:'RAF Studio — Client Work', icon:'💼', color:'#0EA5E9',
      description:'All client briefs, invoices and deliverables for the studio.', tags:['Business','Clients'] });
    const t3 = createTopic({ name:'Home Renovation', icon:'🏠', color:'#F59E0B',
      description:'Budget, contractors and shopping list for the living room renovation.', tags:['Personal','Budget'] });
    const t4 = createTopic({ name:'YouTube — Video Ideas', icon:'🎬', color:'#EC4899',
      description:'A backlog of video concepts, hooks and scripts.', tags:['YouTube','Ideas'] });

    t1.pinned = true; t2.favorite = true;

    add('notes', { topicId:t1.id, title:'Intro script draft', body:'<h2>Hook</h2><p>We drove 40km up Kolli Hills to find the <b>worst</b> rated places on Google Maps — here is what we found.</p><ul><li>Ghat road warning</li><li>Weather check</li><li>Camera batteries x4</li></ul>', pinned:true });
    add('notes', { topicId:t1.id, title:'Location shortlist', body:'<p>Places with rating below 3.0 within 15km radius.</p>', pinned:false });
    add('notes', { topicId:t2.id, title:'Client onboarding checklist', body:'<ol><li>Signed contract</li><li>Brand assets received</li><li>Kickoff call scheduled</li></ol>', pinned:true });
    add('notes', { topicId:t3.id, title:'Paint colour shortlist', body:'<p>Sage green vs warm white for the accent wall.</p>' });

    add('tasks', { topicId:t1.id, title:'Shoot intro', priority:'high', status:'inprogress', dueDate: daysFromNow(1), progress:40,
      subtasks:[{id:uid('sub'),title:'Charge batteries',done:true},{id:uid('sub'),title:'Scout route',done:false}] });
    add('tasks', { topicId:t1.id, title:'Edit rough cut', priority:'medium', status:'todo', dueDate: daysFromNow(4), progress:0, subtasks:[] });
    add('tasks', { topicId:t2.id, title:'Send invoice to client', priority:'high', status:'todo', dueDate: daysFromNow(0), progress:0, subtasks:[] });
    add('tasks', { topicId:t2.id, title:'Kickoff call', priority:'medium', status:'done', dueDate: daysFromNow(-2), progress:100, subtasks:[] , completedAt: nowISO()});
    add('tasks', { topicId:t3.id, title:'Order paint', priority:'low', status:'todo', dueDate: daysFromNow(6), progress:0, subtasks:[] });
    add('tasks', { topicId:t4.id, title:'Script: Top 5 hidden waterfalls', priority:'medium', status:'inprogress', dueDate: daysFromNow(3), progress:20, subtasks:[] });

    add('locations', { topicId:t1.id, name:'Semmedu Viewpoint', type:'Tourist Place', mapsUrl:'https://maps.google.com/?q=Semmedu+Viewpoint+Kolli+Hills', address:'Kolli Hills, Tamil Nadu', notes:'Rated 2.8★ — locals say the road is dangerous in monsoon.' });
    add('locations', { topicId:t1.id, name:'Agaya Gangai Falls', type:'Tourist Place', mapsUrl:'https://maps.google.com/?q=Agaya+Gangai+Falls', address:'Kolli Hills, Tamil Nadu', notes:'Steps are steep, avoid after rain.' });
    add('locations', { topicId:t3.id, name:'City Paint Depot', type:'Shopping', mapsUrl:'https://maps.google.com/?q=paint+shop', address:'Trichy', notes:'Ask for the contractor discount.' });

    add('links', { topicId:t1.id, url:'https://youtube.com/watch?v=example', title:'Reference: Worst rated places series', platform:'YouTube' });
    add('links', { topicId:t2.id, url:'https://instagram.com/example', title:'Client brand inspiration', platform:'Instagram' });
    add('links', { topicId:t4.id, url:'https://reddit.com/r/travel', title:'Waterfall trip reports thread', platform:'Reddit' });

    add('budgetEntries', { topicId:t1.id, type:'expense', category:'Fuel', amount:1800, note:'Round trip diesel', date: daysFromNow(-1) });
    add('budgetEntries', { topicId:t1.id, type:'expense', category:'Food', amount:650, note:'Crew lunch', date: daysFromNow(-1) });
    add('budgetEntries', { topicId:t3.id, type:'expense', category:'Materials', amount:24000, note:'Paint + primer', date: daysFromNow(-5) });
    add('budgetEntries', { topicId:t3.id, type:'income', category:'Budget allocated', amount:60000, note:'Renovation fund', date: daysFromNow(-10) });

    add('contacts', { name:'Arivu (Driver)', phone:'+91 98765 43210', notes:'Knows the ghat roads well.', topicIds:[t1.id] });
    add('contacts', { name:'Priya — Client', email:'priya@example.com', whatsapp:'+91 91234 56789', notes:'Prefers WhatsApp updates.', topicIds:[t2.id] });

    add('aiNotes', { topicId:t4.id, title:'5 Hook ideas', body:'1. "You wont believe whats hiding behind this waterfall"\n2. "I asked locals for the WORST place to visit"\n3. "This 1-star review was completely wrong"\n4. "48 hours, 5 waterfalls, 0 plan"\n5. "The most dangerous road in Tamil Nadu?"' });

    logEvent(t1.id, 'note', 'Added note "Intro script draft"');
    logEvent(t1.id, 'task', 'Created task "Shoot intro"');
    logEvent(t1.id, 'location', 'Saved location "Semmedu Viewpoint"');
    logEvent(t2.id, 'task', 'Completed task "Kickoff call"');
    logEvent(t3.id, 'budget', 'Logged expense — Materials ₹24,000');

    persist();
  }

  function daysFromNow(n){
    const d = new Date();
    d.setDate(d.getDate()+n);
    return d.toISOString().slice(0,10);
  }

  return {
    all, find, add, update, remove, byTopic,
    createTopic, topicStats, logEvent, globalSearch,
    exportJSON, importJSON, resetAll, storageBytes, seedIfEmpty,
    addSearchHistory, getSearchHistory, clearSearchHistory, removeSearchHistoryItem,
    getProfile, hasProfile, saveProfile,
    uid, nowISO, daysFromNow,
    get settings(){ return db.settings; },
    saveSettings(patch){ Object.assign(db.settings, patch); persist(); }
  };
})();

RAF.seedIfEmpty();
