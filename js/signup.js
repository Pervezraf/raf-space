/* ============================================================
   RAF SPACE — signup.js
   ============================================================ */
(function(){

  (async () => {
    const user = await authGetUser();
    if(user) window.location.href = 'dashboard.html';
  })();

  let croppedBlob = null;
  let usernameTouchedManually = false;

  const photoCircle = document.getElementById('photoCircle');
  const photoPlaceholder = document.getElementById('photoPlaceholder');
  const photoInput = document.getElementById('photoInput');
  const fullNameInput = document.getElementById('fullName');
  const usernameInput = document.getElementById('username');
  const usernameError = document.getElementById('usernameError');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmInput = document.getElementById('confirmPassword');
  const bioInput = document.getElementById('bio');
  const errorBox = document.getElementById('authError');
  const successBox = document.getElementById('authSuccess');
  const signupBtn = document.getElementById('signupBtn');

  function showError(msg){ successBox.classList.remove('show'); errorBox.textContent = msg; errorBox.classList.add('show'); }
  function hideError(){ errorBox.classList.remove('show'); }
  function showSuccess(msg){ errorBox.classList.remove('show'); successBox.textContent = msg; successBox.classList.add('show'); }

  /* ---- Photo: pick a file -> interactive crop modal -> preview as a circle ---- */
  photoCircle.addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if(!file) return;
    openImageCropper(file, (blob) => {
      croppedBlob = blob;
      photoPlaceholder.style.display = 'none';
      photoCircle.innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="Profile photo">`;
    });
  });

  /* ---- Username auto-suggested from name, validated live ---- */
  function slugify(name){
    return name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,20) || 'user';
  }
  fullNameInput.addEventListener('input', () => { if(!usernameTouchedManually) usernameInput.value = slugify(fullNameInput.value); });
  usernameInput.addEventListener('input', () => {
    usernameTouchedManually = true;
    const valid = /^[a-z0-9_]*$/.test(usernameInput.value);
    usernameError.classList.toggle('show', !valid && usernameInput.value.length > 0);
  });

  /* ---- Password strength meter (visual only — real validation happens on submit) ---- */
  function strength(pw){
    let score = 0;
    if(pw.length >= 8) score++;
    if(/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if(/[0-9]/.test(pw)) score++;
    if(/[^A-Za-z0-9]/.test(pw)) score++;
    return Math.min(3, score);
  }
  passwordInput.addEventListener('input', () => {
    const bars = document.querySelectorAll('#pwStrength span');
    const s = strength(passwordInput.value);
    bars.forEach((b,i) => {
      b.className = '';
      if(i < s){ b.classList.add(s===1?'on-weak':s===2?'on-medium':'on-strong'); }
    });
  });

  /* ---- Submit ---- */
  signupBtn.addEventListener('click', async () => {
    hideError();
    const fullName = fullNameInput.value.trim();
    let username = usernameInput.value.trim().toLowerCase();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirm = confirmInput.value;

    if(!fullName){ showError('Enter your full name.'); fullNameInput.focus(); return; }
    if(!username) username = slugify(fullName);
    if(!/^[a-z0-9_]+$/.test(username)){ showError('Fix your username first.'); usernameInput.focus(); return; }
    if(!email){ showError('Enter your email.'); emailInput.focus(); return; }
    if(password.length < 8){ showError('Password must be at least 8 characters.'); passwordInput.focus(); return; }
    if(password !== confirm){ showError('Passwords do not match.'); confirmInput.focus(); return; }

    signupBtn.disabled = true; signupBtn.textContent = 'Creating account…';
    const { data, error } = await authSignUp({ email, password, fullName, username, bio: bioInput.value.trim() });
    signupBtn.disabled = false; signupBtn.textContent = 'Create Account';

    if(error){ showError(error.message); return; }

    if(data.session){
      // email confirmation is OFF in this Supabase project — the account is ready immediately
      if(croppedBlob){
        const path = `${data.user.id}/avatar.jpg`;
        const url = await storageUpload('avatars', path, croppedBlob);
        if(url) await dbUpdate('profiles', data.user.id, { avatar_url: url });
      }
      toast(`Welcome, ${fullName.split(' ')[0]}!`);
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 500);
    } else {
      // email confirmation is ON — the profile row gets finished on first login (see ensureProfileExists).
      // The chosen photo can't be uploaded yet (no verified session to attach it to), so we ask them to add it after confirming.
      showSuccess(croppedBlob
        ? 'Account created! Check your email to confirm your address, then log in and add your photo in Settings.'
        : 'Account created! Check your email to confirm your address, then log in.');
      setTimeout(() => { window.location.href = 'login.html'; }, 3000);
    }
  });
})();
