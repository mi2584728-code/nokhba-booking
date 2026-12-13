/* جودة البيانات: الطلبة الناقصين، الأرقام المكررة، والحصص اللي ناقصة مدرس أو قاعة أو حجوزات. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function sessionProblems(session) {
  const problems = [];

  if (!String(session.teacher || '').trim()) problems.push('مدرس ناقص');
  if (!session.roomId) problems.push('قاعة مش متحددة');
  if (!session.capacity || session.capacity < 1) problems.push('سعة غلط');

  if (!bookingsOfSession(data, session.id).filter(function (booking) { return !booking.cancelled; }).length) {
    problems.push('مفيش حجوزات');
  }

  return problems;
}

function studentRow(row) {
  return '<div class="ql-row"><div><b>' + row.student.name + '</b>' +
    '<small>' + row.problems.join(' · ') + '</small></div>' +
    '<a class="small-btn" href="admin.html#student-' + row.student.id + '">افتح</a></div>';
}

function sessionRow(session, problems) {
  return '<div class="ql-row"><div><b>' + session.subject + ' — ' + session.grade + '</b>' +
    '<small>' + formatDay(session.day) + ' ' + session.time + ' · ' + problems.join(' · ') + '</small></div></div>';
}

function render() {
  const studentIssues = dataQuality(data);
  const duplicates = duplicatePhones(data);
  const sessionIssues = data.sessions
    .filter(function (session) {
      return !session.archived;
    })
    .map(function (session) {
      return { session: session, problems: sessionProblems(session) };
    })
    .filter(function (row) {
      return row.problems.length > 0;
    });

  const total = studentIssues.length + duplicates.length + sessionIssues.length;

  byId('ql-sub').textContent = total ? total + ' حاجة محتاجة مراجعة' : 'كله تمام';
  byId('ql-sum').innerHTML =
    '<div><b>' + studentIssues.length + '</b><small>طلبة بيهم بيانات ناقصة</small></div>' +
    '<div><b>' + duplicates.length + '</b><small>أرقام مكررة</small></div>' +
    '<div><b>' + sessionIssues.length + '</b><small>حصص فيها مشكلة</small></div>' +
    '<div><b>' + (data.students || []).length + '</b><small>إجمالي الطلبة</small></div>';

  if (!total) {
    byId('ql-body').innerHTML = '<div class="ql-ok">مفيش أي مشكلة في البيانات دلوقتي.</div>';
    return;
  }

  byId('ql-body').innerHTML =
    (studentIssues.length
      ? '<div class="ql-block"><h2>طلبة ناقصين بيانات (' + studentIssues.length + ')</h2>' +
        studentIssues.slice(0, 20).map(studentRow).join('') + '</div>'
      : '') +
    (duplicates.length
      ? '<div class="ql-block"><h2>أرقام مكررة (' + duplicates.length + ')</h2>' +
        duplicates.slice(0, 20).map(function (row) {
          return '<div class="ql-row"><div><b>' + row.phone + '</b>' +
            '<small>' + row.students.map(function (student) { return student.name; }).join(' · ') + '</small></div></div>';
        }).join('') + '</div>'
      : '') +
    (sessionIssues.length
      ? '<div class="ql-block"><h2>حصص فيها مشكلة (' + sessionIssues.length + ')</h2>' +
        sessionIssues.slice(0, 20).map(function (row) {
          return sessionRow(row.session, row.problems);
        }).join('') + '</div>'
      : '');
}

byId('ql-print').addEventListener('click', function () {
  window.print();
});

render();
