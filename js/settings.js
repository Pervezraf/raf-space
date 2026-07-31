/* ============================================================
   RAF SPACE — settings.js
   Profile editing (with interactive photo crop), account email/
   password changes, notification permission, Light/Dark/System
   appearance, storage stats, backup export/import, and the
   destructive "erase all my data" action.
   ============================================================ */
(async function(){
  const ok = await initShell('settings'); if(!ok) return;
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;

  /* ================= PROFILE ================= */
  let pendingPhotoBlob = null; // holds a newly-cropped photo until Save is pressed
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

  photoCircle.addEventListener('click', () => photoInput.click());
  document.getElementById('changePhotoBtn').addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if(!file) return;
    // interactive drag+zoom cropper (see app.js) — forces a 1:1 square, outputs a Blob ready to upload
    openImageCropper(file, (blob) => {
      pendingPhotoBlob = blob;
      photoCircle.innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="Profile photo">`;
    });
  });

  document.getElementById('saveProfileBtn').addEventListener('click', async () => {
    const fullName = fullNameInput.value.trim();
    const username = usernameInput.value.trim().toLowerCase();
    if(!fullName){ toast('Enter your name'); fullNameInput.focus(); return; }
    if(!/^[a-z0-9_]+$/.test(username)){ toast('Username must be lowercase letters, numbers or underscores'); usernameInput.focus(); return; }

    const patch = { fullName, username, bio: bioInput.value.trim() };

    if(pendingPhotoBlob){
      const path = `${RAF.currentUser().id}/avatar.jpg`;
      const url = await storageUpload('avatars', path, pendingPhotoBlob);
      if(url) patch.photo = url;
      else toast('Photo upload failed — profile text was still saved');
    }

    RAF.saveProfile(patch);
    pendingPhotoBlob = null;
    // profile appears in the sidebar and topbar account menu — refresh both instantly, everywhere on this page
    renderSidebar('settings');
    renderAccountMenu();
    toast('Profile updated');
  });

  /* ================= ACCOUNT — email & password ================= */
  const emailInput = document.getElementById('settingsEmail');
  emailInput.value = (RAF.currentUser() && RAF.currentUser().email) || '';

  document.getElementById('saveEmailBtn').addEventListener('click', async () => {
    const newEmail = emailInput.value.trim();
    if(!newEmail || newEmail === RAF.currentUser().email){ toast('Enter a different email'); return; }
    const { error } = await authUpdateEmail(newEmail);
    if(error){ toast(error.message); return; }
    toast('Check your new email to confirm the change');
  });

  document.getElementById('changePasswordBtn').addEventListener('click', async () => {
    const pw = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmNewPassword').value;
    if(pw.length < 8){ toast('Password must be at least 8 characters'); return; }
    if(pw !== confirm){ toast('Passwords do not match'); return; }
    const { error } = await authUpdatePassword(pw);
    if(error){ toast(error.message); return; }
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmNewPassword').value = '';
    toast('Password changed');
  });

  /* ================= NOTIFICATIONS ================= */
  function renderNotifStatus(){
    const statusText = document.getElementById('notifStatusText');
    const btn = document.getElementById('enableNotifBtn');
    if(!('Notification' in window)){
      statusText.textContent = 'Not supported in this browser.';
      btn.style.display = 'none';
      return;
    }
    if(Notification.permission === 'granted'){ statusText.textContent = 'Enabled — reminders will notify you.'; btn.style.display='none'; }
    else if(Notification.permission === 'denied'){ statusText.textContent = 'Blocked — enable notifications for this site in your browser settings.'; btn.style.display='none'; }
    else { statusText.textContent = 'Not enabled yet.'; btn.style.display='inline-flex'; }
  }
  renderNotifStatus();
  document.getElementById('enableNotifBtn').addEventListener('click', () => {
    Notification.requestPermission().then(() => { RAF.saveSettings({ notificationsAsked:true }); renderNotifStatus(); });
  });

  /* ================= APPEARANCE (Light / Dark / System) ================= */
  function paintThemeCards(){
    const current = (RAF.settings && RAF.settings.theme) || 'system';
    document.querySelectorAll('.theme-option').forEach(card => card.classList.toggle('picked', card.dataset.themeOption === current));
  }
  paintThemeCards();
  document.querySelectorAll('.theme-option').forEach(card => {
    card.addEventListener('click', () => { setTheme(card.dataset.themeOption); paintThemeCards(); });
  });

  /* ================= STORAGE ================= */
  function renderStorage(){
    const bytes = RAF.storageBytes();
    const kb = (bytes/1024).toFixed(1);
    document.getElementById('storageInfo').innerHTML = `
      <div style="font-size:13px; color:var(--text-secondary); margin-bottom:14px;">Synced to your account · roughly ${kb} KB of data</div>
      <div class="grid grid-4">
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('topics').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Topics</div></div>
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('notes').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Notes</div></div>
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('tasks').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Tasks</div></div>
        <div><div style="font-size:20px;font-weight:800;">${RAF.all('media').length}</div><div style="font-size:11.5px;color:var(--text-secondary);">Media files</div></div>
      </div>`;
  }
  renderStorage();
  RAF.onChange(renderStorage);

  /* ================= BACKUP (Export / Import) =================
     Shares logic with the account-menu dropdown — see exportBackupFile()/
     triggerImportBackup() in app.js — so a backup from either place behaves identically. */
  document.getElementById('exportBtn').addEventListener('click', exportBackupFile);
  document.getElementById('importBtn').addEventListener('click', triggerImportBackup);

  /* ================= RESET WEBSITE (erase data, keep the account) ================= */
  document.getElementById('resetBtn').addEventListener('click', () => {
    confirmDialog('Erase every topic, note, task, reminder and file in your account? Your login stays active. This cannot be undone.', async () => {
      await RAF.resetAll();
      toast('All data erased');
      setTimeout(() => window.location.href = 'dashboard.html', 600);
    });
  });
})();
