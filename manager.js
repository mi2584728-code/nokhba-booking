/* Weekly manager summary: the numbers the owner asks about every week,
   plus a ready WhatsApp message. Reads ?week= (the Saturday the week starts on). */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const start = params.get('week') || weekStartKey();
const end = weekEndKey(start);

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function inWeek(dateKey) {
  return dateKey >= start && dateKey <= end;
}

function weekRows() {
  return data.bookings.filter(function (booking) {
    return inWeek(booking.createdAt);
  });
}

function summary() {
  const rows = weekRows();
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;
  const absent = rows.filter(function (booking) { return booking.attended === false; }).length;
  const collected = rows.reduce(function (sum, booking) { return sum + booking.paid; }, 0);
  const charged = rows.reduce(function (sum, booking) { return sum + bookingPrice(data, booking); }, 0);
  const newStudents = data.students.filter(function (student) {
    return inWeek(student.joined);
  }).length;
  const overdue = data.students.reduce(function (sum, student) {
    return sum + Math.max(studentBalance(data, student.id).due, 0);
  }, 0);
  const substitutes = substitutesInMonth(data, start.slice(0, 7)).filter(function (row) {
    return inWeek(row.date);
  });
  const substitutePay = substitutes.reduce(function (sum, row) { return sum + row.pay; }, 0);

  const bySession = {};

  rows.forEach(function (booking) {
    bySession[booking.sessionId] = (bySession[booking.sessionId] || 0) + 1;
  });

  const top = Object.keys(bySession).map(function (id) {
    return { session: findSession(data, id), count: bySession[id] };
  }).filter(function (row) { return row.session; })
    .sort(function (a, b) { return b.count - a.count; })
    .slice(0, 3);

  return {
    bookings: rows.length,
    present: present,
    absent: absent,
    rate: present + absent ? Math.round((present / (present + absent)) * 100) : null,
    collected: collected,
    charged: charged,
    newStudents: newStudents,
    overdue: overdue,
    substitutes: substitutes.length,
    substitutePay: substitutePay,
    top: top
  };
}

function whatsappText(row) {
  const lines = [
    'ملخص أسبوع ' + shortDay(start) + ' — ' + shortDay(end),
    'حجوزات: ' + row.bookings,
    'محصل: ' + money(row.collected) + ' من ' + money(row.charged),
    'نسبة الحضور: ' + (row.rate === null ? 'مفيش تسجيل' : row.rate + '%'),
    'طلبة جداد: ' + row.newStudents,
    'متأخرات: ' + money(row.overdue)
  ];

  if (row.substitutes) {
    lines.push('بدلاء: ' + row.substitutes + ' بإجمالي ' + money(row.substitutePay));
  }

  lines.push('من ' + data.centre.name);
  return lines.join('\n');
}

function render() {
  const row = summary();
  const text = whatsappText(row);

  const topRows = row.top.length
    ? '<table><thead><tr><th>الحصة</th><th>حجوزات</th></tr></thead><tbody>' +
      row.top.map(function (item) {
        return '<tr><td data-label="الحصة">' + item.session.subject + ' — ' + item.session.grade + '</td>' +
          '<td data-label="حجوزات">' + item.count + '</td></tr>';
      }).join('') + '</tbody></table>'
    : '<div class="empty">مفيش حجوزات في الأسبوع ده.</div>';

  byId('manager').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>ملخص الأسبوع</h1><p>' + shortDay(start) + ' — ' + shortDay(end) + '</p></div>' +
    '</header>' +

    '<div class="stat-row">' +
    '<div class="stat"><span>حجوزات</span><strong>' + row.bookings + '</strong></div>' +
    '<div class="stat"><span>محصل</span><strong>' + money(row.collected) + '</strong></div>' +
    '<div class="stat"><span>حضور</span><strong>' + (row.rate === null ? '—' : row.rate + '%') + '</strong></div>' +
    '<div class="stat"><span>متأخرات</span><strong>' + money(row.overdue) + '</strong></div>' +
    '</div>' +

    '<h3 class="report-sub">أكثر الحصص ازدحامًا</h3>' + topRows +
    '<h3 class="report-sub">رسالة واتساب جاهزة</h3>' +
    '<div class="manager-wa" id="wa-text">' + text + '</div>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  byId('wa-summary').href = whatsappLink(data.centre.phone, text);

  byId('copy-summary').addEventListener('click', function () {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () {
        byId('copy-summary').textContent = 'اتنسخ';
      });
    }
  });
}

function start_() {
  render();

  byId('print-manager').addEventListener('click', function () {
    window.print();
  });
}

start_();
