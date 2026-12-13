/* نسخة احتياطية يومية: بنحفظ صورة من البيانات في المتصفح نفسه، ونقدر نرجّع أي يوم منها.
   النسخ بتتحفظ في localStorage تحت nokhba.backup.<التاريخ> وبنحتفظ بآخر ٧ أيام. */

const BACKUP_PREFIX = 'nokhba.backup.';
const BACKUP_KEEP = 7;

function backupDates() {
  const dates = [];

  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);

    if (key && key.indexOf(BACKUP_PREFIX) === 0) {
      dates.push(key.slice(BACKUP_PREFIX.length));
    }
  }

  return dates.sort().reverse();
}

/* بياخد نسخة لليوم لو لسه مفيش نسخة بتاريخ النهاردة، وبينضّف الأقدم من ٧ أيام. */
function takeDailySnapshot(data, force) {
  const today = todayKey();
  const key = BACKUP_PREFIX + today;

  if (!force && localStorage.getItem(key)) {
    return { skipped: true, date: today };
  }

  localStorage.setItem(key, JSON.stringify({
    savedAt: new Date().toISOString(),
    data: data
  }));

  backupDates().slice(BACKUP_KEEP).forEach(function (date) {
    localStorage.removeItem(BACKUP_PREFIX + date);
  });

  return { date: today, skipped: false };
}

function readSnapshot(date) {
  const raw = localStorage.getItem(BACKUP_PREFIX + date);

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

function snapshotSummary(snapshot) {
  const data = snapshot && snapshot.data ? snapshot.data : {};

  return {
    students: (data.students || []).length,
    sessions: (data.sessions || []).length,
    bookings: (data.bookings || []).length,
    receipts: (data.receipts || []).length,
    savedAt: snapshot ? snapshot.savedAt : ''
  };
}

/* بيرجّع البيانات لليوم المختار وبيعمل نسخة من الوضع الحالي قبل الاسترجاع. */
function restoreSnapshot(date) {
  const snapshot = readSnapshot(date);

  if (!snapshot || !snapshot.data) return { error: 'مفيش نسخة بالتاريخ ده.' };

  const current = loadStore();

  takeDailySnapshot(current, true);

  saveStore(snapshot.data);

  return { restored: date, students: (snapshot.data.students || []).length };
}
