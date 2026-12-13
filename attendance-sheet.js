/* كشف حضور طالب واحد: كل حصصه من أول ما انضم، شهر ورا شهر،
   مع ملخص في الأول وطباعة تحفظه PDF. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function dayLabel(value) {
  const date = new Date(value + 'T12:00:00');
  return date.getDate() + ' ' + MONTHS[date.getMonth()];
}

function monthLabel(key) {
  const parts = key.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
}

function tag(booking) {
  if (booking.attended === true) {
    return '<span class="tag tag-ok">حاضر</span>';
  }

  if (booking.attended === false) {
    return '<span class="tag tag-bad">غايب</span>';
  }

  return '<span class="tag tag-none">لم يُسجل</span>';
}

function tableFor(rows) {
  const head = '<thead><tr><th>التاريخ</th><th>الحصة</th><th>المدرس</th>' +
    '<th>الحضور</th><th>الواجب</th></tr></thead>';

  const body = rows.map(function (booking) {
    const session = findSession(data, booking.sessionId) || {};

    return '<tr>' +
      '<td data-label="التاريخ">' + dayLabel(booking.createdAt) + '</td>' +
      '<td data-label="الحصة">' + (session.subject || '—') + ' — ' + (session.grade || '') + '</td>' +
      '<td data-label="المدرس">' + (session.teacher || '—') + '</td>' +
      '<td data-label="الحضور">' + tag(booking) + '</td>' +
      '<td data-label="الواجب">' + homeworkLabel(booking) + '</td>' +
      '</tr>';
  }).join('');

  return '<table>' + head + '<tbody>' + body + '</tbody></table>';
}

function homeworkLabel(booking) {
  if (booking.homework === 'done') return 'تم';
  if (booking.homework === 'late') return 'متأخر';
  if (booking.homework === 'missing') return 'ناقص';
  return '—';
}

function studentFromUrl() {
  const code = params.get('code');

  if (code) {
    return findStudentByCode(data, code);
  }

  return findStudent(data, params.get('student'));
}

function render(student) {
  const bookings = bookingsOfStudent(data, student.id).slice().sort(function (a, b) {
    return String(a.createdAt).localeCompare(String(b.createdAt));
  });

  const present = bookings.filter(function (b) { return b.attended === true; }).length;
  const missed = bookings.filter(function (b) { return b.attended === false; }).length;
  const unmarked = bookings.length - present - missed;
  const rate = present + missed > 0 ? Math.round((present / (present + missed)) * 100) : 0;

  const groups = {};

  bookings.forEach(function (booking) {
    const key = String(booking.createdAt || '').slice(0, 7);
    groups[key] = groups[key] || [];
    groups[key].push(booking);
  });

  const keys = Object.keys(groups).sort().reverse();

  const monthsHtml = keys.map(function (key) {
    const rows = groups[key];
    const monthPresent = rows.filter(function (b) { return b.attended === true; }).length;

    return '<h3 class="month-head">' + monthLabel(key) +
      ' <small>' + monthPresent + ' حضور من ' + rows.length + '</small></h3>' +
      tableFor(rows);
  }).join('');

  const empty = bookings.length === 0
    ? '<div class="empty">مفيش حصص مسجلة للطالب ده لسه.</div>'
    : '';

  byId('sheet').innerHTML =
    reportHeader(data, 'كشف حضور', student.name) +
    '<section class="student-block">' +
    '<div><h2>' + student.name + '</h2>' +
    '<p>' + student.phone + ' · ' + student.grade + ' · كود ' + codeOf(student) + '</p></div>' +
    '</section>' +
    '<div class="stat-row">' +
    '<div class="stat"><span>إجمالي الحصص</span><strong>' + bookings.length + '</strong></div>' +
    '<div class="stat"><span>حضر</span><strong>' + present + '</strong></div>' +
    '<div class="stat"><span>غاب</span><strong>' + missed + '</strong></div>' +
    '<div class="stat"><span>نسبة الحضور</span><strong>' + rate + '<small>%</small></strong></div>' +
    '</div>' +
    (unmarked > 0
      ? '<p class="summary">فيه <b>' + unmarked + '</b> حصة لسه من غير تسجيل حضور.</p>'
      : '') +
    empty + monthsHtml +
    '<footer class="report-foot">' +
    '<span>صدر في ' + dayLabel(new Date().toISOString().slice(0, 10)) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';
}

function start() {
  const student = studentFromUrl();

  if (!student) {
    byId('sheet').innerHTML = '<div class="empty">الطالب غير موجود. افتح الكشف من تقرير الطالب.</div>';
    return;
  }

  render(student);

  byId('print-sheet').addEventListener('click', function () {
    window.print();
  });

  byId('sheet-card-png').addEventListener('click', function () {
    downloadCardPng(student, data);
  });

  const back = byId('sheet-back');
  back.href = 'report.html?student=' + encodeURIComponent(student.id);
}

start();
