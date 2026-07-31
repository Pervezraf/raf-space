/* RAF SPACE — topic.js */
(async function(){
  const ok = await initShell(null); if(!ok) return; // no single nav item highlighted while inside a topic
  const params = new URLSearchParams(window.location.search);
  const topicId = params.get('id');
  let topic = RAF.find('topics', topicId);
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;
  document.getElementById('searchIcon').innerHTML = ICONS.search;
  document.getElementById('quickCaptureFab').innerHTML = ICONS.plus;
  document.getElementById('lbClose').innerHTML = ICONS.close;

  if(!topic){
    document.getElementById('notFoundState').style.display='block';
    return;
  }

  document.getElementById('topicRoot').style.display='block';
  document.title = topic.name + ' — RAF SPACE';

  const TABS = [
    { id:'overview', label:'Overview', icon:'dashboard' },
    { id:'notes', label:'Notes', icon:'note' },
    { id:'planner', label:'Planner', icon:'task' },
    { id:'locations', label:'Locations', icon:'location' },
    { id:'media', label:'Media', icon:'media' },
    { id:'links', label:'Links', icon:'link' },
    { id:'voice', label:'Voice Notes', icon:'mic' },
    { id:'budget', label:'Budget', icon:'budget' },
    { id:'contacts', label:'Contacts', icon:'contacts' },
    { id:'timeline', label:'Timeline', icon:'timeline' },
    { id:'ai', label:'AI Notes', icon:'ai' },
    { id:'documents', label:'Documents', icon:'doc' },
  ];
  let activeTab = params.get('tab') || 'overview';

  window.onQuickCaptureDone = () => renderTab();

  function renderHero(){
    document.getElementById('heroIcon').textContent = topic.icon;
    document.getElementById('heroIcon').style.background = topic.color + '22';
    document.getElementById('heroName').textContent = topic.name;
    document.getElementById('heroDesc').textContent = topic.description || 'No description yet.';
    document.getElementById('heroTags').innerHTML = (topic.tags||[]).map(t=>`<span class="tag-pill">${escapeHtml(t)}</span>`).join('');
    document.getElementById('favBtn').innerHTML = ICONS.star;
    document.getElementById('favBtn').style.color = topic.favorite ? 'var(--warning)' : '';
    document.getElementById('pinBtnTop').innerHTML = ICONS.pin;
    document.getElementById('pinBtnTop').style.color = topic.pinned ? 'var(--primary)' : '';
  }

  document.getElementById('favBtn').addEventListener('click', () => {
    topic = RAF.update('topics', topic.id, { favorite: !topic.favorite });
    renderHero();
  });
  document.getElementById('pinBtnTop').addEventListener('click', () => {
    topic = RAF.update('topics', topic.id, { pinned: !topic.pinned });
    renderHero();
  });
  document.getElementById('deleteTopicBtn').addEventListener('click', () => {
    confirmDialog(`Delete "${topic.name}" and everything inside it? This cannot be undone.`, () => {
      ['notes','tasks','locations','media','links','budgetEntries','timeline','aiNotes','voiceNotes'].forEach(col => {
        RAF.byTopic(col, topic.id).forEach(item => RAF.remove(col, item.id));
      });
      RAF.remove('topics', topic.id);
      toast('Topic deleted');
      window.location.href = 'topics.html';
    });
  });
  document.getElementById('topicSettingsBtn').addEventListener('click', openEditTopicModal);

  function openEditTopicModal(){
    const html = `
      <div class="modal-header"><h3>Edit Topic</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Name</label><input type="text" id="etName" value="${escapeHtml(topic.name)}"></div>
        <div class="field"><label>Description</label><textarea id="etDesc" rows="3">${escapeHtml(topic.description||'')}</textarea></div>
        <div class="field"><label>Icon (emoji)</label><input type="text" id="etIcon" value="${topic.icon}" style="width:80px;"></div>
        <div class="field"><label>Tags (comma separated)</label><input type="text" id="etTags" value="${(topic.tags||[]).join(', ')}"></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="etSave">Save Changes</button></div>`;
    const b = openModal(html);
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#etSave').addEventListener('click', () => {
      const tags = b.querySelector('#etTags').value.split(',').map(s=>s.trim()).filter(Boolean);
      topic = RAF.update('topics', topic.id, { name:b.querySelector('#etName').value.trim()||topic.name, description:b.querySelector('#etDesc').value.trim(), icon:b.querySelector('#etIcon').value.trim()||topic.icon, tags });
      renderHero(); closeModal(); toast('Topic updated');
    });
  }

  function renderTabBar(){
    document.getElementById('tabBar').innerHTML = TABS.map(t => `
      <div class="tab ${activeTab===t.id?'active':''}" data-tab="${t.id}">${ICONS[t.icon]}<span>${t.label}</span></div>
    `).join('');
    document.querySelectorAll('.tab').forEach(el => el.addEventListener('click', () => {
      activeTab = el.dataset.tab;
      history.replaceState(null,'', `topic.html?id=${topic.id}&tab=${activeTab}`);
      renderTab();
    }));
  }

  function empty(icon, title, desc, actionLabel, onAction){
    return `<div class="empty-state">
      <div class="icon">${ICONS[icon]}</div><h4>${title}</h4><p>${desc}</p>
      ${actionLabel?`<button class="btn btn-primary btn-sm" style="margin-top:14px;" id="emptyAction">${ICONS.plus} ${actionLabel}</button>`:''}
    </div>`;
  }
  function bindEmptyAction(container, fn){
    const btn = container.querySelector('#emptyAction');
    if(btn) btn.addEventListener('click', fn);
  }

  function renderTab(){
    renderTabBar();
    const el = document.getElementById('tabContent');
    el.classList.remove('fade-in'); void el.offsetWidth; el.classList.add('fade-in');
    const renderers = { overview:renderOverview, notes:renderNotes, planner:renderPlanner, locations:renderLocations,
      media:renderMedia, links:renderLinks, voice:renderVoice, budget:renderBudget, contacts:renderContacts,
      timeline:renderTimeline, ai:renderAI, documents:renderDocuments };
    (renderers[activeTab]||renderOverview)(el);
  }

  /* ================= OVERVIEW ================= */
  function renderOverview(el){
    const stats = RAF.topicStats(topic.id);
    const recentNotes = RAF.byTopic('notes', topic.id).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,3);
    const upcoming = RAF.byTopic('tasks', topic.id).filter(t=>t.status!=='done').sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999')).slice(0,4);
    const recentTl = RAF.byTopic('timeline', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
    el.innerHTML = `
      <div class="grid grid-4" style="margin-bottom:var(--s-6);">
        <div class="card stat-card"><div class="stat-icon" style="background:var(--primary-100);color:var(--primary);">${ICONS.task}</div><div class="stat-value">${stats.taskDone}/${stats.taskCount}</div><div class="stat-label">Tasks complete</div><div class="progress"><div style="width:${stats.progress}%"></div></div></div>
        <div class="card stat-card"><div class="stat-icon" style="background:var(--info-bg);color:var(--info);">${ICONS.note}</div><div class="stat-value">${stats.noteCount}</div><div class="stat-label">Notes</div></div>
        <div class="card stat-card"><div class="stat-icon" style="background:var(--success-bg);color:var(--success);">${ICONS.media}</div><div class="stat-value">${stats.mediaCount}</div><div class="stat-label">Media files</div></div>
        <div class="card stat-card"><div class="stat-icon" style="background:var(--warning-bg);color:var(--warning);">${ICONS.location}</div><div class="stat-value">${RAF.byTopic('locations',topic.id).length}</div><div class="stat-label">Locations</div></div>
      </div>
      <div class="dash-grid">
        <div style="display:flex;flex-direction:column;gap:var(--s-5);">
          <div class="card panel"><div class="section-head"><h3>Pinned &amp; Recent Notes</h3><span class="link" data-goto="notes">Open Notes →</span></div>
            ${recentNotes.length ? recentNotes.map(n=>`<div class="note-row"><div class="title">${n.pinned?'📌 ':''}${escapeHtml(n.title)}</div><div class="preview">${escapeHtml(stripHtml(n.body)).slice(0,80)}</div></div>`).join('') : empty('note','No notes yet','Capture your first thought for this topic.')}
          </div>
          <div class="card panel"><div class="section-head"><h3>Upcoming Tasks</h3><span class="link" data-goto="planner">Open Planner →</span></div>
            ${upcoming.length ? upcoming.map(t=>`<div class="task-row"><span class="priority-dot priority-${t.priority}"></span><span class="title">${escapeHtml(t.title)}</span><span class="badge badge-neutral">${t.dueDate?formatDate(t.dueDate):'No date'}</span></div>`).join('') : empty('task','No tasks yet','Plan the next step for this topic.')}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:var(--s-5);">
          <div class="card panel"><div class="section-head"><h3>Recent Activity</h3><span class="link" data-goto="timeline">Full Timeline →</span></div>
            <div class="timeline-line">${recentTl.length ? recentTl.map(e=>`<div class="tl-event"><div class="txt">${escapeHtml(e.text)}</div><div class="time">${timeAgo(e.createdAt)}</div></div>`).join('') : empty('timeline','Nothing yet','Actions across this topic show up here.')}</div>
          </div>
        </div>
      </div>`;
    el.querySelectorAll('[data-goto]').forEach(s => s.addEventListener('click', () => { activeTab = s.dataset.goto; renderTab(); }));
  }

  /* ================= NOTES ================= */
  function renderNotes(el){
    const notes = RAF.byTopic('notes', topic.id).sort((a,b)=> (b.pinned-a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
    el.innerHTML = `
      <div class="section-head"><h3>Notes</h3><button class="btn btn-primary btn-sm" id="addNoteBtn">${ICONS.plus} New Note</button></div>
      <div class="grid grid-3 stagger" id="notesGrid">${notes.length?notes.map(noteCard).join(''):`<div style="grid-column:1/-1;">${empty('note','No notes yet','Rich notes with checklists, headings and more.','New Note')}</div>`}</div>`;
    el.querySelector('#addNoteBtn').addEventListener('click', ()=>openNoteEditor());
    bindEmptyAction(el, ()=>openNoteEditor());
    el.querySelectorAll('.note-card').forEach(c => c.addEventListener('click', (e)=>{ if(e.target.closest('.pin-flag')) return; openNoteEditor(c.dataset.id); }));
  }
  function noteCard(n){
    return `<div class="card note-card ${n.pinned?'pinned':''}" data-id="${n.id}">
      ${n.pinned?`<span class="pin-flag">📌</span>`:''}
      <h4>${escapeHtml(n.title)}</h4>
      <div class="body-preview">${escapeHtml(stripHtml(n.body)).slice(0,120)}</div>
      <div class="foot"><span>${timeAgo(n.updatedAt)}</span></div>
    </div>`;
  }
  function openNoteEditor(id){
    const note = id ? RAF.find('notes', id) : null;
    const html = `
      <div class="modal-header"><h3>${note?'Edit Note':'New Note'}</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><input type="text" id="noteTitle" placeholder="Note title" value="${note?escapeHtml(note.title):''}" style="font-size:15px;font-weight:700;border:none;padding:4px 0;"></div>
        <div class="editor-toolbar">
          <button data-cmd="bold" title="Bold"><b>B</b></button>
          <button data-cmd="italic" title="Italic"><i>I</i></button>
          <button data-cmd="formatBlock" data-val="H2" title="Heading">H2</button>
          <button data-cmd="formatBlock" data-val="H3" title="Subheading">H3</button>
          <div class="sep"></div>
          <button data-cmd="insertUnorderedList" title="Bullet list">•≡</button>
          <button data-cmd="insertOrderedList" title="Numbered list">1.≡</button>
          <button data-cmd="checklist" title="Checklist">☑</button>
          <div class="sep"></div>
          <button data-cmd="formatBlock" data-val="BLOCKQUOTE" title="Quote">"</button>
          <button data-cmd="formatBlock" data-val="PRE" title="Code block">&lt;/&gt;</button>
          <button data-cmd="table" title="Insert table">▦</button>
        </div>
        <div class="editor-surface" id="noteBody" contenteditable="true">${note?note.body:'<p></p>'}</div>
      </div>
      <div class="modal-footer">
        <label class="checkbox-row" style="margin-right:auto;"><input type="checkbox" id="notePin" ${note&&note.pinned?'checked':''}> Pin this note</label>
        ${note?`<button class="btn btn-danger" id="noteDelete">${ICONS.trash}</button>`:''}
        <button class="btn btn-secondary" id="mCancel">Cancel</button>
        <button class="btn btn-primary" id="noteSave">Save Note</button>
      </div>`;
    const b = openModal(html, {large:true});
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelectorAll('.editor-toolbar button').forEach(btn => btn.addEventListener('click', (e) => {
      e.preventDefault();
      b.querySelector('#noteBody').focus();
      const cmd = btn.dataset.cmd;
      if(cmd === 'checklist'){
        document.execCommand('insertHTML', false, '<div><input type="checkbox"> </div>');
      } else if(cmd === 'table'){
        document.execCommand('insertHTML', false, '<table><tr><td>Cell</td><td>Cell</td></tr><tr><td>Cell</td><td>Cell</td></tr></table><p></p>');
      } else if(btn.dataset.val){
        document.execCommand('formatBlock', false, btn.dataset.val);
      } else {
        document.execCommand(cmd, false, null);
      }
    }));
    if(note){
      b.querySelector('#noteDelete').addEventListener('click', () => {
        confirmDialog('Delete this note?', () => {
          RAF.remove('notes', note.id);
          RAF.logEvent(topic.id, 'note', `Note "${note.title}" deleted`);
          closeModal(); renderTab(); toast('Note deleted');
        });
      });
    }
    b.querySelector('#noteSave').addEventListener('click', () => {
      const title = b.querySelector('#noteTitle').value.trim() || 'Untitled note';
      const body = b.querySelector('#noteBody').innerHTML;
      const pinned = b.querySelector('#notePin').checked;
      if(note){
        RAF.update('notes', note.id, { title, body, pinned });
        RAF.logEvent(topic.id, 'note', `Note "${title}" updated`);
        toast('Note saved');
      } else {
        RAF.add('notes', { topicId: topic.id, title, body, pinned });
        RAF.logEvent(topic.id, 'note', `Note "${title}" added`);
        toast('Note created');
      }
      closeModal(); renderTab();
    });
  }

  /* ================= PLANNER (tasks scoped to topic) ================= */
  function renderPlanner(el){
    const tasks = RAF.byTopic('tasks', topic.id).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999'));
    el.innerHTML = `
      <div class="section-head"><h3>Planner</h3><button class="btn btn-primary btn-sm" id="addTaskBtn">${ICONS.plus} New Task</button></div>
      <div class="card panel" id="taskList">${tasks.length ? tasks.map(taskRow).join('') : empty('task','No tasks for this topic yet','Break your work into tasks with priority, deadlines and subtasks.','New Task')}</div>`;
    el.querySelector('#addTaskBtn').addEventListener('click', ()=>openTaskEditor());
    bindEmptyAction(el, ()=>openTaskEditor());
    bindTaskInteractions(el);
  }
  function taskRow(t){
    const overdue = isOverdue(t.dueDate, t.status);
    const doneSub = (t.subtasks||[]).filter(s=>s.done).length;
    return `<div class="task-item" data-id="${t.id}">
      <span class="chk ${t.status==='done'?'done':''}" data-chk="${t.id}">${t.status==='done'?'✓':''}</span>
      <div class="main">
        <div class="t-title ${t.status==='done'?'done':''}">${escapeHtml(t.title)}</div>
        <div class="t-meta">
          <span class="priority-dot priority-${t.priority}"></span>
          <span class="badge ${overdue?'badge-danger':'badge-neutral'}">${t.dueDate?formatDate(t.dueDate):'No date'}</span>
          <span class="badge badge-${t.status==='done'?'success':t.status==='inprogress'?'info':'neutral'}">${t.status==='inprogress'?'In progress':t.status==='done'?'Done':'To do'}</span>
          ${t.recurring?`<span class="badge badge-primary">🔁 ${escapeHtml(t.recurring)}</span>`:''}
          ${(t.subtasks||[]).length?`<span class="badge badge-neutral">${doneSub}/${t.subtasks.length} subtasks</span>`:''}
        </div>
        ${(t.subtasks||[]).length ? `<div class="subtasks">${t.subtasks.map(s=>`<div class="subtask"><span class="chk" data-subchk="${t.id}:${s.id}" style="width:15px;height:15px;">${s.done?'✓':''}</span><span style="${s.done?'text-decoration:line-through;color:var(--text-faint);':''}">${escapeHtml(s.title)}</span></div>`).join('')}</div>` : ''}
        <div class="progress" style="margin-top:8px;"><div style="width:${t.progress||0}%"></div></div>
      </div>
      <span class="icon-btn" data-edit="${t.id}">${ICONS.edit}</span>
      <span class="icon-btn" data-del="${t.id}">${ICONS.trash}</span>
    </div>`;
  }
  function bindTaskInteractions(el){
    el.querySelectorAll('[data-chk]').forEach(chk => chk.addEventListener('click', () => {
      const t = RAF.find('tasks', chk.dataset.chk);
      const done = t.status !== 'done';
      RAF.update('tasks', t.id, { status: done?'done':'todo', progress: done?100:t.progress, completedAt: done?RAF.nowISO():null });
      RAF.logEvent(topic.id, 'task', `Task "${t.title}" marked ${done?'done':'to do'}`);
      renderTab();
    }));
    el.querySelectorAll('[data-subchk]').forEach(chk => chk.addEventListener('click', () => {
      const [taskId, subId] = chk.dataset.subchk.split(':');
      const t = RAF.find('tasks', taskId);
      const sub = t.subtasks.find(s=>s.id===subId);
      sub.done = !sub.done;
      const progress = Math.round((t.subtasks.filter(s=>s.done).length / t.subtasks.length) * 100);
      RAF.update('tasks', t.id, { subtasks: t.subtasks, progress });
      renderTab();
    }));
    el.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openTaskEditor(b.dataset.edit)));
    el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      const t = RAF.find('tasks', b.dataset.del);
      confirmDialog(`Delete task "${t.title}"?`, () => { RAF.remove('tasks', t.id); RAF.logEvent(topic.id,'task',`Task "${t.title}" deleted`); renderTab(); toast('Task deleted'); });
    }));
  }
  function openTaskEditor(id){
    const t = id ? RAF.find('tasks', id) : null;
    const html = `
      <div class="modal-header"><h3>${t?'Edit Task':'New Task'}</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Title</label><input type="text" id="tTitle" value="${t?escapeHtml(t.title):''}" placeholder="e.g. Shoot intro"></div>
        <div class="field-row">
          <div class="field"><label>Priority</label><select id="tPriority"><option value="low" ${t&&t.priority==='low'?'selected':''}>Low</option><option value="medium" ${!t||t.priority==='medium'?'selected':''}>Medium</option><option value="high" ${t&&t.priority==='high'?'selected':''}>High</option></select></div>
          <div class="field"><label>Status</label><select id="tStatus"><option value="todo" ${!t||t.status==='todo'?'selected':''}>To do</option><option value="inprogress" ${t&&t.status==='inprogress'?'selected':''}>In progress</option><option value="done" ${t&&t.status==='done'?'selected':''}>Done</option></select></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Due date</label><input type="date" id="tDue" value="${t?t.dueDate||'':''}"></div>
          <div class="field"><label>Time</label><input type="time" id="tTime" value="${t?t.dueTime||'':''}"></div>
        </div>
        <div class="field"><label>Recurring</label><select id="tRecur"><option value="">None</option><option value="Daily" ${t&&t.recurring==='Daily'?'selected':''}>Daily</option><option value="Weekly" ${t&&t.recurring==='Weekly'?'selected':''}>Weekly</option><option value="Monthly" ${t&&t.recurring==='Monthly'?'selected':''}>Monthly</option></select></div>
        <div class="field"><label>Subtasks</label>
          <div id="subtaskList">${(t&&t.subtasks||[]).map(s=>`<div class="checkbox-row" data-sub="${s.id}" style="margin-bottom:6px;"><input type="checkbox" ${s.done?'checked':''}><input type="text" value="${escapeHtml(s.title)}" style="flex:1;"><span class="icon-btn" data-rmsub="${s.id}">${ICONS.close}</span></div>`).join('')}</div>
          <button class="btn btn-ghost btn-sm" id="addSubtaskBtn">${ICONS.plus} Add subtask</button>
        </div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="tSave">Save Task</button></div>`;
    const b = openModal(html);
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#addSubtaskBtn').addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'checkbox-row'; row.style.marginBottom='6px'; row.dataset.sub = RAF.uid('sub');
      row.innerHTML = `<input type="checkbox"><input type="text" placeholder="Subtask" style="flex:1;"><span class="icon-btn" data-rmsub>${ICONS.close}</span>`;
      b.querySelector('#subtaskList').appendChild(row);
      row.querySelector('[data-rmsub]').addEventListener('click', () => row.remove());
    });
    b.querySelectorAll('[data-rmsub]').forEach(x => x.addEventListener('click', (e) => e.target.closest('[data-sub]').remove()));
    b.querySelector('#tSave').addEventListener('click', () => {
      const title = b.querySelector('#tTitle').value.trim();
      if(!title){ toast('Give the task a title'); return; }
      const subtasks = Array.from(b.querySelectorAll('#subtaskList [data-sub]')).map(row => ({
        id: row.dataset.sub, title: row.querySelector('input[type=text]').value.trim()||'Subtask', done: row.querySelector('input[type=checkbox]').checked
      })).filter(s=>s.title);
      const progress = subtasks.length ? Math.round((subtasks.filter(s=>s.done).length/subtasks.length)*100) : (b.querySelector('#tStatus').value==='done'?100:(t?t.progress:0));
      const patch = { title, priority:b.querySelector('#tPriority').value, status:b.querySelector('#tStatus').value,
        dueDate:b.querySelector('#tDue').value, dueTime:b.querySelector('#tTime').value, recurring:b.querySelector('#tRecur').value, subtasks, progress };
      if(t){ RAF.update('tasks', t.id, patch); RAF.logEvent(topic.id,'task',`Task "${title}" updated`); toast('Task saved'); }
      else { RAF.add('tasks', {...patch, topicId: topic.id}); RAF.logEvent(topic.id,'task',`Task "${title}" created`); toast('Task created'); }
      closeModal(); renderTab();
    });
  }

  /* ================= LOCATIONS ================= */
  function renderLocations(el){
    const locs = RAF.byTopic('locations', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    el.innerHTML = `
      <div class="section-head"><h3>Locations</h3><button class="btn btn-primary btn-sm" id="addLocBtn">${ICONS.plus} Add Location</button></div>
      <div class="grid grid-3 stagger">${locs.length?locs.map(locCard).join(''):`<div style="grid-column:1/-1;">${empty('location','No locations yet','Save hotels, restaurants, fuel stops or tourist places with map links.','Add Location')}</div>`}</div>`;
    el.querySelector('#addLocBtn').addEventListener('click', ()=>openLocationEditor());
    bindEmptyAction(el, ()=>openLocationEditor());
    el.querySelectorAll('[data-edit-loc]').forEach(b=>b.addEventListener('click', ()=>openLocationEditor(b.dataset.editLoc)));
    el.querySelectorAll('[data-del-loc]').forEach(b=>b.addEventListener('click', ()=>{
      const l = RAF.find('locations', b.dataset.delLoc);
      confirmDialog(`Delete location "${l.name}"?`, ()=>{ RAF.remove('locations', l.id); renderTab(); toast('Location deleted'); });
    }));
  }
  const LOC_ICONS = { 'Tourist Place':'🗺️','Hotel':'🏨','Restaurant':'🍽️','Fuel Station':'⛽','Parking':'🅿️','Shopping':'🛍️','Other':'📍' };
  function locCard(l){
    return `<div class="card loc-card">
      <div class="head"><div class="type-ic">${LOC_ICONS[l.type]||'📍'}</div><div><h4>${escapeHtml(l.name)}</h4><div class="sub">${l.type||''}</div></div></div>
      ${l.address?`<div class="sub">${escapeHtml(l.address)}</div>`:''}
      ${l.notes?`<div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(l.notes)}</div>`:''}
      <div class="row-actions">
        ${l.mapsUrl?`<a href="${l.mapsUrl}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">${ICONS.location} Directions</a>`:''}
        <span class="icon-btn" data-edit-loc="${l.id}">${ICONS.edit}</span>
        <span class="icon-btn" data-del-loc="${l.id}">${ICONS.trash}</span>
      </div>
    </div>`;
  }
  function openLocationEditor(id){
    const l = id ? RAF.find('locations', id) : null;
    const html = `
      <div class="modal-header"><h3>${l?'Edit Location':'Add Location'}</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Name</label><input type="text" id="lName" value="${l?escapeHtml(l.name):''}" placeholder="e.g. Semmedu Viewpoint"></div>
        <div class="field"><label>Type</label><select id="lType">${Object.keys(LOC_ICONS).map(k=>`<option ${l&&l.type===k?'selected':''}>${k}</option>`).join('')}</select></div>
        <div class="field"><label>Google Maps link</label><input type="url" id="lUrl" value="${l?l.mapsUrl||'':''}" placeholder="https://maps.google.com/..."></div>
        <div class="field"><label>Address</label><input type="text" id="lAddr" value="${l?escapeHtml(l.address||''):''}"></div>
        <div class="field"><label>Notes</label><textarea id="lNotes" rows="2">${l?escapeHtml(l.notes||''):''}</textarea></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="lSave">Save Location</button></div>`;
    const b = openModal(html);
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#lSave').addEventListener('click', () => {
      const name = b.querySelector('#lName').value.trim();
      if(!name){ toast('Name this location'); return; }
      const patch = { name, type:b.querySelector('#lType').value, mapsUrl:b.querySelector('#lUrl').value.trim(), address:b.querySelector('#lAddr').value.trim(), notes:b.querySelector('#lNotes').value.trim() };
      if(l){ RAF.update('locations', l.id, patch); RAF.logEvent(topic.id,'location',`Location "${name}" updated`); }
      else { RAF.add('locations', {...patch, topicId:topic.id}); RAF.logEvent(topic.id,'location',`Location "${name}" saved`); }
      closeModal(); renderTab(); toast('Location saved');
    });
  }

  /* ================= MEDIA ================= */
  function renderMedia(el){
    const media = RAF.byTopic('media', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    el.innerHTML = `
      <div class="section-head"><h3>Media</h3><button class="btn btn-primary btn-sm" id="addMediaBtn">${ICONS.plus} Upload</button></div>
      <div class="media-grid">${media.length?media.map(mediaItem).join(''):''}</div>
      ${!media.length?empty('media','No media yet','Screenshots, images and videos for this topic live here.','Upload'):''}`;
    el.querySelector('#addMediaBtn').addEventListener('click', () => openQuickCaptureForm('image', ()=>renderTab(), topic.id));
    bindEmptyAction(el, () => openQuickCaptureForm('image', ()=>renderTab(), topic.id));
    el.querySelectorAll('.media-item').forEach(it => it.addEventListener('click', (e) => {
      if(e.target.closest('[data-del-media]')) return;
      openLightbox(it.dataset.id);
    }));
    el.querySelectorAll('[data-del-media]').forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation();
      RAF.remove('media', b.dataset.delMedia); renderTab(); toast('Removed');
    }));
  }
  function mediaItem(m){
    const thumb = m.dataUrl && m.type!=='video' ? `<img src="${m.dataUrl}" alt="${escapeHtml(m.name)}">`
      : m.type==='video' ? `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:30px;background:var(--border-soft);">🎬</div>`
      : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:30px;background:var(--border-soft);">📄</div>`;
    return `<div class="media-item" data-id="${m.id}">
      ${thumb}
      <span class="type-badge">${m.type}</span>
      <div class="overlay"><span>${escapeHtml(m.caption||m.name||'')}</span></div>
      <span class="icon-btn" data-del-media="${m.id}" style="position:absolute;top:6px;left:6px;background:rgba(0,0,0,0.5);color:#fff;">${ICONS.close}</span>
    </div>`;
  }
  function openLightbox(id){
    const m = RAF.find('media', id);
    const lb = document.getElementById('lightbox');
    const inner = document.getElementById('lbInner');
    if(m.type === 'video'){
      inner.innerHTML = m.dataUrl ? `<video src="${m.dataUrl}" controls autoplay></video>` : `<div class="card panel" style="max-width:500px;">This video links to: <a href="${m.url}" target="_blank" style="color:var(--primary);">${escapeHtml(m.url)}</a></div>`;
    } else if(m.dataUrl){
      inner.innerHTML = `<img src="${m.dataUrl}">`;
    } else {
      inner.innerHTML = `<div class="card panel">No preview available</div>`;
    }
    if(m.caption) document.querySelector('.lightbox').insertAdjacentHTML('beforeend', `<div class="lb-caption">${escapeHtml(m.caption)}</div>`);
    lb.classList.add('open');
  }
  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  document.getElementById('lightbox').addEventListener('click', (e)=>{ if(e.target.id==='lightbox') closeLightbox(); });
  function closeLightbox(){
    const lb = document.getElementById('lightbox');
    lb.classList.remove('open');
    document.getElementById('lbInner').innerHTML='';
    const cap = lb.querySelector('.lb-caption'); if(cap) cap.remove();
  }

  /* ================= LINKS ================= */
  function renderLinks(el){
    const links = RAF.byTopic('links', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    el.innerHTML = `
      <div class="section-head"><h3>Links</h3><button class="btn btn-primary btn-sm" id="addLinkBtn">${ICONS.plus} Save Link</button></div>
      <div class="card panel">${links.length?links.map(linkCard).join(''):empty('link','No links yet','Save YouTube, Instagram, Maps, articles or any website as a preview card.','Save Link')}</div>`;
    el.querySelector('#addLinkBtn').addEventListener('click', () => openQuickCaptureForm('link', ()=>renderTab(), topic.id));
    bindEmptyAction(el, () => openQuickCaptureForm('link', ()=>renderTab(), topic.id));
    el.querySelectorAll('[data-del-link]').forEach(b=>b.addEventListener('click', ()=>{ RAF.remove('links', b.dataset.delLink); renderTab(); toast('Link removed'); }));
  }
  function linkCard(l){
    return `<div class="link-card">
      <div class="fav">${platformIcon(l.platform)}</div>
      <div class="info"><h4>${escapeHtml(l.title)}</h4><div class="url">${escapeHtml(l.url)}</div></div>
      <span class="badge badge-neutral">${l.platform}</span>
      <a href="${l.url}" target="_blank" rel="noopener" class="icon-btn">${ICONS.chevronRight}</a>
      <span class="icon-btn" data-del-link="${l.id}">${ICONS.trash}</span>
    </div>`;
  }

  /* ================= VOICE NOTES ================= */
  function renderVoice(el){
    const notes = RAF.byTopic('voiceNotes', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    el.innerHTML = `
      <div class="section-head"><h3>Voice Notes</h3><button class="btn btn-primary btn-sm" id="addVoiceBtn">${ICONS.plus} Record</button></div>
      <div class="card panel">${notes.length?notes.map(v=>`
        <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-soft);">
          <div style="width:36px;height:36px;border-radius:9px;background:var(--primary-100);color:var(--primary);display:flex;align-items:center;justify-content:center;">${ICONS.mic}</div>
          <div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:600;">${escapeHtml(v.name)}</div><audio src="${v.dataUrl}" controls style="width:100%;margin-top:6px;"></audio></div>
          <span class="icon-btn" data-del-voice="${v.id}">${ICONS.trash}</span>
        </div>`).join(''):empty('mic','No voice notes yet','Record quick thoughts, ideas or meeting notes.','Record')}</div>`;
    el.querySelector('#addVoiceBtn').addEventListener('click', () => openQuickCaptureForm('voice', ()=>renderTab(), topic.id));
    bindEmptyAction(el, () => openQuickCaptureForm('voice', ()=>renderTab(), topic.id));
    el.querySelectorAll('[data-del-voice]').forEach(b=>b.addEventListener('click', ()=>{ RAF.remove('voiceNotes', b.dataset.delVoice); renderTab(); toast('Voice note removed'); }));
  }

  /* ================= BUDGET ================= */
  function renderBudget(el){
    const entries = RAF.byTopic('budgetEntries', topic.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    const income = entries.filter(e=>e.type==='income').reduce((s,e)=>s+Number(e.amount||0),0);
    const expense = entries.filter(e=>e.type==='expense').reduce((s,e)=>s+Number(e.amount||0),0);
    el.innerHTML = `
      <div class="section-head"><h3>Budget</h3><button class="btn btn-primary btn-sm" id="addBudgetBtn">${ICONS.plus} Add Entry</button></div>
      <div class="budget-summary" style="margin-bottom:var(--s-5);">
        <div class="card stat-card"><div class="stat-label">Income</div><div class="stat-value" style="color:var(--success);">${currency(income)}</div></div>
        <div class="card stat-card"><div class="stat-label">Expenses</div><div class="stat-value" style="color:var(--danger);">${currency(expense)}</div></div>
        <div class="card stat-card"><div class="stat-label">Balance</div><div class="stat-value">${currency(income-expense)}</div></div>
      </div>
      <div class="card panel">${entries.length?entries.map(budgetRow).join(''):empty('budget','No budget entries yet','Track expenses and income for this topic.','Add Entry')}</div>`;
    el.querySelector('#addBudgetBtn').addEventListener('click', ()=>openBudgetEditor());
    bindEmptyAction(el, ()=>openBudgetEditor());
    el.querySelectorAll('[data-del-b]').forEach(b=>b.addEventListener('click', ()=>{ RAF.remove('budgetEntries', b.dataset.delB); renderTab(); toast('Entry removed'); }));
  }
  function budgetRow(e){
    return `<div class="expense-row">
      <div class="cat-ic">${e.type==='income'?'💰':'💸'}</div>
      <div class="info"><div style="font-size:13px;font-weight:600;">${escapeHtml(e.category)}</div><div style="font-size:11px;color:var(--text-faint);">${escapeHtml(e.note||'')} · ${e.date?formatDate(e.date):''}</div></div>
      <div class="amt ${e.type}">${e.type==='income'?'+':'-'}${currency(e.amount)}</div>
      <span class="icon-btn" data-del-b="${e.id}">${ICONS.trash}</span>
    </div>`;
  }
  function openBudgetEditor(){
    const html = `
      <div class="modal-header"><h3>Add Budget Entry</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Type</label><select id="bType"><option value="expense">Expense</option><option value="income">Income</option></select></div>
        <div class="field"><label>Category</label><input type="text" id="bCat" placeholder="e.g. Fuel, Food, Materials"></div>
        <div class="field-row">
          <div class="field"><label>Amount (₹)</label><input type="number" id="bAmt" placeholder="0"></div>
          <div class="field"><label>Date</label><input type="date" id="bDate" value="${RAF.daysFromNow(0)}"></div>
        </div>
        <div class="field"><label>Note</label><input type="text" id="bNote" placeholder="Optional"></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="bSave">Save Entry</button></div>`;
    const b = openModal(html);
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#bSave').addEventListener('click', () => {
      const category = b.querySelector('#bCat').value.trim();
      const amount = Number(b.querySelector('#bAmt').value);
      if(!category || !amount){ toast('Add a category and amount'); return; }
      const type = b.querySelector('#bType').value;
      RAF.add('budgetEntries', { topicId:topic.id, type, category, amount, note:b.querySelector('#bNote').value.trim(), date:b.querySelector('#bDate').value });
      RAF.logEvent(topic.id, 'budget', `Logged ${type} — ${category} ${currency(amount)}`);
      closeModal(); renderTab(); toast('Entry added');
    });
  }

  /* ================= CONTACTS ================= */
  function renderContacts(el){
    const contacts = RAF.all('contacts').filter(c => (c.topicIds||[]).includes(topic.id));
    el.innerHTML = `
      <div class="section-head"><h3>Contacts</h3><button class="btn btn-primary btn-sm" id="addContactBtn">${ICONS.plus} Add Contact</button></div>
      <div class="grid grid-3 stagger">${contacts.length?contacts.map(contactCard).join(''):`<div style="grid-column:1/-1;">${empty('contacts','No contacts linked','Link people relevant to this topic — drivers, clients, vendors.','Add Contact')}</div>`}</div>`;
    el.querySelector('#addContactBtn').addEventListener('click', ()=>openContactEditor());
    bindEmptyAction(el, ()=>openContactEditor());
    el.querySelectorAll('[data-edit-c]').forEach(b=>b.addEventListener('click', ()=>openContactEditor(b.dataset.editC)));
  }
  function contactCard(c){
    return `<div class="card contact-card" data-edit-c="${c.id}" style="cursor:pointer;">
      <div class="avatar">${(c.name||'?').slice(0,1).toUpperCase()}</div>
      <div class="info"><h4>${escapeHtml(c.name)}</h4><div class="sub">${escapeHtml(c.phone||c.email||'')}</div></div>
    </div>`;
  }
  function openContactEditor(id){
    const c = id ? RAF.find('contacts', id) : null;
    const html = `
      <div class="modal-header"><h3>${c?'Edit Contact':'Add Contact'}</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Name</label><input type="text" id="cName" value="${c?escapeHtml(c.name):''}"></div>
        <div class="field-row">
          <div class="field"><label>Phone</label><input type="tel" id="cPhone" value="${c?c.phone||'':''}"></div>
          <div class="field"><label>WhatsApp</label><input type="text" id="cWhatsapp" value="${c?c.whatsapp||'':''}"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Email</label><input type="email" id="cEmail" value="${c?c.email||'':''}"></div>
          <div class="field"><label>Instagram</label><input type="text" id="cInsta" value="${c?c.instagram||'':''}"></div>
        </div>
        <div class="field"><label>Notes</label><textarea id="cNotes" rows="2">${c?escapeHtml(c.notes||''):''}</textarea></div>
      </div>
      <div class="modal-footer">
        ${c?`<button class="btn btn-danger" id="cDelete" style="margin-right:auto;">${ICONS.trash}</button>`:''}
        <button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="cSave">Save Contact</button>
      </div>`;
    const b = openModal(html);
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    if(c) b.querySelector('#cDelete').addEventListener('click', ()=>{ confirmDialog(`Delete contact "${c.name}"?`, ()=>{ RAF.remove('contacts', c.id); closeModal(); renderTab(); toast('Contact deleted'); }); });
    b.querySelector('#cSave').addEventListener('click', () => {
      const name = b.querySelector('#cName').value.trim();
      if(!name){ toast('Name required'); return; }
      const patch = { name, phone:b.querySelector('#cPhone').value.trim(), whatsapp:b.querySelector('#cWhatsapp').value.trim(), email:b.querySelector('#cEmail').value.trim(), instagram:b.querySelector('#cInsta').value.trim(), notes:b.querySelector('#cNotes').value.trim() };
      if(c){ RAF.update('contacts', c.id, patch); }
      else { RAF.add('contacts', {...patch, topicIds:[topic.id]}); }
      closeModal(); renderTab(); toast('Contact saved');
    });
  }

  /* ================= TIMELINE ================= */
  function renderTimeline(el){
    const events = RAF.byTopic('timeline', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    el.innerHTML = `<div class="section-head"><h3>Timeline</h3></div>
      <div class="card panel"><div class="timeline-line">${events.length?events.map(e=>`<div class="tl-event"><div class="txt">${escapeHtml(e.text)}</div><div class="time">${timeAgo(e.createdAt)} · ${new Date(e.createdAt).toLocaleString('en-IN')}</div></div>`).join(''):empty('timeline','Nothing logged yet','Every note, task, upload or update in this topic is recorded here automatically.')}</div></div>`;
  }

  /* ================= AI NOTES ================= */
  function renderAI(el){
    const notes = RAF.byTopic('aiNotes', topic.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    el.innerHTML = `
      <div class="section-head"><h3>AI Notes</h3><button class="btn btn-primary btn-sm" id="addAiBtn">${ICONS.plus} New AI Note</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;">${notes.length?notes.map(n=>`
        <div class="ai-note"><div class="lbl">${ICONS.ai} ${escapeHtml(n.title)}</div><div style="font-size:13px;white-space:pre-wrap;line-height:1.6;">${escapeHtml(n.body)}</div></div>
      `).join(''):empty('ai','No AI notes yet','Paste AI-generated scripts, summaries, titles or research here.','New AI Note')}</div>`;
    el.querySelector('#addAiBtn').addEventListener('click', ()=>openAiEditor());
    bindEmptyAction(el, ()=>openAiEditor());
  }
  function openAiEditor(){
    const html = `
      <div class="modal-header"><h3>${ICONS.ai} New AI Note</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Title</label><input type="text" id="aTitle" placeholder="e.g. 5 hook ideas"></div>
        <div class="field"><label>Content</label><textarea id="aBody" rows="6" placeholder="Paste AI-generated content..."></textarea></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="aSave">Save</button></div>`;
    const b = openModal(html);
    b.querySelector('#mClose').addEventListener('click', closeModal);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#aSave').addEventListener('click', () => {
      const title = b.querySelector('#aTitle').value.trim() || 'Untitled';
      RAF.add('aiNotes', { topicId:topic.id, title, body:b.querySelector('#aBody').value.trim() });
      RAF.logEvent(topic.id, 'ai', `AI note "${title}" added`);
      closeModal(); renderTab(); toast('AI note saved');
    });
  }

  /* ================= DOCUMENTS ================= */
  const DOC_COLORS = { pdf:'#DC2626', doc:'#2563EB', docx:'#2563EB', xls:'#16A34A', xlsx:'#16A34A', ppt:'#EA580C', pptx:'#EA580C', zip:'#6B7280', txt:'#6B7280' };
  function renderDocuments(el){
    const docs = RAF.byTopic('media', topic.id).filter(m=>m.type==='document');
    el.innerHTML = `
      <div class="section-head"><h3>Documents</h3><button class="btn btn-primary btn-sm" id="addDocBtn">${ICONS.plus} Upload Document</button></div>
      <div class="card panel">${docs.length?docs.map(docRow).join(''):empty('doc','No documents yet','PDF, Word, Excel, PowerPoint, ZIP or text files.','Upload Document')}</div>`;
    el.querySelector('#addDocBtn').addEventListener('click', () => uploadDocument());
    bindEmptyAction(el, () => uploadDocument());
    el.querySelectorAll('[data-del-doc]').forEach(b=>b.addEventListener('click', ()=>{ RAF.remove('media', b.dataset.delDoc); renderTab(); toast('Document removed'); }));
  }
  function docRow(d){
    const ext = (d.name.split('.').pop()||'txt').toLowerCase();
    return `<div class="doc-row">
      <div class="ic" style="background:${DOC_COLORS[ext]||'#6B7280'};">${ext.slice(0,3).toUpperCase()}</div>
      <div style="flex:1;min-width:0;"><div class="name">${escapeHtml(d.name)}</div><div class="meta">${timeAgo(d.createdAt)}</div></div>
      ${d.dataUrl?`<a href="${d.dataUrl}" download="${escapeHtml(d.name)}" class="icon-btn">${ICONS.download}</a>`:''}
      <span class="icon-btn" data-del-doc="${d.id}">${ICONS.trash}</span>
    </div>`;
  }
  function uploadDocument(){
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt';
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if(!file) return;
      toast('Uploading…');
      const path = `${RAF.currentUser().id}/document/${newId()}-${file.name}`;
      const url = await storageUpload('media', path, file);
      if(!url){ toast('Upload failed — check your connection'); return; }
      RAF.add('media', { topicId:topic.id, type:'document', name:file.name, dataUrl:url });
      RAF.logEvent(topic.id, 'document', `Document "${file.name}" uploaded`);
      renderTab(); toast('Document uploaded');
    });
    input.click();
  }

  RAF.onChange(() => { renderHero(); renderTab(); }); // live-refresh this page when another device/tab changes data
  renderHero();
  renderTab();
})();
