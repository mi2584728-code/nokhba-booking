/* شاشة المدرس: أقرب حصة ليه بالطلبة والمتوقع والمحصّل، وحصص النهاردة كلها. */

let data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

/* الوقت في البيانات مكتوب زي «3:00 م» — بنحوّله دقايق عشان الترتيب. */
function minutesOf(time) {
  const match = String(time || '').match(/(\d{1,2}):(\d{2})\s*([صم]?)/);

  if (!match) return 0;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (match[3] === 'م' && hours < 12) hours += 12;
  if (match[3] === 'ص' && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

/* الأيام السبعة الجاية من النهاردة، وكل يوم معاه رقمه في الأسبوع. */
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

function teacherNames() {
  const names = [];

  data.sessions.forEach(function (session) {
    if (session.archived || !session.teacher) return;
    if (names.indexOf(session.teacher) === -1) names.push(session.teacher);
  });

  return names.sort(function (a, b) { return a.localeCompare(b, 'ar'); });
}

/* حصص المدرس في يوم معيّن، مرتبة بالوقت. */
function teacherSessions(teacher, weekday) {
  return data.sessions
    .filter(function (session) {
      return !session.archived && session.teacher === teacher && session.day === weekday;
    })
    .sort(function (a, b) { return minutesOf(a.time) - minutesOf(b.time); });
}

function sessionNumbers(session) {
  const rows = bookingsOfSession(data, session.id).filter(function (booking) {
    return !booking.cancelled;
  });

  const expected = rows.reduce(function (sum, booking) {
    return sum + bookingPrice(data, booking);
  }, 0);
  const paid = rows.reduce(function (sum, booking) {
    return sum + (Number(booking.paid) || 0);
  }, 0);

  return { seats: rows.length, expected: expected, paid: paid, due: expected - paid };
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' ج.م';
}

function studentRows(session) {
  return bookingsOfSession(data, session.id)
    .filter(function (booking) { return !booking.cancelled; })
    .map(function (booking) {
      return { booking: booking, student: findStudent(data, booking.studentId) };
    })
    .filter(function (row) { return row.student; })
    .sort(function (a, b) { return a.student.name.localeCompare(b.student.name, 'ar'); });
}

function phoneLink(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '');

  return digits
    ? '<a href="tel:' + digits + '">' + phone + '</a>'
    : '<span style="color:#8a97a3">مفيش رقم</span>';
}

function studentTable(session) {
  const rows = studentRows(session);

  if (!rows.length) {
    return '<p style="font-size:12.5px;color:#64778a;margin:8px 0 0">مفيش حجوزات على الحصة دي.</p>';
  }

  const body = rows.map(function (row, index) {
    return '<tr>' +
      '<td>' + (index + 1) + '</td>' +
      '<td>' + row.student.name + '</td>' +
      '<td>' + phoneLink(row.student.phone) + '</td>' +
      '<td>' + money(Number(row.booking.paid) || 0) + '</td>' +
      '</tr>';
  }).join('');

  return '<table class="ns-table"><thead><tr>' +
    '<th>#</th><th>الطالب</th><th>التليفون</th><th>دفع</th>' +
    '</tr></thead><tbody>' + body + '</tbody></table>';
}

function render() {
  const teacher = byId('ns-teacher').value || teacherNames()[0];
  const days = nextDays(7);
  const today = days[0];

  byId('ns-sub').textContent = teacher ? teacher + ' · ' + dayLabel(today) : '';

  const todaySessions = teacherSessions(teacher, today.weekday);

  /* أقرب حصة: النهاردة الأول، ولو مفيش، أول يوم جاي فيه حصة. */
  let nextSession = null;
  let nextDay = null;

  for (let i = 0; i < days.length && !nextSession; i += 1) {
    const sessions = teacherSessions(teacher, days[i].weekday);

    if (sessions.length) {
      nextSession = sessions[0];
      nextDay = days[i];
    }
  }

  const blocks = [];

  if (nextSession) {
    const numbers = sessionNumbers(nextSession);

    blocks.push('<div class="ns-next">' +
      '<h2>' + nextSession.subject + ' — ' + nextSession.grade + '</h2>' +
      '<div class="ns-when">' + dayLabel(nextDay) + ' · ' + nextSession.time + ' · ' + roomName(data, nextSession) + '</div>' +
      '<div class="ns-nums">' +
      '<span>محجوز ' + numbers.seats + ' من ' + (nextSession.capacity || '-') + '</span>' +
      '<span>متوقع ' + money(numbers.expected) + '</span>' +
      '<span>محصّل ' + money(numbers.paid) + '</span>' +
      '<span>باقي ' + money(numbers.due) + '</span>' +
      '</div></div>');

    blocks.push('<div class="ns-card"><h3>طلبة الحصة الجاية</h3>' +
      '<small>' + nextSession.subject + ' · ' + nextSession.time + '</small>' +
      studentTable(nextSession) + '</div>');
  } else {
    blocks.push('<div class="ns-empty">المدرس ده ملهوش حصص في الأيام السبعة الجاية.</div>');
  }

  if (todaySessions.length) {
    blocks.push('<div class="ns-today">حصص النهاردة · ' + todaySessions.length + '</div>');

    todaySessions.forEach(function (session) {
      const numbers = sessionNumbers(session);

      blocks.push('<div class="ns-card">' +
        '<h3>' + session.subject + ' — ' + session.grade + '</h3>' +
        '<small>' + session.time + ' · ' + roomName(data, session) +
        ' · محجوز ' + numbers.seats + ' · باقي ' + money(numbers.due) + '</small>' +
        '</div>');
    });
  }

  byId('ns-body').innerHTML = blocks.join('');
}

function fillTeachers() {
  const names = teacherNames();
  const select = byId('ns-teacher');

  select.innerHTML = names.map(function (name) {
    return '<option value="' + name + '">' + name + '</option>';
  }).join('');

  if (!names.length) {
    byId('ns-body').innerHTML = '<div class="ns-empty">مفيش مدرسين مسجلين على الحصص.</div>';
  }
}

byId('ns-teacher').addEventListener('change', render);

fillTeachers();
if (teacherNames().length) render();
