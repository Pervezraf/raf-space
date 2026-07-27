/* RAF SPACE — search.js */
(function(){
  initShell('search');
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('searchIconBig').innerHTML = ICONS.search;

  const input = document.getElementById('spotlightInput');
  const results = document.getElementById('searchResults');
  const q = new URLSearchParams(window.location.search).get('q');
  if(q) input.value = q;

  input.addEventListener('input', () => render(input.value));
  render(input.value);

  function render(query){
    if(!query || !query.trim()){
      renderBrowse();
      return;
    }
    const r = RAF.globalSearch(query);
    const groups = [
      { key:'topics', label:'Topics', icon:'topics', row: t => ({title:t.name, sub:(t.tags||[]).join(', '), href:`topic.html?id=${t.id}`}) },
      { key:'notes', label:'Notes', icon:'note', row: n => ({title:n.title, sub:n.topicName, href:`topic.html?id=${n.topicId}&tab=notes`}) },
      { key:'tasks', label:'Tasks', icon:'task', row: t => ({title:t.title, sub:t.topicName, href:`topic.html?id=${t.topicId}&tab=planner`}) },
      { key:'locations', label:'Locations', icon:'location', row: l => ({title:l.name, sub:l.topicName, href:`topic.html?id=${l.topicId}&tab=locations`}) },
      { key:'links', label:'Links', icon:'link', row: l => ({title:l.title, sub:l.topicName, href:`topic.html?id=${l.topicId}&tab=links`}) },
      { key:'media', label:'Media', icon:'media', row: m => ({title:m.name, sub:m.topicName, href:`topic.html?id=${m.topicId}&tab=media`}) },
      { key:'budget', label:'Budget', icon:'budget', row: b => ({title:b.category, sub:b.topicName, href:`topic.html?id=${b.topicId}&tab=budget`}) },
      { key:'contacts', label:'Contacts', icon:'contacts', row: c => ({title:c.name, sub:c.phone||c.email||'', href:`topic.html?id=${(c.topicIds||[])[0]||''}&tab=contacts`}) },
    ];
    const totalCount = groups.reduce((s,g)=>s+(r[g.key]||[]).length,0);
    if(!totalCount){
      results.innerHTML = `<div class="empty-state"><div class="icon">${ICONS.search}</div><h4>No results for "${escapeHtml(query)}"</h4><p>Try a different keyword, or check your spelling.</p></div>`;
      return;
    }
    results.innerHTML = groups.filter(g => (r[g.key]||[]).length).map(g => `
      <div class="result-group">
        <h4>${ICONS[g.icon]} ${g.label} (${r[g.key].length})</h4>
        ${r[g.key].slice(0,8).map(item => {
          const row = g.row(item);
          return `<div class="result-row" data-href="${row.href}">
            <div class="ic">${ICONS[g.icon]}</div>
            <div class="txt"><div class="title">${escapeHtml(row.title)}</div>${row.sub?`<div class="sub">${escapeHtml(row.sub)}</div>`:''}</div>
            ${ICONS.chevronRight}
          </div>`;
        }).join('')}
      </div>
    `).join('');
    results.querySelectorAll('[data-href]').forEach(r => r.addEventListener('click', () => { if(r.dataset.href) window.location.href = r.dataset.href; }));
  }

  function renderBrowse(){
    const topics = RAF.all('topics').slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,6);
    const recentNotes = RAF.all('notes').slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,5);
    results.innerHTML = `
      <div class="result-group"><h4>${ICONS.topics} Jump to a topic</h4>
        ${topics.map(t=>`<div class="result-row" data-href="topic.html?id=${t.id}"><div class="ic">${t.icon}</div><div class="txt"><div class="title">${escapeHtml(t.name)}</div></div>${ICONS.chevronRight}</div>`).join('') || `<p style="font-size:13px;color:var(--text-secondary);">No topics yet.</p>`}
      </div>
      <div class="result-group"><h4>${ICONS.note} Recent notes</h4>
        ${recentNotes.map(n=>`<div class="result-row" data-href="topic.html?id=${n.topicId}&tab=notes"><div class="ic">${ICONS.note}</div><div class="txt"><div class="title">${escapeHtml(n.title)}</div></div>${ICONS.chevronRight}</div>`).join('') || `<p style="font-size:13px;color:var(--text-secondary);">No notes yet.</p>`}
      </div>`;
    results.querySelectorAll('[data-href]').forEach(r => r.addEventListener('click', () => window.location.href = r.dataset.href));
  }
})();
