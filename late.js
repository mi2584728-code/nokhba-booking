/* التأخير وسجل تعديلات الحضور: مين بيتأخر كتير، ومين غيّر حضور مين. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function dayTime(value) {
  const date = new Date(value);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');

  return date.getDate() + ' ' + months[date.getMonth()] + ' · ' + hh + ':' + mm;
}

function render() {
  const grace = lateGraceMinutes(data);
  const rows = lateSummary(data);
  const changes = attendanceChanges(data).slice(0, 15);

  const lateRows = rows.map(function (row) {
    return '<tr>' +
      '<td data-label="الطالب">' + row.student.name + '</td>' +
      '<td data-label="الصف">' + row.student.grade + '</td>' +
      '<td data-label="مرات التأخير">' + row.lateCount + ' من ' + row.sessions + '</td>' +
      '<td data-label="متوسط التأخير">' + row.average + ' دقيقة</td>' +
      '<td data-label="إجمالي">' + row.total + ' دقيقة</td>' +
      '</tr>';
  }).join('');

  const changeRows = changes.length
    ? changes.map(function (row) {
      const student = findStudent(data, row.studentId);

      return '<tr>' +
        '<td data-label="الطالب">' + (student ? student.name : '—') + '</td>' +
        '<td data-label="التغيير">' + row.from + ' ← ' + row.to + '</td>' +
        '<td data-label="الوقت">' + dayTime(row.at) + '</td>' +
        '</tr>';
    }).join('')
    : '<tr><td colspan="3">مفيش تعديلات حضور مسجلة.</td></tr>';

  byId('late').innerHTML =
    reportHeader(data, 'التأخير وسجل الحضور', rows.length + ' طالب متأخر') +
    '<div class="stat-row">' +
    '<div class="stat"><span>حد التأخير</span><strong>' + grace + '<small> دقيقة</small></strong></div>' +
    '<div class="stat"><span>طلبة بيتأخروا</span><strong>' + rows.length + '</strong></div>' +
    '</div>' +
    '<p class="summary">التأخير بيتحسب من وقت تسجيل الحضور في «حضور النهاردة» مقابل ميعاد الحصة، وأي حاجة أقل من حد السماح مش بتتحسب.</p>' +
    '<h3 class="month-head">الطلبة الأكتر تأخيرًا</h3>' +
    (lateRows
      ? '<table><thead><tr><th>الطالب</th><th>الصف</th><th>مرات التأخير</th>' +
        '<th>متوسط التأخير</th><th>إجمالي</th></tr></thead><tbody>' + lateRows + '</tbody></table>'
      : '<div class="empty">مفيش تأخير مسجل — كل الحضور اتسجل في ميعاد الحصة أو قبله.</div>') +
    '<h3 class="month-head">آخر تعديلات الحضور</h3>' +
    '<table><thead><tr><th>الطالب</th><th>التغيير</th><th>الوقت</th></tr></thead>' +
    '<tbody>' + changeRows + '</tbody></table>' +
    '<footer class="report-foot">' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '<span>' + data.centre.address + '</span>' +
    '</footer>';
}

render();

byId('print-late').addEventListener('click', function () {
  window.print();
});
