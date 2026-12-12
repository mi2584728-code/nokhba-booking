/* Monthly centre report: income, attendance, overdue balances and the busiest
   sessions of the month on one printable page. Reads ?month=YYYY-MM. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function monthLabel(key) {
  const parts = key.split('-');
  return monthNames[Number(parts[1]) - 1] + ' ' + parts[0];
}

function busiestRow(row) {
  const session = row.session;

  return '<tr>' +
    '<td data-label="الحصة">' + session.subject + ' — ' + session.grade + '</td>' +
    '<td data-label="المدرس">' + session.teacher + '</td>' +
    '<td data-label="الميعاد">' + formatDay(session.day) + ' ' + session.time + '</td>' +
    '<td data-label="حجوزات">' + row.bookings + '</td>' +
    '<td data-label="حضور">' + row.attended + '</td>' +
    '<td data-label="الإشغال">' + row.taken + ' من ' + row.capacity + '</td>' +
    '</tr>';
}

function overdueRow(row) {
  return '<tr>' +
    '<td data-label="الطالب">' + row.student.name + '</td>' +
    '<td data-label="الموبايل">' + row.student.phone + '</td>' +
    '<td data-label="المدفوع">' + money(row.paid) + '</td>' +
    '<td data-label="المتبقي">' + money(row.due) + '</td>' +
    '</tr>';
}

function summaryText(summary) {
  let text = 'الشهر ده فيه <b>' + summary.rows.length + '</b> حجز، و<b>' + summary.newStudents +
    '</b> طالب جديد. الحضور <b>' + summary.present + '</b> من <b>' + (summary.present + summary.absent) + '</b>';

  if (summary.attendanceRate !== null) {
    text = text + ' (نسبة حضور <b>' + summary.attendanceRate + '%</b>)';
  }

  text = text + '. تم تحصيل <b>' + money(summary.collected) + '</b> من إجمالي مستحق ' +
    money(summary.charged) + '. ';

  if (summary.overdue.length > 0) {
    text = text + 'فيه <b>' + summary.overdue.length + '</b> طالب عليهم متأخرات بإجمالي <b>' +
      money(summary.overdueTotal) + '</b>، وأكبر متأخرات عند ' + summary.overdue[0].student.name + '. ';
  } else {
    text = text + 'مفيش متأخرات على أي طالب. ';
  }

  if (summary.unmarked > 0) {
    text = text + 'فيه ' + summary.unmarked + ' حصة لسه محتاجة تسجيل حضور.';
  } else {
    text = text + 'كل الحصص حضورها متسجل.';
  }

  return text;
}

function render(monthKey) {
  const summary = centreMonthSummary(data, monthKey);
  const options = monthsWithData(data).map(function (key) {
    const selected = key === monthKey ? ' selected' : '';
    return '<option value="' + key + '"' + selected + '>' + monthLabel(key) + '</option>';
  }).join('');

  const busiest = summary.busiest.length
    ? '<table><thead><tr><th>الحصة</th><th>المدرس</th><th>الميعاد</th><th>حجوزات</th><th>حضور</th><th>الإشغال</th></tr></thead>' +
      '<tbody>' + summary.busiest.slice(0, 6).map(busiestRow).join('') + '</tbody></table>'
    : '<div class="empty">مفيش حصص في الشهر ده.</div>';

  const overdue = summary.overdue.length
    ? '<table><thead><tr><th>الطالب</th><th>الموبايل</th><th>المدفوع</th><th>المتبقي</th></tr></thead>' +
      '<tbody>' + summary.overdue.map(overdueRow).join('') + '</tbody></table>'
    : '<div class="empty">مفيش طلاب عليهم متأخرات.</div>';

  byId('report').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>تقرير المركز الشهري</h1><p>' + monthLabel(monthKey) + '</p></div>' +
    '</header>' +

    '<section class="student-block">' +
    '<div><h2>ملخص الشهر</h2>' +
    '<p>' + summary.rows.length + ' حجز · ' + summary.newStudents + ' طالب جديد · ' +
    (summary.attendanceRate === null ? 'مفيش حضور مسجل' : 'نسبة الحضور ' + summary.attendanceRate + '%') + '</p></div>' +
    '<div class="month-picker no-print"><label for="month-select">الشهر</label>' +
    '<select id="month-select">' + options + '</select></div>' +
    '</section>' +

    '<div class="stat-row">' +
    '<div class="stat"><span>المحصل</span><strong>' + money(summary.collected) + '</strong></div>' +
    '<div class="stat"><span>المتبقي على الطلاب</span><strong>' + money(summary.overdueTotal) + '</strong></div>' +
    '<div class="stat"><span>نسبة الحضور</span><strong>' + (summary.attendanceRate === null ? '—' : summary.attendanceRate + '%') + '</strong></div>' +
    '<div class="stat"><span>طلاب متأخرين</span><strong>' + summary.overdue.length + '</strong></div>' +
    '</div>' +

    '<h3 class="report-sub">الحصص الأكثر ازدحامًا</h3>' + busiest +
    '<h3 class="report-sub">طلاب عليهم متأخرات</h3>' + overdue +

    '<p class="summary">' + summaryText(summary) + '</p>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  byId('month-select').addEventListener('change', function (event) {
    const url = 'monthly.html?month=' + event.target.value;
    window.history.replaceState(null, '', url);
    render(event.target.value);
  });
}

function start() {
  const months = monthsWithData(data);
  const requested = params.get('month');
  const monthKey = requested && months.indexOf(requested) !== -1 ? requested : months[0];

  render(monthKey);
  byId('print-month').addEventListener('click', function () {
    window.print();
  });
}

start();
