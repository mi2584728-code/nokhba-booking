/* المتأخرات مقسمة بالمدرس: كل مدرس ومجموع اللي عليه، وتحته الطلبة اللي
   لسه عليهم فلوس في حصصه. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(Math.round(value)).toLocaleString('en-US') + ' ج.م';
}

function dueOf(booking) {
  const price = bookingPrice(data, booking);
  const paid = Number(booking.paid) || 0;

  return Math.max(price - paid, 0);
}

function groupsByTeacher() {
  const groups = {};

  data.students.forEach(function (student) {
    if (student.archived) return;

    bookingsOfStudent(data, student.id).forEach(function (booking) {
      const due = dueOf(booking);

      if (due <= 0) return;

      const session = findSession(data, booking.sessionId) || {};
      const teacher = session.teacher || 'بدون مدرس';

      groups[teacher] = groups[teacher] || { total: 0, students: {} };
      groups[teacher].total += due;

      const line = groups[teacher].students[student.id] ||
        { name: student.name, grade: student.grade, phone: student.phone, due: 0, sessions: 0 };

      line.due += due;
      line.sessions += 1;
      groups[teacher].students[student.id] = line;
    });
  });

  return groups;
}

function formatDay(value) {
  const date = new Date(value + 'T12:00:00');
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()];
}

function render() {
  const groups = groupsByTeacher();
  const teachers = Object.keys(groups).sort(function (a, b) {
    return groups[b].total - groups[a].total;
  });

  const total = teachers.reduce(function (sum, name) { return sum + groups[name].total; }, 0);

  if (!teachers.length) {
    byId('arrears').innerHTML =
      reportHeader(data, 'متأخرات بالمدرس', 'مفيش متأخرات') +
      '<div class="empty">مفيش أي متأخرات مسجلة دلوقتي.</div>';

    return;
  }

  const blocks = teachers.map(function (name) {
    const group = groups[name];
    const lines = Object.keys(group.students).map(function (id) {
      return group.students[id];
    }).sort(function (a, b) { return b.due - a.due; });

    const rows = lines.map(function (line) {
      return '<tr>' +
        '<td data-label="الطالب">' + line.name + '</td>' +
        '<td data-label="الصف">' + line.grade + '</td>' +
        '<td data-label="الموبايل">' + line.phone + '</td>' +
        '<td data-label="حصص">' + line.sessions + '</td>' +
        '<td data-label="المتبقي">' + money(line.due) + '</td>' +
        '</tr>';
    }).join('');

    return '<h3 class="month-head">' + name +
      ' <small>' + lines.length + ' طالب · ' + money(group.total) + '</small></h3>' +
      '<table><thead><tr><th>الطالب</th><th>الصف</th><th>الموبايل</th>' +
      '<th>حصص</th><th>المتبقي</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }).join('');

  byId('arrears').innerHTML =
    reportHeader(data, 'متأخرات بالمدرس', teachers.length + ' مدرس') +
    '<div class="stat-row">' +
    '<div class="stat"><span>إجمالي المتأخرات</span><strong>' + money(total) + '</strong></div>' +
    '<div class="stat"><span>عدد المدرسين</span><strong>' + teachers.length + '</strong></div>' +
    '</div>' +
    '<p class="summary">الأرقام دي من الحصص المسجلة، ومجموعها بيطابق كشف المتأخرات في الداشبورد.</p>' +
    blocks +
    '<footer class="report-foot">' +
    '<span>صدر في ' + formatDay(new Date().toISOString().slice(0, 10)) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';
}

render();

byId('print-arrears').addEventListener('click', function () {
  window.print();
});
