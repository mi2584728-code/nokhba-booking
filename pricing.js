/* أسعار الحصص: متوسط سعر كل صف، وسجل كل تغيير في أسعار الباقات. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(Math.round(value)).toLocaleString('en-US') + ' ج.م';
}

function dayLabel(value) {
  const date = new Date(value);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()];
}

function render() {
  const grades = priceByGrade(data);
  const changes = priceLog(data).slice(0, 20);

  const gradeRows = grades.map(function (row) {
    return '<tr>' +
      '<td data-label="الصف">' + row.grade + '</td>' +
      '<td data-label="عدد الحصص">' + row.count + '</td>' +
      '<td data-label="متوسط السعر">' + money(row.average) + '</td>' +
      '<td data-label="من / لـ">' + money(row.min) + ' — ' + money(row.max) + '</td>' +
      '</tr>';
  }).join('');

  const changeRows = changes.length
    ? changes.map(function (row) {
      return '<tr>' +
        '<td data-label="الحاجة">' + row.name + '</td>' +
        '<td data-label="قبل">' + row.from + '</td>' +
        '<td data-label="بعد">' + row.to + '</td>' +
        '<td data-label="التاريخ">' + dayLabel(row.at) + '</td>' +
        '</tr>';
    }).join('')
    : '<tr><td colspan="4">مفيش تغييرات في الأسعار لسه.</td></tr>';

  byId('pricing').innerHTML =
    reportHeader(data, 'أسعار الحصص', grades.length + ' صف') +
    '<h3 class="month-head">متوسط سعر الحصة لكل صف</h3>' +
    '<table><thead><tr><th>الصف</th><th>عدد الحصص</th><th>متوسط السعر</th>' +
    '<th>من / لـ</th></tr></thead><tbody>' + gradeRows + '</tbody></table>' +
    '<h3 class="month-head">سجل تغييرات الأسعار</h3>' +
    '<p class="summary">كل تغيير في سعر باقة أو عدد حصصها بيتسجل هنا وقت الحفظ من الإعدادات.</p>' +
    '<table><thead><tr><th>الحاجة</th><th>قبل</th><th>بعد</th><th>التاريخ</th></tr></thead>' +
    '<tbody>' + changeRows + '</tbody></table>' +
    '<footer class="report-foot">' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '<span>' + data.centre.address + '</span>' +
    '</footer>';
}

render();

byId('print-pricing').addEventListener('click', function () {
  window.print();
});
