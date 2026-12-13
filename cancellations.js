/* تقرير الإلغاءات: كل حجز اتلغى، مين، وليه، وإمتى — مع أسباب متكررة في الأول. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function dayLabel(value) {
  const date = new Date(value);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()] + ' ' + date.getFullYear();
}

function render() {
  const rows = cancellationsIn(data).slice().sort(function (a, b) {
    return String(b.cancelled.at).localeCompare(String(a.cancelled.at));
  });

  if (!rows.length) {
    byId('cancels').innerHTML =
      reportHeader(data, 'تقرير الإلغاءات', 'مفيش إلغاءات') +
      '<div class="empty">مفيش أي حجز اتلغى لحد دلوقتي.</div>';

    return;
  }

  const reasons = {};

  rows.forEach(function (booking) {
    const reason = String(booking.cancelled.reason || '').trim();
    reasons[reason] = (reasons[reason] || 0) + 1;
  });

  const topReasons = Object.keys(reasons).sort(function (a, b) {
    return reasons[b] - reasons[a];
  }).slice(0, 5).map(function (reason) {
    return '<tr><td data-label="السبب">' + reason + '</td>' +
      '<td data-label="مرات">' + reasons[reason] + '</td></tr>';
  }).join('');

  const body = rows.map(function (booking) {
    const student = findStudent(data, booking.studentId);
    const session = findSession(data, booking.sessionId) || {};

    return '<tr>' +
      '<td data-label="الحجز">' + (booking.ref || '') + '</td>' +
      '<td data-label="الطالب">' + (student ? student.name : '—') + '</td>' +
      '<td data-label="الحصة">' + (session.subject || '—') + '</td>' +
      '<td data-label="السبب">' + booking.cancelled.reason + '</td>' +
      '<td data-label="التاريخ">' + dayLabel(booking.cancelled.at) + '</td>' +
      '</tr>';
  }).join('');

  byId('cancels').innerHTML =
    reportHeader(data, 'تقرير الإلغاءات', rows.length + ' إلغاء') +
    '<div class="stat-row">' +
    '<div class="stat"><span>عدد الإلغاءات</span><strong>' + rows.length + '</strong></div>' +
    '<div class="stat"><span>أسباب مختلفة</span><strong>' + Object.keys(reasons).length + '</strong></div>' +
    '</div>' +
    '<h3 class="month-head">أكتر الأسباب</h3>' +
    '<table><thead><tr><th>السبب</th><th>مرات</th></tr></thead><tbody>' + topReasons + '</tbody></table>' +
    '<h3 class="month-head">كل الإلغاءات</h3>' +
    '<table><thead><tr><th>الحجز</th><th>الطالب</th><th>الحصة</th><th>السبب</th><th>التاريخ</th></tr></thead>' +
    '<tbody>' + body + '</tbody></table>' +
    '<footer class="report-foot">' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '<span>' + data.centre.address + '</span>' +
    '</footer>';
}

render();

byId('print-cancels').addEventListener('click', function () {
  window.print();
});
