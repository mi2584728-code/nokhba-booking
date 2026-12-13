/* أداء كل مدرس: عدد الحصص، الحضور، متوسط الكويز، وتقييم الشهر.
   كله محسوب من بيانات المركز، مفيش أرقام مخترعة. */

const data = loadStore();
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function monthLabel(key) {
  const parts = key.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
}

function monthsWithData() {
  const keys = {};
  data.bookings.forEach(function (booking) {
    keys[String(booking.createdAt || '').slice(0, 7)] = true;
  });

  return Object.keys(keys).filter(Boolean).sort().reverse();
}

function teacherNames() {
  const names = {};
  data.sessions.forEach(function (session) {
    if (session.teacher) {
      names[session.teacher] = true;
    }
  });

  return Object.keys(names).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
}

function teacherStats(name, monthKey) {
  const sessionIds = data.sessions.filter(function (session) {
    return session.teacher === name;
  }).map(function (session) { return session.id; });

  const bookings = data.bookings.filter(function (booking) {
    if (sessionIds.indexOf(booking.sessionId) === -1) {
      return false;
    }

    return monthKey ? String(booking.createdAt || '').slice(0, 7) === monthKey : true;
  });

  const present = bookings.filter(function (b) { return b.attended === true; }).length;
  const absent = bookings.filter(function (b) { return b.attended === false; }).length;
  const marked = present + absent;

  const attempts = (data.attempts || []).filter(function (attempt) {
    if (sessionIds.indexOf(attempt.sessionId) === -1) {
      return false;
    }

    return monthKey ? String(attempt.at || '').slice(0, 7) === monthKey : true;
  });

  const quizAvg = attempts.length
    ? Math.round(attempts.reduce(function (sum, attempt) {
      return sum + (attempt.total ? attempt.score / attempt.total : 0);
    }, 0) / attempts.length * 100)
    : null;

  const collected = bookings.reduce(function (sum, booking) { return sum + (booking.paid || 0); }, 0);
  const students = {};
  bookings.forEach(function (booking) { students[booking.studentId] = true; });

  return {
    sessions: sessionIds.length,
    bookings: bookings.length,
    present: present,
    absent: absent,
    rate: marked ? Math.round((present / marked) * 100) : null,
    quizAvg: quizAvg,
    quizzes: attempts.length,
    collected: collected,
    students: Object.keys(students).length,
    rating: teacherAverage(data, name, monthKey || '')
  };
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function card(name, stats) {
  const rate = stats.rate === null ? '—' : stats.rate + '%';

  return '<div class="t-card">' +
    '<h2>' + name + '</h2>' +
    '<p class="t-meta">' + stats.sessions + ' حصة في الجدول · ' + stats.students + ' طالب</p>' +
    (stats.rate === null ? '' : '<div class="t-bar"><span style="width:' + Math.min(stats.rate, 100) + '%"></span></div>') +
    '<div class="t-grid">' +
    '<div class="t-stat"><b>' + stats.bookings + '</b><small>حجز على حصصه</small></div>' +
    '<div class="t-stat"><b>' + rate + '</b><small>نسبة الحضور (' + stats.present + ' حاضر / ' + stats.absent + ' غايب)</small></div>' +
    '<div class="t-stat"><b>' + (stats.quizAvg === null ? '—' : stats.quizAvg + '%') + '</b><small>متوسط الكويز (' + stats.quizzes + ' محاولة)</small></div>' +
    '<div class="t-stat"><b>' + (stats.rating === null ? '—' : stats.rating + '/5') + '</b><small>تقييم الشهر</small></div>' +
    '<div class="t-stat"><b>' + money(stats.collected) + '</b><small>محصل على حصصه</small></div>' +
    '</div>' +
    '</div>';
}

function render() {
  const monthKey = byId('t-month').value;
  const names = teacherNames();

  if (!names.length) {
    byId('t-list').innerHTML = '<div class="t-card"><div class="t-empty">مفيش مدرسين في الجدول.</div></div>';
    return;
  }

  const rows = names.map(function (name) {
    return { name: name, stats: teacherStats(name, monthKey) };
  }).sort(function (a, b) { return b.stats.bookings - a.stats.bookings; });

  byId('t-list').innerHTML = rows.map(function (row) {
    return card(row.name, row.stats);
  }).join('');
}

function start() {
  const months = monthsWithData();
  const current = String(todayKey()).slice(0, 7);
  const options = months.slice();

  if (options.indexOf(current) === -1) {
    options.unshift(current);
  }

  byId('t-month').innerHTML = '<option value="">كل الشهور</option>' +
    options.map(function (key) {
      return '<option value="' + key + '"' + (key === current ? ' selected' : '') + '>' + monthLabel(key) + '</option>';
    }).join('');

  render();
  byId('t-month').addEventListener('change', render);
  byId('t-print').addEventListener('click', function () { window.print(); });
}

start();
