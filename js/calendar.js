/* RAF SPACE — calendar.js */
(async function(){
  const ok = await initShell('calendar'); if(!ok) return;
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('icPlus').innerHTML = ICONS.plus;
  document.getElementById('searchIcon').innerHTML = ICONS.search;
  document.getElementById('quickCaptureFab').innerHTML = ICONS.plus;
  document.getElementById('addTaskBtn').addEventListener('click', () => openQuickCaptureForm('task', render));
  window.onQuickCaptureDone = render;

  let cursor = new Date();
  let view = 'month';

  document.getElementById('prevMonth').addEventListener('click', () => { cursor.setMonth(cursor.getMonth()-1); render(); });
  document.getElementById('nextMonth').addEventListener('click', () => { cursor.setMonth(cursor.getMonth()+1); render(); });
  document.getElementById('todayBtn').addEventListener('click', () => { cursor = new Date(); render(); });
  document.querySelectorAll('.v-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.v-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active'); view = b.dataset.v; render();
  }));

  function tasksByDate(){
    const map = {};
    RAF.all('tasks').forEach(t => { if(t.dueDate){ (map[t.dueDate] = map[t.dueDate]||[]).push(t); } });
    return map;
  }

  function render(){
    document.getElementById('monthLabel').textContent = cursor.toLocaleDateString('en-IN', { month:'long', year:'numeric' });
    const body = document.getElementById('calendarBody');
    view === 'month' ? renderMonth(body) : renderAgendaView(body);
  }

  function renderMonth(el){
    const year = cursor.getFullYear(), month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(year, month+1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const tMap = tasksByDate();
    const today = new Date();
    let html = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="dow-head">${d}</div>`).join('');

    for(let i=startDow-1;i>=0;i--){
      html += `<div class="cell other"><div class="num">${daysInPrevMonth-i}</div></div>`;
    }
    for(let d=1; d<=daysInMonth; d++){
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const isToday = today.getFullYear()===year && today.getMonth()===month && today.getDate()===d;
      const dayTasks = (tMap[dateStr]||[]);
      html += `<div class="cell ${isToday?'today':''}" data-date="${dateStr}">
        <div class="num">${d}</div>
        ${dayTasks.slice(0,3).map(t=>`<div class="ev" title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</div>`).join('')}
        ${dayTasks.length>3?`<div style="font-size:10px;color:var(--text-faint);">+${dayTasks.length-3} more</div>`:''}
      </div>`;
    }
    const totalCells = startDow + daysInMonth;
    const remain = (7 - (totalCells % 7)) % 7;
    for(let d=1; d<=remain; d++) html += `<div class="cell other"><div class="num">${d}</div></div>`;

    el.innerHTML = `<div class="calendar-month">${html}</div>`;
    el.querySelectorAll('.cell[data-date]').forEach(cell => cell.addEventListener('click', () => openQuickCaptureForm('task', render, undefined)));
  }

  function renderAgendaView(el){
    const tasks = RAF.all('tasks').filter(t=>t.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
    if(!tasks.length){ el.innerHTML = `<div class="card panel"><div class="empty-state"><div class="icon">${ICONS.calendar}</div><h4>Nothing scheduled</h4><p>Tasks with due dates will appear here.</p></div></div>`; return; }
    const groups = {};
    tasks.forEach(t => (groups[t.dueDate]=groups[t.dueDate]||[]).push(t));
    el.innerHTML = `<div class="card panel">${Object.keys(groups).map(date => {
      const d = new Date(date+'T00:00:00');
      return `<div class="agenda-day">
        <div class="date-col"><div class="dow">${d.toLocaleDateString('en-IN',{weekday:'short'})}</div><div class="num">${d.getDate()}</div></div>
        <div class="tasks">${groups[date].map(t => {
          const topic = RAF.find('topics', t.topicId);
          return `<div class="task-row"><span class="priority-dot priority-${t.priority}"></span><span class="title ${t.status==='done'?'done':''}">${escapeHtml(t.title)}</span>${topic?`<a class="topic-chip" href="topic.html?id=${topic.id}">${topic.icon} ${escapeHtml(topic.name)}</a>`:''}</div>`;
        }).join('')}</div>
      </div>`;
    }).join('')}</div>`;
  }

  RAF.onChange(render); // live-refresh this page when another device/tab changes data
  render();
})();
