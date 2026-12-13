/* جدول الأسبوع: كل حصص السنتر في صفحة واحدة، أو حصص مدرس واحد.
   الحصص في store.js ليها day (0 = الأحد … 6 = السبت) وtime نص زي «4:00 م». */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const DAYS = [6, 0, 1, 2, 3, 4, 5];
const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

let teacherFilter = params.get('teacher') || '';

function byId(id) {
  return document.getElementById(id);
}

/* «4:30 م» → 16:30 عشان الترتيب يطلع صح */
function minutesOf(text) {
  const match = String(text || '').match(/(\d{1,2}):(\d{2})\s*([صم]|AM|PM)?/);

  if (!match) {
    return 0;
  }

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const suffix = match[3] || '';

  if ((suffix === 'م' || suffix === 'PM') && hour < 12) {
    hour += 12;
  }

  if ((suffix === 'ص' || suffix === 'AM') && hour === 12) {
    hour = 0;
  }

  return hour * 60 + minute;
}

function activeSessions() {
  return data.sessions.filter(function (session) {
    return !session.archived;
  });
}

function teachers() {
  const names = activeSessions().map(function (session) {
    return session.teacher;
  });

  return Array.from(new Set(names)).sort();
}

function booked(sessionId) {
  return data.bookings.filter(function (booking) {
    return booking.sessionId === sessionId;
  }).length;
}

function sessionsFor(day) {
  return activeSessions()
    .filter(function (session) {
      return session.day === day && (!teacherFilter || session.teacher === teacherFilter);
    })
    .sort(function (a, b) {
      return minutesOf(a.time) - minutesOf(b.time);
    });
}

function rowHtml(session) {
  const seats = booked(session.id);
  const fill = Math.min(100, Math.round((seats / session.capacity) * 100));

  return '<tr>' +
    '<td data-label="الوقت">' + session.time + '</td>' +
    '<td data-label="الحصة">' + session.subject + ' — ' + session.grade + '</td>' +
    '<td data-label="المدرس">' + session.teacher + '</td>' +
    '<td data-label="القاعة">' + roomName(data, session) + '</td>' +
    '<td data-label="الحجز">' + seats + ' من ' + session.capacity + ' (' + fill + '%)</td>' +
    '</tr>';
}

function dayBlock(day) {
  const rows = sessionsFor(day);

  if (!rows.length) {
    return '';
  }

  return '<h3 class="report-sub">' + DAY_NAMES[day] + ' <small>(' + rows.length + ' حصة)</small></h3>' +
    '<table><thead><tr><th>الوقت</th><th>الحصة</th><th>المدرس</th><th>القاعة</th><th>الحجز</th></tr></thead>' +
    '<tbody>' + rows.map(rowHtml).join('') + '</tbody></table>';
}

function totalSessions() {
  return DAYS.reduce(function (sum, day) {
    return sum + sessionsFor(day).length;
  }, 0);
}

function render() {
  const options = ['<option value="">كل المدرسين</option>'].concat(teachers().map(function (name) {
    const selected = name === teacherFilter ? ' selected' : '';
    return '<option value="' + name + '"' + selected + '>' + name + '</option>';
  })).join('');

  const body = DAYS.map(dayBlock).join('');

  byId('timetable').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>جدول الأسبوع</h1><p>' +
    (teacherFilter || 'السنتر كله') + ' · ' + totalSessions() + ' حصة</p></div>' +
    '</header>' +

    '<div class="student-block no-print">' +
    '<div class="month-picker"><label for="teacher-select">المدرس</label>' +
    '<select id="teacher-select">' + options + '</select></div>' +
    '</div>' +

    (body || '<div class="empty">مفيش حصص متسجلة' + (teacherFilter ? ' للمدرس ده' : '') + '.</div>') +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  const select = byId('teacher-select');

  if (select) {
    select.addEventListener('change', function (event) {
      teacherFilter = event.target.value;
      const url = 'timetable.html' + (teacherFilter ? '?teacher=' + encodeURIComponent(teacherFilter) : '');
      window.history.replaceState(null, '', url);
      render();
    });
  }
}

function start() {
  render();

  const button = byId('print-timetable');

  if (button) {
    button.addEventListener('click', function () {
      window.print();
    });
  }
}

start();
