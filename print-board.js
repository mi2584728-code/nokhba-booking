/* لوحة الطباعة السريعة: تختار يوم، فتطلع ورقة كشف حضور لكل حصة في اليوم ده. */

let data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

/* مفتاح التاريخ بالتوقيت المحلي. */
function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return date.getFullYear() + '-' + month + '-' + day;
}

/* الأيام السبعة الجاية من النهاردة. */
function nextDays(count) {
  const days = [];
  const start = new Date();

  for (let i = 0; i < count; i += 1) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    days.push({ date: day, weekday: day.getDay() });
  }

  return days;
}

function dayLabel(day) {
  return formatDay(day.weekday) + ' ' + day.date.getDate() + '/' + (day.date.getMonth() + 1);
}

/* حصص اليوم بترتيب الوقت، من غير المؤرشفة. */
function sessionsOfDay(weekday) {
  return data.sessions.filter(function (session) {
    return session.day === weekday && !session.archived;
  });
}

/* الطلبة المحجوزين في الحصة (من غير الملغي) بترتيب الاسم. */
function studentsOfSession(sessionId) {
  return bookingsOfSession(data, sessionId)
    .filter(function (booking) { return !booking.cancelled; })
    .map(function (booking) {
      return { booking: booking, student: findStudent(data, booking.studentId) };
    })
    .filter(function (row) { return row.student; })
    .sort(function (a, b) { return a.student.name.localeCompare(b.student.name, 'ar'); });
}

function sheetHtml(day, session, index, total) {
  const rows = studentsOfSession(session.id);

  const body = rows.length
    ? rows.map(function (row, i) {
        return '<tr>' +
          '<td class="pb-box">☐</td>' +
          '<td>' + (i + 1) + '</td>' +
          '<td>' + row.student.name + '</td>' +
          '<td>' + (row.student.grade || '') + '</td>' +
          '<td>' + (row.student.phone || '') + '</td>' +
          '</tr>';
      }).join('')
    : '<tr><td colspan="5" style="text-align:center;color:#8a97a3">مفيش حجوزات على الحصة دي.</td></tr>';

  return '<section class="pb-sheet">' +
    '<span class="pb-count">ورقة ' + (index + 1) + ' من ' + total + '</span>' +
    '<h2>' + session.subject + ' — ' + session.grade + '</h2>' +
    '<div class="pb-meta">' + dayLabel(day) + ' · ' + session.time + ' · ' + session.teacher +
    (sessionCancelled(session) ? ' · <b style="color:#8a1c12">ملغاة</b>' : '') +
    ' · ' + rows.length + ' طالب</div>' +
    '<table class="pb-table"><thead><tr>' +
    '<th>حضر</th><th>#</th><th>الاسم</th><th>الصف</th><th>التليفون</th>' +
    '</tr></thead><tbody>' + body + '</tbody></table>' +
    '<div class="pb-meta" style="margin-top:10px">توقيع المدرس: ............................</div>' +
    '</section>';
}

function render() {
  const days = nextDays(7);
  const chosen = byId('pb-day').value || dateKey(days[0].date);
  const day = days.filter(function (item) { return dateKey(item.date) === chosen; })[0] || days[0];
  const sessions = sessionsOfDay(day.weekday).sort(function (a, b) {
    return String(a.time).localeCompare(String(b.time), 'ar');
  });

  byId('pb-range').textContent = dayLabel(day) + ' · ' + sessions.length + ' حصة';

  byId('pb-body').innerHTML = sessions.length
    ? sessions.map(function (session, index) {
        return sheetHtml(day, session, index, sessions.length);
      }).join('')
    : '<div class="pb-empty">مفيش حصص في اليوم ده.</div>';
}

function fillDays() {
  const select = byId('pb-day');
  const days = nextDays(7);

  select.innerHTML = days.map(function (day, index) {
    return '<option value="' + dateKey(day.date) + '">' + (index === 0 ? 'النهاردة · ' : '') +
      dayLabel(day) + '</option>';
  }).join('');
}

byId('pb-print').addEventListener('click', function () {
  window.print();
});

byId('pb-day').addEventListener('change', render);

fillDays();
render();
