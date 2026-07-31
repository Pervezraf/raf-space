/* ============================================================
   RAF SPACE — app.js
   Shared UI shell: sidebar, topbar, modals, toasts, quick capture,
   theme, spotlight search overlay. Loaded on every page.
   ============================================================ */

const ICONS = {
  logo: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" stroke="white" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.4" fill="white"/></svg>',
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  topics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
  planner: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14l2.5 2.5L16 11"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  media: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 16l5-4 4 3 4-4 5 5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 0 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 0 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 0 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5M9 13h6M9 17h6M9 9h2"/></svg>',
  task: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l2.5 2.5L16 9"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 16l5-4 4 3 4-4 5 5"/></svg>',
  screenshot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2M20 8V6a2 2 0 0 0-2-2h-2M20 16v2a2 2 0 0 1-2 2h-2"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 9l-6 3 6 3V9z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 15l6-6M11 6l1-1a3.5 3.5 0 0 1 5 5l-1 1M13 18l-1 1a3.5 3.5 0 0 1-5-5l1-1"/></svg>',
  location: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.4"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 21v-4"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  budget: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5c0-1.4 1.3-2.5 3-2.5s3 1 3 2-1 1.6-3 2-3 1-3 2 1.3 2 3 2 3-1 3-2.5"/></svg>',
  contacts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  timeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h4M4 12h4M4 18h4M12 6h8M12 12h8M12 18h8"/></svg>',
  ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/><circle cx="12" cy="12" r="4"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.6 12.9L12 21.5 2.5 12 3 3l9-.5 8.6 9.4a1.9 1.9 0 0 1 0 1z"/><circle cx="8.5" cy="8.5" r="1.3"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2.5l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7-5.4-4.7 7.1-.6z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l1.5 5.5L19 9l-4.5 3.5L16 19l-4-3-4 3 1.5-6.5L5 9l5.5-1.5z"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0l-1 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21V9m0 0l-4 4m4-4l4 4M4 3h16"/></svg>',
  storage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
  reminder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
};

const NAV_ITEMS = [
  { id:'dashboard', label:'Dashboard', href:'dashboard.html', icon:'dashboard' },
  { id:'topics', label:'Topics', href:'topics.html', icon:'topics' },
  { id:'planner', label:'Planner', href:'planner.html', icon:'planner' },
  { id:'calendar', label:'Calendar', href:'calendar.html', icon:'calendar' },
  { id:'media', label:'Media Library', href:'media.html', icon:'media' },
  { id:'search', label:'Search', href:'search.html', icon:'search' },
  { id:'settings', label:'Settings', href:'settings.html', icon:'settings' },
];

function escapeHtml(str){
  if(str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function stripHtml(html){ const d = document.createElement('div'); d.innerHTML = html||''; return d.textContent||''; }
function timeAgo(iso){
  if(!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff/60000);
  if(m < 1) return 'just now';
  if(m < 60) return m+'m ago';
  const h = Math.floor(m/60);
  if(h < 24) return h+'h ago';
  const d = Math.floor(h/24);
  if(d < 7) return d+'d ago';
  return new Date(iso).toLocaleDateString('en-IN', { day:'numeric', month:'short' });
}
function formatDate(dateStr){
  if(!dateStr) return '—';
  const d = new Date(dateStr+'T00:00:00');
  return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year: 'numeric' });
}
function isOverdue(dateStr, status){
  if(!dateStr || status === 'done') return false;
  return new Date(dateStr+'T23:59:59') < new Date();
}
function currency(n){
  return '₹' + Number(n||0).toLocaleString('en-IN');
}

/* ---------------- Profile avatar ----------------
   Renders a circular avatar: the user's uploaded photo if set, otherwise
   a colored circle with their initials. Used in the sidebar, topbar
   account menu and Settings page so every surface stays in sync. */
function avatarInitials(profile){
  const name = (profile && (profile.fullName || profile.username)) || '?';
  return name.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
}
function renderAvatarHTML(sizePx){
  const profile = RAF.getProfile();
  const size = sizePx || 32;
  if(profile && profile.photo){
    return `<img src="${profile.photo}" alt="Profile photo" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;display:block;flex-shrink:0;border:1.5px solid var(--border);">`;
  }
  return `<div class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size*0.4)}px;flex-shrink:0;">${avatarInitials(profile)}</div>`;
}

/* ---------------- Interactive photo cropper (drag to pan, slider to zoom) ----------------
   Opens a modal with a fixed square viewport. The chosen file is drawn onto a
   canvas the same size as the viewport, so whatever is visible IS the crop —
   no extra math needed on save, just canvas.toBlob(). Forces a perfect 1:1
   square, which is what gets displayed as a circle everywhere in the app. */
function openImageCropper(file, onCropped){
  const VIEW = 260; // viewport / output size in CSS px (canvas is rendered at devicePixelRatio for sharpness)
  const dpr = window.devicePixelRatio || 1;
  const html = `
    <div class="modal-header"><h3>Crop Photo</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
    <div class="modal-body" style="display:flex; flex-direction:column; align-items:center; gap:16px;">
      <div style="position:relative; width:${VIEW}px; height:${VIEW}px; border-radius:50%; overflow:hidden; box-shadow:0 0 0 3px var(--border), 0 8px 24px rgba(0,0,0,0.15); cursor:grab; touch-action:none;" id="cropViewport">
        <canvas id="cropCanvas" width="${VIEW*dpr}" height="${VIEW*dpr}" style="width:${VIEW}px;height:${VIEW}px; display:block;"></canvas>
      </div>
      <div style="display:flex; align-items:center; gap:10px; width:100%; max-width:320px;">
        <span style="font-size:12px; color:var(--text-faint);">🔍</span>
        <input type="range" id="cropZoom" min="1" max="3" step="0.01" value="1" style="flex:1;">
        <span style="font-size:14px;">🔍</span>
      </div>
      <p style="font-size:11.5px; color:var(--text-faint);">Drag to reposition · use the slider to zoom</p>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="cropSave">Use Photo</button></div>`;
  const backdrop = openModal(html);
  backdrop.querySelector('#mClose').addEventListener('click', closeModal);
  backdrop.querySelector('#mCancel').addEventListener('click', closeModal);

  const canvas = backdrop.querySelector('#cropCanvas');
  const ctx = canvas.getContext('2d');
  const viewport = backdrop.querySelector('#cropViewport');
  const zoomSlider = backdrop.querySelector('#cropZoom');

  const img = new Image();
  const reader = new FileReader();
  let state = { scale:1, offsetX:0, offsetY:0, baseScale:1 };

  reader.onload = () => { img.src = reader.result; };
  img.onload = () => {
    // baseScale: smallest scale that fully covers the square viewport (a "cover" fit)
    state.baseScale = Math.max(VIEW/img.width, VIEW/img.height);
    state.offsetX = 0; state.offsetY = 0; state.scale = 1;
    draw();
  };
  reader.readAsDataURL(file);

  function clampOffsets(){
    const drawnW = img.width * state.baseScale * state.scale;
    const drawnH = img.height * state.baseScale * state.scale;
    const maxX = Math.max(0, (drawnW - VIEW) / 2);
    const maxY = Math.max(0, (drawnH - VIEW) / 2);
    state.offsetX = Math.min(maxX, Math.max(-maxX, state.offsetX));
    state.offsetY = Math.min(maxY, Math.max(-maxY, state.offsetY));
  }
  function draw(){
    if(!img.complete || !img.naturalWidth) return;
    clampOffsets();
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0,0,VIEW,VIEW);
    const drawnW = img.width * state.baseScale * state.scale;
    const drawnH = img.height * state.baseScale * state.scale;
    const x = (VIEW - drawnW)/2 + state.offsetX;
    const y = (VIEW - drawnH)/2 + state.offsetY;
    ctx.drawImage(img, x, y, drawnW, drawnH);
    ctx.restore();
  }

  zoomSlider.addEventListener('input', () => { state.scale = Number(zoomSlider.value); draw(); });

  // drag to pan — pointer events cover mouse + touch + pen in one API
  let dragging = false, startX=0, startY=0, startOffX=0, startOffY=0;
  viewport.addEventListener('pointerdown', (e) => {
    dragging = true; viewport.style.cursor = 'grabbing';
    startX = e.clientX; startY = e.clientY; startOffX = state.offsetX; startOffY = state.offsetY;
    viewport.setPointerCapture(e.pointerId);
  });
  viewport.addEventListener('pointermove', (e) => {
    if(!dragging) return;
    state.offsetX = startOffX + (e.clientX - startX);
    state.offsetY = startOffY + (e.clientY - startY);
    draw();
  });
  ['pointerup','pointercancel','pointerleave'].forEach(evt => viewport.addEventListener(evt, () => { dragging=false; viewport.style.cursor='grab'; }));

  backdrop.querySelector('#cropSave').addEventListener('click', () => {
    canvas.toBlob((blob) => { closeModal(); onCropped(blob); }, 'image/jpeg', 0.9);
  });
}

/* ---------------- Simple (non-interactive) crop-to-circle helper ----------------
   Takes an uploaded File, center-crops it to a square (so the CSS
   border-radius:50% circle never stretches or off-centers it), resizes
   it down, and returns a compact JPEG data URL via the callback. */
function cropImageToSquareDataURL(file, targetSize, callback){
  targetSize = targetSize || 256;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const canvas = document.createElement('canvas');
      canvas.width = targetSize; canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
      callback(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => callback(null);
    img.src = reader.result;
  };
  reader.onerror = () => callback(null);
  reader.readAsDataURL(file);
}

/* ---------------- Theme (Light / Dark / System) ----------------
   RAF.settings.theme stores the user's *preference*: 'light', 'dark' or 'system'.
   resolveTheme() turns that preference into the actual theme to paint,
   following the OS setting live when the preference is 'system'. */
function resolveTheme(){
  const pref = (RAF.settings && RAF.settings.theme) || 'system';
  if(pref === 'system'){
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  return pref;
}
function applyTheme(){
  document.documentElement.setAttribute('data-theme', resolveTheme());
  // keep the sidebar quick-toggle icon and any theme picker in sync
  const btn = document.getElementById('themeToggleBtn');
  if(btn) btn.innerHTML = resolveTheme() === 'dark' ? ICONS.sun : ICONS.moon;
  document.querySelectorAll('[data-theme-option]').forEach(opt => {
    opt.classList.toggle('picked', opt.dataset.themeOption === ((RAF.settings&&RAF.settings.theme)||'system'));
  });
}
function initTheme(){
  applyTheme();
  // live-update if the OS theme changes while the user's preference is 'system'
  if(window.matchMedia){
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => { if((RAF.settings.theme||'system') === 'system') applyTheme(); };
    if(mq.addEventListener) mq.addEventListener('change', handler);
    else if(mq.addListener) mq.addListener(handler); // older Safari
  }
}
// Sets an explicit theme preference: 'light' | 'dark' | 'system'
function setTheme(pref){
  RAF.saveSettings({ theme: pref });
  applyTheme();
}
// Quick-toggle used by the sidebar footer icon: cycles Light -> Dark -> System -> Light
function toggleTheme(){
  const order = ['light','dark','system'];
  const cur = (RAF.settings.theme || 'system');
  const next = order[(order.indexOf(cur)+1) % order.length];
  setTheme(next);
  toast(`Theme: ${next.charAt(0).toUpperCase()+next.slice(1)}`);
}

/* ---------------- Sidebar ---------------- */
function renderSidebar(activeId){
  const el = document.getElementById('sidebar');
  if(!el) return;
  const topics = RAF.all('topics');
  const pinned = topics.filter(t => t.pinned).slice(0,5);
  const profile = RAF.getProfile();

  el.innerHTML = `
    <div class="brand">
      <div class="brand-mark">${ICONS.logo}</div>
      <div class="brand-text">
        <div class="name">RAF SPACE</div>
        <div class="tagline">My Second Brain</div>
      </div>
    </div>
    ${profile ? `
    <a class="nav-item" href="settings.html" style="margin-bottom: var(--s-4); padding:8px;">
      ${renderAvatarHTML(34)}
      <div style="overflow:hidden;">
        <div style="font-size:12.5px; font-weight:700; color:var(--text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(profile.fullName||'')}</div>
        <div style="font-size:11px; color:var(--text-faint); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">@${escapeHtml(profile.username||'')}</div>
      </div>
    </a>` : ''}
    <div style="flex:1; overflow-y:auto;">
      <div class="nav-group">
        ${NAV_ITEMS.map(item => `
          <a class="nav-item ${item.id===activeId?'active':''}" href="${item.href}">
            ${ICONS[item.icon]}<span>${item.label}</span>
            ${item.id==='topics' ? `<span class="count">${topics.length}</span>` : ''}
          </a>`).join('')}
      </div>
      ${pinned.length ? `
      <div class="nav-group">
        <div class="nav-label">Pinned Topics</div>
        ${pinned.map(t => `
          <a class="nav-item" href="topic.html?id=${t.id}">
            <span style="font-size:15px;">${t.icon}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.name)}</span>
          </a>`).join('')}
      </div>` : ''}
    </div>
    <div class="sidebar-footer">
      <div class="nav-item" id="themeToggleNavBtn">
        <span id="themeToggleBtn">${(resolveTheme()==='dark')?ICONS.sun:ICONS.moon}</span><span>Toggle theme</span>
      </div>
      <a class="nav-item" href="settings.html">
        ${ICONS.settings}<span>Settings</span>
      </a>
    </div>
  `;
  document.getElementById('themeToggleNavBtn').addEventListener('click', toggleTheme);
}

function initMobileNav(){
  const toggle = document.getElementById('mobileNavToggle');
  const sidebar = document.getElementById('sidebar');
  const scrim = document.getElementById('overlayScrim');
  if(!toggle || !sidebar) return;
  toggle.addEventListener('click', () => { sidebar.classList.add('open'); scrim.classList.add('show'); });
  scrim.addEventListener('click', () => { sidebar.classList.remove('open'); scrim.classList.remove('show'); });
}

/* ---------------- Toasts ---------------- */
function toast(msg){
  let stack = document.getElementById('toastStack');
  if(!stack){
    stack = document.createElement('div');
    stack.id = 'toastStack';
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  stack.appendChild(t);
  setTimeout(() => { t.style.opacity='0'; t.style.transition='opacity .3s'; setTimeout(()=>t.remove(),300); }, 2200);
}

/* ---------------- Modal system ---------------- */
function openModal(innerHtml, opts={}){
  closeModal();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'activeModalBackdrop';
  backdrop.innerHTML = `<div class="modal ${opts.large?'modal-lg':''}">${innerHtml}</div>`;
  document.body.appendChild(backdrop);
  requestAnimationFrame(() => backdrop.classList.add('open'));
  backdrop.addEventListener('mousedown', (e) => { if(e.target === backdrop) closeModal(); });
  document.addEventListener('keydown', escCloseHandler);
  return backdrop;
}
function escCloseHandler(e){ if(e.key === 'Escape') closeModal(); }
function closeModal(){
  const b = document.getElementById('activeModalBackdrop');
  if(b){ b.classList.remove('open'); setTimeout(()=>b.remove(), 200); }
  document.removeEventListener('keydown', escCloseHandler);
}

/* ---------------- Topic select options helper ---------------- */
function topicOptions(selectedId){
  const topics = RAF.all('topics').sort((a,b)=>a.name.localeCompare(b.name));
  if(!topics.length) return `<option value="">No topics yet — create one first</option>`;
  return topics.map(t => `<option value="${t.id}" ${t.id===selectedId?'selected':''}>${t.icon} ${escapeHtml(t.name)}</option>`).join('');
}

/* ---------------- Quick Capture ---------------- */
const QUICK_CAPTURE_ITEMS = [
  { id:'note', label:'New Note', icon:'note' },
  { id:'task', label:'New Task', icon:'task' },
  { id:'image', label:'Upload Image', icon:'image' },
  { id:'screenshot', label:'Upload Screenshot', icon:'screenshot' },
  { id:'video', label:'Upload Video', icon:'video' },
  { id:'link', label:'Save Link', icon:'link' },
  { id:'location', label:'Save Location', icon:'location' },
  { id:'voice', label:'Record Voice', icon:'mic' },
  { id:'reminder', label:'Reminder', icon:'reminder' },
];

function renderQuickCaptureGrid(){
  return `<div class="grid grid-4" style="gap:10px;">
    ${QUICK_CAPTURE_ITEMS.map(qc => `
      <div class="qc-btn" data-qc="${qc.id}">
        <div class="ic">${ICONS[qc.icon]}</div>
        <span>${qc.label}</span>
      </div>`).join('')}
  </div>`;
}

function bindQuickCaptureGrid(container, onDone){
  container.querySelectorAll('[data-qc]').forEach(btn => {
    btn.addEventListener('click', () => openQuickCaptureForm(btn.dataset.qc, onDone));
  });
}

function openQuickCaptureForm(type, onDone, defaultTopicId){
  const forms = {
    note: () => `
      <div class="modal-header"><h3>${ICONS.note} New Note</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(defaultTopicId)}</select></div>
        <div class="field"><label>Title</label><input type="text" id="qcTitle" placeholder="e.g. Ideas for intro"></div>
        <div class="field"><label>Note</label><textarea id="qcBody" rows="4" placeholder="Write something..."></textarea></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save Note</button></div>`,
    task: () => `
      <div class="modal-header"><h3>${ICONS.task} New Task</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(defaultTopicId)}</select></div>
        <div class="field"><label>Task title</label><input type="text" id="qcTitle" placeholder="e.g. Shoot intro"></div>
        <div class="field-row">
          <div class="field"><label>Priority</label><select id="qcPriority"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option></select></div>
          <div class="field"><label>Due date</label><input type="date" id="qcDue"></div>
        </div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save Task</button></div>`,
    image: () => mediaFormHtml('image','Upload Image', defaultTopicId),
    screenshot: () => mediaFormHtml('screenshot','Upload Screenshot', defaultTopicId),
    video: () => mediaFormHtml('video','Upload Video', defaultTopicId, true),
    link: () => `
      <div class="modal-header"><h3>${ICONS.link} Save Link</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(defaultTopicId)}</select></div>
        <div class="field"><label>URL</label><input type="url" id="qcUrl" placeholder="https://..."></div>
        <div class="field"><label>Title</label><input type="text" id="qcTitle" placeholder="What is this link?"></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save Link</button></div>`,
    location: () => `
      <div class="modal-header"><h3>${ICONS.location} Save Location</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(defaultTopicId)}</select></div>
        <div class="field"><label>Name</label><input type="text" id="qcTitle" placeholder="e.g. Semmedu Viewpoint"></div>
        <div class="field"><label>Type</label><select id="qcType"><option>Tourist Place</option><option>Hotel</option><option>Restaurant</option><option>Fuel Station</option><option>Parking</option><option>Shopping</option><option>Other</option></select></div>
        <div class="field"><label>Google Maps link</label><input type="url" id="qcUrl" placeholder="https://maps.google.com/..."></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save Location</button></div>`,
    voice: () => `
      <div class="modal-header"><h3>${ICONS.mic} Record Voice Note</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(defaultTopicId)}</select></div>
        <div class="field"><label>Name</label><input type="text" id="qcTitle" placeholder="e.g. Idea while driving"></div>
        <div style="display:flex; align-items:center; gap:12px;">
          <button class="btn btn-secondary" id="recBtn">${ICONS.mic} Start Recording</button>
          <span id="recStatus" style="font-size:12.5px;color:var(--text-secondary);">Not recording</span>
        </div>
        <audio id="recPreview" controls style="width:100%;margin-top:12px;display:none;"></audio>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save Voice Note</button></div>`,
    reminder: () => `
      <div class="modal-header"><h3>${ICONS.reminder} New Reminder</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(defaultTopicId)}</select></div>
        <div class="field"><label>Remind me to...</label><input type="text" id="qcTitle" placeholder="e.g. Follow up with client"></div>
        <div class="field-row">
          <div class="field"><label>Date</label><input type="date" id="qcDue"></div>
          <div class="field"><label>Time</label><input type="time" id="qcTime"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Priority</label><select id="qcPriority"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option></select></div>
          <div class="field"><label>Repeat</label><select id="qcRepeat"><option value="">Never</option><option value="Daily">Daily</option><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option></select></div>
        </div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save Reminder</button></div>`,
  };

  function mediaFormHtml(kind, label, topicId, isVideo){
    return `
      <div class="modal-header"><h3>${ICONS[kind]} ${label}</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">
        <div class="field"><label>Topic</label><select id="qcTopic">${topicOptions(topicId)}</select></div>
        <div class="field"><label>${isVideo?'Video file, YouTube, or Drive link':'File'}</label>
          <input type="file" id="qcFile" accept="${isVideo?'video/*':'image/*'}">
          ${isVideo?'<div style="margin-top:8px;"><input type="url" id="qcUrl" placeholder="or paste YouTube / Drive / Dropbox link"></div>':''}
        </div>
        <div class="field"><label>Caption</label><input type="text" id="qcTitle" placeholder="Optional caption"></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="qcSave">Save</button></div>`;
  }

  const html = (forms[type] || forms.note)();
  const backdrop = openModal(html);
  backdrop.querySelector('#mClose').addEventListener('click', closeModal);
  backdrop.querySelector('#mCancel').addEventListener('click', closeModal);

  if(type === 'voice'){
    let mediaRecorder, chunks = [], audioUrl;
    const recBtn = backdrop.querySelector('#recBtn');
    const recStatus = backdrop.querySelector('#recStatus');
    const preview = backdrop.querySelector('#recPreview');
    let recording = false;
    recBtn.addEventListener('click', async () => {
      if(!recording){
        try{
          const stream = await navigator.mediaDevices.getUserMedia({ audio:true });
          chunks = [];
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = e => chunks.push(e.data);
          mediaRecorder.onstop = () => {
            const blob = new Blob(chunks, { type:'audio/webm' });
            audioUrl = URL.createObjectURL(blob);
            preview.src = audioUrl; preview.style.display='block';
            preview.dataset.blobUrl = audioUrl;
          };
          mediaRecorder.start();
          recording = true; recBtn.textContent = '⏹ Stop Recording'; recStatus.textContent = 'Recording…';
        }catch(err){ toast('Microphone access denied or unavailable'); }
      } else {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(t=>t.stop());
        recording = false; recBtn.innerHTML = ICONS.mic+' Start Recording'; recStatus.textContent = 'Recorded ✓';
      }
    });
  }

  const saveBtn = backdrop.querySelector('#qcSave');
  saveBtn.addEventListener('click', async () => {
    const topicId = backdrop.querySelector('#qcTopic') ? backdrop.querySelector('#qcTopic').value : defaultTopicId;
    if(!topicId){ toast('Create a topic first'); return; }
    const titleEl = backdrop.querySelector('#qcTitle');
    const title = titleEl ? titleEl.value.trim() : '';

    const finish = (collection, obj, msg, skipTimeline) => {
      RAF.add(collection, obj);
      if(!skipTimeline) RAF.logEvent(topicId, type, msg);
      toast(msg);
      closeModal();
      if(onDone) onDone(type, topicId);
    };
    // Shows a spinner-ish "Uploading..." state on the Save button while a file goes to Supabase Storage.
    const setBusy = (busy) => { saveBtn.disabled = busy; saveBtn.textContent = busy ? 'Uploading…' : 'Save'; };

    if(type === 'note'){
      const body = backdrop.querySelector('#qcBody').value.trim();
      finish('notes', { topicId, title: title||'Untitled note', body: escapeHtml(body).replace(/\n/g,'<br>'), pinned:false }, `Note "${title||'Untitled note'}" added`);
    } else if(type === 'task'){
      finish('tasks', { topicId, title: title||'Untitled task', priority: backdrop.querySelector('#qcPriority').value,
        status:'todo', dueDate: backdrop.querySelector('#qcDue').value, progress:0, subtasks:[] }, `Task "${title||'Untitled task'}" created`);
    } else if(type === 'link'){
      const url = backdrop.querySelector('#qcUrl').value.trim();
      if(!url){ toast('Add a URL'); return; }
      finish('links', { topicId, url, title: title||url, platform: detectPlatform(url) }, `Link saved`);
    } else if(type === 'location'){
      const url = backdrop.querySelector('#qcUrl').value.trim();
      finish('locations', { topicId, name: title||'Untitled location', type: backdrop.querySelector('#qcType').value, mapsUrl:url, address:'', notes:'' }, `Location "${title||'Untitled location'}" saved`);
    } else if(type === 'reminder'){
      // Reminders are their own table (not a task) so they can carry repeat/priority and drive browser notifications.
      requestNotificationPermissionOnce();
      finish('reminders', { topicId, title: title||'Reminder', date: backdrop.querySelector('#qcDue').value,
        time: backdrop.querySelector('#qcTime').value, priority: backdrop.querySelector('#qcPriority').value,
        repeat: backdrop.querySelector('#qcRepeat').value, notified:false }, `Reminder set`, true);
    } else if(type === 'voice'){
      const preview = backdrop.querySelector('#recPreview');
      if(!preview.dataset.blobUrl){ toast('Record something first'); return; }
      setBusy(true);
      const blob = await (await fetch(preview.dataset.blobUrl)).blob();
      const path = `${RAF.currentUser().id}/voice/${newId()}.webm`;
      const url = await storageUpload('media', path, blob);
      setBusy(false);
      if(!url){ toast('Upload failed — check your connection'); return; }
      finish('voiceNotes', { topicId, name: title||'Voice note', dataUrl: url }, `Voice note saved`);
    } else if(type === 'image' || type === 'screenshot'){
      const fileInput = backdrop.querySelector('#qcFile');
      const file = fileInput.files[0];
      if(!file){ toast('Choose a file'); return; }
      setBusy(true);
      const path = `${RAF.currentUser().id}/${type}/${newId()}-${file.name}`;
      const url = await storageUpload('media', path, file);
      setBusy(false);
      if(!url){ toast('Upload failed — check your connection'); return; }
      finish('media', { topicId, type, name: title||file.name, dataUrl: url, caption:title }, `${type==='image'?'Image':'Screenshot'} uploaded`);
    } else if(type === 'video'){
      const fileInput = backdrop.querySelector('#qcFile');
      const url = backdrop.querySelector('#qcUrl').value.trim();
      const file = fileInput.files[0];
      if(file){
        setBusy(true);
        const path = `${RAF.currentUser().id}/video/${newId()}-${file.name}`;
        const uploadedUrl = await storageUpload('media', path, file);
        setBusy(false);
        if(!uploadedUrl){ toast('Upload failed — check your connection'); return; }
        finish('media', { topicId, type:'video', name:title||file.name, dataUrl: uploadedUrl, caption:title }, 'Video uploaded');
      } else if(url){
        finish('media', { topicId, type:'video', name:title||url, url, caption:title }, 'Video link saved');
      } else { toast('Choose a file or paste a link'); }
    }
  });
}

function detectPlatform(url){
  const map = { 'youtube.com':'YouTube','youtu.be':'YouTube','instagram.com':'Instagram','facebook.com':'Facebook','twitter.com':'Twitter','x.com':'Twitter','reddit.com':'Reddit','pinterest.com':'Pinterest','maps.google.com':'Google Maps','goo.gl':'Google Maps' };
  for(const k in map) if(url.includes(k)) return map[k];
  return 'Website';
}
function platformIcon(platform){
  const map = { 'YouTube':'🎥','Instagram':'📸','Facebook':'📘','Twitter':'🐦','Reddit':'🤖','Pinterest':'📌','Google Maps':'📍' };
  return map[platform] || '🔗';
}

function initQuickCaptureFab(defaultTopicId){
  const fab = document.getElementById('quickCaptureFab');
  if(!fab) return;
  fab.addEventListener('click', () => {
    const html = `
      <div class="modal-header"><h3>⚡ Quick Capture</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
      <div class="modal-body">${renderQuickCaptureGrid()}</div>`;
    const backdrop = openModal(html);
    backdrop.querySelector('#mClose').addEventListener('click', closeModal);
    bindQuickCaptureGrid(backdrop, () => { if(window.onQuickCaptureDone) window.onQuickCaptureDone(); });
    backdrop.querySelectorAll('[data-qc]').forEach(b => b.addEventListener('click', () => {
      // re-open with default topic context if on a topic page
    }, {once:true}));
  });
}

/* ---------------- Spotlight Search Overlay ---------------- */
function initSearchOverlay(){
  const trigger = document.getElementById('searchTrigger');
  if(trigger){
    trigger.addEventListener('click', () => window.location.href = 'search.html');
  }
  document.addEventListener('keydown', (e) => {
    if((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==='k'){
      e.preventDefault();
      window.location.href = 'search.html';
    }
  });
}

/* ---------------- Confirm dialog ---------------- */
function confirmDialog(message, onYes){
  const html = `
    <div class="modal-header"><h3>Are you sure?</h3></div>
    <div class="modal-body"><p style="font-size:13.5px;color:var(--text-secondary);">${escapeHtml(message)}</p></div>
    <div class="modal-footer"><button class="btn btn-secondary" id="cdNo">Cancel</button><button class="btn btn-danger" id="cdYes">${ICONS.trash} Delete</button></div>`;
  const backdrop = openModal(html);
  backdrop.querySelector('#cdNo').addEventListener('click', closeModal);
  backdrop.querySelector('#cdYes').addEventListener('click', () => { closeModal(); onYes(); });
}

/* ---------------- Account menu (profile photo + dropdown) ----------------
   Appended into the topbar of every page that calls initShell(). Shows the
   user's avatar; clicking it opens a dropdown with Profile, Settings,
   Theme, Backup, Export, Import and About — per the account menu spec. */
function renderAccountMenu(){
  const topbar = document.querySelector('.topbar');
  if(!topbar) return;

  // avoid duplicating the menu if this ever runs twice on the same page
  const existing = document.getElementById('accountMenuWrap');
  if(existing) existing.remove();

  const wrap = document.createElement('div');
  wrap.id = 'accountMenuWrap';
  wrap.style.position = 'relative';
  wrap.style.marginLeft = 'auto'; // always pins the avatar to the top-right corner, regardless of what else is in this page's topbar
  wrap.style.paddingLeft = '10px';
  wrap.style.flexShrink = '0';
  wrap.innerHTML = `<button class="icon-btn" id="accountMenuBtn" style="width:38px;height:38px;padding:0;" title="Account">${renderAvatarHTML(30)}</button>`;
  topbar.appendChild(wrap);

  const btn = wrap.querySelector('#accountMenuBtn');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const openDropdown = document.getElementById('accountDropdown');
    openDropdown ? closeAccountMenu() : openAccountMenu(wrap);
  });
}

function openAccountMenu(wrap){
  const profile = RAF.getProfile();
  const curTheme = (RAF.settings && RAF.settings.theme) || 'system';
  const dd = document.createElement('div');
  dd.id = 'accountDropdown';
  dd.className = 'account-dropdown fade-in';
  dd.innerHTML = `
    <div class="account-dropdown-head">
      ${renderAvatarHTML(40)}
      <div style="overflow:hidden;">
        <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(profile?profile.fullName:'Guest')}</div>
        <div style="font-size:11.5px;color:var(--text-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">@${escapeHtml(profile?profile.username:'guest')}</div>
      </div>
    </div>
    <div class="account-dropdown-item" data-go="settings.html">${ICONS.contacts} Profile</div>
    <div class="account-dropdown-item" data-go="settings.html">${ICONS.settings} Settings</div>
    <div class="account-dropdown-sep"></div>
    <div class="account-dropdown-label">Theme</div>
    <div class="theme-segmented">
      <span class="seg ${curTheme==='light'?'active':''}" data-theme-pick="light">${ICONS.sun} Light</span>
      <span class="seg ${curTheme==='dark'?'active':''}" data-theme-pick="dark">${ICONS.moon} Dark</span>
      <span class="seg ${curTheme==='system'?'active':''}" data-theme-pick="system">System</span>
    </div>
    <div class="account-dropdown-sep"></div>
    <div class="account-dropdown-item" data-go="settings.html">${ICONS.storage} Backup</div>
    <div class="account-dropdown-item" id="ddExport">${ICONS.download} Export</div>
    <div class="account-dropdown-item" id="ddImport">${ICONS.upload} Import</div>
    <div class="account-dropdown-sep"></div>
    <div class="account-dropdown-item" id="ddAbout">${ICONS.ai} About</div>
    <div class="account-dropdown-sep"></div>
    <div class="account-dropdown-item" id="ddLogout" style="color:var(--danger);">${ICONS.close} Log Out</div>
  `;
  wrap.appendChild(dd);

  dd.querySelectorAll('[data-go]').forEach(item => item.addEventListener('click', () => window.location.href = item.dataset.go));
  dd.querySelectorAll('[data-theme-pick]').forEach(seg => seg.addEventListener('click', (e) => {
    e.stopPropagation();
    setTheme(seg.dataset.themePick);
    dd.querySelectorAll('[data-theme-pick]').forEach(s=>s.classList.toggle('active', s===seg));
  }));
  dd.querySelector('#ddExport').addEventListener('click', () => { exportBackupFile(); closeAccountMenu(); });
  dd.querySelector('#ddImport').addEventListener('click', () => { closeAccountMenu(); triggerImportBackup(); });
  dd.querySelector('#ddAbout').addEventListener('click', () => { closeAccountMenu(); openAboutModal(); });
  dd.querySelector('#ddLogout').addEventListener('click', async () => {
    closeAccountMenu();
    await authSignOut();
    window.location.href = 'login.html';
  });

  // close when clicking anywhere outside the dropdown
  setTimeout(() => document.addEventListener('click', outsideAccountMenuHandler), 0);
}
function outsideAccountMenuHandler(e){
  const dd = document.getElementById('accountDropdown');
  if(dd && !dd.contains(e.target)) closeAccountMenu();
}
function closeAccountMenu(){
  const dd = document.getElementById('accountDropdown');
  if(dd) dd.remove();
  document.removeEventListener('click', outsideAccountMenuHandler);
}

/* Shared Export/Import used by both the account menu and the Settings page */
function exportBackupFile(){
  const data = RAF.exportJSON();
  const blob = new Blob([data], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `raf-space-backup-${RAF.daysFromNow(0)}.json`;
  a.click();
  toast('Backup exported');
}
function triggerImportBackup(){
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json';
  input.addEventListener('change', () => {
    const file = input.files[0];
    if(!file) return;
    const html = `<div class="modal-header"><h3>Import Backup?</h3></div>
      <div class="modal-body"><p style="font-size:13.5px;color:var(--text-secondary);">This replaces everything currently stored in RAF SPACE with the contents of "${escapeHtml(file.name)}".</p></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="mConfirm">Import &amp; Replace</button></div>`;
    const b = openModal(html);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#mConfirm').addEventListener('click', () => {
      const reader = new FileReader();
      reader.onload = async () => {
        const ok = await RAF.importJSON(reader.result);
        if(ok){ toast('Backup imported'); closeModal(); setTimeout(()=>window.location.href='dashboard.html', 500); }
        else toast('Import failed — invalid file');
      };
      reader.readAsText(file);
    });
  });
  input.click();
}
function openAboutModal(){
  const html = `
    <div class="modal-header"><h3>About RAF SPACE</h3><span class="icon-btn" id="mClose">${ICONS.close}</span></div>
    <div class="modal-body" style="text-align:center; padding-top: var(--s-2);">
      <div class="brand-mark" style="width:56px;height:56px;margin:0 auto 14px;">${ICONS.logo}</div>
      <h3 style="font-size:18px;">RAF SPACE</h3>
      <p style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">My Second Brain</p>
      <p style="font-size:13px;color:var(--text-secondary);margin-top:16px;line-height:1.6;">Your personal workspace for notes, planning, media, locations and budgets — securely synced to your account via Supabase, so it's the same on every device.</p>
    </div>
    <div class="modal-footer" style="justify-content:center;"><button class="btn btn-secondary" id="mOk">Close</button></div>`;
  const b = openModal(html);
  b.querySelector('#mClose').addEventListener('click', closeModal);
  b.querySelector('#mOk').addEventListener('click', closeModal);
}

/* ---------------- Page init bootstrap ----------------
   Every real page calls: `const ok = await initShell('pageId'); if(!ok) return;`
   This awaits RAF.init() (which loads the signed-in user's data from
   Supabase), redirects to login.html if there's no session, and only
   then paints the sidebar/topbar/account menu. Returns false when it
   redirected, so the caller knows to stop running page-specific code. */
async function initShell(activeNav){
  await RAF.init();
  if(!RAF.currentUser()){
    window.location.href = 'login.html';
    return false;
  }
  initTheme();
  renderSidebar(activeNav);
  initMobileNav();
  initSearchOverlay();
  initQuickCaptureFab();
  renderAccountMenu();
  startReminderScheduler(); // checks due reminders + shows browser notifications while any RAF SPACE tab is open
  return true;
}
