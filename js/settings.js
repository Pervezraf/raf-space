/* ============================================================
   RAF SPACE — settings.js
   Profile editing, Light/Dark/System appearance, storage stats,
   backup export/import and the destructive "reset everything".
   ============================================================ */
(function(){
  initShell('settings');
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;

  /* ================= PROFILE ================= */
  // Load the existing profile into the form fields on page open.
  let pendingPhoto = null; // holds a newly-cropped photo until Save is pressed
  const photoCircle = document.getElementById('settingsPhotoCircle');
  const photoPlaceholder = document.getElementById('settingsPhotoPlaceholder');
  const photoInput = document.getElementById('settingsPhotoInput');
  const fullNameInput = document.getElementById('settingsFullName');
  const usernameInput = document.getElementById('settingsUsername');
  const bioInput = document.getElementById('settingsBio');

  function loadProfileIntoForm(){
    const profile = RAF.getProfile() || {};
    fullNameInput.value = profile.fullName || '';
    usernameInput.value = profile.username || '';
    bioInput.value = profile.bio || '';
    if(profile.photo){
      photoPlaceholder.style.display = 'none';
      photoCircle.innerHTML = `<img src="${profile.photo}" alt="Profile photo">`;
    }
  }
  loadProfileIntoForm();

  // Clicking the circle or "Change Photo" both open the file picker.
  photoCircle.addEventListener('click', () => photoInput.click());
  document.getElementById('changePhotoBtn').addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if(!file) return;
    // crop to a square client-side, then preview as a circle (same helper used in onboarding)
    cropImageToSquareDataURL(file, 256, (dataUrl) => {
      if(!dataUrl){ toast('Could not read that image'); return; }
      pendingPhoto = dataUrl;
      photoCircle.innerHTML = `<img src="${dataUrl}" alt="Profile photo">`;
    });
  });

  document.getElementById('saveProfileBtn').addEventListener('click', () => {
    const fullName = fullNameInput.value.trim();
    const username = usernameInput.value.trim().toLowerCase();
    if(!fullName){ toast('Enter your name'); fullNameInput.focus(); return; }
    if(!/^[a-z0-9_]+$/.test(username)){ toast('Username must be lowercase letters, numbers or underscores'); usernameInput.focus(); return; }

    const patch = { fullName, username, bio: bioInput.value.trim() };
    if(pendingPhoto) patch.photo = pendingPhoto;
    RAF.saveProfile(patch);

    // profile appears in the sidebar and topbar account menu — refresh both instantly, everywhere on this page
    renderSidebar('settings');
    renderAccountMenu();
    toast('Profile updated');
  });

  /* ================= APPEARANCE (Light / Dark / System) ================= */
  function paintThemeCards(){
    const current = (RAF.settings && RAF.settings.theme) || 'system';
    document.querySelectorAll('.theme-option').forEach(card => {
      card.classList.toggle('picked', card.dataset.themeOption === current);
    });
  }
  paintThemeCards();
  document.querySelectorAll('.theme-option').forEach(card => {
    card.addEventListener('click', () => { setTheme(card.dataset.themeOption); paintThemeCards(); });
  });

  /* ================= STORAGE ================= */
  function renderStorage(){
    const bytes = RAF.storageBytes();
    const kb = (bytes/1024).toFixed(1);
    const pct = Math.min(100, Math.round((bytes/(5*1024*1024))*100));
    document.getElementById('storageInfo').innerHTML = `
      <div class="progress" style="margin-bottom:10px;"><div style="width:${pct}%"></div></div>
      <div style="font-size:13px; color:var(--text-secondary);">${kb} KB used in this browser's local storage (roughly ${pct}% of a 5MB budget)</div>
      <div class="grid grid-4" style="margin-top:16px;">
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('topics').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Topics</div></div>
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('notes').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Notes</div></div>
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('tasks').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Tasks</div></div>
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('media').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Media files</div></div>
      </div>`;
  }
  renderStorage();

  /* ================= BACKUP (Export / Import) =================
     Both share the exact same logic as the account-menu dropdown —
     see exportBackupFile()/triggerImportBackup() in app.js — so a
     backup made from either place behaves identically. */
  document.getElementById('exportBtn').addEventListener('click', exportBackupFile);
  document.getElementById('importBtn').addEventListener('click', triggerImportBackup);

  /* ================= DATA MANAGEMENT — reset everything ================= */
  document.getElementById('resetBtn').addEventListener('click', () => {
    confirmDialog('Erase every topic, note, task, file and your profile? This cannot be undone.', () => {
      RAF.resetAll();
      toast('Everything erased');
      // profile is gone too, so send the user back through onboarding
      setTimeout(()=>window.location.href='onboarding.html', 600);
    });
  });
})();
