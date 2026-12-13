/* المتأخرات بثلاث تقسيمات: بالمدرس، بالصف، وبالعمر (كام يوم مستحقة).
   الأرقام كلها من الحصص المسجلة، ومجموعها واحد في التقسيمات التلاتة. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(Math.round(value)).toLocaleString('en-US') + ' ج.م';
}

function dayLabel(value) {
  const date = new Date(value + 'T12:00:00');
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()];
}

function daysSince(value) {
  const then = new Date(String(value) + 'T12:00:00');
  const now = new Date(todayKey() + 'T12:00:00');

  return Math.max(0, Math.round((now - then) / 86400000));
}

/* كل سطر متأخر: طالب + مدرس + صف + مبلغ + عمر الدين. */
function dueRows() {
  const rows = [];

  data.students.forEach(function (student) {
    if (student.archived) return;

    bookingsOfStudent(data, student.id).forEach(function (booking) {
      const price = bookingPrice(data, booking);
      const due = Math.max(price - (Number(booking.paid) || 0), 0);

      if (due <= 0) return;

      const session = findSession(data, booking.sessionId) || {};

      rows.push({
        name: student.name,
        grade: student.grade,
        teacher: session.teacher || 'بدون مدرس',
        due: due,
        days: daysSince(booking.createdAt)
      });
    });
  });

  return rows;
}

function bucket(rows, keyOf) {
  const groups = {};

  rows.forEach(function (row) {
    const key = keyOf(row);
    groups[key] = groups[key] || { total: 0, count: 0, students: {} };
    groups[key].total += row.due;
    groups[key].count += 1;

    const line = groups[key].students[row.name] || { name: row.name, grade: row.grade, due: 0, count: 0 };
    line.due += row.due;
    line.count += 1;
    groups[key].students[row.name] = line;
  });

  return groups;
}

function block(title, groups, order, emptyText) {
  const keys = order || Object.keys(groups).sort(function (a, b) {
    return groups[b].total - groups[a].total;
  });

  const blocks = keys.filter(function (key) { return groups[key]; }).map(function (key) {
    const group = groups[key];
    const lines = Object.keys(group.students).map(function (id) {
      return group.students[id];
    }).sort(function (a, b) { return b.due - a.due; });

    const rows = lines.map(function (line) {
      return '<tr>' +
        '<td data-label="الطالب">' + line.name + '</td>' +
        '<td data-label="الصف">' + line.grade + '</td>' +
        '<td data-label="حصص">' + line.count + '</td>' +
        '<td data-label="المتبقي">' + money(line.due) + '</td>' +
        '</tr>';
    }).join('');

    return '<h3 class="month-head">' + key +
      ' <small>' + lines.length + ' طالب · ' + money(group.total) + '</small></h3>' +
      '<table><thead><tr><th>الطالب</th><th>الصف</th><th>حصص</th>' +
      '<th>المتبقي</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }).join('');

  return blocks || '<div class="empty">' + emptyText + '</div>';
}

function render() {
  const rows = dueRows();
  const total = rows.reduce(function (sum, row) { return sum + row.due; }, 0);

  if (!rows.length) {
    byId('arrears').innerHTML =
      reportHeader(data, 'المتأخرات', 'مفيش متأخرات') +
      '<div class="empty">مفيش أي متأخرات مسجلة دلوقتي.</div>';

    return;
  }

  const byTeacher = bucket(rows, function (row) { return row.teacher; });
  const byGrade = bucket(rows, function (row) { return row.grade || 'بدون صف'; });
  const byAge = bucket(rows, function (row) {
    if (row.days > 60) return 'أكتر من ٦٠ يوم';
    if (row.days > 30) return 'من ٣١ لـ ٦٠ يوم';
    return 'أقل من ٣٠ يوم';
  });

  const old = rows.filter(function (row) { return row.days > 60; })
    .reduce(function (sum, row) { return sum + row.due; }, 0);

  byId('arrears').innerHTML =
    reportHeader(data, 'المتأخرات', Object.keys(byTeacher).length + ' مدرس') +
    '<div class="stat-row">' +
    '<div class="stat"><span>إجمالي المتأخرات</span><strong>' + money(total) + '</strong></div>' +
    '<div class="stat"><span>أقدم من ٦٠ يوم</span><strong>' + money(old) + '</strong></div>' +
    '</div>' +
    '<p class="summary">نفس الإجمالي مقسّم تلات تقسيمات: بالمدرس، بالصف، وبالعمر. الأرقام من الحصص المسجلة.</p>' +
    '<h2 class="month-head">بالمدرس</h2>' +
    block('', byTeacher, null, 'مفيش متأخرات.') +
    '<h2 class="month-head">بالصف</h2>' +
    block('', byGrade, null, 'مفيش متأخرات.') +
    '<h2 class="month-head">بالعمر</h2>' +
    block('', byAge, ['أكتر من ٦٠ يوم', 'من ٣١ لـ ٦٠ يوم', 'أقل من ٣٠ يوم'], 'مفيش متأخرات.') +
    '<footer class="report-foot">' +
    '<span>صدر في ' + dayLabel(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';
}

render();

byId('print-arrears').addEventListener('click', function () {
  window.print();
});
