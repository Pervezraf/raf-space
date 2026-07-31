/* RAF SPACE — media.js */
(async function(){
  const ok = await initShell('media'); if(!ok) return;
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('searchIcon').innerHTML = ICONS.search;
  document.getElementById('quickCaptureFab').innerHTML = ICONS.plus;
  document.getElementById('lbClose').innerHTML = ICONS.close;
  window.onQuickCaptureDone = render;

  let state = { type:'', search:'' };

  document.querySelectorAll('.media-filter-chip').forEach(c => c.addEventListener('click', () => {
    document.querySelectorAll('.media-filter-chip').forEach(x=>x.classList.remove('active'));
    c.classList.add('active'); state.type = c.dataset.type; render();
  }));
  document.getElementById('mediaSearch').addEventListener('input', (e) => { state.search = e.target.value.toLowerCase(); render(); });

  function render(){
    const all = RAF.all('media');
    document.getElementById('cAll').textContent = all.length;
    document.getElementById('cImage').textContent = all.filter(m=>m.type==='image').length;
    document.getElementById('cScreenshot').textContent = all.filter(m=>m.type==='screenshot').length;
    document.getElementById('cVideo').textContent = all.filter(m=>m.type==='video').length;
    document.getElementById('cDocument').textContent = all.filter(m=>m.type==='document').length;
    document.getElementById('mediaSub').textContent = `${all.length} files across all topics`;

    let items = all.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    if(state.type) items = items.filter(m=>m.type===state.type);
    if(state.search) items = items.filter(m=>(m.name||'').toLowerCase().includes(state.search) || (m.caption||'').toLowerCase().includes(state.search));

    const grid = document.getElementById('mediaGrid');
    if(!items.length){
      grid.innerHTML = `<div style="grid-column:1/-1;"><div class="empty-state"><div class="icon">${ICONS.media}</div><h4>No media found</h4><p>Upload images, screenshots, videos or documents from any topic.</p></div></div>`;
      return;
    }
    grid.innerHTML = items.map(m => {
      const topic = RAF.find('topics', m.topicId);
      const thumb = m.dataUrl && m.type!=='video' && m.type!=='document' ? `<img src="${m.dataUrl}">`
        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:30px;background:var(--border-soft);">${m.type==='video'?'🎬':'📄'}</div>`;
      return `<div class="media-item" data-id="${m.id}">
        ${thumb}<span class="type-badge">${m.type}</span>
        <div class="overlay"><span>${topic?topic.icon+' '+escapeHtml(topic.name):''}</span></div>
      </div>`;
    }).join('');
    grid.querySelectorAll('.media-item').forEach(it => it.addEventListener('click', () => openLightbox(it.dataset.id)));
  }

  function openLightbox(id){
    const m = RAF.find('media', id);
    const lb = document.getElementById('lightbox');
    const inner = document.getElementById('lbInner');
    if(m.type === 'video'){
      inner.innerHTML = m.dataUrl ? `<video src="${m.dataUrl}" controls autoplay></video>` : `<div class="card panel" style="max-width:500px;">Linked video: <a href="${m.url}" target="_blank" style="color:var(--primary);">${escapeHtml(m.url)}</a></div>`;
    } else if(m.type === 'document'){
      inner.innerHTML = `<div class="card panel" style="max-width:400px;text-align:center;"><div style="font-size:40px;margin-bottom:10px;">📄</div><div style="font-weight:700;margin-bottom:10px;">${escapeHtml(m.name)}</div><a href="${m.dataUrl}" download="${escapeHtml(m.name)}" class="btn btn-primary btn-sm">${ICONS.download} Download</a></div>`;
    } else if(m.dataUrl){
      inner.innerHTML = `<img src="${m.dataUrl}">`;
    }
    lb.classList.add('open');
  }
  document.getElementById('lbClose').addEventListener('click', () => { document.getElementById('lightbox').classList.remove('open'); document.getElementById('lbInner').innerHTML=''; });
  document.getElementById('lightbox').addEventListener('click', (e) => { if(e.target.id==='lightbox'){ e.currentTarget.classList.remove('open'); document.getElementById('lbInner').innerHTML=''; } });

  RAF.onChange(render); // live-refresh this page when another device/tab changes data
  render();
})();
