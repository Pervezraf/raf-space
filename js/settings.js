/* RAF SPACE — settings.js */
(function(){
  initShell('settings');
  document.getElementById('mobileNavToggle').innerHTML = ICONS.menu;

  function paintTheme(){
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    document.getElementById('lightOption').style.outline = theme==='light' ? '2px solid var(--primary)' : 'none';
    document.getElementById('darkOption').style.outline = theme==='dark' ? '2px solid var(--primary)' : 'none';
  }
  paintTheme();
  document.getElementById('lightOption').addEventListener('click', () => { document.documentElement.setAttribute('data-theme','light'); RAF.saveSettings({theme:'light'}); paintTheme(); });
  document.getElementById('darkOption').addEventListener('click', () => { document.documentElement.setAttribute('data-theme','dark'); RAF.saveSettings({theme:'dark'}); paintTheme(); });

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

  document.getElementById('exportBtn').addEventListener('click', () => {
    const data = RAF.exportJSON();
    const blob = new Blob([data], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `raf-space-backup-${RAF.daysFromNow(0)}.json`;
    a.click();
    toast('Backup exported');
  });

  document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if(!file) return;
    confirmImport(file);
  });
  function confirmImport(file){
    const html = `<div class="modal-header"><h3>Import Backup?</h3></div>
      <div class="modal-body"><p style="font-size:13.5px;color:var(--text-secondary);">This will replace everything currently stored in RAF SPACE with the contents of "${escapeHtml(file.name)}". Consider exporting a backup first.</p></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="mCancel">Cancel</button><button class="btn btn-primary" id="mConfirm">Import &amp; Replace</button></div>`;
    const b = openModal(html);
    b.querySelector('#mCancel').addEventListener('click', closeModal);
    b.querySelector('#mConfirm').addEventListener('click', () => {
      const reader = new FileReader();
      reader.onload = () => {
        if(RAF.importJSON(reader.result)){ toast('Backup imported'); closeModal(); setTimeout(()=>window.location.href='dashboard.html', 600); }
        else toast('Import failed — invalid file');
      };
      reader.readAsText(file);
    });
  }

  document.getElementById('resetBtn').addEventListener('click', () => {
    confirmDialog('Erase every topic, note, task and file? This cannot be undone.', () => {
      RAF.resetAll();
      toast('Everything erased');
      setTimeout(()=>window.location.href='dashboard.html', 600);
    });
  });
})();
