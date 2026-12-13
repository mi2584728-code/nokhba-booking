/* Weekly parent report: one printable sheet per student per week.
   Reads ?student= and ?week= (the Saturday the week starts on). */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const student = findStudent(data, params.get('student'));

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function weekLabel(startKey) {
  return 'من ' + shortDay(startKey) + ' إلى ' + shortDay(weekEndKey(startKey));
}

/* Weeks that actually have sessions for this student, newest first. */
function weeksOf(student) {
  const keys = bookingsOfStudent(data, student.id).map(function (booking) {
    return weekStartKey(booking.createdAt);
  });
  const unique = Array.from(new Set(keys)).sort().reverse();

  return unique.length ? unique : [weekStartKey()];
}

function homeworkTag(booking) {
  if (booking.homework === true) {
    return ' <span class="tag tag-ok">واجب ✓</span>';
  }

  if (booking.homework === false) {
    return ' <span class="tag tag-bad">واجب ✗</span>';
  }

  return '';
}

function attendanceTag(booking) {
  if (booking.attended === true) {
    return '<span class="tag tag-ok">حاضر</span>';
  }

  if (booking.attended === false) {
    return '<span class="tag tag-bad">غايب</span>';
  }

  return '<span class="tag tag-none">لم يُسجل</span>';
}

function quizCell(studentId, sessionId, startKey) {
  const rows = attemptsInWeek(data, studentId, startKey).filter(function (attempt) {
    return attempt.sessionId === sessionId;
  });

  if (!rows.length) {
    return '<span class="tag tag-none">—</span>';
  }

  const best = rows.sort(function (a, b) {
    return (b.score / b.total) - (a.score / a.total);
  })[0];
  const percent = Math.round((best.score / best.total) * 100);
  const tone = percent >= 80 ? 'tag-ok' : percent >= 50 ? 'tag-none' : 'tag-bad';

  return '<span class="tag ' + tone + '">' + best.score + ' من ' + best.total + '</span>';
}

function rowHtml(booking, startKey) {
  const session = findSession(data, booking.sessionId);

  return '<tr>' +
    '<td data-label="التاريخ">' + shortDay(booking.createdAt) + '</td>' +
    '<td data-label="الحصة">' + session.subject + ' — ' + session.grade + '</td>' +
    '<td data-label="المدرس">' + session.teacher + '</td>' +
    '<td data-label="الحضور">' + attendanceTag(booking) + homeworkTag(booking) + '</td>' +
    '<td data-label="الاختبار">' + quizCell(student.id, session.id, startKey) + '</td>' +
    '<td data-label="المدفوع">' + money(booking.paid) + '</td>' +
    '</tr>';
}

/* A short paragraph a parent can read without the table. */
function parentSummary(summary) {
  const total = summary.rows.length;
  let text = 'حضر <b>' + student.name + '</b> ' + summary.present + ' من <b>' + total + '</b> حصة هذا الأسبوع. ';

  if (summary.absent > 0) {
    text = text + 'غاب عن <b>' + summary.absent + '</b> حصة، وده محتاج متابعة. ';
  } else if (summary.unmarked > 0) {
    text = text + 'فيه ' + summary.unmarked + ' حصة لسه محتاجة تسجيل حضور. ';
  } else if (total > 0) {
    text = text + 'الحضور منتظم، شكرًا لمتابعتك. ';
  }

  text = text + 'المدفوع هذا الأسبوع <b>' + money(summary.paid) + '</b>، ';

  if (summary.due > 0) {
    text = text + 'والمتبقي <b>' + money(summary.due) + '</b>. ';
  } else {
    text = text + 'ومفيش مبلغ متبقي. ';
  }

  if (summary.quizAverage !== null) {
    text = text + 'متوسط درجات الاختبارات <b>' + summary.quizAverage + '%</b>. ';
  } else {
    text = text + 'مفيش اختبارات متسجلة الأسبوع ده. ';
  }

  return text;
}

function render(startKey) {
  const summary = weekSummary(data, student.id, startKey);
  const options = weeksOf(student).map(function (key) {
    const selected = key === startKey ? ' selected' : '';
    return '<option value="' + key + '"' + selected + '>' + weekLabel(key) + '</option>';
  }).join('');

  const table = summary.rows.length
    ? '<table><thead><tr><th>التاريخ</th><th>الحصة</th><th>المدرس</th><th>الحضور</th><th>الاختبار</th><th>المدفوع</th></tr></thead>' +
      '<tbody>' + summary.rows.map(function (booking) { return rowHtml(booking, startKey); }).join('') + '</tbody></table>'
    : '<div class="empty">مفيش حصص للطالب في الأسبوع ده.</div>';

  byId('report').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>تقرير أسبوعي</h1><p>' + weekLabel(startKey) + '</p></div>' +
    '</header>' +

    '<section class="student-block">' +
    '<div><h2>' + student.name + '</h2>' +
    '<p>' + student.phone + ' · ' + student.grade + ' · كود ' + codeOf(student) + '</p></div>' +
    '<div class="month-picker no-print"><label for="week-select">الأسبوع</label>' +
    '<select id="week-select">' + options + '</select></div>' +
    '</section>' +

    '<div class="stat-row">' +
    '<div class="stat"><span>حضر</span><strong>' + summary.present + '</strong></div>' +
    '<div class="stat"><span>غاب</span><strong>' + summary.absent + '</strong></div>' +
    '<div class="stat"><span>مدفوع</span><strong>' + money(summary.paid) + '</strong></div>' +
    '<div class="stat"><span>المتبقي</span><strong>' + money(summary.due) + '</strong></div>' +
    '</div>' +

    table +

    '<p class="summary">' + parentSummary(summary) + '</p>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  byId('wa-parent').href = whatsappLink(student.phone, parentWeekMessage(data, student, startKey));
  byId('wa-parent').onclick = function () {
    logWeeklySend(data, student.id, startKey);
    paintSent(startKey);
  };
  paintSent(startKey);
  byId('week-select').addEventListener('change', function (event) {
    const url = 'weekly.html?student=' + encodeURIComponent(student.id) + '&week=' + event.target.value;
    window.history.replaceState(null, '', url);
    render(event.target.value);
  });
}

/* بيقول آخر مرة التقرير الأسبوعي اتبعت فيها لولي الأمر. */
function paintSent(weekKey) {
  const host = byId('wa-sent');

  if (!host) {
    return;
  }

  const at = weeklySentAt(data, student.id, weekKey);

  if (!at) {
    host.hidden = true;
    host.textContent = '';
    return;
  }

  const when = new Date(at);
  const label = when.getDate() + '/' + (when.getMonth() + 1) + ' · ' +
    String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0');

  host.hidden = false;
  host.textContent = 'اتبعت ' + label;
}

function start() {
  if (!student) {
    byId('report').innerHTML = '<div class="empty">الطالب غير موجود. ارجع للوحة الإدارة واختار طالب من القائمة.</div>';
    return;
  }

  const requested = params.get('week');
  const weeks = weeksOf(student);
  const startKey = requested && weeks.indexOf(requested) !== -1 ? requested : weeks[0];

  render(startKey);
  byId('print-week').addEventListener('click', function () {
    window.print();
  });
}

start();
