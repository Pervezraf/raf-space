/* ============================================================
   RAF SPACE — search.js
   Instant, filterable, Spotlight-style search across everything,
   plus a persisted "recent searches" list.
   ============================================================ */
(async function(){
  const ok = await initShell('search'); if(!ok) return;
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('searchIconBig').innerHTML = ICONS.search;
  document.getElementById('spotlightClear').innerHTML = ICONS.close;

  const input = document.getElementById('spotlightInput');
  const clearBtn = document.getElementById('spotlightClear');
  const results = document.getElementById('searchResults');

  // The 8 filterable categories requested — each maps to a globalSearch() result key.
  const FILTERS = [
    { key:'topics', label:'Topics', icon:'topics' },
    { key:'notes', label:'Notes', icon:'note' },
    { key:'tasks', label:'Planner', icon:'task' },
    { key:'media', label:'Media', icon:'media' },
    { key:'videos', label:'Videos', icon:'video' },
    { key:'links', label:'Links', icon:'link' },
    { key:'locations', label:'Locations', icon:'location' },
    { key:'documents', label:'Documents', icon:'doc' },
  ];
  // active filter set — starts with everything on; an empty set is treated as "show all"
  let activeFilters = new Set(FILTERS.map(f=>f.key));
  let searchDebounce = null;

  /* ---- Render the filter chip row once ---- */
  const chipRow = document.getElementById('filterChipRow');
  chipRow.innerHTML = FILTERS.map(f => `<span class="filter-chip active" data-filter="${f.key}">${ICONS[f.icon]} ${f.label}</span>`).join('');
  chipRow.querySelectorAll('.filter-chip').forEach(chip => chip.addEventListener('click', () => {
    const key = chip.dataset.filter;
    if(activeFilters.has(key)) activeFilters.delete(key); else activeFilters.add(key);
    chip.classList.toggle('active');
    render(input.value);
  }));

  /* ---- Instant search: re-render on every keystroke, debounced slightly ---- */
  input.addEventListener('input', () => {
    clearBtn.style.display = input.value ? 'flex' : 'none';
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => render(input.value), 80);
  });
  // Enter commits the term to Recent Searches immediately
  input.addEventListener('keydown', (e) => { if(e.key === 'Enter' && input.value.trim()){ RAF.addSearchHistory(input.value.trim()); render(input.value); } });
  clearBtn.addEventListener('click', () => { input.value=''; clearBtn.style.display='none'; input.focus(); render(''); });

  const q = new URLSearchParams(window.location.search).get('q');
  if(q) input.value = q;
  clearBtn.style.display = input.value ? 'flex' : 'none';
  RAF.onChange(() => render(input.value)); // live-refresh results when another device/tab changes data
  render(input.value);

  /* ---- Render either live results or the Recent Searches / browse screen ---- */
  function render(query){
    if(!query || !query.trim()){
      renderRecentAndBrowse();
      return;
    }
    const r = RAF.globalSearch(query);
    const groups = [
      { key:'topics', label:'Topics', icon:'topics', row: t => ({title:t.name, sub:(t.tags||[]).join(', '), href:`topic.html?id=${t.id}`}) },
      { key:'notes', label:'Notes', icon:'note', row: n => ({title:n.title, sub:n.topicName, href:`topic.html?id=${n.topicId}&tab=notes`}) },
      { key:'tasks', label:'Planner', icon:'task', row: t => ({title:t.title, sub:t.topicName, href:`topic.html?id=${t.topicId}&tab=planner`}) },
      { key:'media', label:'Media', icon:'media', row: m => ({title:m.name, sub:m.topicName, href:`topic.html?id=${m.topicId}&tab=media`}) },
      { key:'videos', label:'Videos', icon:'video', row: v => ({title:v.name, sub:v.topicName, href:`topic.html?id=${v.topicId}&tab=media`}) },
      { key:'links', label:'Links', icon:'link', row: l => ({title:l.title, sub:l.topicName, href:`topic.html?id=${l.topicId}&tab=links`}) },
      { key:'locations', label:'Locations', icon:'location', row: l => ({title:l.name, sub:l.topicName, href:`topic.html?id=${l.topicId}&tab=locations`}) },
      { key:'documents', label:'Documents', icon:'doc', row: d => ({title:d.name, sub:d.topicName, href:`topic.html?id=${d.topicId}&tab=documents`}) },
      // shown when they match, regardless of the 8 filter chips above
      { key:'budget', label:'Budget', icon:'budget', row: b => ({title:b.category, sub:b.topicName, href:`topic.html?id=${b.topicId}&tab=budget`}), unfiltered:true },
      { key:'contacts', label:'Contacts', icon:'contacts', row: c => ({title:c.name, sub:c.phone||c.email||'', href:`topic.html?id=${(c.topicIds||[])[0]||''}&tab=contacts`}), unfiltered:true },
    ];

    const visibleGroups = groups.filter(g => (g.unfiltered || activeFilters.size===0 || activeFilters.has(g.key)) && (r[g.key]||[]).length);
    if(!visibleGroups.length){
      results.innerHTML = `<div class="empty-state"><div class="icon">${ICONS.search}</div><h4>No results for "${escapeHtml(query)}"</h4><p>Try a different keyword, or check your filters above.</p></div>`;
      return;
    }
    results.innerHTML = visibleGroups.map(g => `
      <div class="result-group">
        <h4>${ICONS[g.icon]} ${g.label} · ${r[g.key].length}</h4>
        <div class="result-grid">
          ${r[g.key].slice(0,12).map(item => {
            const row = g.row(item);
            return `<div class="result-row" data-href="${row.href}">
              <div class="ic">${ICONS[g.icon]}</div>
              <div class="txt"><div class="title">${escapeHtml(row.title)}</div>${row.sub?`<div class="sub">${escapeHtml(row.sub)}</div>`:''}</div>
              <span class="chev">${ICONS.chevronRight}</span>
            </div>`;
          }).join('')}
        </div>
      </div>
    `).join('');
    results.querySelectorAll('[data-href]').forEach(rEl => rEl.addEventListener('click', () => {
      RAF.addSearchHistory(query.trim());
      if(rEl.dataset.href) window.location.href = rEl.dataset.href;
    }));
  }

  /* ---- Empty-state screen: Recent Searches (+ Clear History) and quick browse ---- */
  function renderRecentAndBrowse(){
    const history = RAF.getSearchHistory();
    const topics = RAF.all('topics').slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,6);
    const recentNotes = RAF.all('notes').slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,4);

    let html = '';
    if(history.length){
      html += `<div class="result-group">
        <h4 style="display:flex; align-items:center; justify-content:space-between;">
          <span>${ICONS.clock} Recent Searches</span>
          <span id="clearHistoryBtn" style="cursor:pointer; color:var(--primary); text-transform:none; font-weight:600; letter-spacing:0;">Clear History</span>
        </h4>
        ${history.map(term => `<div class="recent-row" data-term="${escapeHtml(term)}">
          ${ICONS.clock}<span>${escapeHtml(term)}</span>
          <span class="icon-btn remove-recent" data-remove="${escapeHtml(term)}" style="width:22px;height:22px;">${ICONS.close}</span>
        </div>`).join('')}
      </div>`;
    }
    html += `
      <div class="result-group"><h4>${ICONS.topics} Jump to a topic</h4>
        <div class="result-grid">${topics.map(t=>`<div class="result-row" data-href="topic.html?id=${t.id}"><div class="ic">${t.icon}</div><div class="txt"><div class="title">${escapeHtml(t.name)}</div></div><span class="chev">${ICONS.chevronRight}</span></div>`).join('') || `<p style="font-size:12.5px;color:var(--text-secondary);">No topics yet.</p>`}</div>
      </div>
      <div class="result-group"><h4>${ICONS.note} Recent notes</h4>
        <div class="result-grid">${recentNotes.map(n=>`<div class="result-row" data-href="topic.html?id=${n.topicId}&tab=notes"><div class="ic">${ICONS.note}</div><div class="txt"><div class="title">${escapeHtml(n.title)}</div></div><span class="chev">${ICONS.chevronRight}</span></div>`).join('') || `<p style="font-size:12.5px;color:var(--text-secondary);">No notes yet.</p>`}</div>
      </div>`;
    results.innerHTML = html;

    results.querySelectorAll('[data-href]').forEach(rEl => rEl.addEventListener('click', () => window.location.href = rEl.dataset.href));
    results.querySelectorAll('.recent-row').forEach(row => row.addEventListener('click', (e) => {
      if(e.target.closest('[data-remove]')) return;
      input.value = row.dataset.term;
      clearBtn.style.display = 'flex';
      render(input.value);
    }));
    results.querySelectorAll('[data-remove]').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      RAF.removeSearchHistoryItem(btn.dataset.remove);
      renderRecentAndBrowse();
    }));
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    if(clearHistoryBtn) clearHistoryBtn.addEventListener('click', () => { RAF.clearSearchHistory(); renderRecentAndBrowse(); toast('Search history cleared'); });
  }
})();
