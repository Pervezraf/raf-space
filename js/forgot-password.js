/* ============================================================
   RAF SPACE — forgot-password.js
   ============================================================ */
(function(){
  const emailInput = document.getElementById('email');
  const errorBox = document.getElementById('authError');
  const successBox = document.getElementById('authSuccess');
  const sendBtn = document.getElementById('sendBtn');

  sendBtn.addEventListener('click', async () => {
    errorBox.classList.remove('show'); successBox.classList.remove('show');
    const email = emailInput.value.trim();
    if(!email){ errorBox.textContent = 'Enter your email.'; errorBox.classList.add('show'); return; }

    sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    const { error } = await authSendPasswordReset(email);
    sendBtn.disabled = false; sendBtn.textContent = 'Send Reset Link';

    // Always show success-style copy here, regardless of whether the email is registered —
    // this is standard practice so the form itself can't be used to discover which emails exist.
    successBox.textContent = "If an account exists for that email, we've sent a password reset link. Check your inbox.";
    successBox.classList.add('show');
  });

  emailInput.addEventListener('keydown', (e) => { if(e.key === 'Enter') sendBtn.click(); });
})();
