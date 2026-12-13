/* Monthly report page: reads ?student= and ?month= and renders one printable sheet. */

const data = loadStore();

const params = new URLSearchParams(window.location.search);
const student = findStudent(data, params.get('student'));
const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function monthKey(value) {
  return value.slice(0, 7);
}

function monthLabel(key) {
  const parts = key.split('-');
  return monthNames[Number(parts[1]) - 1] + ' ' + parts[0];
}

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function monthsOf(student) {
  const keys = bookingsOfStudent(data, student.id).map(function (booking) {
    return monthKey(booking.createdAt);
  });
  const unique = Array.from(new Set(keys));
  const current = currentMonthKey();

  if (unique.indexOf(current) === -1) {
    unique.push(current);
  }

  return unique.sort().reverse();
}

function monthBookings(student, month) {
  return bookingsOfStudent(data, student.id).filter(function (booking) {
    return monthKey(booking.createdAt) === month;
  });
}

function attendanceTag(booking) {
  if (booking.attended === true) {
    return '<span class="tag tag-ok">حاضر</span>';
  }

  if (booking.attended === false) {
    return '<span class="tag tag-bad">غايب</span>';
  }

  return '<span class="tag tag-none">لم يُسجل</span>';
}

function rowHtml(booking) {
  const session = findSession(data, booking.sessionId);

  return '<tr>' +
    '<td data-label="التاريخ">' + formatDateShort(booking.createdAt) + '</td>' +
    '<td data-label="الحصة">' + session.subject + ' — ' + session.grade + '</td>' +
    '<td data-label="المدرس">' + session.teacher + '</td>' +
    '<td data-label="الحضور">' + attendanceTag(booking) + '</td>' +
    '<td data-label="المبلغ">' + money(bookingPrice(data, booking)) + '</td>' +
    '<td data-label="المدفوع">' + money(booking.paid) + '</td>' +
    '</tr>';
}

function formatDateShort(value) {
  const date = new Date(value + 'T12:00:00');
  return date.getDate() + ' ' + monthNames[date.getMonth()];
}

function summaryLine(present, missed, unmarked, charged, paid, due) {
  let text = 'حضر <b>' + present + '</b> من <b>' + (present + missed + unmarked) + '</b> حصة';

  if (unmarked > 0) {
    text = text + '، و' + unmarked + ' لسه متسجلش حضورها';
  }

  text = text + '. سدد <b>' + money(paid) + '</b> من <b>' + money(charged) + '</b>، ';

  if (due > 0) {
    text = text + 'والمتبقي <b>' + money(due) + '</b>. ';
  } else {
    text = text + 'ومفيش مبلغ متبقي. ';
  }

  if (present + missed === 0) {
    text = text + 'لسه محصلش تسجيل حضور في الشهر ده.';
  } else if (missed >= 2) {
    text = text + 'الغياب متكرر، ننصح بمتابعة الحضور مع المركز.';
  } else if (unmarked > 0) {
    text = text + 'الحضور مقبول، لكن فيه حصص لسه محتاجة تسجيل حضور.';
  } else {
    text = text + 'الحضور منتظم.';
  }

  return text;
}

/* الرسالة اللي بتتبعت لولي الأمر على واتساب من نفس صفحة التقرير. */
function reportLink(month) {
  return siteBase() + 'report.html?student=' + encodeURIComponent(student.id) +
    '&month=' + encodeURIComponent(month);
}

function parentMonthMessage(month, present, missed, unmarked, charged, paid, due) {
  const total = present + missed + unmarked;
  let text = 'تقرير شهري — ' + data.centre.name + '\n' +
    'الطالب: ' + student.name + '\n' +
    'الشهر: ' + monthLabel(month) + '\n' +
    'الحضور: ' + present + ' من ' + total + ' حصة';

  if (missed > 0) {
    text = text + ' (غاب ' + missed + ')';
  }

  if (unmarked > 0) {
    text = text + '، و' + unmarked + ' لسه متسجلش';
  }

  text = text + '\nالمدفوع: ' + money(paid) + ' من ' + money(charged);

  if (due > 0) {
    text = text + '\nالمتبقي: ' + money(due);
  } else {
    text = text + '\nمفيش مبلغ متبقي';
  }

  return text + '\nالتقرير كامل: ' + reportLink(month) + '\n' + data.centre.phone;
}

function render(month) {
  const rows = monthBookings(student, month);
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;
  const missed = rows.filter(function (booking) { return booking.attended === false; }).length;
  const charged = rows.reduce(function (sum, booking) { return sum + bookingPrice(data, booking); }, 0);
  const paid = rows.reduce(function (sum, booking) { return sum + booking.paid; }, 0);
  const unmarked = rows.length - present - missed;
  const due = Math.max(charged - paid, 0);
  const options = monthsOf(student).map(function (key) {
    const selected = key === month ? ' selected' : '';
    return '<option value="' + key + '"' + selected + '>' + monthLabel(key) + '</option>';
  }).join('');

  const table = rows.length
    ? '<table><thead><tr><th>التاريخ</th><th>الحصة</th><th>المدرس</th><th>الحضور</th><th>المبلغ</th><th>المدفوع</th></tr></thead>' +
      '<tbody>' + rows.map(rowHtml).join('') + '</tbody></table>'
    : '<div class="empty">مفيش حصص مسجلة للطالب في الشهر ده.</div>';

  byId('report').innerHTML =
    reportHeader(data, 'تقرير شهري', monthLabel(month)) +

    '<section class="student-block">' +
    '<div><h2>' + student.name + '</h2>' +
    '<p>' + student.phone + ' · ' + student.grade + ' · انضم في ' + formatDateShort(student.joined) + '</p></div>' +
    '<div class="month-picker no-print"><label for="month-select">الشهر</label>' +
    '<select id="month-select">' + options + '</select></div>' +
    '</section>' +

    '<div class="stat-row">' +
    '<div class="stat"><span>حصص مسجلة</span><strong>' + rows.length + '</strong></div>' +
    '<div class="stat"><span>حضر</span><strong>' + present + '</strong></div>' +
    '<div class="stat"><span>غاب</span><strong>' + missed + '</strong></div>' +
    '<div class="stat"><span>المتبقي</span><strong>' + money(due) + '</strong></div>' +
    '</div>' +

    table +

    '<p class="summary">' + summaryLine(present, missed, unmarked, charged, paid, due) + '</p>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + formatDateShort(new Date().toISOString().slice(0, 10)) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  const waButton = byId('wa-report');

  if (waButton) {
    waButton.href = whatsappLink(student.phone,
      parentMonthMessage(month, present, missed, unmarked, charged, paid, due));
  }

  byId('month-select').addEventListener('change', function (event) {
    const url = 'report.html?student=' + encodeURIComponent(student.id) + '&month=' + event.target.value;
    window.history.replaceState(null, '', url);
    render(event.target.value);
  });
}

function start() {
  if (!student) {
    byId('report').innerHTML = '<div class="empty">الطالب غير موجود. ارجع للوحة الإدارة واختار طالب من القائمة.</div>';
    return;
  }

  const requested = params.get('month');
  const month = requested && monthsOf(student).indexOf(requested) !== -1
    ? requested
    : monthsOf(student)[0];

  render(month);
  byId('print-report').addEventListener('click', function () {
    window.print();
  });

  const sheetLink = byId('attendance-pdf');

  if (sheetLink) {
    sheetLink.href = 'attendance-sheet.html?student=' + encodeURIComponent(student.id);
  }

  const cardButton = byId('report-card-png');

  if (cardButton) {
    cardButton.addEventListener('click', function () {
      downloadCardPng(student, data);
    });
  }
}

start();
