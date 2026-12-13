/* أرصدة الباقات: مين باقي له حصة واحدة (تنبيه قبل النهاية)، ومين رصيده خلص. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(Math.round(value)).toLocaleString('en-US') + ' ج.م';
}

function dayLabel(value) {
  const date = new Date(String(value) + 'T12:00:00');
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()];
}

function render() {
  const active = [];
  const low = [];
  const exhausted = exhaustedBalances(data);

  (data.students || []).forEach(function (student) {
    if (student.archived) return;

    const left = packageBalance(data, student.id);

    if (left <= 0) return;

    const line = { student: student, left: left };

    if (left === 1) {
      low.push(line);
    } else {
      active.push(line);
    }
  });

  const row = function (line, note) {
    return '<tr>' +
      '<td data-label="الطالب">' + line.student.name + '</td>' +
      '<td data-label="الصف">' + line.student.grade + '</td>' +
      '<td data-label="الموبايل">' + line.student.phone + '</td>' +
      '<td data-label="المتبقي">' + line.left + '</td>' +
      '<td data-label="">' + note + '</td>' +
      '</tr>';
  };

  const lowRows = low.map(function (line) {
    return row(line, '<span class="tag tag-bad">آخر حصة</span>');
  }).join('');

  const doneRows = exhausted.map(function (line) {
    return '<tr>' +
      '<td data-label="الطالب">' + line.student.name + '</td>' +
      '<td data-label="الصف">' + line.student.grade + '</td>' +
      '<td data-label="آخر باقة">' + dayLabel(line.lastPurchase.createdAt) + '</td>' +
      '<td data-label="من">' + line.days + ' يوم</td>' +
      '<td data-label="">' + (line.expired
        ? '<span class="tag tag-bad">منتهية</span>'
        : '<span class="tag tag-none">خلصت</span>') + '</td>' +
      '</tr>';
  }).join('');

  const activeRows = active.map(function (line) {
    return row(line, '');
  }).join('');

  byId('balances').innerHTML =
    reportHeader(data, 'أرصدة الباقات', low.length + ' قرب يخلص') +
    '<div class="stat-row">' +
    '<div class="stat"><span>باقي لهم حصة واحدة</span><strong>' + low.length + '</strong></div>' +
    '<div class="stat"><span>رصيدهم خلص</span><strong>' + exhausted.length + '</strong></div>' +
    '<div class="stat"><span>لسه معاهم رصيد</span><strong>' + active.length + '</strong></div>' +
    '</div>' +
    '<h3 class="month-head">آخر حصة في الباقة</h3>' +
    (lowRows
      ? '<table><thead><tr><th>الطالب</th><th>الصف</th><th>الموبايل</th><th>المتبقي</th><th></th></tr></thead><tbody>' + lowRows + '</tbody></table>'
      : '<div class="empty">مفيش طالب باقي له حصة واحدة.</div>') +
    '<h3 class="month-head">رصيدهم خلص — محتاجين تجديد</h3>' +
    (doneRows
      ? '<table><thead><tr><th>الطالب</th><th>الصف</th><th>آخر باقة</th><th>من</th><th>الحالة</th></tr></thead><tbody>' + doneRows + '</tbody></table>'
      : '<div class="empty">مفيش حد رصيده خلص.</div>') +
    '<h3 class="month-head">باقي معاهم رصيد</h3>' +
    (activeRows
      ? '<table><thead><tr><th>الطالب</th><th>الصف</th><th>الموبايل</th><th>المتبقي</th><th></th></tr></thead><tbody>' + activeRows + '</tbody></table>'
      : '<div class="empty">مفيش باقات مفتوحة.</div>') +
    '<footer class="report-foot">' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '<span>' + data.centre.address + '</span>' +
    '</footer>';
}

render();

byId('print-balances').addEventListener('click', function () {
  window.print();
});
