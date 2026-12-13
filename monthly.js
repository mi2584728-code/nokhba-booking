/* Monthly centre report: income, attendance, overdue balances and the busiest
   sessions of the month on one printable page. Reads ?month=YYYY-MM. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function monthLabel(key) {
  const parts = key.split('-');
  return monthNames[Number(parts[1]) - 1] + ' ' + parts[0];
}

function busiestRow(row) {
  const session = row.session;

  return '<tr>' +
    '<td data-label="الحصة">' + session.subject + ' — ' + session.grade + '</td>' +
    '<td data-label="المدرس">' + session.teacher + '</td>' +
    '<td data-label="الميعاد">' + formatDay(session.day) + ' ' + session.time + '</td>' +
    '<td data-label="حجوزات">' + row.bookings + '</td>' +
    '<td data-label="حضور">' + row.attended + '</td>' +
    '<td data-label="الإشغال">' + row.taken + ' من ' + row.capacity + '</td>' +
    '</tr>';
}

function overdueRow(row) {
  return '<tr>' +
    '<td data-label="الطالب">' + row.student.name + '</td>' +
    '<td data-label="الموبايل">' + row.student.phone + '</td>' +
    '<td data-label="المدفوع">' + money(row.paid) + '</td>' +
    '<td data-label="المتبقي">' + money(row.due) + '</td>' +
    '</tr>';
}

function summaryText(summary) {
  let text = 'الشهر ده فيه <b>' + summary.rows.length + '</b> حجز، و<b>' + summary.newStudents +
    '</b> طالب جديد. الحضور <b>' + summary.present + '</b> من <b>' + (summary.present + summary.absent) + '</b>';

  if (summary.attendanceRate !== null) {
    text = text + ' (نسبة حضور <b>' + summary.attendanceRate + '%</b>)';
  }

  text = text + '. تم تحصيل <b>' + money(summary.collected) + '</b> من إجمالي مستحق ' +
    money(summary.charged) + '. ';

  if (summary.overdue.length > 0) {
    text = text + 'فيه <b>' + summary.overdue.length + '</b> طالب عليهم متأخرات بإجمالي <b>' +
      money(summary.overdueTotal) + '</b>، وأكبر متأخرات عند ' + summary.overdue[0].student.name + '. ';
  } else {
    text = text + 'مفيش متأخرات على أي طالب. ';
  }

  if (summary.unmarked > 0) {
    text = text + 'فيه ' + summary.unmarked + ' حصة لسه محتاجة تسجيل حضور.';
  } else {
    text = text + 'كل الحصص حضورها متسجل.';
  }

  return text;
}


/* Per-student attendance inside the month. */
function studentAttendance(monthKey) {
  const map = {};

  monthBookings(data, monthKey).forEach(function (booking) {
    const student = findStudent(data, booking.studentId);

    if (!student) {
      return;
    }

    const row = map[student.id] || (map[student.id] = {
      student: student,
      bookings: 0,
      present: 0,
      absent: 0,
      unmarked: 0
    });

    row.bookings = row.bookings + 1;

    if (booking.attended === true) {
      row.present = row.present + 1;
    } else if (booking.attended === false) {
      row.absent = row.absent + 1;
    } else {
      row.unmarked = row.unmarked + 1;
    }
  });

  return Object.keys(map).map(function (id) {
    const row = map[id];
    const marked = row.present + row.absent;
    row.rate = marked ? Math.round((row.present / marked) * 100) : null;
    return row;
  }).sort(function (a, b) {
    if (a.rate === null && b.rate === null) {
      return b.bookings - a.bookings;
    }
    if (a.rate === null) {
      return 1;
    }
    if (b.rate === null) {
      return -1;
    }
    return a.rate - b.rate;
  });
}

function studentAttendanceRow(row) {
  return '<tr>' +
    '<td data-label="الطالب">' + row.student.name + '</td>' +
    '<td data-label="حجوزات">' + row.bookings + '</td>' +
    '<td data-label="حضور">' + row.present + '</td>' +
    '<td data-label="غياب">' + row.absent + '</td>' +
    '<td data-label="لم يُسجل">' + row.unmarked + '</td>' +
    '<td data-label="النسبة">' + (row.rate === null ? '—' : row.rate + '%') + '</td>' +
    '</tr>';
}

function previousMonthKey(monthKey) {
  const parts = monthKey.split('-');
  let year = Number(parts[0]);
  let month = Number(parts[1]) - 1;

  if (month === 0) {
    month = 12;
    year = year - 1;
  }

  return year + '-' + String(month).padStart(2, '0');
}

function deltaText(current, previous) {
  const diff = current - previous;

  if (!previous) {
    return '—';
  }

  if (diff === 0) {
    return 'زي الشهر اللي فات';
  }

  return (diff > 0 ? '+' : '−') + Math.abs(diff);
}

function compareSection(monthKey, summary) {
  const beforeKey = previousMonthKey(monthKey);
  const before = centreMonthSummary(data, beforeKey);

  if (!before.rows.length) {
    return '<p class="summary">مفيش بيانات لشهر ' + monthLabel(beforeKey) + ' للمقارنة.</p>';
  }

  return '<table><thead><tr><th>البند</th><th>' + monthLabel(beforeKey) + '</th><th>' + monthLabel(monthKey) + '</th><th>الفرق</th></tr></thead><tbody>' +
    '<tr><td data-label="البند">حجوزات</td><td>' + before.rows.length + '</td><td>' + summary.rows.length + '</td><td>' + deltaText(summary.rows.length, before.rows.length) + '</td></tr>' +
    '<tr><td data-label="البند">محصل</td><td>' + money(before.collected) + '</td><td>' + money(summary.collected) + '</td><td>' + deltaText(summary.collected, before.collected) + ' ج.م</td></tr>' +
    '<tr><td data-label="البند">نسبة الحضور</td><td>' + (before.attendanceRate === null ? '—' : before.attendanceRate + '%') + '</td><td>' + (summary.attendanceRate === null ? '—' : summary.attendanceRate + '%') + '</td><td>' +
      (before.attendanceRate === null || summary.attendanceRate === null ? '—' : deltaText(summary.attendanceRate, before.attendanceRate) + ' نقطة') + '</td></tr>' +
    '</tbody></table>';
}

/* Daily collections for the month, as simple bars. */
function dailyRevenue(monthKey) {
  const days = {};

  (data.receipts || []).forEach(function (receipt) {
    if (String(receipt.at).slice(0, 7) !== monthKey) {
      return;
    }

    const day = Number(String(receipt.at).slice(8, 10));
    days[day] = (days[day] || 0) + receipt.amount;
  });

  const keys = Object.keys(days).map(Number).sort(function (a, b) { return a - b; });

  if (!keys.length) {
    return '<div class="empty">مفيش تحصيل مسجل في الشهر ده.</div>';
  }

  const max = Math.max.apply(null, keys.map(function (day) { return days[day]; }));

  const bars = keys.map(function (day) {
    const height = max ? Math.round((days[day] / max) * 100) : 0;
    return '<div class="bar-col" title="' + day + ': ' + money(days[day]) + '">' +
      '<i style="height:' + height + '%"></i>' +
      '<small>' + day + '</small>' +
      '</div>';
  }).join('');

  return '<div class="bar-chart">' + bars + '</div>' +
    '<p class="summary">أعلى تحصيل في يوم واحد: <b>' + money(max) + '</b></p>';
}

/* Retention: who booked in the first half of the month and kept booking in the second half. */
function retentionSection(monthKey) {
  const parts = monthKey.split('-');
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const firstHalfEnd = monthKey + '-15';
  const secondHalfStart = monthKey + '-16';
  const secondHalfEnd = monthKey + '-' + (lastDay < 10 ? '0' + lastDay : lastDay);
  const today = todayKey();

  if (today < secondHalfStart) {
    return '<div class="empty">الشهر لسه في نصه الأول. تقرير الاحتفاظ بيبان بعد يوم 16.</div>';
  }

  const first = {};
  const second = {};

  (data.bookings || []).forEach(function (booking) {
    const day = String(booking.createdAt || '').slice(0, 10);

    if (day < monthKey + '-01' || day > secondHalfEnd) {
      return;
    }

    if (day <= firstHalfEnd) {
      first[booking.studentId] = true;
    } else if (day >= secondHalfStart) {
      second[booking.studentId] = true;
    }
  });

  const started = Object.keys(first);
  const kept = started.filter(function (id) { return second[id]; });
  const lost = started.filter(function (id) { return !second[id]; });
  const rate = started.length ? Math.round((kept.length / started.length) * 100) : 0;

  let out = '<p class="summary">من ' + started.length + ' طالب حجزوا في النص الأول من ' + monthLabel(monthKey) +
    '، <b>' + kept.length + '</b> كمّلوا وحجزوا تاني في النص التاني. نسبة الاحتفاظ: <b>' + rate + '%</b>.</p>';

  if (!lost.length) {
    return out + '<div class="empty">مفيش طالب وقف في نص الشهر.</div>';
  }

  const rows = lost.map(function (id) {
    const student = findStudent(data, id);
    const last = (data.bookings || []).filter(function (booking) {
      return booking.studentId === id && String(booking.createdAt || '') <= secondHalfEnd;
    }).map(function (booking) { return String(booking.createdAt || '').slice(0, 10); }).sort().pop();

    return {
      name: student ? student.name : id,
      grade: student ? student.grade : '—',
      phone: student ? student.phone : '—',
      last: last || '—'
    };
  }).sort(function (a, b) { return a.last < b.last ? 1 : -1; });

  return out + '<table><thead><tr><th>الطالب</th><th>الصف</th><th>الموبايل</th><th>آخر حجز</th></tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr>' +
        '<td data-label="الطالب">' + row.name + '</td>' +
        '<td data-label="الصف">' + row.grade + '</td>' +
        '<td data-label="الموبايل">' + row.phone + '</td>' +
        '<td data-label="آخر حجز">' + row.last + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table>';
}

/* Students who joined in this month. */
function newStudentsTable(monthKey) {
  const rows = data.students.filter(function (student) {
    return String(student.joined || '').slice(0, 7) === monthKey;
  });

  if (!rows.length) {
    return '<div class="empty">مفيش طلبة جداد في الشهر ده.</div>';
  }

  return '<table><thead><tr><th>الطالب</th><th>الصف</th><th>الموبايل</th><th>المصدر</th></tr></thead><tbody>' +
    rows.map(function (student) {
      return '<tr>' +
        '<td data-label="الطالب">' + student.name + '</td>' +
        '<td data-label="الصف">' + student.grade + '</td>' +
        '<td data-label="الموبايل">' + student.phone + '</td>' +
        '<td data-label="المصدر">' + (student.source || '—') + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table>';
}

/* Attendance against quiz results and homework, one row per student. */
function relationsTable(monthKey) {
  const rows = studentAttendance(monthKey).map(function (row) {
    const average = quizAverage(data, row.student.id);
    return {
      student: row.student,
      rate: row.rate,
      quiz: average,
      homework: homeworkDone(data, row.student.id),
      missed: homeworkMissed(data, row.student.id)
    };
  });

  if (!rows.length) {
    return '<div class="empty">مفيش بيانات كفاية في الشهر ده.</div>';
  }

  return '<table><thead><tr><th>الطالب</th><th>الحضور</th><th>متوسط الاختبارات</th><th>واجب مسلّم</th><th>واجب ناقص</th></tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr>' +
        '<td data-label="الطالب">' + row.student.name + '</td>' +
        '<td data-label="الحضور">' + (row.rate === null ? '—' : row.rate + '%') + '</td>' +
        '<td data-label="الاختبارات">' + (row.quiz === null ? '—' : row.quiz + '%') + '</td>' +
        '<td data-label="واجب مسلّم">' + row.homework + '</td>' +
        '<td data-label="واجب ناقص">' + row.missed + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table>';
}

/* Who covered which session, and what it cost. */
function substitutesTable(monthKey) {
  const rows = substitutesInMonth(data, monthKey);

  if (!rows.length) {
    return '<div class="empty">مفيش مدرسين بدلاء في الشهر ده.</div>';
  }

  const total = rows.reduce(function (sum, row) { return sum + row.pay; }, 0);

  return '<table><thead><tr><th>التاريخ</th><th>الحصة</th><th>البديل</th><th>الأجر</th></tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr>' +
        '<td data-label="التاريخ">' + shortDay(row.date) + '</td>' +
        '<td data-label="الحصة">' + row.session.subject + ' — ' + row.session.grade + '</td>' +
        '<td data-label="البديل">' + row.name + '</td>' +
        '<td data-label="الأجر">' + money(row.pay) + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table>' +
    '<p class="summary">إجمالي أجر البدلاء: <b>' + money(total) + '</b></p>';
}

/* Teacher rating averages for the month. */
function ratingsTable(monthKey) {
  const teachers = data.teachers || [];
  const rows = teachers.map(function (teacher) {
    return {
      name: teacher.name,
      month: teacherAverage(data, teacher.name, monthKey),
      all: teacherAverage(data, teacher.name),
      count: teacherRatings(data, teacher.name, monthKey).length
    };
  }).filter(function (row) { return row.count > 0; });

  if (!rows.length) {
    return '<div class="empty">مفيش تقييمات مدرسين في الشهر ده.</div>';
  }

  return '<table><thead><tr><th>المدرس</th><th>تقييم الشهر</th><th>المتوسط العام</th><th>عدد التقييمات</th></tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr>' +
        '<td data-label="المدرس">' + row.name + '</td>' +
        '<td data-label="الشهر">' + (row.month === null ? '—' : row.month + ' / 5') + '</td>' +
        '<td data-label="العام">' + (row.all === null ? '—' : row.all + ' / 5') + '</td>' +
        '<td data-label="العدد">' + row.count + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table>';
}

function render(monthKey) {
  const summary = centreMonthSummary(data, monthKey);
  const attendanceRows = studentAttendance(monthKey);
  const options = monthsWithData(data).map(function (key) {
    const selected = key === monthKey ? ' selected' : '';
    return '<option value="' + key + '"' + selected + '>' + monthLabel(key) + '</option>';
  }).join('');

  const busiest = summary.busiest.length
    ? '<table><thead><tr><th>الحصة</th><th>المدرس</th><th>الميعاد</th><th>حجوزات</th><th>حضور</th><th>الإشغال</th></tr></thead>' +
      '<tbody>' + summary.busiest.slice(0, 6).map(busiestRow).join('') + '</tbody></table>'
    : '<div class="empty">مفيش حصص في الشهر ده.</div>';

  const overdue = summary.overdue.length
    ? '<table><thead><tr><th>الطالب</th><th>الموبايل</th><th>المدفوع</th><th>المتبقي</th></tr></thead>' +
      '<tbody>' + summary.overdue.map(overdueRow).join('') + '</tbody></table>'
    : '<div class="empty">مفيش طلاب عليهم متأخرات.</div>';

  byId('report').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>تقرير المركز الشهري</h1><p>' + monthLabel(monthKey) + '</p></div>' +
    '</header>' +

    '<section class="student-block">' +
    '<div><h2>ملخص الشهر</h2>' +
    '<p>' + summary.rows.length + ' حجز · ' + summary.newStudents + ' طالب جديد · ' +
    (summary.attendanceRate === null ? 'مفيش حضور مسجل' : 'نسبة الحضور ' + summary.attendanceRate + '%') + '</p></div>' +
    '<div class="month-picker no-print"><label for="month-select">الشهر</label>' +
    '<select id="month-select">' + options + '</select></div>' +
    '</section>' +

    '<div class="stat-row">' +
    '<div class="stat"><span>المحصل</span><strong>' + money(summary.collected) + '</strong></div>' +
    '<div class="stat"><span>المتبقي على الطلاب</span><strong>' + money(summary.overdueTotal) + '</strong></div>' +
    '<div class="stat"><span>نسبة الحضور</span><strong>' + (summary.attendanceRate === null ? '—' : summary.attendanceRate + '%') + '</strong></div>' +
    '<div class="stat"><span>طلاب متأخرين</span><strong>' + summary.overdue.length + '</strong></div>' +
    '</div>' +

    '<h3 class="report-sub">الحصص الأكثر ازدحامًا</h3>' + busiest +
    '<h3 class="report-sub">طلاب عليهم متأخرات</h3>' + overdue +
    '<h3 class="report-sub">انتظام الطلاب في الشهر</h3>' +
    (attendanceRows.length
      ? '<table><thead><tr><th>الطالب</th><th>حجوزات</th><th>حضور</th><th>غياب</th><th>لم يُسجل</th><th>النسبة</th></tr></thead><tbody>' +
        attendanceRows.map(studentAttendanceRow).join('') + '</tbody></table>'
      : '<div class="empty">مفيش حجوزات في الشهر ده.</div>') +
    '<h3 class="report-sub">الحضور والنتايج والواجب</h3>' + relationsTable(monthKey) +
    '<h3 class="report-sub">تقييم المدرسين</h3>' + ratingsTable(monthKey) +
    '<h3 class="report-sub">المدرسين البدلاء</h3>' + substitutesTable(monthKey) +
    '<h3 class="report-sub">التحصيل اليومي</h3>' + dailyRevenue(monthKey) +
    '<h3 class="report-sub">الطلبة الجدد في الشهر</h3>' + newStudentsTable(monthKey) +
    '<h3 class="report-sub">الاحتفاظ بالطلبة</h3>' + retentionSection(monthKey) +
    '<h3 class="report-sub">مقارنة بالشهر اللي فات</h3>' + compareSection(monthKey, summary) +

    '<p class="summary">' + summaryText(summary) + '</p>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  byId('month-select').addEventListener('change', function (event) {
    const url = 'monthly.html?month=' + event.target.value;
    window.history.replaceState(null, '', url);
    render(event.target.value);
  });
}

/* ---------------- أرشيف نسخ التقرير ----------------
   الأرقام بتتغير مع كل تحصيل أو حجز، فبنحفظ صورة من التقرير نفسه (HTML)
   عشان ترجع تشوف أو تطبع أرقام الشهر زي ما كانت وقت الحفظ. */

const SNAP_KEY = 'nokhba_month_snapshots';
const SNAP_LIMIT = 12;

let viewingSnapshot = null;

function snapshots() {
  try {
    const list = JSON.parse(localStorage.getItem(SNAP_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function writeSnapshots(list) {
  try {
    localStorage.setItem(SNAP_KEY, JSON.stringify(list.slice(0, SNAP_LIMIT)));
  } catch (error) {
    const note = byId('snap-note');
    if (note) note.textContent = 'مفيش مساحة في المتصفح لحفظ نسخة جديدة. امسح نسخة قديمة الأول.';
  }
}

function saveSnapshot(monthKey) {
  const sheet = byId('report');
  const copy = sheet.cloneNode(true);

  Array.prototype.forEach.call(copy.querySelectorAll('.no-print'), function (node) {
    node.remove();
  });

  const list = snapshots();

  list.unshift({
    id: 'snap-' + Date.now(),
    at: new Date().toISOString(),
    month: monthKey,
    label: monthLabel(monthKey),
    html: copy.innerHTML
  });

  writeSnapshots(list);
  renderSnapshots();
}

function currentMonth() {
  const months = monthsWithData(data);
  const requested = params.get('month');
  return requested && months.indexOf(requested) !== -1 ? requested : months[0];
}

function openSnapshot(id) {
  const snap = snapshots().find(function (row) {
    return row.id === id;
  });

  if (!snap) {
    return;
  }

  viewingSnapshot = snap;
  byId('report').innerHTML = snap.html;
  renderSnapshots();
}

function renderSnapshots() {
  const host = byId('snapshots');

  if (!host) {
    return;
  }

  const list = snapshots();
  const rows = list.map(function (row) {
    const at = new Date(row.at);
    const when = at.getDate() + '/' + (at.getMonth() + 1) + ' · ' +
      String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');

    return '<div class="row">' +
      '<div class="row-main"><b>' + row.label + '</b><small>محفوظة ' + when + '</small></div>' +
      '<div class="row-side">' +
      '<button class="small-btn" type="button" data-snap-open="' + row.id + '">افتح</button>' +
      '<button class="small-btn" type="button" data-snap-del="' + row.id + '">امسح</button>' +
      '</div>' +
      '</div>';
  }).join('');

  host.innerHTML =
    (viewingSnapshot
      ? '<div class="snap-banner">بتشوف نسخة محفوظة من ' + viewingSnapshot.label +
        ' — <button class="small-btn" type="button" id="snap-back">رجوع للشهر الحالي</button></div>'
      : '') +
    '<div class="block-title">نسخ محفوظة <small>' + list.length + ' من ' + SNAP_LIMIT + '</small>' +
    '<button class="small-btn" type="button" id="snap-save">احفظ نسخة من الشهر</button></div>' +
    (list.length
      ? '<div class="panel">' + rows + '</div>'
      : '<p class="snap-note" id="snap-note">لسه مفيش نسخ محفوظة.</p>');

  const save = byId('snap-save');

  if (save) {
    save.addEventListener('click', function () {
      saveSnapshot(currentMonth());
    });
  }

  const back = byId('snap-back');

  if (back) {
    back.addEventListener('click', function () {
      viewingSnapshot = null;
      render(currentMonth());
      renderSnapshots();
    });
  }

  Array.prototype.forEach.call(host.querySelectorAll('[data-snap-open]'), function (button) {
    button.addEventListener('click', function () {
      openSnapshot(button.dataset.snapOpen);
    });
  });

  Array.prototype.forEach.call(host.querySelectorAll('[data-snap-del]'), function (button) {
    button.addEventListener('click', function () {
      writeSnapshots(snapshots().filter(function (row) {
        return row.id !== button.dataset.snapDel;
      }));
      if (viewingSnapshot && viewingSnapshot.id === button.dataset.snapDel) {
        viewingSnapshot = null;
        render(currentMonth());
      }
      renderSnapshots();
    });
  });
}

function start() {
  const months = monthsWithData(data);
  const requested = params.get('month');
  const monthKey = requested && months.indexOf(requested) !== -1 ? requested : months[0];

  render(monthKey);
  renderSnapshots();

  byId('print-month').addEventListener('click', function () {
    window.print();
  });
}

start();
