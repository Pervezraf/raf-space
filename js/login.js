/* ============================================================
   RAF SPACE — login.js
   ============================================================ */
(function(){

  // Already logged in? Skip straight to the dashboard.
  (async () => {
    const user = await authGetUser();
    if(user) window.location.href = 'dashboard.html';
  })();

  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const rememberMe = document.getElementById('rememberMe');
  const errorBox = document.getElementById('authError');
  const loginBtn = document.getElementById('loginBtn');

  function showError(msg){ errorBox.textContent = msg; errorBox.classList.add('show'); }
  function hideError(){ errorBox.classList.remove('show'); }

  async function doLogin(){
    hideError();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if(!email || !password){ showError('Enter your email and password.'); return; }

    loginBtn.disabled = true; loginBtn.textContent = 'Logging in…';
    const { data, error } = await authSignIn({ email, password, rememberMe: rememberMe.checked });
    loginBtn.disabled = false; loginBtn.textContent = 'Log In';

    if(error){
      // Supabase deliberately returns the same generic error for "wrong password" and
      // "no such account" (so attackers can't enumerate emails). We show the exact
      // copy the brief asked for by checking, ourselves, whether the account exists.
      if(error.code === 'invalid_credentials'){
        const exists = await emailLikelyExists(email);
        showError(exists ? 'Incorrect password. Please try again.' : 'Account not found.');
      } else {
        showError(error.message);
      }
      return;
    }
    window.location.href = 'dashboard.html';
  }

  // Supabase deliberately returns the same generic error for "wrong password" and
  // "no such account" (to prevent attackers enumerating registered emails). To show
  // the exact two messages the brief asks for, we call a tiny, safe Postgres function
  // (public.email_exists — see supabase/schema.sql) that only ever returns true/false,
  // with no side effects and no other account data exposed.
  async function emailLikelyExists(email){
    const client = getSupabaseClient();
    const { data, error } = await client.rpc('email_exists', { check_email: email });
    if(error) return true; // fail safe: if the check itself fails, fall back to the generic "incorrect password" message
    return !!data;
  }

  loginBtn.addEventListener('click', doLogin);
  [emailInput, passwordInput].forEach(el => el.addEventListener('keydown', (e) => { if(e.key === 'Enter') doLogin(); }));
})();
