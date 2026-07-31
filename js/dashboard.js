/* RAF SPACE — dashboard.js */
(async function(){
  const ok = await initShell('dashboard'); if(!ok) return;

  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('icTopics').innerHTML = ICONS.plus + ' New Topic';
  document.getElementById('quickCaptureFab').innerHTML = ICONS.plus;
  document.getElementById('searchIcon').innerHTML = ICONS.search;
  document.getElementById('dateSub').textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long' });

  window.onQuickCaptureDone = renderAll;

  function renderAll(){
    renderProfileWidget();
    renderQuickCaptureRow();
    renderStats();
    renderUpcomingTasks();
    renderUpcomingReminders();
    renderPinnedTopics();
    renderRecentMedia();
    renderMiniCalendar();
    renderRecentNotes();
    renderStorage();
    renderActivity();
  }

  function renderProfileWidget(){
    const profile = RAF.getProfile() || {};
    document.getElementById('profileWidget').innerHTML = `
      <div style="display:flex; align-items:center; gap:12px;">
        ${renderAvatarHTML(46)}
        <div style="flex:1; min-width:0;">
          <div style="font-size:14px; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(profile.fullName||'')}</div>
          <div style="font-size:12px; color:var(--text-faint);">@${escapeHtml(profile.username||'')}</div>
        </div>
        <a href="settings.html" class="icon-btn">${ICONS.settings}</a>
      </div>
      ${profile.bio ? `<div style="font-size:12.5px; color:var(--text-secondary); margin-top:10px; line-height:1.5;">${escapeHtml(profile.bio)}</div>` : ''}`;
  }

  function renderUpcomingReminders(){
    const reminders = RAF.all('reminders')
      .filter(r => !r.notified)
      .sort((a,b) => `${a.date||'9999'}T${a.time||'99:99'}`.localeCompare(`${b.date||'9999'}T${b.time||'99:99'}`))
      .slice(0,5);
    const el = document.getElementById('upcomingReminders');
    if(!reminders.length){ el.innerHTML = emptyState('reminder','No reminders set','Use Quick Capture → Reminder to get notified.'); return; }
    el.innerHTML = reminders.map(r => {
      const topic = RAF.find('topics', r.topicId);
      return `<div class="task-row">
        <span class="priority-dot priority-${r.priority||'medium'}"></span>
        <span class="title">${escapeHtml(r.title)}</span>
        <span class="badge badge-neutral">${r.date?formatDate(r.date):'No date'}${r.time?' · '+r.time:''}</span>
        ${topic?`<a class="topic-chip" href="topic.html?id=${topic.id}">${topic.icon} ${escapeHtml(topic.name)}</a>`:''}
      </div>`;
    }).join('');
  }

  function renderQuickCaptureRow(){
    const row = document.getElementById('quickCaptureRow');
    row.innerHTML = QUICK_CAPTURE_ITEMS.map(qc => `
      <div class="qc-btn" data-qc="${qc.id}"><div class="ic">${ICONS[qc.icon]}</div><span>${qc.label}</span></div>
    `).join('');
    bindQuickCaptureGrid(row, renderAll);
  }

  function statCard(label, value, icon, color, bg){
    return `<div class="card stat-card">
      <div class="top">
        <div class="stat-icon" style="background:${bg};color:${color};">${ICONS[icon]}</div>
      </div>
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
    </div>`;
  }

  function renderStats(){
    const topics = RAF.all('topics');
    const tasks = RAF.all('tasks');
    const notes = RAF.all('notes');
    const media = RAF.all('media');
    const todayTasks = tasks.filter(t => t.dueDate === RAF.daysFromNow(0) && t.status !== 'done').length;

    document.getElementById('statCards').innerHTML = [
      statCard('Total Topics', topics.length, 'topics', 'var(--primary)', 'var(--primary-100)'),
      statCard('Tasks Due Today', todayTasks, 'task', 'var(--warning)', 'var(--warning-bg)'),
      statCard('Total Notes', notes.length, 'note', 'var(--info)', 'var(--info-bg)'),
      statCard('Media Files', media.length, 'media', 'var(--success)', 'var(--success-bg)'),
    ].join('');
  }

  function renderUpcomingTasks(){
    const tasks = RAF.all('tasks')
      .filter(t => t.status !== 'done')
      .sort((a,b) => (a.dueDate||'9999').localeCompare(b.dueDate||'9999'))
      .slice(0,6);
    const el = document.getElementById('upcomingTasks');
    if(!tasks.length){ el.innerHTML = emptyState('task','No upcoming tasks','Create a task from any topic or quick capture.'); return; }
    el.innerHTML = tasks.map(t => {
      const topic = RAF.find('topics', t.topicId);
      const overdue = isOverdue(t.dueDate, t.status);
      return `<div class="task-row">
        <span class="task-item chk ${t.status==='done'?'done':''}" data-task="${t.id}" style="width:19px;height:19px;border:2px solid var(--border);border-radius:6px;flex-shrink:0;cursor:pointer;"></span>
        <span class="title">${escapeHtml(t.title)}</span>
        <span class="badge ${overdue?'badge-danger':'badge-neutral'}">${t.dueDate?formatDate(t.dueDate):'No date'}</span>
        ${topic?`<a class="topic-chip" href="topic.html?id=${topic.id}">${topic.icon} ${escapeHtml(topic.name)}</a>`:''}
      </div>`;
    }).join('');
    el.querySelectorAll('[data-task]').forEach(chk => chk.addEventListener('click', () => {
      const t = RAF.find('tasks', chk.dataset.task);
      RAF.update('tasks', t.id, { status: t.status==='done'?'todo':'done', completedAt: t.status==='done'?null:RAF.nowISO() });
      RAF.logEvent(t.topicId, 'task', `Task "${t.title}" marked ${t.status==='done'?'to do':'done'}`);
      renderAll();
    }));
  }

  function renderPinnedTopics(){
    const topics = RAF.all('topics').filter(t => t.pinned || t.favorite).slice(0,6);
    const el = document.getElementById('pinnedTopics');
    if(!topics.length){ el.innerHTML = emptyState('topics','No pinned topics','Pin a topic to see it here for quick access.'); return; }
    el.innerHTML = topics.map(topicCardHtml).join('');
    el.querySelectorAll('.topic-card').forEach(c => c.addEventListener('click', (e) => {
      if(e.target.closest('.pin-btn')) return;
      window.location.href = `topic.html?id=${c.dataset.id}`;
    }));
  }

  function topicCardHtml(t){
    const stats = RAF.topicStats(t.id);
    return `<div class="card topic-card" data-id="${t.id}">
      <div class="icon-box">${t.icon}</div>
      <h4>${escapeHtml(t.name)}</h4>
      <div class="desc">${escapeHtml(t.description||'').slice(0,70)}</div>
      <div class="meta">
        <span class="meta-item">${ICONS.task}${stats.taskDone}/${stats.taskCount}</span>
        <span class="meta-item">${ICONS.note}${stats.noteCount}</span>
      </div>
    </div>`;
  }

  function renderRecentMedia(){
    const media = RAF.all('media').slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,4);
    const el = document.getElementById('recentMedia');
    if(!media.length){ el.innerHTML = `<div style="grid-column:1/-1;">${emptyState('media','No media yet','Upload images, screenshots or videos from any topic.')}</div>`; return; }
    el.innerHTML = media.map(m => m.dataUrl && m.type !== 'video'
      ? `<img src="${m.dataUrl}" alt="${escapeHtml(m.name)}">`
      : `<div class="ph" style="display:flex;align-items:center;justify-content:center;font-size:22px;">${m.type==='video'?'🎬':'📄'}</div>`).join('');
  }

  function renderMiniCalendar(){
    const el = document.getElementById('miniCalendar');
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    const first = new Date(year, month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(year, month+1, 0).getDate();
    const tasks = RAF.all('tasks');
    const todayNum = now.getDate();
    let html = ['S','M','T','W','T','F','S'].map(d => `<div class="dow">${d}</div>`).join('');
    for(let i=0;i<startDow;i++) html += `<div class="day other">${new Date(year,month,0-startDow+i+1).getDate()}</div>`;
    for(let d=1; d<=daysInMonth; d++){
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const hasTask = tasks.some(t => t.dueDate === dateStr);
      html += `<div class="day ${d===todayNum?'today':''} ${hasTask?'has-task':''}">${d}</div>`;
    }
    el.innerHTML = html;
  }

  function renderRecentNotes(){
    const notes = RAF.all('notes').slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,5);
    const el = document.getElementById('recentNotes');
    if(!notes.length){ el.innerHTML = emptyState('note','No notes yet','Start writing in any topic.'); return; }
    el.innerHTML = notes.map(n => `<div class="note-row" data-topic="${n.topicId}">
      <div class="title">${n.pinned?'📌 ':''}${escapeHtml(n.title)}</div>
      <div class="preview">${escapeHtml(stripHtml(n.body)).slice(0,60)}</div>
      <div class="time">${timeAgo(n.updatedAt)}</div>
    </div>`).join('');
    el.querySelectorAll('.note-row').forEach(r => r.addEventListener('click', () => window.location.href = `topic.html?id=${r.dataset.topic}&tab=notes`));
  }

  function renderStorage(){
    const bytes = RAF.storageBytes();
    const kb = (bytes/1024).toFixed(1);
    const media = RAF.all('media').length, notes = RAF.all('notes').length, other = RAF.all('tasks').length + RAF.all('locations').length + RAF.all('links').length;
    document.getElementById('storageBar').innerHTML = `
      <div style="font-size:12px;color:var(--text-secondary);">Synced to your account · roughly ${kb} KB</div>
      <div class="storage-legend">
        <span class="item"><span class="sw" style="background:var(--primary);"></span>Media: ${media}</span>
        <span class="item"><span class="sw" style="background:var(--info);"></span>Notes: ${notes}</span>
        <span class="item"><span class="sw" style="background:var(--warning);"></span>Other: ${other}</span>
      </div>`;
  }

  function renderActivity(){
    const events = RAF.all('timeline').slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,8);
    const el = document.getElementById('activityFeed');
    if(!events.length){ el.innerHTML = emptyState('timeline','No activity yet','Everything you do gets logged here automatically.'); return; }
    el.innerHTML = events.map(e => `<div class="activity-item">
      <div class="dot-line"><div class="dot"></div><div class="line"></div></div>
      <div class="body"><div class="txt">${escapeHtml(e.text)}</div><div class="time">${timeAgo(e.createdAt)}</div></div>
    </div>`).join('');
  }

  function emptyState(icon, title, desc){
    return `<div class="empty-state"><div class="icon">${ICONS[icon]}</div><h4>${title}</h4><p>${desc}</p></div>`;
  }

  RAF.onChange(renderAll); // live-refresh this page when another device/tab changes data
  renderAll();
})();
