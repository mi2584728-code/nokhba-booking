/* الطلبة المعرضين للتوقف: ٣ غيابات ورا بعض أو حضور أقل من ٦٠٪،
   ومين اتواصلنا مع ولي أمره ومين لسه. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function dayLabel(value) {
  const date = new Date(value);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  return date.getDate() + ' ' + months[date.getMonth()];
}

function render() {
  const rows = atRiskStudents(data);
  const streakThree = rows.filter(function (row) { return row.streak >= 3; }).length;
  const noContact = rows.filter(function (row) { return !row.contact; }).length;

  if (!rows.length) {
    byId('risk').innerHTML =
      reportHeader(data, 'طلبة معرضين للتوقف', 'مفيش حد دلوقتي') +
      '<div class="empty">مفيش طالب وصل لحد الخطر — مفيش ٣ غيابات ورا بعض ولا حضور أقل من ٦٠٪.</div>';

    return;
  }

  const body = rows.map(function (row) {
    return '<tr>' +
      '<td data-label="الطالب">' + row.student.name + '</td>' +
      '<td data-label="الصف">' + row.student.grade + '</td>' +
      '<td data-label="غيابات ورا بعض">' + row.streak + '</td>' +
      '<td data-label="نسبة الحضور">' + row.rate + '% من ' + row.marked + '</td>' +
      '<td data-label="آخر تواصل">' + (row.contact ? dayLabel(row.contact.at) : 'لسه') + '</td>' +
      '<td data-label=""><button class="b-chip" type="button" data-contact="' + row.student.id + '">سجّل تواصل</button></td>' +
      '</tr>';
  }).join('');

  byId('risk').innerHTML =
    reportHeader(data, 'طلبة معرضين للتوقف', rows.length + ' طالب') +
    '<div class="stat-row">' +
    '<div class="stat"><span>طلبة في الخطر</span><strong>' + rows.length + '</strong></div>' +
    '<div class="stat"><span>٣ غيابات ورا بعض</span><strong>' + streakThree + '</strong></div>' +
    '<div class="stat"><span>من غير تواصل</span><strong>' + noContact + '</strong></div>' +
    '</div>' +
    '<p class="summary">الحد: ٣ غيابات متتالية أو حضور أقل من ٦٠٪ بعد ٤ حصص على الأقل. زرار «سجّل تواصل» بيسجل مكالمة ولي الأمر في سجل الطالب.</p>' +
    '<table><thead><tr><th>الطالب</th><th>الصف</th><th>غيابات ورا بعض</th>' +
    '<th>نسبة الحضور</th><th>آخر تواصل</th><th></th></tr></thead><tbody>' + body + '</tbody></table>' +
    '<footer class="report-foot">' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '<span>' + data.centre.address + '</span>' +
    '</footer>';

  byId('risk').querySelectorAll('[data-contact]').forEach(function (button) {
    button.addEventListener('click', function () {
      logAbsenceContact(data, button.getAttribute('data-contact'), 'متابعة غياب');
      render();
    });
  });
}

render();

byId('print-risk').addEventListener('click', function () {
  window.print();
});
