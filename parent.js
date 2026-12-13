/* بوابة ولي الأمر: بيدخل برقم موبايله ويشوف حضور ابنه والمتبقي عليه،
   قراءة بس — مفيش أي تعديل من هنا. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);

function byId(id) {
  return document.getElementById(id);
}

function dayLabel(value) {
  const date = new Date(value + 'T12:00:00');
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()];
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

function note(text) {
  const box = byId('parent-note');
  box.textContent = text;
  box.hidden = false;
}

function attendanceRows(bookings) {
  return bookings.slice().sort(function (a, b) {
    return String(b.createdAt).localeCompare(String(a.createdAt));
  }).slice(0, 6).map(function (booking) {
    const session = findSession(data, booking.sessionId) || {};

    return '<tr>' +
      '<td data-label="التاريخ">' + dayLabel(booking.createdAt) + '</td>' +
      '<td data-label="الحصة">' + (session.subject || '—') + '</td>' +
      '<td data-label="الحضور">' + tag(booking) + '</td>' +
      '</tr>';
  }).join('');
}

function render(student) {
  const bookings = bookingsOfStudent(data, student.id);
  const balance = studentBalance(data, student.id);
  const present = bookings.filter(function (b) { return b.attended === true; }).length;
  const marked = bookings.filter(function (b) { return b.attended !== undefined && b.attended !== null; }).length;
  const rate = marked > 0 ? Math.round((present / marked) * 100) : 0;
  const left = packageBalance(data, student.id);

  byId('parent').innerHTML =
    '<section class="student-block">' +
    '<div><h2>' + student.name + '</h2>' +
    '<p>' + student.grade + ' · كود ' + codeOf(student) + '</p></div>' +
    '</section>' +
    '<div class="stat-row">' +
    '<div class="stat"><span>حصص متبقية في الباقة</span><strong>' + left + '</strong></div>' +
    '<div class="stat"><span>المتبقي عليه</span><strong>' + balance.due.toLocaleString('en-US') + '<small> ج.م</small></strong></div>' +
    '<div class="stat"><span>حضر</span><strong>' + present + '</strong></div>' +
    '<div class="stat"><span>نسبة الحضور</span><strong>' + rate + '<small>%</small></strong></div>' +
    '</div>' +
    (balance.due > 0
      ? '<p class="summary">فيه <b>' + balance.due.toLocaleString('en-US') + ' ج.م</b> لسه مستحقة. تقدر تسأل المركز عن طريقة السداد.</p>'
      : '<p class="summary">مفيش مبلغ متأخر.</p>') +
    (bookings.length
      ? '<h3 class="month-head">آخر الحصص</h3><table><thead><tr><th>التاريخ</th><th>الحصة</th><th>الحضور</th></tr></thead><tbody>' +
        attendanceRows(bookings) + '</tbody></table>'
      : '<div class="empty">مفيش حصص مسجلة لسه.</div>') +
    '<footer class="report-foot">' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '<span>' + data.centre.address + '</span>' +
    '</footer>';

  byId('parent-exit').hidden = false;
}

function login(phone) {
  const clean = String(phone || '').replace(/[^\d]/g, '');

  if (clean.length < 8) {
    note('اكتب رقم الموبايل كامل.');
    return;
  }

  const student = findStudentByPhone(data, clean) || findStudentByPhone(data, '0' + clean.slice(-10));

  if (!student) {
    note('مفيش طالب مسجل بالرقم ده. اتأكد من الرقم أو كلم المركز على ' + data.centre.phone + '.');
    return;
  }

  byId('parent-note').hidden = true;
  render(student);
}

function start() {
  const preset = params.get('phone');

  byId('parent-login').addEventListener('click', function () {
    login(byId('parent-phone').value);
  });

  byId('parent-phone').addEventListener('keydown', function (event) {
    if (event.key === 'Enter') login(byId('parent-phone').value);
  });

  byId('parent-exit').addEventListener('click', function () {
    window.location.href = 'parent.html';
  });

  if (preset) {
    byId('parent-phone').value = preset;
    login(preset);
  }
}

start();
