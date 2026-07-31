/* RAF SPACE — planner.js */
(async function(){
  const ok = await initShell('planner'); if(!ok) return;
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('icPlus').innerHTML = ICONS.plus;
  document.getElementById('searchIcon').innerHTML = ICONS.search;
  document.getElementById('quickCaptureFab').innerHTML = ICONS.plus;

  let state = { mode:'agenda', topic:'', priority:'' };
  window.onQuickCaptureDone = render;

  const topicSel = document.getElementById('filterTopic');
  topicSel.innerHTML += RAF.all('topics').map(t=>`<option value="${t.id}">${t.icon} ${escapeHtml(t.name)}</option>`).join('');
  topicSel.addEventListener('change', () => { state.topic = topicSel.value; render(); });
  document.getElementById('filterPriority').addEventListener('change', (e) => { state.priority = e.target.value; render(); });
  document.querySelectorAll('#viewModes .mode-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#viewModes .mode-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active'); state.mode = b.dataset.mode; render();
  }));
  document.getElementById('addTaskBtn').addEventListener('click', () => openQuickCaptureForm('task', render));

  function getTasks(){
    let tasks = RAF.all('tasks');
    if(state.topic) tasks = tasks.filter(t=>t.topicId===state.topic);
    if(state.priority) tasks = tasks.filter(t=>t.priority===state.priority);
    return tasks;
  }

  function topicOf(t){ return RAF.find('topics', t.topicId); }

  function render(){
    const tasks = getTasks();
    const total = tasks.length, done = tasks.filter(t=>t.status==='done').length;
    document.getElementById('plannerSub').textContent = `${done} of ${total} tasks complete across all topics`;
    const body = document.getElementById('plannerBody');
    if(state.mode === 'agenda') renderAgenda(body, tasks);
    else if(state.mode === 'kanban') renderKanban(body, tasks);
    else renderList(body, tasks);
  }

  function renderAgenda(el, tasks){
    const withDates = tasks.filter(t=>t.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
    const noDates = tasks.filter(t=>!t.dueDate);
    const groups = {};
    withDates.forEach(t => { (groups[t.dueDate] = groups[t.dueDate]||[]).push(t); });
    let html = '<div class="card panel">';
    const dates = Object.keys(groups);
    if(!dates.length && !noDates.length){
      html += emptyBlock();
    } else {
      dates.forEach(date => {
        const d = new Date(date+'T00:00:00');
        html += `<div class="agenda-day">
          <div class="date-col"><div class="dow">${d.toLocaleDateString('en-IN',{weekday:'short'})}</div><div class="num">${d.getDate()}</div><div style="font-size:10px;color:var(--text-faint);">${d.toLocaleDateString('en-IN',{month:'short'})}</div></div>
          <div class="tasks">${groups[date].map(t=>taskLine(t)).join('')}</div>
        </div>`;
      });
      if(noDates.length){
        html += `<div class="agenda-day"><div class="date-col"><div class="dow">No</div><div class="num">—</div><div style="font-size:10px;color:var(--text-faint);">date</div></div><div class="tasks">${noDates.map(t=>taskLine(t)).join('')}</div></div>`;
      }
    }
    html += '</div>';
    el.innerHTML = html;
    bindTaskLines(el);
  }

  function taskLine(t){
    const topic = topicOf(t);
    const overdue = isOverdue(t.dueDate, t.status);
    return `<div class="task-row" data-id="${t.id}">
      <span class="chk ${t.status==='done'?'done':''}" data-chk="${t.id}" style="width:19px;height:19px;border:2px solid var(--border);border-radius:6px;flex-shrink:0;cursor:pointer;display:flex;align-items:center;justify-content:center;${t.status==='done'?'background:var(--primary);border-color:var(--primary);color:#fff;':''}">${t.status==='done'?'✓':''}</span>
      <span class="priority-dot priority-${t.priority}"></span>
      <span class="title ${t.status==='done'?'done':''}">${escapeHtml(t.title)}</span>
      ${overdue?`<span class="badge badge-danger">Overdue</span>`:''}
      ${topic?`<a class="topic-chip" href="topic.html?id=${topic.id}">${topic.icon} ${escapeHtml(topic.name)}</a>`:''}
    </div>`;
  }

  function bindTaskLines(el){
    el.querySelectorAll('[data-chk]').forEach(chk => chk.addEventListener('click', () => {
      const t = RAF.find('tasks', chk.dataset.chk);
      const done = t.status!=='done';
      RAF.update('tasks', t.id, { status: done?'done':'todo', progress: done?100:t.progress, completedAt: done?RAF.nowISO():null });
      RAF.logEvent(t.topicId, 'task', `Task "${t.title}" marked ${done?'done':'to do'}`);
      render();
    }));
  }

  function renderKanban(el, tasks){
    const cols = [ {id:'todo', label:'To Do'}, {id:'inprogress', label:'In Progress'}, {id:'done', label:'Done'} ];
    el.innerHTML = `<div class="kanban">${cols.map(c => {
      const items = tasks.filter(t=>t.status===c.id);
      return `<div class="kanban-col"><h4>${c.label} <span class="count" style="margin-left:auto;">${items.length}</span></h4>
        ${items.map(t => {
          const topic = topicOf(t);
          return `<div class="kanban-card" data-id="${t.id}">
            <div class="title">${escapeHtml(t.title)}</div>
            <div class="meta"><span class="priority-dot priority-${t.priority}"></span>${topic?`<span style="font-size:11px;color:var(--text-faint);">${topic.icon} ${escapeHtml(topic.name)}</span>`:''}</div>
          </div>`;
        }).join('') || `<div style="font-size:12px;color:var(--text-faint);text-align:center;padding:20px 0;">No tasks</div>`}
      </div>`;
    }).join('')}</div>`;
    el.querySelectorAll('.kanban-card').forEach(card => card.addEventListener('click', () => {
      const t = RAF.find('tasks', card.dataset.id);
      const order = ['todo','inprogress','done'];
      const next = order[(order.indexOf(t.status)+1)%3];
      RAF.update('tasks', t.id, { status: next, progress: next==='done'?100:t.progress });
      RAF.logEvent(t.topicId, 'task', `Task "${t.title}" moved to ${next}`);
      render();
    }));
  }

  function renderList(el, tasks){
    const sorted = tasks.slice().sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999'));
    el.innerHTML = `<div class="card panel">${sorted.length?sorted.map(t=>{
      const topic = topicOf(t);
      return `<div class="task-item" data-id="${t.id}">
        <span class="chk ${t.status==='done'?'done':''}" data-chk="${t.id}">${t.status==='done'?'✓':''}</span>
        <div class="main">
          <div class="t-title ${t.status==='done'?'done':''}">${escapeHtml(t.title)}</div>
          <div class="t-meta">
            <span class="priority-dot priority-${t.priority}"></span>
            <span class="badge badge-neutral">${t.dueDate?formatDate(t.dueDate):'No date'}</span>
            ${topic?`<a class="topic-chip" href="topic.html?id=${topic.id}">${topic.icon} ${escapeHtml(topic.name)}</a>`:''}
          </div>
        </div>
      </div>`;
    }).join(''):emptyBlock()}</div>`;
    bindTaskLines(el);
  }

  function emptyBlock(){
    return `<div class="empty-state"><div class="icon">${ICONS.task}</div><h4>No tasks found</h4><p>Adjust your filters, or create a new task from any topic.</p></div>`;
  }

  RAF.onChange(render); // live-refresh this page when another device/tab changes data
  render();
})();
