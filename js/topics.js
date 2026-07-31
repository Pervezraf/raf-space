/* RAF SPACE — topics.js */
(async function(){
  const ok = await initShell('topics'); if(!ok) return;
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('icPlus').innerHTML = ICONS.plus;
  document.getElementById('searchIcon').innerHTML = ICONS.search;
  document.getElementById('quickCaptureFab').innerHTML = ICONS.plus;
  window.onQuickCaptureDone = render;

  let state = { filter:'all', view: RAF.settings.view || 'grid', search:'', sort:'recent', tag:null };

  const TOPIC_ICONS = ['📁','🏔️','💼','🏠','🎬','✈️','📚','💡','🎯','🛒','🍽️','🎨','🧠','⚡','🌱','🎮','📸','🚗','💻','🏋️'];
  const TOPIC_COLORS = ['#4F46E5','#0EA5E9','#F59E0B','#EC4899','#16A34A','#DC2626','#7C3AED','#0891B2'];

  function render(){
    renderTagFilters();
    let topics = RAF.all('topics');

    if(state.filter === 'pinned') topics = topics.filter(t=>t.pinned);
    if(state.filter === 'favorite') topics = topics.filter(t=>t.favorite);
    if(state.filter === 'recent') topics = topics.slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,8);
    if(state.tag) topics = topics.filter(t => (t.tags||[]).includes(state.tag));
    if(state.search) topics = topics.filter(t => t.name.toLowerCase().includes(state.search) || (t.tags||[]).some(tg=>tg.toLowerCase().includes(state.search)));

    if(state.sort === 'name') topics = topics.slice().sort((a,b)=>a.name.localeCompare(b.name));
    else if(state.sort === 'created') topics = topics.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    else topics = topics.slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));

    document.getElementById('topicCountSub').textContent = `${RAF.all('topics').length} total workspaces`;

    const container = document.getElementById('topicsContainer');
    container.className = state.view === 'grid' ? 'grid grid-3 stagger' : 'stagger';

    if(!topics.length){
      container.className = '';
      container.innerHTML = `<div class="empty-state"><div class="icon">${ICONS.topics}</div><h4>No topics found</h4><p>Try a different filter, or create your first topic — it becomes a workspace for everything related to it.</p></div>`;
      return;
    }

    container.innerHTML = topics.map(t => state.view==='grid' ? gridCard(t) : listRow(t)).join('');
    bindCards();
  }

  function gridCard(t){
    const stats = RAF.topicStats(t.id);
    return `<div class="card topic-card" data-id="${t.id}">
      <span class="icon-btn pin-btn ${t.pinned?'pinned':''}" data-pin="${t.id}">${ICONS.pin}</span>
      <div class="icon-box" style="background:${t.color}22;">${t.icon}</div>
      <h4>${escapeHtml(t.name)}</h4>
      <div class="desc">${escapeHtml(t.description||'No description yet.').slice(0,90)}</div>
      <div class="tags-row" style="display:flex;gap:5px;flex-wrap:wrap;">${(t.tags||[]).slice(0,3).map(tg=>`<span class="tag-pill">${escapeHtml(tg)}</span>`).join('')}</div>
      <div class="meta">
        <span class="meta-item">${ICONS.task}${stats.taskDone}/${stats.taskCount}</span>
        <span class="meta-item">${ICONS.note}${stats.noteCount}</span>
        <span class="meta-item">${ICONS.media}${stats.mediaCount}</span>
        ${t.favorite?`<span class="meta-item" style="color:var(--warning);">${ICONS.star}</span>`:''}
      </div>
    </div>`;
  }

  function listRow(t){
    const stats = RAF.topicStats(t.id);
    return `<div class="card" style="padding:14px 18px; display:flex; align-items:center; gap:14px; margin-bottom:8px; cursor:pointer;" data-id="${t.id}">
      <div class="icon-box" style="width:40px;height:40px;font-size:18px;background:${t.color}22;">${t.icon}</div>
      <div style="flex:1; min-width:0;">
        <div style="font-weight:700; font-size:13.5px;">${escapeHtml(t.name)} ${t.pinned?'📌':''} ${t.favorite?'⭐':''}</div>
        <div style="font-size:12px; color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.description||'')}</div>
      </div>
      <span class="meta-item" style="color:var(--text-faint);font-size:12px;">${ICONS.task} ${stats.taskDone}/${stats.taskCount}</span>
      <span class="meta-item" style="color:var(--text-faint);font-size:12px;">${ICONS.note} ${stats.noteCount}</span>
      <span class="icon-btn pin-btn ${t.pinned?'pinned':''}" data-pin="${t.id}">${ICONS.pin}</span>
    </div>`;
  }

  function bindCards(){
    document.querySelectorAll('#topicsContainer [data-id]').forEach(card => {
      card.addEventListener('click', (e) => {
        if(e.target.closest('[data-pin]')) return;
        window.location.href = `topic.html?id=${card.dataset.id}`;
      });
    });
    document.querySelectorAll('[data-pin]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const t = RAF.find('topics', btn.dataset.pin);
        RAF.update('topics', t.id, { pinned: !t.pinned });
        render();
      });
    });
  }

  function renderTagFilters(){
    const tagSet = new Set();
    RAF.all('topics').forEach(t => (t.tags||[]).forEach(tg => tagSet.add(tg)));
    const el = document.getElementById('tagFilterRow');
    if(!tagSet.size){ el.innerHTML=''; return; }
    el.innerHTML = `<span class="tag-pill" data-tag="" style="${!state.tag?'background:var(--primary-100);color:var(--primary);':''}">${ICONS.tag} All tags</span>` +
      Array.from(tagSet).map(tg => `<span class="tag-pill" data-tag="${escapeHtml(tg)}" style="${state.tag===tg?'background:var(--primary-100);color:var(--primary);':''}">${escapeHtml(tg)}</span>`).join('');
    el.querySelectorAll('[data-tag]').forEach(p => p.addEventListener('click', () => { state.tag = p.dataset.tag || null; render(); }));
  }

  document.getElementById('topicSearch').addEventListener('input', (e) => { state.search = e.target.value.toLowerCase(); render(); });
  document.getElementById('sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    state.filter = b.dataset.filter;
    render();
  }));
  document.querySelectorAll('.view-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.view-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    state.view = b.dataset.view;
    RAF.saveSettings({ view: state.view });
    render();
  }));

  document.getElementById('newTopicBtn').addEventListener('click', openNewTopicModal);

  function openNewTopicModal(){
    const html = `
      <div class="modal-header"><h3>${ICONS.topics} New Topic</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic name</label><input type="text" id="ntName" placeholder="e.g. Kolli Hills — Worst Rated Places"></div>
        <div class="field"><label>Description</label><textarea id="ntDesc" rows="2" placeholder="What is this workspace about?"></textarea></div>
        <div class="field"><label>Icon</label>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${TOPIC_ICONS.map((ic,i)=>`<span class="icon-btn icon-pick ${i===0?'picked':''}" data-icon="${ic}" style="font-size:18px;width:36px;height:36px;border:1px solid var(--border);${i===0?'background:var(--primary-100);':''}">${ic}</span>`).join('')}
          </div>
        </div>
        <div class="field"><label>Color</label>
          <div style="display:flex; gap:8px;">
            ${TOPIC_COLORS.map((c,i)=>`<span class="color-pick ${i===0?'picked':''}" data-color="${c}" style="width:28px;height:28px;border-radius:50%;background:${c};cursor:pointer;${i===0?'outline:2px solid '+c+';outline-offset:2px;':''}"></span>`).join('')}
          </div>
        </div>
        <div class="field"><label>Tags (comma separated)</label><input type="text" id="ntTags" placeholder="Travel, YouTube, Budget"></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="ntSave">Create Topic</button></div>`;
    const backdrop = openModal(html);
    let icon = TOPIC_ICONS[0], color = TOPIC_COLORS[0];
    backdrop.querySelector('#mClose').addEventListener('click', closeModal);
    backdrop.querySelector('#mCancel').addEventListener('click', closeModal);
    backdrop.querySelectorAll('.icon-pick').forEach(p => p.addEventListener('click', () => {
      backdrop.querySelectorAll('.icon-pick').forEach(x=>{x.classList.remove('picked'); x.style.background='';});
      p.classList.add('picked'); p.style.background='var(--primary-100)';
      icon = p.dataset.icon;
    }));
    backdrop.querySelectorAll('.color-pick').forEach(p => p.addEventListener('click', () => {
      backdrop.querySelectorAll('.color-pick').forEach(x=>x.style.outline='none');
      p.style.outline = `2px solid ${p.dataset.color}`; p.style.outlineOffset='2px';
      color = p.dataset.color;
    }));
    backdrop.querySelector('#ntSave').addEventListener('click', () => {
      const name = backdrop.querySelector('#ntName').value.trim();
      if(!name){ toast('Give your topic a name'); return; }
      const tags = backdrop.querySelector('#ntTags').value.split(',').map(s=>s.trim()).filter(Boolean);
      const t = RAF.createTopic({ name, description: backdrop.querySelector('#ntDesc').value.trim(), icon, color, tags });
      closeModal();
      toast(`"${name}" created`);
      window.location.href = `topic.html?id=${t.id}`;
    });
  }

  RAF.onChange(render); // live-refresh this page when another device/tab changes data
  render();
})();
