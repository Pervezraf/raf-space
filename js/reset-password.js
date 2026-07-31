/* ============================================================
   RAF SPACE — reset-password.js
   The emailed reset link lands here with a recovery token in the URL;
   supabase-js parses it automatically and fires a PASSWORD_RECOVERY
   auth event with a temporary session we can use to set a new password.
   ============================================================ */
(function(){
  const sub = document.getElementById('resetSub');
  const form = document.getElementById('resetForm');
  const newPasswordInput = document.getElementById('newPassword');
  const confirmInput = document.getElementById('confirmPassword');
  const errorBox = document.getElementById('authError');
  const successBox = document.getElementById('authSuccess');
  const resetBtn = document.getElementById('resetBtn');

  function revealForm(){
    sub.textContent = 'Enter a new password below.';
    form.style.display = 'block';
  }

  const client = getSupabaseClient();
  client.auth.onAuthStateChange((event) => { if(event === 'PASSWORD_RECOVERY') revealForm(); });
  // fallback in case the event fired before this listener attached
  client.auth.getSession().then(({data}) => { if(data.session) revealForm(); });
  setTimeout(() => { if(form.style.display === 'none') sub.textContent = 'This reset link is invalid or has expired — request a new one from the login page.'; }, 3000);

  function strength(pw){
    let score = 0;
    if(pw.length >= 8) score++;
    if(/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if(/[0-9]/.test(pw)) score++;
    if(/[^A-Za-z0-9]/.test(pw)) score++;
    return Math.min(3, score);
  }
  newPasswordInput.addEventListener('input', () => {
    const bars = document.querySelectorAll('#pwStrength span');
    const s = strength(newPasswordInput.value);
    bars.forEach((b,i) => { b.className=''; if(i<s) b.classList.add(s===1?'on-weak':s===2?'on-medium':'on-strong'); });
  });

  resetBtn.addEventListener('click', async () => {
    errorBox.classList.remove('show'); successBox.classList.remove('show');
    const pw = newPasswordInput.value, confirm = confirmInput.value;
    if(pw.length < 8){ errorBox.textContent = 'Password must be at least 8 characters.'; errorBox.classList.add('show'); return; }
    if(pw !== confirm){ errorBox.textContent = 'Passwords do not match.'; errorBox.classList.add('show'); return; }

    resetBtn.disabled = true; resetBtn.textContent = 'Updating…';
    const { error } = await authUpdatePassword(pw);
    resetBtn.disabled = false; resetBtn.textContent = 'Update Password';

    if(error){ errorBox.textContent = error.message; errorBox.classList.add('show'); return; }
    successBox.textContent = 'Password updated! Taking you to your dashboard…';
    successBox.classList.add('show');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
  });
})();
