/* ============================================================
   RAF SPACE — notifications.js
   Browser Notification permission + a lightweight in-tab scheduler
   that checks for due reminders and fires a notification + sound.
   No email/backend service — this only works while a RAF SPACE tab
   is open in the browser, per the spec.
   ============================================================ */

let reminderSchedulerStarted = false;

/* Ask for notification permission exactly once (tracked in Settings so
   we never nag the user again after they've answered either way). */
function requestNotificationPermissionOnce(){
  if(!('Notification' in window)) return;
  if(Notification.permission !== 'default') return; // already granted or denied
  if(RAF.settings && RAF.settings.notificationsAsked) return;
  Notification.requestPermission().then(() => {
    RAF.saveSettings({ notificationsAsked: true });
  });
}

/* A short, synthesized "ding" — no audio file to host, works offline/GitHub Pages. */
function playReminderSound(){
  try{
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.5);
  }catch(e){ /* Web Audio unsupported — silently skip the sound */ }
}

function nextRepeatDate(dateStr, repeat){
  const d = new Date(dateStr + 'T00:00:00');
  if(repeat === 'Daily') d.setDate(d.getDate()+1);
  else if(repeat === 'Weekly') d.setDate(d.getDate()+7);
  else if(repeat === 'Monthly') d.setMonth(d.getMonth()+1);
  return d.toISOString().slice(0,10);
}

/* Checks every reminder that's due (date+time <= now) and hasn't fired yet.
   Repeating reminders get rescheduled to their next occurrence instead of
   being deleted. Runs on an interval so it keeps working as the tab sits open. */
function checkDueReminders(){
  if(!('Notification' in window) || Notification.permission !== 'granted') return;
  const reminders = RAF.all('reminders');
  const now = new Date();
  reminders.forEach(r => {
    if(r.notified || !r.date) return;
    const due = new Date(`${r.date}T${r.time || '00:00'}:00`);
    if(due > now) return;

    const topic = RAF.find('topics', r.topicId);
    const n = new Notification(r.title || 'Reminder', {
      body: topic ? `${topic.icon} ${topic.name}` : 'RAF SPACE',
      tag: r.id,
    });
    n.onclick = () => { window.focus(); if(topic) window.location.href = `topic.html?id=${topic.id}`; };
    playReminderSound();

    if(r.repeat){
      RAF.update('reminders', r.id, { date: nextRepeatDate(r.date, r.repeat), notified:false });
    } else {
      RAF.update('reminders', r.id, { notified:true });
    }
  });
}

function startReminderScheduler(){
  if(reminderSchedulerStarted) return; // one interval per tab is enough
  reminderSchedulerStarted = true;
  checkDueReminders();
  setInterval(checkDueReminders, 30000); // check every 30s while this tab is open
}
