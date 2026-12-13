/* سجل الدخول والخروج التلقائي:
   - كل دخول بيتسجل في data.logins (آخر ٢٠٠ دخول).
   - الخروج التلقائي بيقفل الجلسة بعد مدة سكون بتتظبط من الإعدادات (صفر = مقفول). */

const SESSION_ACTIVITY_KEY = 'nokhba.activityAt';

function logLogin(data, session) {
  if (!session) return null;

  data.logins = data.logins || [];
  data.logins.push({
    role: session.role,
    label: session.label,
    email: session.email || '',
    at: session.at || new Date().toISOString()
  });

  if (data.logins.length > 200) {
    data.logins = data.logins.slice(-200);
  }

  saveStore(data);

  return data.logins[data.logins.length - 1];
}

function recentLogins(data, limit) {
  return (data.logins || []).slice().reverse().slice(0, limit || 10);
}

function sessionIdleMinutes(data) {
  const value = Number(data && data.settings && data.settings.sessionIdleMinutes);
  return value > 0 ? value : 0;
}

function markActivity() {
  localStorage.setItem(SESSION_ACTIVITY_KEY, String(Date.now()));
}

/* لو الجلسة قعدت من غير حركة أكتر من المدة المظبوطة، بتتقفل وبترجع لصفحة الدخول. */
function enforceIdle(data) {
  const limit = sessionIdleMinutes(data);

  if (!limit) return false;
  if (!currentSession()) return false;

  const raw = Number(localStorage.getItem(SESSION_ACTIVITY_KEY) || 0);

  if (!raw) {
    markActivity();
    return false;
  }

  const idle = (Date.now() - raw) / 60000;

  if (idle < limit) return false;

  signOut();
  localStorage.removeItem(SESSION_ACTIVITY_KEY);
  window.location.href = 'login.html';

  return true;
}
