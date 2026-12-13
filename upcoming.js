/* الالتزامات القادمة: حصص الأسبوع الجاي بالمتوقع والمحصّل والباقي لكل حصة. */

let data = loadStore();
const DAYS_AHEAD = 7;

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' ج.م';
}

/* بيجيب تواريخ الأيام الجاية (من النهاردة) بترتيب، وكل يوم معاه رقم اليوم في الأسبوع. */
function nextDays(count) {
  const days = [];
  const start = new Date();

  for (let i = 0; i < count; i += 1) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    days.push({ date: day, weekday: day.getDay() });
  }

  return days;
}

/* مفتاح التاريخ بالتوقيت المحلي (من غير تحويل لـ UTC عشان اليوم مايسبقش يوم). */
function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return date.getFullYear() + '-' + month + '-' + day;
}

function sessionsOfWeekday(weekday) {
  return data.sessions.filter(function (session) {
    return session.day === weekday && !session.archived;
  });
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

function render() {
  const days = nextDays(DAYS_AHEAD);
  const blocks = [];
  let expectedAll = 0;
  let paidAll = 0;
  let seatsAll = 0;

  days.forEach(function (day) {
    const sessions = sessionsOfWeekday(day.weekday);

    if (!sessions.length) return;

    const cards = sessions.map(function (session) {
      const numbers = sessionNumbers(session);

      expectedAll += numbers.expected;
      paidAll += numbers.paid;
      seatsAll += numbers.seats;

      return '<div class="up-card">' +
        '<div class="up-head"><div><b>' + session.subject + ' — ' + session.grade + '</b>' +
        '<small>' + session.time + ' · ' + session.teacher + '</small></div>' +
        (sessionCancelled(session) ? '<span style="background:#fdecea;color:#8a1c12;border-radius:999px;padding:2px 8px;font-size:11px">ملغاة</span>' : '') +
        '</div>' +
        '<div class="up-nums">' +
        '<span>محجوز <b>' + numbers.seats + '</b></span>' +
        '<span>متوقع <b>' + money(numbers.expected) + '</b></span>' +
        '<span>محصّل <b>' + money(numbers.paid) + '</b></span>' +
        '<span>باقي <b>' + money(numbers.due) + '</b></span>' +
        '</div>' +
        '</div>';
    }).join('');

    blocks.push('<div class="up-day">' + formatDay(day.weekday) + ' ' + shortDay(dateKey(day.date)) +
      ' · ' + sessions.length + ' حصة</div>' + cards);
  });

  byId('up-range').textContent = 'الأيام السبعة الجاية · ' + seatsAll + ' حجز';
  byId('up-sum').innerHTML =
    '<div><b>' + money(expectedAll) + '</b><small>متوقع</small></div>' +
    '<div><b>' + money(paidAll) + '</b><small>محصّل</small></div>' +
    '<div><b>' + money(expectedAll - paidAll) + '</b><small>باقي</small></div>';

  byId('up-body').innerHTML = blocks.length
    ? blocks.join('')
    : '<div class="up-empty">مفيش حصص في الأيام السبعة الجاية.</div>';
}

byId('up-print').addEventListener('click', function () {
  window.print();
});

/* تنزيل الالتزامات القادمة كـ CSV: حصة في كل سطر. */
byId('up-csv').addEventListener('click', function () {
  const csv = [['اليوم', 'التاريخ', 'المادة', 'الصف', 'المدرس', 'الوقت', 'محجوز', 'متوقع', 'محصّل', 'باقي']];

  nextDays(7).forEach(function (day) {
    sessionsOfWeekday(day.weekday).forEach(function (session) {
      const numbers = sessionNumbers(session);

      csv.push([
        formatDay(day.weekday),
        dateKey(day.date),
        session.subject,
        session.grade,
        session.teacher,
        session.time,
        numbers.seats,
        numbers.expected,
        numbers.paid,
        numbers.due
      ]);
    });
  });

  downloadCsv('upcoming-' + dateKey(nextDays(1)[0].date) + '.csv', csv);
});

render();
