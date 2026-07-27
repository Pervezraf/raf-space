/* ============================================================
   RAF SPACE — onboarding.js
   First-run profile setup. Runs once; onboarding.html is skipped
   automatically on future visits once a profile exists.
   ============================================================ */
(function(){

  // if a profile already exists, this screen has nothing left to do
  if(RAF.hasProfile()){
    window.location.href = 'dashboard.html';
    return;
  }

  let photoDataUrl = null; // set once the user picks & crops a photo
  let usernameTouchedManually = false; // stop auto-filling username once the user edits it directly

  const photoCircle = document.getElementById('photoCircle');
  const photoInput = document.getElementById('photoInput');
  const photoPlaceholder = document.getElementById('photoPlaceholder');
  const fullNameInput = document.getElementById('fullName');
  const usernameInput = document.getElementById('username');
  const usernameError = document.getElementById('usernameError');
  const bioInput = document.getElementById('bio');

  /* ---- Photo upload: click the circle, crop to a square, preview as a circle ---- */
  photoCircle.addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if(!file) return;
    cropImageToSquareDataURL(file, 256, (dataUrl) => {
      if(!dataUrl){ toast('Could not read that image'); return; }
      photoDataUrl = dataUrl;
      photoPlaceholder.style.display = 'none';
      photoCircle.innerHTML = `<img src="${dataUrl}" alt="Profile photo">`;
    });
  });

  /* ---- Username auto-suggested from Full Name, editable at any time ---- */
  function slugify(name){
    return name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,20) || 'user';
  }
  fullNameInput.addEventListener('input', () => {
    if(!usernameTouchedManually) usernameInput.value = slugify(fullNameInput.value);
  });
  usernameInput.addEventListener('input', () => {
    usernameTouchedManually = true;
    const valid = /^[a-z0-9_]*$/.test(usernameInput.value);
    usernameError.classList.toggle('show', !valid && usernameInput.value.length > 0);
  });

  /* ---- Submit: validate, save profile, head into the app ---- */
  document.getElementById('startBtn').addEventListener('click', () => {
    const fullName = fullNameInput.value.trim();
    let username = usernameInput.value.trim().toLowerCase();

    if(!fullName){ toast('Enter your name to continue'); fullNameInput.focus(); return; }
    if(!username){ username = slugify(fullName); }
    if(!/^[a-z0-9_]+$/.test(username)){ toast('Fix your username first'); usernameInput.focus(); return; }

    RAF.saveProfile({
      photo: photoDataUrl,
      fullName,
      username,
      bio: bioInput.value.trim()
    });

    toast(`Welcome, ${fullName.split(' ')[0]}!`);
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 500);
  });

  // Enter key anywhere in the form submits, like a normal sign-up form
  document.querySelectorAll('.onboard-card input, .onboard-card textarea').forEach(el => {
    el.addEventListener('keydown', (e) => { if(e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') document.getElementById('startBtn').click(); });
  });
})();
