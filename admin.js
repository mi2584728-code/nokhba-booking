/* Admin dashboard: today, students, sessions, attendance and money. */

let data = loadStore();
let activeView = 'today';
let searchTerm = '';
let attendanceSessionId = data.sessions[0].id;
let activeStudentId = null;
let showArchived = false;
let sessionTerm = '';
let cancelTargetId = '';
let noticesSessionId = '';
let postponeTargetId = '';
let postponedNoticesId = '';
let mergeTargetId = '';
let mergeResult = null;

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return value.toLocaleString('en-US') + ' ج.م';
}

function sessionLabel(session) {
  return session.subject + ' — ' + session.grade;
}

function sessionTime(session) {
  return formatDay(session.day) + ' ' + session.time;
}

function capacityBar(session) {
  const left = seatsLeft(data, session.id);
  const taken = session.capacity - left;
  const percent = Math.round((taken / session.capacity) * 100);
  let tone = '';

  if (left === 0) {
    tone = ' is-full';
  } else if (left <= Math.ceil(session.capacity / 4)) {
    tone = ' is-low';
  }

  return '<div class="capacity-line">' +
    '<div class="bar' + tone + '"><i style="width: ' + percent + '%"></i></div>' +
    '<small>' + taken + ' من ' + session.capacity + '</small>' +
    '</div>';
}

function emptyPanel(message, hint) {
  return '<div class="panel empty-state">' +
    '<div class="empty-icon" aria-hidden="true">•</div>' +
    '<b>' + message + '</b>' +
    (hint ? '<small>' + hint + '</small>' : '') +
    '</div>';
}

/* ---------- today ---------- */

function renderToday() {
  const todays = bookingsToday(data);
  const collectedToday = todays.reduce(function (sum, booking) { return sum + booking.paid; }, 0);
  const summary = moneySummary(data);
  const weekday = new Date().getDay();
  const todaySessions = data.sessions.filter(function (session) { return session.day === weekday; });

  /* مؤشرات النهاردة: إشغال المقاعد، نسبة الغياب، ونسبة التحصيل. */
  let seatsBooked = 0;
  let seatsTotal = 0;

  todaySessions.forEach(function (session) {
    seatsBooked = seatsBooked + bookingsOfSession(data, session.id).length;
    seatsTotal = seatsTotal + (Number(session.capacity) || 0);
  });

  const occupancy = seatsTotal ? Math.round((seatsBooked / seatsTotal) * 100) : null;

  const markedToday = todays.filter(function (booking) {
    return booking.attended === true || booking.attended === false;
  });
  const absentToday = markedToday.filter(function (booking) { return booking.attended === false; }).length;
  const absenceRate = markedToday.length ? Math.round((absentToday / markedToday.length) * 100) : null;
  const collectionRate = summary.charged ? Math.round((summary.paid / summary.charged) * 100) : null;

  const stats = [
    { label: 'حجوزات النهاردة', value: todays.length, tone: 'is-brand' },
    { label: 'محصل النهاردة', value: money(collectedToday) },
    { label: 'إشغال المقاعد', value: occupancy === null ? '—' : occupancy + '%' },
    { label: 'غياب النهاردة', value: absenceRate === null ? '—' : absenceRate + '%' },
    { label: 'نسبة التحصيل', value: collectionRate === null ? '—' : collectionRate + '%' },
    { label: 'طلاب مسجلين', value: data.students.length },
    { label: 'متأخرات على الطلاب', value: money(summary.due) }
  ];

  const statHtml = stats.map(function (stat) {
    return '<div class="stat-card ' + (stat.tone || '') + '"><span>' + stat.label + '</span><strong>' + stat.value + '</strong></div>';
  }).join('');

  const bookingRows = todays.map(function (booking) {
    const student = findStudent(data, booking.studentId);
    const session = findSession(data, booking.sessionId);
    const paid = booking.paid >= session.price;
    const badge = paid
      ? '<span class="badge badge-ok">مدفوع</span>'
      : '<span class="badge badge-due">' + (booking.paid > 0 ? 'مدفوع جزئي' : 'غير مدفوع') + '</span>';

    const reminder = whatsappLink(student.phone, reminderMessage(data, booking));
    const reminded = reminderSentToday(data, student.id, 'reminder');

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + session.subject + ' · ' + booking.ref + '</small></div>' +
      '<div class="row-side">' + badge +
      (reminded ? '<span class="badge badge-ok">اتذكر</span>' : '') +
      '<a class="wa-btn" href="' + reminder + '" target="_blank" rel="noopener" data-remind="' + student.id + '">تذكير</a>' +
      '</div>' +
      '</div>';
  }).join('');

  const sessionRows = todaySessions.map(function (session) {
    const left = seatsLeft(data, session.id);
    return '<div class="row">' +
      '<div class="row-main"><b>' + sessionLabel(session) + '</b><small>' + session.teacher + ' · ' + session.time + '</small>' + capacityBar(session) + '</div>' +
      '<div class="row-side"><span class="badge ' + (left === 0 ? 'badge-due' : 'badge-ok') + '">' + (left === 0 ? 'مكتمل' : left + ' متاح') + '</span></div>' +
      '</div>';
  }).join('');

  const debtors = data.students.filter(function (student) {
    return !student.archived && studentBalance(data, student.id).due > 0;
  }).slice(0, 8);

  const paymentRows = debtors.map(function (student) {
    const due = studentBalance(data, student.id).due;
    const sent = reminderSentToday(data, student.id, 'payment');

    return '<div class="row">' +
      '<div class="row-main"><b>' + student.name + '</b><small>متبقي ' + money(due) + '</small></div>' +
      '<div class="row-side">' +
      (sent ? '<span class="badge badge-ok">اتذكر</span>' : '<span class="badge badge-due">لسه</span>') +
      '<button class="wa-btn" type="button" data-pay-remind="' + student.id + '">تذكير بالدفع</button>' +
      '</div>' +
      '</div>';
  }).join('');

  const absences = absencesToday(data);
  const absenceRows = absences.map(function (booking) {
    const student = findStudent(data, booking.studentId);
    const session = findSession(data, booking.sessionId);
    const sent = absenceAlertSent(data, booking.id);

    return '<div class="row">' +
      '<div class="row-main"><b>' + student.name + '</b>' +
      '<small>' + sessionLabel(session) + ' · ' + booking.ref + '</small></div>' +
      '<div class="row-side">' +
      (sent ? '<span class="badge badge-ok">اتبلغ</span>' : '<span class="badge badge-due">لسه</span>') +
      '<button class="wa-btn" type="button" data-absence-alert="' + booking.id + '">إبلاغ ولي الأمر</button>' +
      '</div>' +
      '</div>';
  }).join('');

  const recent = recentLog(data, 12);

  const logRows = recent.map(function (entry) {
    const at = new Date(entry.at);
    const day = at.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    const time = String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');

    return '<div class="log-row"><span>' + entry.text + '</span><small>' + day + ' · ' + time + '</small></div>';
  }).join('');

  byId('view-today').innerHTML =
    '<h2 class="view-title">ملخص اليوم</h2>' +
    '<div class="stat-grid">' + statHtml + '</div>' +
    '<div class="block-title">حجوزات النهاردة <small>' + todays.length + ' حجز</small>' +
    '<button class="small-btn" id="export-bookings" type="button">تصدير CSV</button></div>' +
    (todays.length ? '<div class="panel">' + bookingRows + '</div>' : emptyPanel('مفيش حجوزات جديدة النهاردة لحد الآن.')) +
    (absences.length
      ? '<div class="block-title">غياب النهاردة <small>' + absences.length + ' طالب · بلّغ ولي الأمر في نفس اليوم</small></div>' +
        '<div class="panel">' + absenceRows + '</div>'
      : '') +
    (debtors.length
      ? '<div class="block-title">تذكير الدفع <small>' + debtors.length + ' طالب عليهم متبقي</small></div>' +
        '<div class="panel">' + paymentRows + '</div>'
      : '') +
    (todaySessions.length
      ? '<div class="block-title">حصص النهاردة <small>' + formatDay(weekday) + '</small></div><div class="panel">' + sessionRows + '</div>'
      : '') +
    (recent.length
      ? '<div class="block-title">سجل العمليات <small>آخر ' + recent.length + '</small></div><div class="panel log-list">' + logRows + '</div>'
      : '') +
    backupBanner() +
    lateBanner() +
    requestsSection() +
    eventsSection() +
    complaintsSection() +
    leadsSection() +
    stalledSection() +
    reportsSection() +
    settingsSection();

  byId('view-today').querySelectorAll('[data-remind]').forEach(function (link) {
    link.addEventListener('click', function () {
      logReminder(data, link.dataset.remind, 'reminder');
    });
  });

  byId('view-today').querySelectorAll('[data-pay-remind]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        const student = findStudent(data, button.dataset.payRemind);

        if (!student) {
          return;
        }

        window.open(whatsappLink(student.phone, paymentReminderMessage(data, student)), '_blank');
        logReminder(data, student.id, 'payment');
        renderToday();
        showToast('اتفتحت رسالة تذكير الدفع واتسجلت');
      });
    });
  });

  byId('view-today').querySelectorAll('[data-absence-alert]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        const booking = data.bookings.find(function (item) { return item.id === button.dataset.absenceAlert; });

        if (!booking) {
          return;
        }

        const student = findStudent(data, booking.studentId);
        window.open(whatsappLink(student.phone, absenceMessage(data, booking)), '_blank');
        logAbsenceAlert(data, booking);
        renderToday();
        showToast('اتفتحت رسالة الواتساب واتسجل التنبيه');
      });
    });
  });

  byId('export-bookings').addEventListener('click', function () {
    guardButton(byId('export-bookings'), exportBookings);
  });
  bindReports();
  bindRequests();
  bindStalled();
  bindLeads();
  bindComplaints();
  bindEvents();
  bindSettings();

  refreshTodayBadge();
}

/* ---------- centre settings ---------- */

function settingsSection() {
  const centre = data.centre || {};

  return '<div class="block-title">إعدادات السنتر <small>الاسم والتليفون والعنوان بيظهروا في التقرير والإيصال</small></div>' +
    '<div class="panel settings-box">' +
    '<label class="field"><span>اسم السنتر</span>' +
    '<input class="text-input" id="centre-name" type="text" value="' + (centre.name || '') + '" /></label>' +
    '<label class="field"><span>التليفون</span>' +
    '<input class="text-input" id="centre-phone" type="tel" inputmode="tel" value="' + (centre.phone || '') + '" /></label>' +
    '<label class="field"><span>العنوان</span>' +
    '<input class="text-input" id="centre-address" type="text" value="' + (centre.address || '') + '" /></label>' +
    '<label class="field"><span>اسم المستخدم في التقارير</span>' +
    '<input class="text-input" id="centre-operator" type="text" placeholder="اسم اللي بيطبع التقارير" value="' + (centre.operator || '') + '" /></label>' +
    '<div class="row-actions"><button class="small-btn is-active" id="centre-save" type="button">حفظ الإعدادات</button></div>' +
    '</div>' +
    '<div class="block-title">نسخة احتياطية <small>' + backupLine() + '</small></div>' +
    '<div class="panel quiz-form">' +
    '<div class="row-actions">' +
    '<button class="small-btn" id="backup-now" type="button">تنزيل نسخة (JSON)</button>' +
    '<button class="small-btn" id="backup-import" type="button">استرجاع من ملف</button>' +
    '<a class="small-btn" href="guide.html">دليل الاستخدام</a>' +
    '<input id="backup-file" type="file" accept="application/json,.json" hidden />' +
    '</div>' +
    '<div class="form-hint">النسخة فيها كل الطلبة والحصص والحجوزات والمدفوعات والمصروفات. الاحتفاظ بنسخة كل أسبوع بيحميك من أي فقد في الجهاز.</div>' +
    '</div>';
}

function backupLine() {
  const age = backupAgeDays();

  if (age === null) {
    return 'لسه مفيش نسخة';
  }

  if (age === 0) {
    return 'آخر نسخة النهاردة';
  }

  return 'آخر نسخة من ' + age + ' يوم';
}

function exportBackup() {
  const payload = backupPayload(data);
  const blob = new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'nokhba-backup-' + stamp() + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  markBackupNow();
  renderToday();
  showToast('اتنزلت نسخة احتياطية');
}

function importBackupFile(event) {
  const file = event.target.files && event.target.files[0];

  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.onload = function () {
    try {
      const restored = restorePayload(String(reader.result));

      if (!window.confirm('هيتم استبدال البيانات الحالية بالنسخة دي (' + restored.students.length + ' طالب). تكمل؟')) {
        return;
      }

      data = restored;
      searchTerm = '';
      attendanceSessionId = data.sessions[0].id;
      switchView('today');
      showToast('اترجعت النسخة الاحتياطية');
    } catch (error) {
      showToast(error.message || 'الملف مش مقروء');
    }
  };

  reader.readAsText(file);
}

function bindSettings() {
  const button = byId('centre-save');

  if (!button) {
    return;
  }

  byId('backup-now').addEventListener('click', function () {
    guardButton(byId('backup-now'), exportBackup);
  });

  byId('backup-import').addEventListener('click', function () {
    byId('backup-file').click();
  });

  byId('backup-file').addEventListener('change', importBackupFile);

  button.addEventListener('click', function () {
    const name = byId('centre-name').value.trim();
    const phone = byId('centre-phone').value.trim();
    const address = byId('centre-address').value.trim();

    if (name.length < 3) {
      showToast('اسم السنتر قصير');
      return;
    }

    data.centre = data.centre || {};
    data.centre.name = name;
    data.centre.phone = phone;
    data.centre.address = address;
    data.centre.operator = byId('centre-operator').value.trim();
    saveStore(data);
    logAction(data, 'settings', 'تعديل إعدادات السنتر');
    showToast('الإعدادات اتحفظت');
  });
}

/* ---------- students ---------- */

function studentRows(students) {
  return students.map(function (student) {
    const balance = studentBalance(data, student.id);
    const count = bookingsOfStudent(data, student.id).length;
    const credit = packageBalance(data, student.id);
    const badge = balance.due > 0
      ? '<span class="badge badge-due">' + money(balance.due) + '</span>'
      : '<span class="badge badge-ok">مسدد</span>';
    const packageLine = credit > 0 ? ' · رصيد ' + credit + ' حصة' : '';
    const loyalty = loyaltyState(data, student.id);
    const loyaltyLine = loyalty.available > 0
      ? ' · حصة مجانية جاهزة'
      : (loyalty.cycle > 0 ? ' · ولاء ' + loyalty.cycle + ' من ' + loyalty.size : '');

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main" role="button" tabindex="0" data-open="' + student.id + '"><b>' + student.name + '</b><small>' + student.phone + ' · ' + student.grade + ' · ' + count + ' حصة' + packageLine + loyaltyLine + '</small></div>' +
      '<div class="row-side">' + badge +
      '<div class="row-actions">' +
      '<a class="small-btn" href="report.html?student=' + student.id + '">تقرير</a>' +
      '<a class="small-btn" href="card.html?code=' + codeOf(student) + '">كارت</a>' +
      '</div>' +
      '</div>' +
      '</div>';
  }).join('');
}

function filterStudents() {
  const term = searchKey(searchTerm);
  const digits = searchTerm.replace(/[^0-9]/g, '');
  const visible = data.students.filter(function (student) {
    return showArchived || !student.archived;
  });

  if (!term && !digits) {
    return visible;
  }

  return visible.filter(function (student) {
    const byName = term && searchKey(student.name).indexOf(term) !== -1;
    const byPhone = digits && student.phone.indexOf(digits) !== -1;
    return Boolean(byName || byPhone);
  });
}

/* Redraws only the list under the search box, so typing keeps the caret in place. */
function renderStudentList() {
  const students = filterStudents();
  const list = byId('student-list');
  const count = byId('student-count');

  if (!list) {
    return;
  }

  list.innerHTML = students.length
    ? '<div class="panel">' + studentRows(students) + '</div>'
    : emptyPanel('مفيش طالب بالاسم أو الرقم ده.');

  if (count) {
    count.textContent = students.length + ' طالب';
  }

  list.querySelectorAll('[data-open]').forEach(function (cell) {
    cell.addEventListener('click', function () {
      openStudent(cell.dataset.open);
    });

    cell.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openStudent(cell.dataset.open);
      }
    });
  });
}

/* One step back on the sensitive screens: the state before the last change. */
const UNDO_KEY = 'nokhba_undo';

function rememberUndo(label) {
  try {
    sessionStorage.setItem(UNDO_KEY, JSON.stringify({ label: label, at: Date.now(), data: data }));
  } catch (error) {
    /* storage full: undo is a convenience, not a promise */
  }
}

function undoLabel() {
  try {
    const raw = sessionStorage.getItem(UNDO_KEY);
    return raw ? JSON.parse(raw).label : '';
  } catch (error) {
    return '';
  }
}

function undoLast() {
  try {
    const raw = sessionStorage.getItem(UNDO_KEY);

    if (!raw) {
      showToast('مفيش تعديل ترجع له');
      return;
    }

    const snapshot = JSON.parse(raw);

    if (!window.confirm('هيتم إرجاع البيانات لحالة ما قبل: ' + snapshot.label + '. تكمل؟')) {
      return;
    }

    data = snapshot.data;
    saveStore(data);
    sessionStorage.removeItem(UNDO_KEY);
    switchView(activeView);
    showToast('اترجعت الحالة السابقة');
  } catch (error) {
    showToast('مش قادر أرجع التعديل');
  }
}

function undoButton() {
  const label = undoLabel();

  if (!label) {
    return '';
  }

  return '<button class="small-btn" id="undo-last" type="button">إرجاع: ' + label + '</button>';
}

function bindUndo() {
  const button = byId('undo-last');

  if (button) {
    button.addEventListener('click', function () {
      guardButton(button, undoLast);
    });
  }
}

/* A closed day asks before anything backdated gets written. */
function dayIsOpen(action) {
  const closed = dayCloseOf(data, todayKey());

  if (!closed) {
    return true;
  }

  return window.confirm('يوم النهاردة مقفول ومطابقة الكاش اتسجلت. ' + action + ' دلوقتي هيعمل تعديل بأثر رجعي. تكمل؟');
}

/* A short data-quality report with a fix form. */
function qualitySection() {
  const issues = dataQuality(data);
  const duplicates = duplicatePhones(data);

  if (!issues.length && !duplicates.length) {
    return '';
  }

  const issueRows = issues.slice(0, 6).map(function (row) {
    return '<div class="row">' +
      '<div class="row-main"><b>' + row.student.name + '</b><small>' + row.problems.join(' · ') + '</small></div>' +
      '<div class="row-side"><button class="small-btn" type="button" data-fix="' + row.student.id + '">تصحيح</button></div>' +
      '</div>';
  }).join('');

  const dupRows = duplicates.slice(0, 4).map(function (row) {
    const keep = row.students[0];
    const others = row.students.slice(1);

    return '<div class="row">' +
      '<div class="row-main"><b>' + row.phone + '</b><small>' +
      row.students.map(function (student) { return student.name; }).join(' · ') + '</small></div>' +
      '<div class="row-side">' +
      others.map(function (student) {
        return '<button class="small-btn" type="button" data-merge="' + keep.id + '|' + student.id + '">دمج ' + student.name + ' في ' + keep.name + '</button>';
      }).join('') +
      '</div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">جودة البيانات <small>' + issues.length + ' سجل ناقص · ' + duplicates.length + ' رقم مكرر</small></div>' +
    '<div class="panel">' + issueRows +
    (dupRows ? '<div class="block-title">أرقام مكررة</div>' + dupRows : '') +
    '</div>' +
    '<div class="panel quiz-form" id="fix-box" hidden>' +
    '<div class="form-title" id="fix-title">تصحيح بيانات</div>' +
    '<div class="inline-fields">' +
    '<input class="text-input" id="fix-name" type="text" placeholder="الاسم" />' +
    '<input class="text-input" id="fix-phone" type="tel" inputmode="tel" placeholder="الموبايل" />' +
    '</div>' +
    '<input class="text-input" id="fix-grade" type="text" placeholder="الصف" />' +
    '<div class="row-actions"><button class="small-btn is-active" id="fix-save" type="button">حفظ التصحيح</button></div>' +
    '</div>';
}

function errorLogSection() {
  const list = clientErrors();

  if (!list.length) {
    return '';
  }

  const rows = list.slice(0, 8).map(function (row) {
    const at = new Date(row.at);
    const when = at.getDate() + '/' + (at.getMonth() + 1) + ' · ' +
      String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
    return '<div class="row">' +
      '<div class="row-main"><b>' + row.message + '</b><small>' + row.page + ' · ' + when + (row.where ? ' · ' + row.where : '') + '</small></div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">أخطاء حصلت على الجهاز <small>' + list.length + ' خطأ</small>' +
    '<button class="small-btn" id="clear-errors" type="button">مسح السجل</button></div>' +
    '<div class="panel">' + rows + '</div>';
}

function bindQuality() {
  const box = byId('fix-box');

  if (!box) {
    return;
  }

  let target = null;

  byId('view-students').querySelectorAll('[data-fix]').forEach(function (button) {
    button.addEventListener('click', function () {
      target = findStudent(data, button.dataset.fix);

      if (!target) {
        return;
      }

      box.hidden = false;
      byId('fix-title').textContent = 'تصحيح ' + target.name;
      byId('fix-name').value = target.name;
      byId('fix-phone').value = target.phone;
      byId('fix-grade').value = target.grade;
      byId('fix-name').focus();
    });
  });

  byId('view-students').querySelectorAll('[data-merge]').forEach(function (button) {
    button.addEventListener('click', function () {
      const ids = button.dataset.merge.split('|');
      const keep = findStudent(data, ids[0]);
      const drop = findStudent(data, ids[1]);

      if (!keep || !drop) {
        return;
      }

      const sure = window.confirm('هتتنقل كل حجوزات ومدفوعات ' + drop.name + ' على ' + keep.name +
        ' ويتشال السجل المكرر. تأكيد؟');

      if (!sure) {
        return;
      }

      guardButton(button, function () {
        mergeStudents(data, keep.id, drop.id);
        renderStudents();
        showToast('اتعمل الدمج');
      });
    });
  });

  byId('fix-save').addEventListener('click', function () {
    if (!target) {
      return;
    }

    const phone = byId('fix-phone').value.trim();

    if (phone && !/^01[0-9]{9}$/.test(phone)) {
      showToast('رقم الموبايل لازم ١١ رقم يبدأ بـ 01');
      return;
    }

    guardButton(byId('fix-save'), function () {
      updateStudentDetails(data, target.id, {
        name: byId('fix-name').value,
        phone: phone,
        grade: byId('fix-grade').value
      });
      renderStudents();
      showToast('اتصححت البيانات');
    });
  });
}

function renderStudents() {
  byId('view-students').innerHTML =
    '<h2 class="view-title">الطلاب</h2>' +
    '<div class="search-box">' +
    '<label class="visually-hidden" for="student-search">ابحث عن طالب</label>' +
    '<input id="student-search" type="search" placeholder="ابحث بالاسم أو رقم الموبايل" value="' + searchTerm + '" />' +
    '</div>' +
    '<div class="block-title">' + (searchTerm ? 'نتيجة البحث' : 'كل الطلاب') + ' <small id="student-count"></small>' +
    '<button class="small-btn" id="import-students" type="button">استيراد CSV</button>' +
    '<button class="small-btn" id="export-students" type="button">تصدير CSV</button>' +
    '<button class="small-btn" id="toggle-archived" type="button">' + (showArchived ? 'إخفاء المؤرشفين' : 'المؤرشفين') + '</button>' +
    '<button class="small-btn" id="export-phones" type="button">أرقام للمراجعة</button>' +
    '<a class="small-btn" href="cards.html">كروت الفصل</a>' +
    '<a class="small-btn" href="gate.html">كشك الاستقبال</a>' +
    '<a class="small-btn" href="reconcile.html">كشف المطابقة اليومي</a>' +
    '<a class="small-btn" href="upcoming.html">الالتزامات القادمة</a>' +
    '<a class="small-btn" href="absences.html">غياب حسب اليوم والمدرس</a>' +
    '<a class="small-btn" href="demand.html">الأكثر والأقل طلبًا</a>' +
    '<a class="small-btn" href="quality.html">جودة البيانات</a>' +
    '<a class="small-btn" href="backups.html">النسخ الاحتياطي</a>' +
    '<a class="small-btn" href="logs.html">سجل العمليات</a></div>' +
    '<input id="import-file" type="file" accept=".csv,text/csv" hidden />' +
    qualitySection() +
    errorLogSection() +
    (showArchived ? archivedStudentsBlock() : '') +
    '<div id="student-list"></div>';

  renderStudentList();

  byId('export-students').addEventListener('click', exportStudents);

  byId('export-phones').addEventListener('click', function () {
    guardButton(byId('export-phones'), exportPhones);
  });
  byId('import-students').addEventListener('click', function () {
    byId('import-file').click();
  });
  byId('import-file').addEventListener('change', readImportFile);
  byId('toggle-archived').addEventListener('click', function () {
    showArchived = !showArchived;
    renderStudents();
  });

  bindQuality();

  const clearErrors = byId('clear-errors');

  if (clearErrors) {
    clearErrors.addEventListener('click', function () {
      clearClientErrors();
      renderStudents();
    });
  }

  byId('view-students').querySelectorAll('[data-unarchive]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        setStudentArchived(data, button.dataset.unarchive, false);
        renderStudents();
        showToast('رجع الطالب للنشطين');
      });
    });
  });

  let timer = null;

  byId('student-search').addEventListener('input', function (event) {
    searchTerm = event.target.value;
    clearTimeout(timer);
    timer = setTimeout(renderStudentList, 120);
  });
}

/* ---------- importing students from a CSV file ---------- */

/* Reads a CSV the way Excel writes it: optional BOM, quoted cells, comma,
   semicolon or tab between cells. */
function parseCsv(text) {
  const clean = String(text || '').replace(/^\ufeff/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean.charAt(i);

    if (quoted) {
      if (char === '"' && clean.charAt(i + 1) === '"') {
        cell = cell + '"';
        i = i + 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell = cell + char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',' || char === ';' || char === '\t') {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (char !== '\r') {
      cell = cell + char;
    }
  }

  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter(function (line) {
    return line.some(function (value) { return String(value).trim() !== ''; });
  });
}

/* Finds the name, phone and grade columns from an Arabic or English header row. */
function headerIndex(header) {
  const keys = header.map(function (cell) { return searchKey(cell); });

  function find(names) {
    for (let i = 0; i < keys.length; i++) {
      if (names.indexOf(keys[i]) !== -1) {
        return i;
      }
    }
    return -1;
  }

  return {
    name: find(['الاسم', 'اسم', 'اسم الطالب', 'الطالب', 'name', 'student', 'student name']),
    phone: find(['الموبايل', 'رقم الموبايل', 'الهاتف', 'التليفون', 'الموبايل / الواتس', 'phone', 'mobile', 'phone number']),
    grade: find(['الصف', 'الصف الدراسي', 'الصف الدراسى', 'grade', 'class'])
  };
}

function importRows(text) {
  const rows = parseCsv(text);

  if (!rows.length) {
    showToast('الملف فاضي');
    return;
  }

  let map = headerIndex(rows[0]);
  let body = rows.slice(1);

  if (map.name === -1 || map.phone === -1) {
    map = { name: 0, phone: 1, grade: 2 };
    body = rows;
  }

  let added = 0;
  let skipped = 0;

  body.forEach(function (row) {
    const result = addStudent(data, {
      name: row[map.name],
      phone: row[map.phone],
      grade: map.grade >= 0 ? row[map.grade] : ''
    });

    if (result.error) {
      skipped = skipped + 1;
    } else {
      added = added + 1;
    }
  });

  if (added > 0) {
    logAction(data, 'import', 'استيراد ' + added + ' طالب من ملف' + (skipped ? ' (' + skipped + ' سطر اتخطى)' : ''));
  }

  searchTerm = '';
  renderStudents();
  showToast(added > 0
    ? 'تمت إضافة ' + added + ' طالب' + (skipped ? ' · اتخطى ' + skipped + ' سطر' : '')
    : 'مفيش طالب اتضاف · اتخطى ' + skipped + ' سطر');
}

function readImportFile(event) {
  const input = event.target;
  const file = input.files && input.files[0];

  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.onload = function () {
    importRows(String(reader.result || ''));
    input.value = '';
  };

  reader.onerror = function () {
    showToast('مقدرتش أقرا الملف');
    input.value = '';
  };

  reader.readAsText(file, 'utf-8');
}

/* ---------- sessions ---------- */

function roomOptions(selectedId) {
  return '<option value="">بدون قاعة</option>' + (data.rooms || []).map(function (room) {
    const selected = room.id === selectedId ? ' selected' : '';
    return '<option value="' + room.id + '"' + selected + '>' + room.name + ' · ' + room.capacity + ' مقعد</option>';
  }).join('');
}

/* A teacher booked into two sessions at the same day and time. */
function teacherClashes() {
  const seen = {};
  const rows = [];

  data.sessions.forEach(function (session) {
    const key = session.teacher + '|' + session.day + '|' + session.time;

    if (seen[key]) {
      rows.push({ first: seen[key], second: session });
    } else {
      seen[key] = session;
    }
  });

  return rows;
}

function clashNotes() {
  const clashes = sessionClashes(data);
  const overflow = roomOverflows(data);
  const teacherRows = teacherClashes();
  let html = '';

  if (teacherRows.length) {
    html = html + '<div class="clash-note">المدرس في حصتين في نفس الوقت: ' + teacherRows.map(function (row) {
      return row.first.teacher + ' — ' + row.first.subject + ' (' + row.first.grade + ') و ' +
        row.second.subject + ' (' + row.second.grade + ') ' + formatDay(row.first.day) + ' ' + row.first.time;
    }).join(' · ') + '</div>';
  }

  if (clashes.length) {
    html = html + '<div class="clash-note">تعارض في القاعة: ' + clashes.map(function (row) {
      return row.room.name + ' — ' + row.first.subject + ' (' + row.first.grade + ') و ' +
        row.second.subject + ' (' + row.second.grade + ') ' + formatDay(row.first.day) + ' ' + row.first.time;
    }).join(' · ') + '</div>';
  }

  if (overflow.length) {
    html = html + '<div class="clash-note is-warn">قاعة أصغر من عدد الطلاب: ' + overflow.map(function (session) {
      return session.subject + ' (' + session.grade + ') ' + session.capacity + ' طالب في ' + roomName(data, session);
    }).join(' · ') + '</div>';
  }

  return html;
}

function teacherRows() {
  return (data.teachers || []).map(function (teacher) {
    const count = sessionsOfTeacher(data, teacher.name).length;

    return '<div class="row">' +
      '<div class="row-main"><b>' + teacher.name + '</b><small>' + count + ' حصة · ' + studentsOfTeacher(data, teacher.name).length + ' طالب</small></div>' +
      '<div class="row-side"><span class="badge badge-accent">' + teacher.code + '</span></div>' +
      '</div>';
  }).join('');
}

/* Filter the week's sessions by subject, grade, teacher or day. */
/* Ready-made session templates and a bulk edit for one grade. */
const SESSION_TEMPLATES = [
  { label: 'رياضيات — ثالثة ثانوي ٤ عصر', subject: 'رياضيات', grade: 'الصف الثالث الثانوي', time: '4:00 م', price: 150, capacity: 20 },
  { label: 'فيزياء — ثانية ثانوي ٦ مساءً', subject: 'فيزياء', grade: 'الصف الثاني الثانوي', time: '6:00 م', price: 130, capacity: 18 },
  { label: 'إنجليزي — أولى ثانوي ٣ عصر', subject: 'لغة إنجليزية', grade: 'الصف الأول الثانوي', time: '3:00 م', price: 120, capacity: 16 },
  { label: 'كيمياء — ثالثة ثانوي ٨ مساءً', subject: 'كيمياء', grade: 'الصف الثالث الثانوي', time: '8:00 م', price: 150, capacity: 20 }
];

function gradeOptions(selected) {
  const grades = [];

  data.sessions.forEach(function (session) {
    if (grades.indexOf(session.grade) === -1) {
      grades.push(session.grade);
    }
  });

  return grades.map(function (grade) {
    return '<option value="' + grade + '"' + (grade === selected ? ' selected' : '') + '>' + grade + '</option>';
  }).join('');
}

function sessionTools() {
  const templateOptions = SESSION_TEMPLATES.map(function (item, index) {
    return '<option value="' + index + '">' + item.label + '</option>';
  }).join('');

  const teacherOptions = (data.teachers || []).map(function (teacher) {
    return '<option value="' + teacher.name + '">' + teacher.name + '</option>';
  }).join('');

  return '<div class="block-title">إضافة حصة سريعة <small>من قالب أو من الأول</small></div>' +
    '<div class="panel quiz-form">' +
    '<select class="select-box" id="template-pick">' + templateOptions + '</select>' +
    '<div class="inline-fields">' +
    '<input class="text-input" id="new-subject" type="text" placeholder="المادة" />' +
    '<input class="text-input" id="new-grade" type="text" placeholder="الصف" />' +
    '</div>' +
    '<div class="inline-fields">' +
    '<select class="select-box" id="new-day">' +
    [0, 1, 2, 3, 4, 5, 6].map(function (day) { return '<option value="' + day + '">' + formatDay(day) + '</option>'; }).join('') +
    '</select>' +
    '<input class="text-input" id="new-time" type="text" placeholder="الوقت مثل 4:00 م" />' +
    '</div>' +
    '<div class="inline-fields">' +
    '<select class="select-box" id="new-teacher">' + teacherOptions + '</select>' +
    '<input class="text-input" id="new-price" type="number" min="0" placeholder="السعر" />' +
    '<input class="text-input" id="new-capacity" type="number" min="1" placeholder="السعة" />' +
    '</div>' +
    '<div class="row-actions"><button class="small-btn is-active" id="add-session" type="button">إضافة الحصة</button></div>' +
    '</div>' +
    '<div class="block-title">تعديل جماعي <small>سعر أو سعة كل حصص صف واحد</small></div>' +
    '<div class="panel quiz-form">' +
    '<select class="select-box" id="bulk-grade">' + gradeOptions('') + '</select>' +
    '<div class="inline-fields">' +
    '<input class="text-input" id="bulk-price" type="number" min="0" placeholder="السعر الجديد (اختياري)" />' +
    '<input class="text-input" id="bulk-capacity" type="number" min="1" placeholder="السعة الجديدة (اختياري)" />' +
    '</div>' +
    '<div class="row-actions"><button class="small-btn" id="bulk-apply" type="button">تطبيق على كل حصص الصف</button></div>' +
    '<div class="form-hint">لو سيبت خانة فاضية مش هتتغير.</div>' +
    '</div>';
}

function bindSessionTools() {
  const picker = byId('template-pick');

  picker.addEventListener('change', function () {
    const template = SESSION_TEMPLATES[Number(picker.value)];

    if (!template) {
      return;
    }

    byId('new-subject').value = template.subject;
    byId('new-grade').value = template.grade;
    byId('new-time').value = template.time;
    byId('new-price').value = template.price;
    byId('new-capacity').value = template.capacity;
  });

  byId('add-session').addEventListener('click', function () {
    const subject = byId('new-subject').value.trim();
    const grade = byId('new-grade').value.trim();
    const time = byId('new-time').value.trim();
    const price = Number(byId('new-price').value);
    const capacity = Number(byId('new-capacity').value);

    if (!subject || !grade || !time || !price || !capacity) {
      showToast('كمّل بيانات الحصة');
      return;
    }

    guardButton(byId('add-session'), function () {
      const session = {
        id: 's-new-' + Date.now().toString(36),
        subject: subject,
        grade: grade,
        teacher: byId('new-teacher').value,
        day: Number(byId('new-day').value),
        time: time,
        price: price,
        capacity: capacity,
        roomId: (data.rooms && data.rooms[0] ? data.rooms[0].id : ''),
        content: ''
      };

      data.sessions.push(session);
      logAction(data, 'session', 'إضافة حصة ' + subject + ' — ' + grade);
      saveStore(data);
      renderSessions();
      showToast('اتضافت حصة ' + subject);
    });
  });

  byId('bulk-apply').addEventListener('click', function () {
    const grade = byId('bulk-grade').value;
    const price = Number(byId('bulk-price').value);
    const capacity = Number(byId('bulk-capacity').value);

    if (!grade || (!price && !capacity)) {
      showToast('اختار الصف والقيمة اللي عايز تغيرها');
      return;
    }

    const targets = data.sessions.filter(function (session) {
      return session.grade === grade && session.archived !== true;
    });

    if (!window.confirm('هيتغير ' + targets.length + ' حصة في ' + grade + '. تأكيد؟')) {
      return;
    }

    guardButton(byId('bulk-apply'), function () {
      targets.forEach(function (session) {
        if (price) {
          session.price = price;
        }

        if (capacity) {
          session.capacity = capacity;
        }
      });

      logAction(data, 'session', 'تعديل جماعي لحصص ' + grade);
      saveStore(data);
      renderSessions();
      showToast('اتعدلت ' + targets.length + ' حصة');
    });
  });
}

/* Rating a teacher after a session, and the running average. */
function ratingsSection() {
  const teachers = data.teachers || [];
  const options = teachers.map(function (teacher) {
    return '<option value="' + teacher.name + '">' + teacher.name + '</option>';
  }).join('');

  const rows = teachers.map(function (teacher) {
    const average = teacherAverage(data, teacher.name);
    const month = teacherAverage(data, teacher.name, monthOf(todayKey()));
    const left = teacher.status === 'left';

    return '<div class="row">' +
      '<div class="row-main"><b>' + teacher.name + (left ? ' (سابق)' : '') + '</b><small>' +
      (average === null ? 'مفيش تقييمات' : 'المتوسط ' + average + ' من ٥ · الشهر ده ' + (month === null ? '—' : month)) +
      (teacher.adminNote ? ' · ' + teacher.adminNote : '') +
      (teacher.devPlan ? ' · خطة: ' + teacher.devPlan : '') +
      '</small></div>' +
      '<div class="row-side">' +
      '<span class="badge badge-neutral">' + teacherRatings(data, teacher.name).length + ' تقييم</span>' +
      '<button class="small-btn" type="button" data-teacher-note="' + teacher.name + '">ملاحظة</button>' +
      '<button class="small-btn" type="button" data-teacher-plan="' + teacher.name + '">خطة</button>' +
      '<button class="small-btn" type="button" data-teacher-status="' + teacher.name + '">' + (left ? 'رجّعه' : 'خروج') + '</button>' +
      '</div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">تقييم المدرسين <small>من ١ لـ٥ بعد الحصة</small></div>' +
    '<div class="panel quiz-form">' +
    '<div class="inline-fields">' +
    '<select class="select-box" id="rating-teacher">' + options + '</select>' +
    '<select class="select-box" id="rating-score">' +
    [5, 4, 3, 2, 1].map(function (score) { return '<option value="' + score + '">' + score + ' من ٥</option>'; }).join('') +
    '</select>' +
    '</div>' +
    '<input class="text-input" id="rating-note" type="text" placeholder="ملاحظة (اختياري)" />' +
    '<div class="row-actions"><button class="small-btn is-active" id="rating-add" type="button">حفظ التقييم</button></div>' +
    '</div>' +
    (rows ? '<div class="panel">' + rows + '</div>' : '');
}

function bindRatings() {
  byId('view-sessions').querySelectorAll('[data-teacher-note]').forEach(function (button) {
    button.addEventListener('click', function () {
      const teacher = (data.teachers || []).find(function (row) { return row.name === button.dataset.teacherNote; });
      const note = window.prompt('ملاحظة إدارية على ' + button.dataset.teacherNote + ':', teacher && teacher.adminNote ? teacher.adminNote : '');

      if (note === null) {
        return;
      }

      guardButton(button, function () {
        setTeacherNote(data, button.dataset.teacherNote, note);
        renderSessions();
        showToast('اتحفظت الملاحظة');
      });
    });
  });

  byId('view-sessions').querySelectorAll('[data-teacher-plan]').forEach(function (button) {
    button.addEventListener('click', function () {
      const teacher = (data.teachers || []).find(function (row) { return row.name === button.dataset.teacherPlan; });
      const plan = window.prompt('خطة تطوير ' + button.dataset.teacherPlan + ' (نقاط قصيرة):', teacher && teacher.devPlan ? teacher.devPlan : '');

      if (plan === null) {
        return;
      }

      guardButton(button, function () {
        setTeacherPlan(data, button.dataset.teacherPlan, plan);
        renderSessions();
        showToast('اتحفظت الخطة');
      });
    });
  });

  byId('view-sessions').querySelectorAll('[data-teacher-status]').forEach(function (button) {
    button.addEventListener('click', function () {
      const teacher = (data.teachers || []).find(function (row) { return row.name === button.dataset.teacherStatus; });
      const leaving = !teacher || teacher.status !== 'left';
      const reason = leaving ? window.prompt('سبب خروج ' + button.dataset.teacherStatus + ' (اختياري):', '') : '';

      if (leaving && reason === null) {
        return;
      }

      guardButton(button, function () {
        setTeacherStatus(data, button.dataset.teacherStatus, leaving ? 'left' : 'active', reason);
        renderSessions();
        showToast(leaving ? 'اتسجل خروج المدرس' : 'رجع المدرس للنشطين');
      });
    });
  });

  byId('rating-add').addEventListener('click', function () {
    guardButton(byId('rating-add'), function () {
      addRating(data, {
        teacher: byId('rating-teacher').value,
        score: byId('rating-score').value,
        note: byId('rating-note').value
      });
      renderSessions();
      showToast('اتحفظ التقييم');
    });
  });
}

function archivedSessions() {
  return data.sessions.filter(function (session) { return session.archived === true; });
}

function archivedStudentsBlock() {
  const rows = data.students.filter(function (student) { return student.archived; });

  if (!rows.length) {
    return '';
  }

  return '<div class="block-title">طلبة مؤرشفين <small>' + rows.length + '</small></div>' +
    '<div class="panel">' + rows.map(function (student) {
      const balance = studentBalance(data, student.id);
      return '<div class="row">' +
        '<div class="row-main"><b>' + student.name + '</b><small>' + student.grade + ' · ' +
        bookingsOfStudent(data, student.id).length + ' حجز · مدفوع ' + money(balance.paid) + '</small></div>' +
        '<div class="row-side"><button class="small-btn" type="button" data-unarchive="' + student.id + '">استرجاع</button></div>' +
        '</div>';
    }).join('') + '</div>';
}

function archivedBlock() {
  const rows = archivedSessions();

  if (!rows.length) {
    return '';
  }

  return '<div class="block-title">حصص مؤرشفة <small>' + rows.length + '</small></div>' +
    '<div class="panel">' + rows.map(function (session) {
      return '<div class="row">' +
        '<div class="row-main"><b>' + sessionLabel(session) + '</b><small>' + session.teacher + ' · ' + sessionTime(session) + '</small></div>' +
        '<div class="row-side"><button class="small-btn" type="button" data-restore="' + session.id + '">استرجاع</button></div>' +
        '</div>';
    }).join('') + '</div>';
}

/* فلتر الحصص: كلمة بحث + الصف + التاريخ (التاريخ بيفلتر على يوم الأسبوع بتاعه). */
let sessionGrade = '';
let sessionDate = '';

function sessionGrades() {
  const grades = {};

  data.sessions.forEach(function (session) {
    if (session.grade) {
      grades[session.grade] = true;
    }
  });

  return Object.keys(grades).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
}

function dateWeekday(dateKey) {
  const parts = String(dateKey).split('-');

  if (parts.length !== 3) {
    return null;
  }

  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getDay();
}

function filterSessions() {
  const term = searchKey(sessionTerm);
  const weekday = sessionDate ? dateWeekday(sessionDate) : null;

  return data.sessions.filter(function (session) {
    if (session.archived === true) {
      return false;
    }

    if (sessionGrade && session.grade !== sessionGrade) {
      return false;
    }

    if (weekday !== null && session.day !== weekday) {
      return false;
    }

    if (!term) {
      return true;
    }

    const hay = searchKey([session.subject, session.grade, session.teacher, formatDay(session.day), session.time].join(' '));
    return hay.indexOf(term) !== -1;
  });
}

/* طلبات المدرسين المفتوحة: بتظهر فوق تبويب الحصص لحد ما تتقفل. */
function requestsPanel() {
  const rows = openRequests(data);

  if (!rows.length) return '';

  const items = rows.map(function (row) {
    const session = row.sessionId ? findSession(data, row.sessionId) : null;

    return '<div class="row">' +
      '<div class="row-main"><b>' + row.teacher + ' · ' + requestKindLabel(row.kind) + '</b>' +
      '<small>' + (session ? sessionLabel(session) + ' · ' : '') + row.text + '</small></div>' +
      '<div class="row-side"><button class="small-btn" type="button" data-request-done="' + row.id + '">تم</button></div>' +
      '</div>';
  }).join('');

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>طلبات المدرسين المفتوحة (' + rows.length + ')</b>' +
    items +
    '</section>';
}

/* لوحة دمج حصتين: اختار الحصة اللي هتتنقل لها الحجوزات. */
function mergePanel() {
  if (!mergeTargetId) return '';

  const session = findSession(data, mergeTargetId);

  if (!session) return '';

  const booked = bookingsOfSession(data, session.id).filter(function (booking) {
    return !booking.cancelled;
  }).length;
  const candidates = mergeCandidates(data, session.id);

  if (!candidates.length) {
    return '<section class="panel" style="margin-bottom: 14px">' +
      '<b>دمج ' + sessionLabel(session) + '</b>' +
      '<small>مفيش حصة تانية متاحة للدمج فيها.</small>' +
      '<div class="row-actions"><button class="small-btn" type="button" data-merge-abort="1">رجوع</button></div>' +
      '</section>';
  }

  const options = candidates.map(function (item) {
    return '<option value="' + item.id + '">' + sessionLabel(item) + ' — ' +
      formatDay(item.day) + ' ' + item.time + ' (' + seatsLeft(data, item.id) + ' متاح)</option>';
  }).join('');

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>دمج ' + sessionLabel(session) + '</b>' +
    '<small>' + booked + ' حجز هيتنقلوا للحصة اللي تختارها، والحصة دي هتتعلّم ملغاة بسبب الدمج.</small>' +
    '<label class="form-hint" for="merge-target">الحصة اللي هنقل عليها</label>' +
    '<select class="select-box" id="merge-target">' + options + '</select>' +
    '<div class="row-actions">' +
    '<button class="small-btn" type="button" data-merge-confirm="' + session.id + '">تأكيد الدمج</button>' +
    '<button class="small-btn" type="button" data-merge-abort="1">رجوع</button>' +
    '</div>' +
    '</section>';
}

function mergeNoticesPanel() {
  if (!mergeResult) return '';

  const rows = mergeNotices(data, mergeResult.toId, mergeResult.fromId);
  const items = rows.map(function (row) {
    return '<div class="row">' +
      '<div class="row-main"><b>' + row.name + '</b>' +
      '<small>' + row.message + '</small></div>' +
      '<div class="row-side"><a class="wa-btn" href="' + whatsappLink(row.phone, row.message) +
      '" target="_blank" rel="noopener">واتساب</a></div>' +
      '</div>';
  }).join('');

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>نتيجة الدمج</b>' +
    '<small>' + mergeResult.moved + ' حجز اتنقل' +
    (mergeResult.left ? ' · ' + mergeResult.left + ' مقدرناش ننقلهم (الحصة مليانة) — كلمهم ترتب معاهم' : '') + '</small>' +
    items +
    '<div class="row-actions"><button class="small-btn" type="button" data-merge-close="1">تم</button></div>' +
    '</section>';
}

/* لوحة تأجيل حصة: يوم جديد ووقت جديد وسبب اختياري. */
function postponePanel() {
  if (!postponeTargetId) return '';

  const session = findSession(data, postponeTargetId);

  if (!session) return '';

  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const options = days.map(function (name, index) {
    return '<option value="' + index + '"' + (index === session.day ? ' selected' : '') + '>' + name + '</option>';
  }).join('');

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>تأجيل ' + sessionLabel(session) + '</b>' +
    '<small>الحالي: ' + formatDay(session.day) + ' الساعة ' + session.time + '</small>' +
    '<label class="form-hint" for="postpone-day">اليوم الجديد</label>' +
    '<select class="select-box" id="postpone-day">' + options + '</select>' +
    '<label class="form-hint" for="postpone-time">الوقت الجديد</label>' +
    '<input class="text-input" id="postpone-time" type="text" placeholder="مثال: 5:00 م" value="' + session.time + '" />' +
    '<label class="form-hint" for="postpone-reason">سبب التأجيل (اختياري)</label>' +
    '<input class="text-input" id="postpone-reason" type="text" placeholder="مثال: ظرف طارئ" />' +
    '<div class="row-actions">' +
    '<button class="small-btn" type="button" data-postpone-confirm="' + session.id + '">تأكيد التأجيل</button>' +
    '<button class="small-btn" type="button" data-postpone-abort="1">رجوع</button>' +
    '</div>' +
    '</section>';
}

function postponeNoticesPanel() {
  if (!postponedNoticesId) return '';

  const session = findSession(data, postponedNoticesId);

  if (!session) return '';

  const rows = postponeNotices(data, session.id);
  const items = rows.map(function (row) {
    return '<div class="row">' +
      '<div class="row-main"><b>' + row.name + '</b>' +
      '<small>' + row.message + '</small></div>' +
      '<div class="row-side"><a class="wa-btn" href="' + whatsappLink(row.phone, row.message) +
      '" target="_blank" rel="noopener">واتساب</a></div>' +
      '</div>';
  }).join('');

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>رسائل تأجيل ' + sessionLabel(session) + '</b>' +
    '<small>' + (rows.length ? rows.length + ' ' + (rows.length >= 3 && rows.length <= 10 ? 'رسائل جاهزة' : 'رسالة جاهزة') + ' — كل واحدة بلينك واتساب' : 'مفيش طلبة محجوزين، مفيش رسائل') + '</small>' +
    items +
    '<div class="row-actions"><button class="small-btn" type="button" data-postpone-close="1">تم</button></div>' +
    '</section>';
}

/* لوحة إلغاء حصة: بتظهر تحت العنوان لما المدير يدوس «إلغاء الحصة». */
function cancelPanel() {
  if (!cancelTargetId) return '';

  const session = findSession(data, cancelTargetId);

  if (!session) return '';

  const booked = bookingsOfSession(data, session.id).filter(function (booking) {
    return !booking.cancelled;
  }).length;

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>إلغاء ' + sessionLabel(session) + '</b>' +
    '<small>' + sessionTime(session) + ' · ' + booked + ' طالب محجوز</small>' +
    '<label class="form-hint" for="cancel-reason">سبب الإلغاء (اختياري)</label>' +
    '<input class="text-input" id="cancel-reason" type="text" placeholder="مثال: المدرس عيان" />' +
    '<div class="row-actions">' +
    '<button class="small-btn" type="button" data-cancel-confirm="' + session.id + '">تأكيد الإلغاء</button>' +
    '<button class="small-btn" type="button" data-cancel-abort="1">رجوع</button>' +
    '</div>' +
    '</section>';
}

/* رسالة جاهزة لكل طالب محجوز في الحصة الملغاة، مع لينك واتساب. */
function noticesPanel() {
  if (!noticesSessionId) return '';

  const session = findSession(data, noticesSessionId);

  if (!session) return '';

  const rows = cancelNotices(data, session.id);
  const items = rows.map(function (row) {
    return '<div class="row">' +
      '<div class="row-main"><b>' + row.name + '</b>' +
      '<small>' + row.message + '</small></div>' +
      '<div class="row-side"><a class="wa-btn" href="' + whatsappLink(row.phone, row.message) +
      '" target="_blank" rel="noopener">واتساب</a></div>' +
      '</div>';
  }).join('');

  return '<section class="panel" style="margin-bottom: 14px">' +
    '<b>رسائل إلغاء ' + sessionLabel(session) + '</b>' +
    '<small>' + (rows.length ? rows.length + ' ' + (rows.length >= 3 && rows.length <= 10 ? 'رسائل جاهزة' : 'رسالة جاهزة') + ' — كل واحدة بلينك واتساب' : 'مفيش طلبة محجوزين، مفيش رسائل') + '</small>' +
    items +
    '<div class="row-actions"><button class="small-btn" type="button" data-notices-close="1">تم</button></div>' +
    '</section>';
}

function renderSessions() {
  const shown = filterSessions();
  const rows = shown.map(function (session) {
    const left = seatsLeft(data, session.id);
    return '<div class="row">' +
      '<div class="row-main">' +
      '<b>' + sessionLabel(session) + '</b>' +
      (sessionCancelled(session) ? '<span class="badge badge-due">ملغاة</span>' : '') +
      '<small>' + session.teacher + ' · ' + sessionTime(session) + ' · ' + money(session.price) + '</small>' +
      capacityBar(session) +
      '<select class="select-box room-select" data-room-of="' + session.id + '">' + roomOptions(session.roomId) + '</select>' +
      '</div>' +
      '<div class="row-side">' +
      '<div style="margin-bottom: 6px"><span class="badge ' + (left === 0 ? 'badge-due' : 'badge-accent') + '">' + (left === 0 ? 'مكتمل' : left + ' متاح') + '</span></div>' +
      '<button class="small-btn" type="button" data-attend="' + session.id + '">الحضور</button>' +
      '<button class="small-btn" type="button" data-dup="' + session.id + '">تكرار للأسبوع</button>' +
      '<button class="small-btn" type="button" data-archive="' + session.id + '">أرشفة</button>' +
      (sessionCancelled(session)
        ? '<button class="small-btn" type="button" data-restore-session="' + session.id + '">رجّع الحصة</button>'
        : '<button class="small-btn" type="button" data-cancel-session="' + session.id + '">إلغاء الحصة</button>' +
          '<button class="small-btn" type="button" data-postpone-session="' + session.id + '">تأجيل</button>' +
          '<button class="small-btn" type="button" data-merge-session="' + session.id + '">دمج</button>' +
          '<button class="small-btn" type="button" data-session-link="' + session.id + '">لينك الحصة</button>') +
      '</div>' +
      '</div>';
  }).join('');

  const roomRows = roomsWithLoad(data).map(function (entry) {
    const names = entry.sessions.map(function (session) { return session.subject; }).join(' · ');
    return '<div class="row">' +
      '<div class="row-main"><b>' + entry.room.name + '</b>' +
      '<small>' + (entry.sessions.length ? entry.sessions.length + ' حصة · ' + names : 'فاضية') + '</small></div>' +
      '<div class="row-side"><span class="badge badge-neutral">' + entry.room.capacity + ' مقعد</span>' +
      '<a class="small-btn" href="room-board.html?room=' + entry.room.id + '">لوحة القاعة</a></div>' +
      '</div>';
  }).join('');

  byId('view-sessions').innerHTML =
    '<h2 class="view-title">الحصص والقاعات</h2>' +

    requestsPanel() +
    noticesPanel() +
    cancelPanel() +
    mergeNoticesPanel() +
    mergePanel() +
    postponeNoticesPanel() +
    postponePanel() +
    clashNotes() +
    '<div class="search-box">' +
    '<label class="visually-hidden" for="session-search">ابحث في الحصص</label>' +
    '<input id="session-search" type="search" placeholder="ابحث بالمادة أو المدرس أو اليوم" value="' + sessionTerm + '" />' +
    '</div>' +
    '<div class="search-box session-filters">' +
    '<label class="visually-hidden" for="session-grade">الصف</label>' +
    '<select class="select-box" id="session-grade"><option value="">كل الصفوف</option>' +
    sessionGrades().map(function (grade) {
      return '<option value="' + grade + '"' + (grade === sessionGrade ? ' selected' : '') + '>' + grade + '</option>';
    }).join('') + '</select>' +
    '<label class="visually-hidden" for="session-date">التاريخ</label>' +
    '<input id="session-date" type="date" value="' + sessionDate + '" />' +
    (sessionGrade || sessionDate
      ? '<button class="small-btn" id="session-clear" type="button">مسح الفلتر</button>'
      : '') +
    '</div>' +
    '<div class="block-title">الأسبوع الحالي <small>' + shown.length + ' من ' + data.sessions.length + ' حصة</small></div>' +
    (shown.length ? '<div class="panel">' + rows + '</div>' : emptyPanel('مفيش حصة بالكلمة دي.')) +
    sessionTools() +
    archivedBlock() +
    '<div class="block-title">القاعات <small>' + (data.rooms || []).length + ' قاعة</small></div>' +
    '<div class="panel">' + roomRows + '</div>' +
    '<div class="block-title">أكواد المدرسين <small>لدخول لوحة المدرس</small></div>' +
    '<div class="panel">' + teacherRows() + '</div>' +
    ratingsSection();

  let sessionTimer = null;

  byId('session-search').addEventListener('input', function (event) {
    sessionTerm = event.target.value;
    clearTimeout(sessionTimer);
    sessionTimer = setTimeout(renderSessions, 140);
  });

  byId('session-grade').addEventListener('change', function (event) {
    sessionGrade = event.target.value;
    renderSessions();
  });

  byId('session-date').addEventListener('change', function (event) {
    sessionDate = event.target.value;
    renderSessions();
  });

  if (byId('session-clear')) {
    byId('session-clear').addEventListener('click', function () {
      sessionGrade = '';
      sessionDate = '';
      renderSessions();
    });
  }

  byId('view-sessions').querySelectorAll('[data-attend]').forEach(function (button) {
    button.addEventListener('click', function () {
      attendanceSessionId = button.dataset.attend;
      switchView('attendance');
    });
  });

  bindSessionTools();
  bindRatings();

  byId('view-sessions').querySelectorAll('[data-dup]').forEach(function (button) {
    button.addEventListener('click', function () {
      const session = findSession(data, button.dataset.dup);
      const sure = window.confirm('هيتعمل نسخة من ' + sessionLabel(session) + ' على باقي أيام الأسبوع (' + session.time + '). تأكيد؟');

      if (!sure) {
        return;
      }

      guardButton(button, function () {
        const made = duplicateToWeek(data, session.id);
        renderSessions();
        showToast('اتعمل ' + made.length + ' نسخة');
      });
    });
  });

  byId('view-sessions').querySelectorAll('[data-archive]').forEach(function (button) {
    button.addEventListener('click', function () {
      const session = findSession(data, button.dataset.archive);

      const booked = bookingsOfSession(data, session.id).length;
      const question = booked
        ? 'الحصة دي فيها ' + booked + ' حجز. الأرشفة بتخفيها من الجدول بس الحجوزات بتفضل في حسابات الطلبة. تأكيد؟'
        : 'هيتم أرشفة ' + sessionLabel(session) + ' وإخفاؤها من الجدول. تأكيد؟';

      if (!window.confirm(question)) {
        return;
      }

      guardButton(button, function () {
        setSessionArchived(data, session.id, true);
        renderSessions();
        showToast('اتأرشفت الحصة');
      });
    });
  });

  byId('view-sessions').querySelectorAll('[data-restore]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        setSessionArchived(data, button.dataset.restore, false);
        renderSessions();
        showToast('رجعت الحصة للجدول');
      });
    });
  });

  byId('view-sessions').querySelectorAll('[data-session-link]').forEach(function (button) {
    button.addEventListener('click', function () {
      const link = location.origin + location.pathname.replace(/[^/]*$/, '') +
        'index.html?s=' + encodeURIComponent(button.dataset.sessionLink);

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          showToast('لينك الحصة اتنسخ — ابعته لأي حد');
        }, function () {
          window.prompt('انسخ لينك الحصة:', link);
        });
        return;
      }

      window.prompt('انسخ لينك الحصة:', link);
    });
  });

  byId('view-sessions').querySelectorAll('[data-request-done]').forEach(function (button) {
    button.addEventListener('click', function () {
      const result = closeRequest(data, button.dataset.requestDone, 'الإدارة');

      if (result.error) {
        showToast(result.error);
        return;
      }

      renderSessions();
      showToast('الطلب اتقفل');
    });
  });

  byId('view-sessions').querySelectorAll('[data-cancel-session]').forEach(function (button) {
    button.addEventListener('click', function () {
      cancelTargetId = button.dataset.cancelSession;
      noticesSessionId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-cancel-confirm]').forEach(function (button) {
    button.addEventListener('click', function () {
      const field = byId('cancel-reason');
      const result = cancelSession(data, button.dataset.cancelConfirm, field ? field.value : '');

      cancelTargetId = '';

      if (result.error) {
        showToast(result.error);
        renderSessions();
        return;
      }

      noticesSessionId = result.session.id;
      renderSessions();
      showToast('اتلغت الحصة — الرسائل جاهزة تحت');
    });
  });

  byId('view-sessions').querySelectorAll('[data-cancel-abort]').forEach(function (button) {
    button.addEventListener('click', function () {
      cancelTargetId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-notices-close]').forEach(function (button) {
    button.addEventListener('click', function () {
      noticesSessionId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-restore-session]').forEach(function (button) {
    button.addEventListener('click', function () {
      const result = restoreSession(data, button.dataset.restoreSession);

      if (result.error) {
        showToast(result.error);
        return;
      }

      cancelTargetId = '';
      noticesSessionId = '';
      renderSessions();
      showToast('رجعت الحصة للجدول');
    });
  });

  byId('view-sessions').querySelectorAll('[data-postpone-session]').forEach(function (button) {
    button.addEventListener('click', function () {
      postponeTargetId = button.dataset.postponeSession;
      postponedNoticesId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-postpone-confirm]').forEach(function (button) {
    button.addEventListener('click', function () {
      const day = byId('postpone-day').value;
      const time = byId('postpone-time').value;
      const reason = byId('postpone-reason').value;
      const result = postponeSession(data, button.dataset.postponeConfirm, day, time, reason);

      postponeTargetId = '';

      if (result.error) {
        showToast(result.error);
        renderSessions();
        return;
      }

      postponedNoticesId = result.session.id;
      renderSessions();
      showToast('اتأجلت الحصة — الرسائل جاهزة تحت');
    });
  });

  byId('view-sessions').querySelectorAll('[data-postpone-abort]').forEach(function (button) {
    button.addEventListener('click', function () {
      postponeTargetId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-postpone-close]').forEach(function (button) {
    button.addEventListener('click', function () {
      postponedNoticesId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-merge-session]').forEach(function (button) {
    button.addEventListener('click', function () {
      mergeTargetId = button.dataset.mergeSession;
      mergeResult = null;
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-merge-confirm]').forEach(function (button) {
    button.addEventListener('click', function () {
      const target = byId('merge-target');
      const fromId = button.dataset.mergeConfirm;
      const result = mergeSessions(data, fromId, target ? target.value : '');

      mergeTargetId = '';

      if (result.error) {
        showToast(result.error);
        renderSessions();
        return;
      }

      mergeResult = { fromId: fromId, toId: result.to.id, moved: result.moved, left: result.left };
      renderSessions();
      showToast('اتعمل الدمج — الرسائل جاهزة تحت');
    });
  });

  byId('view-sessions').querySelectorAll('[data-merge-abort]').forEach(function (button) {
    button.addEventListener('click', function () {
      mergeTargetId = '';
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-merge-close]').forEach(function (button) {
    button.addEventListener('click', function () {
      mergeResult = null;
      renderSessions();
    });
  });

  byId('view-sessions').querySelectorAll('[data-room-of]').forEach(function (select) {
    select.addEventListener('change', function () {
      const session = findSession(data, select.dataset.roomOf);
      const result = setSessionRoom(data, select.dataset.roomOf, select.value);

      if (result.error) {
        select.value = session.roomId || '';
        showToast(result.error);
        return;
      }

      renderSessions();
      showToast('اتحفظت قاعة ' + sessionLabel(session));
    });
  });
}

/* ---------- attendance ---------- */

let scanTimer = null;
let scanStream = null;

function stopScan() {
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }

  if (scanStream) {
    scanStream.getTracks().forEach(function (track) { track.stop(); });
    scanStream = null;
  }
}

/* Marks the student who owns this code as present in the open session. */
function submitCode(code) {
  const clean = code.trim().toUpperCase();

  if (!clean) {
    return;
  }

  const student = findStudentByCode(data, clean);
  const session = findSession(data, attendanceSessionId);

  if (!student) {
    showToast('كود غير معروف: ' + clean);
    return;
  }

  const booking = bookingsOfSession(data, session.id).find(function (row) {
    return row.studentId === student.id;
  });

  if (!booking) {
    showToast(student.name + ' مش محجوز في ' + session.subject);
    return;
  }

  if (booking.attended === true) {
    showToast(student.name + ' متسجل حاضر بالفعل');
    return;
  }

  setAttendance(data, booking.id, true);
  renderAttendance();
  showToast('تم تسجيل حضور ' + student.name);
}

function substituteLabel(session) {
  const row = substituteOf(data, session.id, todayKey());
  return row ? 'بديل: ' + row.name : 'مدرس بديل النهاردة';
}

function renderAttendance() {
  const options = data.sessions.map(function (session) {
    const selected = session.id === attendanceSessionId ? ' selected' : '';
    return '<option value="' + session.id + '"' + selected + '>' + sessionLabel(session) + ' — ' + sessionTime(session) + '</option>';
  }).join('');

  const session = findSession(data, attendanceSessionId);
  const rows = bookingsOfSession(data, session.id);
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;

  const studentRowsHtml = rows.map(function (booking) {
    const student = findStudent(data, booking.studentId);
    const state = booking.attended === true
      ? '<span class="badge badge-ok">حاضر</span>'
      : booking.attended === false
        ? '<span class="badge badge-due">غايب</span>'
        : '<span class="badge badge-neutral">لم يُسجل</span>';

    const homework = booking.homework === true
      ? '<span class="badge badge-ok">واجب ✓</span>'
      : booking.homework === false
        ? '<span class="badge badge-due">واجب ✗</span>'
        : '';

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + student.phone + ' · ' + state + ' ' + homework + '</small></div>' +
      '<div class="attend-actions">' +
      '<button class="small-btn ' + (booking.attended === true ? 'is-active' : '') + '" type="button" data-present="' + booking.id + '">حاضر</button>' +
      '<button class="small-btn ' + (booking.attended === false ? 'is-absent' : '') + '" type="button" data-absent="' + booking.id + '">غايب</button>' +
      '<button class="small-btn" type="button" data-homework="' + booking.id + '">واجب</button>' +
      '</div>' +
      '</div>';
  }).join('');

  const cameraSupported = 'BarcodeDetector' in window && !!navigator.mediaDevices;

  byId('view-attendance').innerHTML =
    '<h2 class="view-title">تسجيل الحضور</h2>' +
    '<div class="block-title">الحصة <small>' + sessionLabel(session) + '</small>' +
    '<button class="small-btn" id="print-attendance" type="button">طباعة كشف الحضور</button></div>' +
    '<div class="att-tools">' +
    '<button class="small-btn" id="set-substitute" type="button">' + substituteLabel(session) + '</button>' +
    '<button class="small-btn" id="mark-all-present" type="button">تسجيل الكل حاضر</button>' +
    '<button class="small-btn" id="export-attendance" type="button">تصدير الكشف CSV</button>' +
    '<button class="small-btn" id="att-zoom" type="button">تكبير الخط</button>' +
    '<button class="small-btn" id="att-fullscreen" type="button">ملء الشاشة</button>' +
    '</div>' +
    '<select class="select-box" id="attendance-session">' + options + '</select>' +
    '<div class="scan-box">' +
    '<input id="code-input" type="text" inputmode="text" autocomplete="off" placeholder="امسح أو اكتب كود الطالب (NK-0000)" />' +
    (cameraSupported ? '<button class="small-btn" id="scan-camera" type="button">الكاميرا</button>' : '') +
    '</div>' +
    '<video id="scan-video" class="scan-video" hidden playsinline></video>' +
    '<p class="scan-hint">' +
    (cameraSupported
      ? 'الكود على كارت الطالب. تقدر تكتبه أو تصوّره بالكاميرا.'
      : 'المتصفح ده مش بيدعم قراءة الكاميرا، فاكتب كود الطالب أو الصقه واضغط Enter.') +
    '</p>' +
    '<div class="block-title">المسجلين في الحصة <small>حضر ' + present + ' من ' + rows.length + '</small></div>' +
    (rows.length ? '<div class="panel">' + studentRowsHtml + '</div>' : emptyPanel('مفيش طلاب محجوزين في الحصة دي.') );

  const printButton = byId('print-attendance');

  if (printButton) {
    printButton.addEventListener('click', function () {
      window.print();
    });
  }

  byId('set-substitute').addEventListener('click', function () {
    const current = substituteOf(data, attendanceSessionId, todayKey());
    const name = window.prompt('اسم المدرس البديل النهاردة (سيبه فاضي عشان تشيله):', current ? current.name : '');

    if (name === null) {
      return;
    }

    if (!name.trim()) {
      const session = findSession(data, attendanceSessionId);
      session.substitutes = (session.substitutes || []).filter(function (row) {
        return row.date !== todayKey();
      });
      saveStore(data);
      renderAttendance();
      showToast('اتشال المدرس البديل');
      return;
    }

    const pay = Number(window.prompt('أجر المدرس البديل النهاردة (اختياري):', current ? String(current.pay) : '0') || 0);

    guardButton(byId('set-substitute'), function () {
      setSubstitute(data, attendanceSessionId, { date: todayKey(), name: name, pay: pay });
      renderAttendance();
      showToast('اتسجل المدرس البديل');
    });
  });

  byId('mark-all-present').addEventListener('click', function () {
    const pending = bookingsOfSession(data, attendanceSessionId).filter(function (booking) {
      return booking.attended !== true;
    });

    if (!pending.length) {
      showToast('كل الطلاب في الحصة دي مسجلين حاضر');
      return;
    }

    const sure = window.confirm('هيتسجل ' + pending.length + ' طالب حاضر في الحصة دي، وبعدها تعدّل الاستثناءات. تأكيد؟');

    if (!sure) {
      return;
    }

    rememberUndo('تسجيل حضور جماعي');

    pending.forEach(function (booking) {
      setAttendance(data, booking.id, true);
    });

    renderAttendance();
    showToast('اتسجل ' + pending.length + ' طالب حاضر');
  });

  byId('export-attendance').addEventListener('click', function () {
    guardButton(byId('export-attendance'), exportAttendance);
  });

  byId('att-zoom').addEventListener('click', function () {
    const zoomed = byId('view-attendance').classList.toggle('is-zoom');
    byId('att-zoom').classList.toggle('is-active', zoomed);
    showToast(zoomed ? 'الخط اتكبر' : 'الخط رجع لحجمه');
  });

  byId('att-fullscreen').addEventListener('click', function () {
    const view = byId('view-attendance');

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (view.requestFullscreen) {
      view.requestFullscreen().catch(function () {
        showToast('المتصفح مش سامح بملء الشاشة');
      });
    } else {
      showToast('المتصفح ده مش بيدعم ملء الشاشة');
    }
  });

  byId('attendance-session').addEventListener('change', function (event) {
    stopScan();
    attendanceSessionId = event.target.value;
    renderAttendance();
  });

  byId('code-input').addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      submitCode(event.target.value);
      event.target.value = '';
    }
  });

  if (cameraSupported) {
    byId('scan-camera').addEventListener('click', startScan);
  }

  byId('view-attendance').querySelectorAll('[data-present]').forEach(function (button) {
    button.addEventListener('click', function () {
      setAttendance(data, button.dataset.present, true);
      renderAttendance();
      showToast('تم تسجيل الحضور');
    });
  });

  byId('view-attendance').querySelectorAll('[data-homework]').forEach(function (button) {
    button.addEventListener('click', function () {
      const booking = data.bookings.find(function (item) { return item.id === button.dataset.homework; });
      const next = booking && booking.homework === true ? false : booking && booking.homework === false ? null : true;

      guardButton(button, function () {
        setHomework(data, button.dataset.homework, next);
        renderAttendance();
        showToast(next === true ? 'اتسجل إن الواجب اتسلّم' : next === false ? 'اتسجل واجب ناقص' : 'اتشال تسجيل الواجب');
      });
    });
  });

  byId('view-attendance').querySelectorAll('[data-absent]').forEach(function (button) {
    button.addEventListener('click', function () {
      setAttendance(data, button.dataset.absent, false);
      renderAttendance();
      showToast('تم تسجيل الغياب');
    });
  });
}

/* Camera scanning uses the browser's own barcode detector, no library. */
function startScan() {
  if (scanStream) {
    stopScan();
    return;
  }

  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (stream) {
    const video = byId('scan-video');
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });

    scanStream = stream;
    video.srcObject = stream;
    video.hidden = false;
    video.play();

    scanTimer = setInterval(function () {
      detector.detect(video).then(function (codes) {
        if (codes.length > 0) {
          stopScan();
          video.hidden = true;
          submitCode(codes[0].rawValue);
        }
      });
    }, 400);
  }).catch(function () {
    showToast('مش قادر أفتح الكاميرا، اكتب الكود بدل منها');
  });
}

/* ---------- money ---------- */

function renderMoney() {
  const summary = moneySummary(data);
  const debtors = data.students.filter(function (student) {
    return studentBalance(data, student.id).due > 0;
  });

  const monthKey = monthOf(todayKey());
  const monthSpent = expenseTotal(data, monthKey);
  const collectedRate = summary.charged ? Math.round((summary.paid / summary.charged) * 100) : null;
  const activeStudents = data.students.filter(function (student) { return !student.archived; }).length;
  const averageValue = activeStudents ? Math.round(summary.charged / activeStudents) : 0;
  const net = summary.paid - monthSpent;

  const cards =
    '<div class="money-grid">' +
    '<div class="money-card is-wide"><span>المتأخر على الطلاب</span><strong>' + money(summary.due) + '</strong></div>' +
    '<div class="money-card"><span>إجمالي المحصل</span><strong>' + money(summary.paid) + '</strong></div>' +
    '<div class="money-card"><span>إجمالي المستحق</span><strong>' + money(summary.charged) + '</strong></div>' +
    '<div class="money-card"><span>نسبة التحصيل</span><strong>' + (collectedRate === null ? '—' : collectedRate + '%') + '</strong></div>' +
    '<div class="money-card"><span>متوسط قيمة الطالب</span><strong>' + money(averageValue) + '</strong></div>' +
    '<div class="money-card is-wide"><span>صافي الشهر بعد المصروفات</span><strong>' + money(net) + '</strong>' +
    '<small>مصروفات ' + money(monthSpent) + '</small></div>' +
    '</div>';

  const rows = debtors.map(function (student) {
    const balance = studentBalance(data, student.id);
    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>دفع ' + money(balance.paid) + ' من ' + money(balance.charged) + '</small></div>' +
      '<div class="row-side">' +
      '<div style="margin-bottom: 6px"><span class="badge badge-due">' + money(balance.due) + '</span></div>' +
      '<button class="small-btn" type="button" data-collect="' + student.id + '">تحصيل</button>' +
      '</div>' +
      '</div>';
  }).join('');

  const byTeacher = {};
  data.bookings.forEach(function (booking) {
    const session = findSession(data, booking.sessionId);
    if (!session) {
      return;
    }
    const gap = bookingPrice(data, booking) - booking.paid;
    if (gap <= 0) {
      return;
    }
    byTeacher[session.teacher] = (byTeacher[session.teacher] || 0) + gap;
  });

  const teacherRows = Object.keys(byTeacher)
    .sort(function (a, b) { return byTeacher[b] - byTeacher[a]; })
    .map(function (teacher) {
      return '<div class="log-row"><span>' + teacher + '</span><small>' + money(byTeacher[teacher]) + '</small></div>';
    }).join('');

  const expenseRows = expensesOfMonth(data, monthKey).map(function (item) {
    const at = new Date(item.at);
    const day = at.getDate() + '/' + (at.getMonth() + 1);

    return '<div class="row">' +
      '<div class="row-main"><b>' + item.label + '</b><small>' + day + '</small></div>' +
      '<div class="row-side"><span class="badge badge-neutral">' + money(item.amount) + '</span>' +
      '<button class="small-btn" type="button" data-drop-expense="' + item.id + '">حذف</button></div>' +
      '</div>';
  }).join('');

  const receiptRows = recentReceipts(data, 10).map(function (receipt) {
    const student = findStudent(data, receipt.studentId);
    const voided = receipt.void
      ? ' · <span class="badge badge-due">ملغي: ' + receipt.void.reason + '</span>'
      : '';

    return '<div class="row">' +
      '<div class="row-main"><b>' + money(receipt.amount) + ' · ' + (student ? student.name : 'طالب') + '</b>' +
      '<small>إيصال ' + receipt.no + ' · ' + receipt.at + voided + '</small></div>' +
      '<div class="row-side">' +
      (receipt.void
        ? ''
        : '<button class="small-btn" type="button" data-void-receipt="' + receipt.no + '">إلغاء</button>') +
      '</div>' +
      '</div>';
  }).join('');

  byId('view-money').innerHTML =
    '<h2 class="view-title">الحسابات</h2>' +
    cards +
    (teacherRows
      ? '<div class="block-title">المتأخرات حسب المدرس</div><div class="panel log-list">' + teacherRows + '</div>'
      : '') +
    '<div class="block-title">مستحقات الطلاب <small>' + debtors.length + ' طالب</small>' +
    '<a class="small-btn" href="monthly.html">تقرير الشهر</a>' +
    '<a class="small-btn" href="sheet.html">كشف حضور أسبوعي</a>' +
    '<a class="small-btn" href="compare.html">مقارنة شهرين</a>' +
    '<a class="small-btn" href="manager.html">ملخص الأسبوع</a>' +
    '<button class="small-btn" id="export-money" type="button">تصدير CSV</button>' +
    '<button class="small-btn" id="export-receipts" type="button">إيصالات للمحاسب</button>' +
    undoButton() + '</div>' +
    (debtors.length ? '<div class="panel">' + rows + '</div>' : emptyPanel('كل الطلاب مسددين.')) +
    '<div class="block-title">آخر الدفعات <small>إلغاء دفعة بسبب مكتوب، من غير تعديل أرقام</small></div>' +
    (receiptRows ? '<div class="panel">' + receiptRows + '</div>' : emptyPanel('مفيش دفعات مسجلة لسه.')) +
    '<div class="block-title">مصروفات الشهر <small>' + money(monthSpent) + '</small></div>' +
    '<form class="expense-form" id="expense-form">' +
    '<input id="expense-label" type="text" placeholder="إيجار، كهرباء، مذكرات…" aria-label="نوع المصروف" />' +
    '<input id="expense-amount" type="number" inputmode="decimal" min="0" step="1" placeholder="المبلغ" aria-label="المبلغ" />' +
    '<button class="small-btn is-active" type="submit">إضافة مصروف</button>' +
    '</form>' +
    (expenseRows ? '<div class="panel">' + expenseRows + '</div>' : emptyPanel('مفيش مصروفات مسجلة الشهر ده.')) +
    dayCloseSection();

  byId('export-receipts').addEventListener('click', function () {
    guardButton(byId('export-receipts'), exportReceipts);
  });

  byId('export-money').addEventListener('click', function () {
    guardButton(byId('export-money'), exportMoney);
  });

  bindDayClose();
  bindUndo();

  byId('expense-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const label = byId('expense-label').value.trim();
    const amount = Number(byId('expense-amount').value);

    if (!label || !amount || amount <= 0) {
      showToast('اكتب نوع المصروف والمبلغ');
      return;
    }

    guardButton(byId('expense-form').querySelector('button'), function () {
      addExpense(data, { label: label, amount: amount });
      renderMoney();
      showToast('اتسجل مصروف ' + money(amount));
    });
  });

  byId('view-money').querySelectorAll('[data-drop-expense]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        if (!window.confirm('هيتم حذف المصروف ده من سجل الشهر. تأكيد؟')) {
          return;
        }

        removeExpense(data, button.dataset.dropExpense);
        renderMoney();
        showToast('اتحذف المصروف');
      });
    });
  });

  byId('view-money').querySelectorAll('[data-void-receipt]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        if (!dayIsOpen('إلغاء دفعة')) {
          return;
        }

        const reason = window.prompt('سبب إلغاء الدفعة؟ (مطلوب، وبيتسجل على الإيصال)');

        if (reason === null) {
          showToast('اتلغى الإلغاء');
          return;
        }

        const result = voidReceipt(data, button.dataset.voidReceipt, reason);

        if (result.error) {
          showToast(result.error);
          return;
        }

        renderMoney();
        showToast('اتلغت الدفعة ' + money(result.amount) + ' ورجعت على الطالب');
      });
    });
  });

  byId('view-money').querySelectorAll('[data-collect]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        if (!dayIsOpen('تحصيل')) {
          return;
        }

        const student = findStudent(data, button.dataset.collect);
        const balance = studentBalance(data, student.id);
        const amount = Math.max(balance.due, 0);

        rememberUndo('تحصيل ' + money(amount));
        const summary = 'هتحصل ' + money(amount) + ' من ' + student.name + '\n' +
          'إجمالي مستحق ' + money(balance.charged) + ' · مدفوع ' + money(balance.paid) + '\n' +
          'بعد التحصيل المتبقي: ' + money(Math.max(balance.due - amount, 0)) + '\n\nتأكيد؟';

        if (!window.confirm(summary)) {
          showToast('اتلغى التحصيل');
          return;
        }

        const paid = collectDue(data, button.dataset.collect);
        renderMoney();
        showToast('تم تحصيل ' + money(paid) + ' من ' + student.name);
      });
    });
  });
}

/* ---------- student detail ---------- */

function shortDate(value) {
  const date = new Date(value + 'T12:00:00');
  return date.getDate() + '/' + (date.getMonth() + 1);
}

function openStudent(studentId) {
  activeStudentId = studentId;
  switchView('student');
}

function studentSessions(student) {
  const ids = [];

  bookingsOfStudent(data, student.id).forEach(function (booking) {
    if (ids.indexOf(booking.sessionId) === -1) {
      ids.push(booking.sessionId);
    }
  });

  return ids.map(function (id) { return findSession(data, id); }).filter(Boolean);
}

function attendanceBadge(booking) {
  if (booking.attended === true) {
    return '<span class="badge badge-ok">حاضر</span>';
  }

  if (booking.attended === false) {
    return '<span class="badge badge-due">غايب</span>';
  }

  return '<span class="badge badge-neutral">لم يُسجل</span>';
}

function quizSection(student) {
  const rows = attemptsOfStudent(data, student.id);
  const average = quizAverage(data, student.id);
  const sessions = studentSessions(student);

  const options = sessions.map(function (session) {
    return '<option value="' + session.id + '">' + sessionLabel(session) + '</option>';
  }).join('');

  const list = rows.length ? rows.map(function (attempt) {
    const session = findSession(data, attempt.sessionId);
    const percent = Math.round((attempt.score / attempt.total) * 100);
    const tone = percent >= 80 ? 'badge-ok' : percent >= 50 ? 'badge-accent' : 'badge-due';

    return '<div class="row">' +
      '<div class="row-main"><b>' + (session ? session.subject : 'اختبار') + '</b>' +
      '<small>' + (session ? session.grade + ' · ' : '') + shortDate(attempt.at) + '</small></div>' +
      '<div class="row-side"><span class="badge ' + tone + '">' + attempt.score + ' من ' + attempt.total + '</span></div>' +
      '</div>';
  }).join('') : '<div class="row"><div class="row-main"><small>مفيش نتايج اختبارات للطالب ده لسه.</small></div></div>';

  const form = sessions.length
    ? '<div class="panel quiz-form">' +
      '<div class="form-title">سجّل نتيجة اختبار</div>' +
      '<select class="select-box" id="quiz-session">' + options + '</select>' +
      '<div class="inline-fields">' +
      '<input class="text-input" id="quiz-score" type="number" min="0" inputmode="numeric" placeholder="الدرجة" />' +
      '<input class="text-input" id="quiz-total" type="number" min="1" inputmode="numeric" value="3" />' +
      '</div>' +
      '<div class="row-actions">' +
      '<button class="small-btn is-active" id="quiz-save" type="button">حفظ النتيجة</button>' +
      '<a class="small-btn" id="quiz-open" href="#">افتح الاختبار</a>' +
      '<a class="wa-btn" id="quiz-send" href="#" target="_blank" rel="noopener">رابط واتساب</a>' +
      '</div>' +
      '<div class="form-hint">الدرجة من إجمالي الأسئلة. تقدر كمان تبعت لينك الاختبار للطالب يجاوب بنفسه.</div>' +
      '</div>'
    : '';

  return '<div class="block-title">اختبارات الطالب <small>' +
    (average === null ? 'مفيش نتايج' : 'متوسط ' + average + '%') + '</small></div>' +
    '<div class="panel">' + list + '</div>' +
    form;
}

function bindQuizSection(student) {
  const select = byId('quiz-session');

  if (!select) {
    return;
  }

  const refreshLinks = function () {
    const sessionId = select.value;
    byId('quiz-open').href = quizLink(sessionId, student.id);
    byId('quiz-send').href = whatsappLink(
      student.phone,
      quizInviteMessage(data, findSession(data, sessionId), student)
    );
  };

  select.addEventListener('change', refreshLinks);
  refreshLinks();

  byId('quiz-save').addEventListener('click', function () {
    const total = Number(byId('quiz-total').value);
    const score = Number(byId('quiz-score').value);

    if (!byId('quiz-score').value || !total || score > total) {
      showToast('اكتب درجة صحيحة من إجمالي الأسئلة');
      return;
    }

    saveAttempt(data, {
      studentId: student.id,
      sessionId: select.value,
      score: score,
      total: total,
      at: todayKey(),
      source: 'teacher'
    });
    renderStudent();
    showToast('اتسجلت نتيجة الاختبار');
  });
}

function loyaltySection(student) {
  const state = loyaltyState(data, student.id);
  const percent = state.available > 0 ? 100 : Math.round((state.cycle / state.size) * 100);
  const dots = [];

  for (let i = 0; i < state.size; i++) {
    dots.push('<i class="' + (i < state.cycle ? 'is-on' : '') + '"></i>');
  }

  const badge = state.available > 0
    ? '<span class="badge badge-ok">الحصة الجاية مجانية</span>'
    : '<span class="badge badge-accent">' + state.cycle + ' من ' + state.size + '</span>';

  return '<div class="block-title">برنامج الولاء <small>كل ' + state.size + ' حصص حضور = حصة مجانية</small></div>' +
    '<div class="panel loyalty-panel">' +
    '<div class="progress-track"><i style="width: ' + percent + '%"></i></div>' +
    '<div class="loyalty-dots">' + dots.join('') + '</div>' +
    '<div class="loyalty-line">' + badge +
    '<span class="loyalty-count">حضر ' + state.attended + ' حصة · استخدم ' + state.used + ' مجانية</span></div>' +
    '<div class="form-hint">' + (state.available > 0
      ? 'الحصة المجانية بتتطبق لوحدها لما الطالب يحجز من الموقع.'
      : 'فاضل ' + (state.size - state.cycle) + ' حصص على الحصة المجانية.') + '</div>' +
    '</div>';
}

function receiptSection(student) {
  const rows = receiptsOfStudent(data, student.id);
  const due = Math.max(studentBalance(data, student.id).due, 0);

  const totals = payMethodTotals(data, '');
  const totalsLine = totals.length
    ? totals.map(function (row) {
      return row.label + ': ' + money(row.amount) + ' (' + row.count + ')';
    }).join(' · ')
    : '';

  const list = rows.length ? rows.map(function (receipt) {
    return '<div class="row">' +
      '<div class="row-main"><b>' + receipt.no + '</b><small>' + shortDate(receipt.at) + ' · ' + receipt.note +
      (receipt.reason ? ' · ' + receipt.reason : '') + ' · ' + payMethodLabel(receipt.method) + '</small></div>' +
      '<div class="row-side"><span class="badge badge-ok">' + money(receipt.amount) + '</span>' +
      '<a class="small-btn" href="receipt.html?no=' + encodeURIComponent(receipt.no) + '">إيصال</a></div>' +
      '</div>';
  }).join('') : '<div class="row"><div class="row-main"><small>مفيش مدفوعات مسجلة للطالب ده.</small></div></div>';

  return '<div class="block-title">المدفوعات والإيصالات <small>' + rows.length + ' إيصال</small></div>' +
    (totalsLine ? '<div class="form-hint">التحصيل حسب طريقة الدفع — ' + totalsLine + '</div>' : '') +
    '<div class="panel">' + list + '</div>' +
    '<div class="panel quiz-form">' +
    '<div class="form-title">تسجيل دفعة</div>' +
    '<div class="inline-fields">' +
    '<input class="text-input" id="pay-amount" type="number" min="1" inputmode="numeric" placeholder="المبلغ" />' +
    '<input class="text-input" id="pay-note" type="text" placeholder="البيان (اختياري)" />' +
    '</div>' +
    '<select class="select-box" id="pay-method">' +
    PAY_METHODS.map(function (method) {
      return '<option value="' + method.key + '">' + method.label + '</option>';
    }).join('') +
    '</select>' +
    '<select class="select-box" id="pay-reason">' +
    '<option value="">سبب الدفعة (لو جزئية)</option>' +
    '<option value="دفعة جزئية - تقسيط">دفعة جزئية - تقسيط</option>' +
    '<option value="دفعة مقدمة">دفعة مقدمة</option>' +
    '<option value="باقي متأخرات">باقي متأخرات</option>' +
    '<option value="دفعة باقة">دفعة باقة</option>' +
    '<option value="خصم إداري">خصم إداري</option>' +
    '</select>' +
    '<div class="row-actions">' +
    '<button class="small-btn is-active" id="pay-save" type="button">تحصيل وإصدار إيصال</button>' +
    '</div>' +
    '<div class="form-hint">المتبقي على الطالب ' + money(due) + '. الدفعة بتتوزع على أقدم الحصص غير المدفوعة، وكل دفعة بتاخد رقم إيصال.</div>' +
    '</div>';
}

function bindReceiptSection(student) {
  const button = byId('pay-save');

  if (!button) {
    return;
  }

  button.addEventListener('click', function () {
    const amount = Number(byId('pay-amount').value);

    if (!amount || amount <= 0) {
      showToast('اكتب مبلغ صحيح');
      return;
    }

    const due = Math.max(studentBalance(data, student.id).due, 0);

    if (!partialAllowed(data, amount, due)) {
      showToast('الحد الأدنى للدفعة الجزئية ' + money(minPartialPayment(data)) + ' — أو سدد المتبقي كله');
      return;
    }

    const reason = byId('pay-reason').value;
    const method = byId('pay-method').value;
    const before = (data.receipts || []).length;
    const receipt = payStudent(data, student.id, amount, byId('pay-note').value.trim() || 'دفعة', reason);

    if (!receipt) {
      showToast('مفيش مبلغ مستحق على الطالب');
      return;
    }

    tagNewReceipts(data, before, method);
    renderStudent();
    showToast('إيصال ' + receipt.no + ' بمبلغ ' + money(receipt.amount) + ' · ' + payMethodLabel(method));
  });
}

/* Ready-made WhatsApp messages for the four things the centre sends most. */
function messagesSection(student) {
  const last = bookingsOfStudent(data, student.id).slice(-1)[0];
  const messages = [
    { key: 'welcome', label: 'ترحيب', text: welcomeMessage(data, student) },
    { key: 'dues', label: 'متأخرات', text: duesMessage(data, student) },
    { key: 'reminder', label: 'تذكير حصة', text: last ? reminderMessage(data, last) : reminderMessage(data, { studentId: student.id, sessionId: data.sessions[0].id, ref: '' }) },
    { key: 'absence', label: 'غياب', text: last && last.attended === false ? absenceMessage(data, last) : '' },
    { key: 'weekly', label: 'متابعة أسبوعية', text: typeof weeklyParentMessage === 'function' ? weeklyParentMessage(data, student.id) : '' }
  ];

  return '<div class="block-title">رسائل جاهزة <small>بتفتح واتساب والرسالة مكتوبة</small></div>' +
    '<div class="panel msg-row">' +
    messages.map(function (item) {
      if (!item.text) {
        return '';
      }
      return '<a class="small-btn" href="' + whatsappLink(student.phone, item.text) + '" target="_blank" rel="noopener" data-contact-kind="' + item.label + '">' + item.label + '</a>';
    }).join('') +
    '</div>';
}

function bindMessages() {
  /* The links open WhatsApp themselves, so there is nothing to bind. */
}

/* Notes on a student: level, behaviour, a follow-up for next time. */
function noteSection(student) {
  const notes = (student.notes || []).slice(0, 8).map(function (note) {
    const at = new Date(note.at);
    const day = at.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    return '<div class="log-row"><span>' + note.text + '</span><small>' + day + '</small></div>';
  }).join('');

  return '<div class="block-title">ملاحظات <small>' + (student.notes || []).length + '</small></div>' +
    '<div class="panel log-list">' +
    '<div class="note-box">' +
    '<label class="visually-hidden" for="note-text">ملاحظة جديدة</label>' +
    '<textarea class="text-input" id="note-text" rows="2" placeholder="ملاحظة عن الطالب (المستوى، السلوك، متابعة)"></textarea>' +
    '<button class="small-btn is-active" id="note-save" type="button">حفظ الملاحظة</button>' +
    '</div>' +
    (notes || '<div class="row"><div class="row-main"><small>مفيش ملاحظات لسه.</small></div></div>') +
    '</div>';
}

/* سجل التواصل: آخر الرسائل اللي اتبعتت للطالب من هنا. */
function contactSection(student) {
  const rows = contactLog(data, student.id, 10);

  if (!rows.length) {
    return '<div class="block-title">سجل التواصل</div>' +
      '<div class="panel"><div class="row"><div class="row-main"><small>لسه مفيش رسائل اتبعتت للطالب من هنا.</small></div></div></div>';
  }

  return '<div class="block-title">سجل التواصل <small>' + rows.length + '</small></div>' +
    '<div class="panel">' +
    rows.map(function (row) {
      const at = new Date(row.at);
      const when = at.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' ' +
        at.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

      return '<div class="log-row"><span>' + row.kind + ' — ' + row.text + '</span><small>' + when + '</small></div>';
    }).join('') +
    '</div>';
}

/* البيانات الإضافية: المدرسة، الميلاد، التصنيف، ولي أمر تاني، واحتياج خاص. */
function extrasSection(student) {
  const extras = studentExtras(student);

  return '<div class="block-title">بيانات إضافية</div>' +
    '<div class="panel">' +
    '<label class="form-hint" for="ext-school">المدرسة</label>' +
    '<input class="text-input" id="ext-school" type="text" value="' + extras.school + '" />' +
    '<label class="form-hint" for="ext-birth">تاريخ الميلاد</label>' +
    '<input class="text-input" id="ext-birth" type="text" placeholder="2010-05-01" value="' + extras.birthDate + '" />' +
    '<label class="form-hint" for="ext-category">تصنيف الطالب</label>' +
    '<input class="text-input" id="ext-category" type="text" placeholder="مثال: جديد / متميز / محتاج متابعة" value="' + extras.category + '" />' +
    '<label class="form-hint" for="ext-g2name">ولي أمر تاني — الاسم</label>' +
    '<input class="text-input" id="ext-g2name" type="text" value="' + extras.guardian2Name + '" />' +
    '<label class="form-hint" for="ext-g2phone">ولي أمر تاني — الموبايل</label>' +
    '<input class="text-input" id="ext-g2phone" type="tel" inputmode="tel" value="' + extras.guardian2Phone + '" />' +
    '<label class="form-hint" for="ext-needs">احتياج خاص أو ملاحظة للمدرس</label>' +
    '<input class="text-input" id="ext-needs" type="text" placeholder="مثال: محتاج يقعد قدام / بسمع ضعيف" value="' + extras.needs + '" />' +
    '<div class="row-actions"><button class="small-btn is-active" id="ext-save" type="button">حفظ البيانات</button></div>' +
    '</div>';
}

function bindExtrasSection(student) {
  const button = byId('ext-save');

  if (!button) {
    return;
  }

  button.addEventListener('click', function () {
    const result = saveStudentExtras(data, student.id, {
      school: byId('ext-school').value,
      birthDate: byId('ext-birth').value,
      category: byId('ext-category').value,
      guardian2Name: byId('ext-g2name').value,
      guardian2Phone: byId('ext-g2phone').value,
      needs: byId('ext-needs').value
    });

    if (result.error) {
      showToast(result.error);
      return;
    }

    renderStudent();
    showToast('البيانات الإضافية اتحفظت');
  });
}

function bindNoteSection(student) {
  const button = byId('note-save');

  if (!button) {
    return;
  }

  button.addEventListener('click', function () {
    const box = byId('note-text');
    const note = addStudentNote(data, student.id, box.value);

    if (!note) {
      showToast('اكتب الملاحظة الأول');
      return;
    }

    logAction(data, 'note', 'ملاحظة على ' + student.name);
    renderStudent();
    showToast('الملاحظة اتحفظت');
  });
}

function exportStudentJson(student) {
  const payload = {
    student: student,
    balance: studentBalance(data, student.id),
    bookings: bookingsOfStudent(data, student.id),
    receipts: receiptsOfStudent(data, student.id),
    notes: student.notes || []
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'student-' + codeOf(student) + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/* A reminder goes out once a day per student, so nobody gets spammed. */
function reminderButtonLabel(student) {
  return remindersToday(data, student.id).length ? 'اتبعت تذكير النهاردة' : 'إعادة إرسال التذكير';
}

function sendReminder(student) {
  const rows = bookingsOfStudent(data, student.id);
  const booking = rows[rows.length - 1] || { studentId: student.id, sessionId: data.sessions[0].id, ref: '' };
  const link = whatsappLink(student.phone, reminderMessage(data, booking));

  logReminder(data, student.id, 'reminder');
  logAction(data, 'reminder', 'تذكير لـ ' + student.name);
  window.open(link, '_blank');
  renderStudent();
  showToast('اتسجل إرسال التذكير لـ ' + student.name);
}

/* باقات الطالب: كل باقة بتاريخ صلاحية واضح، والرصيد المتبقي بيترحّل بكبسة. */
function packageSection(student) {
  const purchases = (data.purchases || []).filter(function (row) {
    return row.studentId === student.id;
  }).slice().reverse();

  if (!purchases.length) {
    return '';
  }

  const newest = purchases[0];

  const rows = purchases.map(function (purchase) {
    const item = findPackage(data, purchase.packageId);
    const expiry = purchaseExpiry(data, purchase);
    const expired = purchaseExpired(data, purchase);
    const carried = purchase.carriedTo ? ' · اترحّل على باقة أحدث' : '';
    const status = purchase.carriedTo
      ? '<span class="badge badge-neutral">مرحّلة</span>'
      : expired
        ? '<span class="badge badge-due">منتهية</span>'
        : '<span class="badge badge-ok">سارية</span>';

    const canCarry = !purchase.carriedTo && purchase.id !== newest.id && purchase.sessionsLeft > 0;

    return '<div class="row">' +
      '<div class="row-main"><b>' + (item ? item.name : 'باقة') + '</b>' +
      '<small>متبقي ' + purchase.sessionsLeft + ' حصة · صلاحية لحد ' + expiry + carried + '</small></div>' +
      '<div class="row-side">' + status +
      (canCarry
        ? '<button class="small-btn" type="button" data-carry="' + purchase.id + '|' + newest.id + '">رحّل الرصيد</button>'
        : '') +
      '</div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">باقات الطالب <small>' + packageBalance(data, student.id) + ' حصة متبقية</small></div>' +
    '<div class="panel">' + rows + '</div>';
}

function bindPackageSection(student) {
  byId('view-student').querySelectorAll('[data-carry]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        const parts = button.dataset.carry.split('|');
        const result = carryOverSessions(data, student.id, parts[0], parts[1]);

        if (result.error) {
          showToast(result.error);
          return;
        }

        renderStudent();
        showToast('اترحّل ' + result.moved + ' حصة · صلاحية جديدة لحد ' + result.expiry);
      });
    });
  });
}

/* رصيد حصص التعويض: بيتبني من الغياب في حصة مدفوعة، وبيتخصم لوحده عند الحجز. */
function makeupSection(student) {
  const credits = makeupList(data, student.id);
  const open = credits.filter(function (row) { return !row.usedOn; }).length;

  const rows = credits.slice().reverse().map(function (row) {
    const missed = findSession(data, row.sessionId);
    const used = row.usedOn ? '<span class="badge badge-ok">اتستخدم</span>' : '<span class="badge badge-accent">متاح</span>';

    return '<div class="row">' +
      '<div class="row-main"><b>' + (missed ? missed.subject + ' — ' + missed.grade : 'حصة') + '</b>' +
      '<small>غياب ' + shortDate(row.earnedAt) + (row.usedAt ? ' · اتحجز تعويض ' + shortDate(row.usedAt) : '') + '</small></div>' +
      '<div class="row-side">' + used + '</div>' +
      '</div>';
  }).join('');

  const options = data.sessions.map(function (session) {
    return '<option value="' + session.id + '">' + sessionLabel(session) + '</option>';
  }).join('');

  return '<div class="block-title">حصص التعويض <small>' + open + ' رصيد متاح</small></div>' +
    (credits.length ? '<div class="panel">' + rows + '</div>' : emptyPanel('مفيش غياب في حصة مدفوعة، فمفيش رصيد تعويض.')) +
    (open > 0
      ? '<form class="expense-form" id="makeup-form">' +
        '<select id="makeup-session" aria-label="حصة التعويض">' + options + '</select>' +
        '<button class="small-btn is-active" type="submit">احجز تعويض</button>' +
        '</form>'
      : '') +
    '<div class="absence-note">الغياب في حصة مدفوعة بيدي رصيد تعويض واحد. الرصيد بيتخصم لوحده أول ما تحجز التعويض، وسعره صفر لأن الحصة اتخصمت من رصيده.</div>';
}

function bindMakeupSection(student) {
  const form = byId('makeup-form');

  if (!form) {
    return;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const result = useMakeupCredit(data, student.id, byId('makeup-session').value);

    if (result.error) {
      showToast(result.error);
      return;
    }

    renderStudent();
    showToast('اتحجزت حصة التعويض واتخصم الرصيد');
  });
}

function renderStudent() {
  const student = findStudent(data, activeStudentId);

  if (!student) {
    switchView('students');
    return;
  }

  const balance = studentBalance(data, student.id);
  const rows = bookingsOfStudent(data, student.id);
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;
  const absent = rows.filter(function (booking) { return booking.attended === false; }).length;

  const bookingRows = rows.length ? rows.slice().reverse().map(function (booking) {
    const session = findSession(data, booking.sessionId);
    const price = bookingPrice(data, booking);

    return '<div class="row">' +
      '<div class="row-main"><b>' + session.subject + ' — ' + session.grade + '</b>' +
      '<small>' + shortDate(booking.createdAt) + ' · ' + booking.ref + ' · ' + money(price) + ' مدفوع ' + money(booking.paid) + '</small></div>' +
      '<div class="row-side">' + attendanceBadge(booking) +
      (booking.attended === false
        ? '<a class="wa-btn" href="' + whatsappLink(student.phone, absenceMessage(data, booking)) + '" target="_blank" rel="noopener">إبلاغ</a>'
        : '') +
      '</div>' +
      '</div>';
  }).join('') : '<div class="row"><div class="row-main"><small>مفيش حجوزات للطالب ده.</small></div></div>';

  byId('view-student').innerHTML =
    '<button class="back-btn" id="student-back" type="button">← رجوع للطلاب</button>' +
    '<div class="student-hero">' +
    '<div class="avatar is-big">' + student.name.trim().charAt(0) + '</div>' +
    '<div><h2>' + student.name + '</h2>' +
    '<p>' + student.phone + ' · ' + student.grade + ' · كود ' + codeOf(student) +
    (student.source ? ' · عرفنا من: ' + student.source : '') + '</p>' +
    (studentExtrasLine(student) ? '<p>' + studentExtrasLine(student) + '</p>' : '') +
    '</div>' +
    '</div>' +
    '<div class="row-actions detail-actions">' +
    '<a class="small-btn" href="card.html?code=' + codeOf(student) + '">الكارت</a>' +
    '<a class="small-btn" href="report.html?student=' + student.id + '">تقرير شهري</a>' +
    '<a class="small-btn" href="weekly.html?student=' + student.id + '">تقرير أسبوعي</a>' +
    '<a class="small-btn" href="file.html?student=' + student.id + '">ملف الطالب</a>' +
    '<button class="small-btn" id="resend-reminder" type="button">' + reminderButtonLabel(student) + '</button>' +
    '<button class="small-btn" id="export-student" type="button">تصدير بياناته</button>' +
    '<button class="small-btn" id="archive-student" type="button">' + (student.archived ? 'إرجاع للقائمة' : 'أرشفة') + '</button>' +
    '</div>' +
    '<div class="stat-grid">' +
    '<div class="stat-card"><span>حضر</span><strong>' + present + '</strong></div>' +
    '<div class="stat-card"><span>غاب</span><strong>' + absent + '</strong></div>' +
    '<div class="stat-card"><span>المتبقي</span><strong>' + money(Math.max(balance.due, 0)) + '</strong></div>' +
    '<div class="stat-card"><span>رصيد باقات</span><strong>' + packageBalance(data, student.id) + '</strong></div>' +
    '</div>' +
    loyaltySection(student) +
    quizSection(student) +
    receiptSection(student) +
    (absent > 0
      ? '<div class="absence-note">' + absent + ' غياب مسجل. اضغط "إبلاغ" جنب الحصة عشان تبعت رسالة واتساب لولي الأمر.</div>'
      : '') +
    packageSection(student) +
    makeupSection(student) +
    messagesSection(student) +
    contactSection(student) +
    extrasSection(student) +
    noteSection(student) +
    '<div class="block-title">حجوزات الطالب <small>' + rows.length + ' حصة</small></div>' +
    '<div class="panel">' + bookingRows + '</div>';

  byId('resend-reminder').addEventListener('click', function () {
    guardButton(byId('resend-reminder'), function () {
      sendReminder(student);
    });
  });

  byId('student-back').addEventListener('click', function () {
    switchView('students');
  });

  bindExtrasSection(student);
  bindNoteSection(student);
  bindContactLogging(byId('view-student'), student.id);
  bindMessages(student);

  byId('export-student').addEventListener('click', function () {
    exportStudentJson(student);
  });

  byId('archive-student').addEventListener('click', function () {
    setStudentArchived(data, student.id, !student.archived);
    logAction(data, 'student', (student.archived ? 'أرشفة: ' : 'إرجاع: ') + student.name);
    renderStudent();
    showToast(student.archived ? 'الطالب اتأرشف' : 'الطالب رجع للقائمة');
  });

  bindQuizSection(student);
  bindReceiptSection(student);
  bindMakeupSection(student);
  bindPackageSection(student);
}

/* ---------- shell ---------- */

function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(function () { toast.hidden = true; }, 2200);
}

/* ---------- csv export ---------- */

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

function studentsCsv() {
  const rows = [['الاسم', 'الموبايل', 'الصف', 'الكود', 'عدد الحصص', 'إجمالي مستحق', 'مدفوع', 'متبقي', 'رصيد باقات']];

  data.students.forEach(function (student) {
    const balance = studentBalance(data, student.id);
    rows.push([
      student.name,
      student.phone,
      student.grade,
      codeOf(student),
      bookingsOfStudent(data, student.id).length,
      balance.charged,
      balance.paid,
      Math.max(balance.due, 0),
      packageBalance(data, student.id)
    ]);
  });

  return rows;
}

function bookingsCsv() {
  const rows = [['رقم الحجز', 'تاريخ الحجز', 'الطالب', 'الموبايل', 'الصف', 'الحصة', 'المدرس', 'الميعاد', 'الحضور', 'المبلغ', 'المدفوع']];

  data.bookings.forEach(function (booking) {
    const student = findStudent(data, booking.studentId);
    const session = findSession(data, booking.sessionId);
    const attended = booking.attended === true ? 'حاضر' : booking.attended === false ? 'غايب' : 'لم يُسجل';

    rows.push([
      booking.ref,
      booking.createdAt,
      student ? student.name : '',
      student ? student.phone : '',
      session.grade,
      session.subject,
      session.teacher,
      sessionTime(session),
      attended,
      bookingPrice(data, booking),
      booking.paid
    ]);
  });

  return rows;
}

function moneyCsv() {
  const rows = [['الطالب', 'الموبايل', 'إجمالي مستحق', 'مدفوع', 'متبقي', 'رصيد باقات']];

  data.students.forEach(function (student) {
    const balance = studentBalance(data, student.id);
    rows.push([
      student.name,
      student.phone,
      balance.charged,
      balance.paid,
      Math.max(balance.due, 0),
      packageBalance(data, student.id)
    ]);
  });

  return rows;
}

function exportStudents() {
  downloadCsv('nokhba-students-' + stamp() + '.csv', studentsCsv());
  showToast('تم تصدير ملف الطلاب');
}

function exportBookings() {
  downloadCsv('nokhba-bookings-' + stamp() + '.csv', bookingsCsv());
  showToast('تم تصدير ملف الحجوزات');
}

function exportMoney() {
  downloadCsv('nokhba-money-' + stamp() + '.csv', moneyCsv());
  showToast('تم تصدير ملف الحسابات');
}

/* Names and numbers only, for checking the phone list away from any money. */
function exportPhones() {
  const rows = [['الاسم', 'الموبايل', 'الصف']];

  data.students.forEach(function (student) {
    rows.push([student.name, student.phone, student.grade]);
  });

  downloadCsv('nokhba-phones-' + stamp() + '.csv', rows);
  showToast('اتنزلت قايمة الأرقام');
}

/* Every receipt in one sheet for the accountant. */
function exportReceipts() {
  const rows = [['رقم الإيصال', 'التاريخ', 'الطالب', 'الموبايل', 'المبلغ', 'البيان', 'السبب', 'المتبقي بعده']];

  (data.receipts || []).slice().sort(function (a, b) {
    return a.at < b.at ? 1 : -1;
  }).forEach(function (receipt) {
    const student = findStudent(data, receipt.studentId);
    rows.push([
      receipt.no,
      receipt.at,
      student ? student.name : '',
      student ? student.phone : '',
      receipt.amount,
      receipt.note,
      receipt.reason || '',
      receipt.dueAfter === null ? '' : receipt.dueAfter
    ]);
  });

  downloadCsv('nokhba-receipts-' + stamp() + '.csv', rows);
  showToast('اتنزلت الإيصالات للمحاسب');
}

function exportAttendance() {
  const session = findSession(data, attendanceSessionId);
  const rows = [['الطالب', 'الموبايل', 'الصف', 'الحضور', 'المدفوع', 'ميعاد الحصة']];

  bookingsOfSession(data, session.id).forEach(function (booking) {
    const student = findStudent(data, booking.studentId);
    const state = booking.attended === true ? 'حاضر' : booking.attended === false ? 'غايب' : 'لم يُسجل';

    rows.push([
      student.name,
      student.phone,
      session.grade,
      state,
      booking.paid,
      sessionTime(session)
    ]);
  });

  downloadCsv('nokhba-attendance-' + session.id + '-' + stamp() + '.csv', rows);
  showToast('تم تصدير كشف الحضور');
}

/* Every report and export in one place on the dashboard. */
function reportsSection() {
  const options = data.students
    .filter(function (student) { return !student.archived; })
    .map(function (student) {
      return '<option value="' + student.id + '">' + student.name + '</option>';
    }).join('');

  return '<div class="block-title">تقارير وطباعة <small>من مكان واحد</small></div>' +
    '<div class="panel reports-box">' +
    '<div class="report-links">' +
    '<a class="small-btn" href="monthly.html">تقرير الشهر</a>' +
    '<button class="small-btn" id="export-students-all" type="button">تصدير الطلاب CSV</button>' +
    '<button class="small-btn" id="export-bookings-all" type="button">تصدير الحجوزات CSV</button>' +
    '<button class="small-btn" id="export-money-all" type="button">تصدير الحسابات CSV</button>' +
    '</div>' +
    (options
      ? '<div class="report-weekly">' +
        '<label for="weekly-student">تقرير أسبوعي لولي أمر:</label>' +
        '<select id="weekly-student" class="select-box">' + options + '</select>' +
        '<a class="small-btn" id="weekly-open" href="weekly.html">افتح التقرير</a>' +
        '</div>'
      : '') +
    '</div>';
}

function bindReports() {
  ['export-students-all', 'export-bookings-all', 'export-money-all'].forEach(function (id) {
    const button = byId(id);

    if (!button) {
      return;
    }

    button.addEventListener('click', function () {
      const work = id === 'export-students-all' ? exportStudents : id === 'export-bookings-all' ? exportBookings : exportMoney;
      guardButton(button, work);
    });
  });

  const picker = byId('weekly-student');
  const link = byId('weekly-open');

  if (!picker || !link) {
    return;
  }

  const sync = function () {
    link.href = 'weekly.html?student=' + encodeURIComponent(picker.value);
  };

  picker.addEventListener('change', sync);
  sync();
}

/* The centre calendar: holidays, exams and room bookings. */
function eventsSection() {
  const upcoming = eventsFrom(data, todayKey()).slice(0, 8);
  const rooms = (data.rooms || []).map(function (room) {
    return '<option value="' + room.id + '">' + room.name + '</option>';
  }).join('');

  const rows = upcoming.map(function (row) {
    const type = EVENT_TYPES.find(function (item) { return item.key === row.type; });
    const room = findRoom(data, row.roomId);

    return '<div class="row">' +
      '<div class="row-main"><b>' + row.title + '</b>' +
      '<small>' + row.date + ' · ' + (type ? type.label : 'حدث') + (room ? ' · ' + room.name : '') + '</small></div>' +
      '<div class="row-side"><button class="small-btn" type="button" data-drop-event="' + row.id + '">حذف</button></div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">تقويم السنتر <small>' + (upcoming.length ? upcoming.length + ' حدث قادم' : 'مفيش أحداث قادمة') + '</small></div>' +
    '<div class="panel quiz-form">' +
    '<div class="inline-fields">' +
    '<input class="text-input" id="event-title" type="text" placeholder="اسم الحدث (امتحان الشهر، إجازة…)" />' +
    '<input class="text-input" id="event-date" type="date" />' +
    '</div>' +
    '<div class="inline-fields">' +
    '<select class="select-box" id="event-type">' +
    EVENT_TYPES.map(function (item) { return '<option value="' + item.key + '">' + item.label + '</option>'; }).join('') +
    '</select>' +
    '<select class="select-box" id="event-room"><option value="">من غير قاعة</option>' + rooms + '</select>' +
    '</div>' +
    '<div class="row-actions"><button class="small-btn is-active" id="event-add" type="button">إضافة للتقويم</button></div>' +
    '</div>' +
    (rows ? '<div class="panel">' + rows + '</div>' : '') +
    holidayNotice();
}

/* Everyone booked on the weekday of the next holiday, with a ready message. */
function holidayNotice() {
  const holiday = eventsFrom(data, todayKey()).find(function (row) {
    return row.type === 'holiday';
  });

  if (!holiday) {
    return '';
  }

  const weekday = new Date(holiday.date + 'T12:00:00').getDay();
  const daySessions = data.sessions.filter(function (session) {
    return session.day === weekday && session.archived !== true;
  });

  const people = [];

  daySessions.forEach(function (session) {
    bookingsOfSession(data, session.id).forEach(function (booking) {
      const student = findStudent(data, booking.studentId);

      if (student && !people.some(function (item) { return item.student.id === student.id; })) {
        people.push({ student: student, session: session });
      }
    });
  });

  if (!people.length) {
    return '<div class="panel empty-state"><b>مفيش حاجزين في اليوم ده</b><small>إجازة ' + holiday.date + ' مش محتاجة إشعار لحد.</small></div>';
  }

  const rows = people.slice(0, 10).map(function (item) {
    const text = 'أهلاً ' + item.student.name + '، يوم ' + holiday.date + ' إجازة في ' + data.centre.name +
      ' (' + holiday.title + '). حصتك هتتأجل، وهنبلغك بالميعاد الجديد.';
    return '<div class="row">' +
      '<div class="row-main"><b>' + item.student.name + '</b><small>' + item.session.subject + ' · ' + item.student.phone + '</small></div>' +
      '<div class="row-side"><a class="wa-btn" href="' + whatsappLink(item.student.phone, text) + '" target="_blank" rel="noopener">إشعار</a></div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">إشعار الحاجزين <small>إجازة ' + holiday.date + ' · ' + people.length + ' طالب</small></div>' +
    '<div class="panel">' + rows + '</div>';
}

function bindEvents() {
  const dateInput = byId('event-date');

  if (dateInput && !dateInput.value) {
    dateInput.value = todayKey();
  }

  byId('event-add').addEventListener('click', function () {
    const title = byId('event-title').value.trim();
    const date = byId('event-date').value || todayKey();
    const roomId = byId('event-room').value;

    if (title.length < 3) {
      showToast('اكتب اسم الحدث');
      return;
    }

    const clash = roomClashOn(data, date, roomId);

    if (clash) {
      const room = findRoom(data, roomId);
      const sure = window.confirm('القاعة ' + (room ? room.name : '') + ' فيها حصة ' + sessionLabel(clash) +
        ' في نفس اليوم ده من الأسبوع. تسجل الحدث برضه؟');

      if (!sure) {
        return;
      }
    }

    guardButton(byId('event-add'), function () {
      addEvent(data, { title: title, date: date, type: byId('event-type').value, roomId: roomId });
      renderToday();
      showToast('اتضاف للتقويم');
    });
  });

  byId('view-today').querySelectorAll('[data-drop-event]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        removeEvent(data, button.dataset.dropEvent);
        renderToday();
        showToast('اتحذف الحدث');
      });
    });
  });
}

/* Complaints, follow-up calls and how happy the parents are. */
function complaintsSection() {
  const open = openComplaints(data);
  const mood = satisfaction(data);
  const students = data.students.filter(function (student) { return !student.archived; });
  const options = students.map(function (student) {
    return '<option value="' + student.id + '">' + student.name + '</option>';
  }).join('');

  const rows = open.map(function (row) {
    const student = findStudent(data, row.studentId);
    const at = new Date(row.at);
    const when = at.getDate() + '/' + (at.getMonth() + 1);

    return '<div class="row">' +
      '<div class="row-main"><b>' + (student ? student.name : 'شكوى عامة') + '</b>' +
      '<small>' + row.text + ' · ' + when + '</small></div>' +
      '<div class="row-side"><button class="small-btn" type="button" data-answer="' + row.id + '">تم الرد</button></div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">الشكاوى والمتابعة <small>' +
    (mood === null ? 'مفيش مكالمات متابعة' : 'رضا أولياء الأمور ' + mood + '%') + '</small></div>' +
    '<div class="panel quiz-form">' +
    '<div class="inline-fields">' +
    '<select class="select-box" id="complaint-student"><option value="">شكوى عامة</option>' + options + '</select>' +
    '<input class="text-input" id="complaint-text" type="text" placeholder="نص الشكوى" />' +
    '</div>' +
    '<div class="row-actions"><button class="small-btn is-active" id="complaint-add" type="button">تسجيل شكوى</button></div>' +
    '<div class="inline-fields">' +
    '<select class="select-box" id="call-student">' + options + '</select>' +
    '<select class="select-box" id="call-mood">' +
    '<option value="happy">راضي</option>' +
    '<option value="ok">عادي</option>' +
    '<option value="unhappy">غير راضي</option>' +
    '</select>' +
    '<button class="small-btn" id="call-add" type="button">تسجيل مكالمة</button>' +
    '</div>' +
    '</div>' +
    (rows ? '<div class="panel">' + rows + '</div>' : emptyPanel('مفيش شكاوى مفتوحة.', 'أي شكوى تتسجل هنا وتتقفل لما تترد.'));
}

function bindComplaints() {
  byId('complaint-add').addEventListener('click', function () {
    const text = byId('complaint-text').value.trim();

    if (text.length < 4) {
      showToast('اكتب نص الشكوى');
      return;
    }

    guardButton(byId('complaint-add'), function () {
      addComplaint(data, { studentId: byId('complaint-student').value, text: text });
      renderToday();
      showToast('اتسجلت الشكوى');
    });
  });

  byId('call-add').addEventListener('click', function () {
    guardButton(byId('call-add'), function () {
      addCall(data, { studentId: byId('call-student').value, mood: byId('call-mood').value });
      renderToday();
      showToast('اتسجلت المكالمة');
    });
  });

  byId('view-today').querySelectorAll('[data-answer]').forEach(function (button) {
    button.addEventListener('click', function () {
      const reply = window.prompt('اكتب رد الإدارة على الشكوى (اختياري):', '');

      if (reply === null) {
        return;
      }

      guardButton(button, function () {
        answerComplaint(data, button.dataset.answer, reply);
        renderToday();
        showToast('اتقفلت الشكوى');
      });
    });
  });
}

/* Enquiries pipeline: who called, who came for a trial, who subscribed. */
function leadsSection() {
  const counts = LEAD_STAGES.map(function (stage) {
    return '<div class="stat-card"><span>' + stage.label + '</span><strong>' + leadsOfStage(data, stage.key).length + '</strong></div>';
  }).join('');

  const open = leadsOfStage(data, 'lead').concat(leadsOfStage(data, 'trial')).slice(0, 8);

  const rows = open.map(function (lead) {
    const options = LEAD_STAGES.map(function (stage) {
      return '<option value="' + stage.key + '"' + (stage.key === lead.stage ? ' selected' : '') + '>' + stage.label + '</option>';
    }).join('');

    return '<div class="row">' +
      '<div class="avatar">' + lead.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + lead.name + '</b><small>' + lead.phone +
      (lead.source ? ' · ' + lead.source : '') + (lead.note ? ' · ' + lead.note : '') + '</small></div>' +
      '<div class="row-side">' +
      '<select class="select-box lead-stage" data-lead="' + lead.id + '" aria-label="مرحلة الاستفسار">' + options + '</select>' +
      '<a class="wa-btn" href="' + whatsappLink(lead.phone, 'أهلاً ' + lead.name + '، معاك ' + data.centre.name + '. تحب نحجزلك حصة تجربة؟') + '" target="_blank" rel="noopener">واتساب</a>' +
      '</div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">متابعة الاستفسارات <small>' + (data.leads || []).length + ' استفسار مسجل</small></div>' +
    sourcesLine() +
    '<div class="stat-grid">' + counts + '</div>' +
    '<form class="expense-form" id="lead-form">' +
    '<input id="lead-name" type="text" placeholder="اسم المتصل" aria-label="اسم المتصل" />' +
    '<input id="lead-phone" type="tel" inputmode="tel" placeholder="الموبايل" aria-label="الموبايل" />' +
    '<input id="lead-source" type="text" placeholder="عرفنا منين (اختياري)" aria-label="المصدر" />' +
    '<button class="small-btn is-active" type="submit">إضافة استفسار</button>' +
    '</form>' +
    (rows ? '<div class="panel">' + rows + '</div>' : emptyPanel('مفيش استفسارات مفتوحة. أي حد بيسأل سجله هنا عشان تتابعه.'));
}

/* Where the students came from, from the booking form and the leads. */
function sourcesLine() {
  const counts = {};

  data.students.forEach(function (student) {
    if (student.source) {
      counts[student.source] = (counts[student.source] || 0) + 1;
    }
  });

  (data.leads || []).forEach(function (lead) {
    if (lead.source) {
      counts[lead.source] = (counts[lead.source] || 0) + 1;
    }
  });

  const parts = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })
    .map(function (key) { return key + ' ' + counts[key]; });

  return parts.length
    ? '<div class="panel log-row"><span>مصادر الطلبة</span><small>' + parts.join(' · ') + '</small></div>'
    : '';
}

function bindLeads() {
  byId('lead-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const name = byId('lead-name').value.trim();
    const phone = byId('lead-phone').value.trim();

    if (name.length < 3 || phone.replace(/[^0-9]/g, '').length < 8) {
      showToast('اكتب الاسم ورقم موبايل صحيح');
      return;
    }

    guardButton(byId('lead-form').querySelector('button'), function () {
      addLead(data, { name: name, phone: phone, source: byId('lead-source').value });
      renderToday();
      showToast('اتسجل الاستفسار');
    });
  });

  byId('view-today').querySelectorAll('[data-lead]').forEach(function (select) {
    select.addEventListener('change', function () {
      setLeadStage(data, select.dataset.lead, select.value);
      renderToday();
      showToast('المرحلة بقت: ' + leadStageLabel(select.value));
    });
  });
}

/* A quiet reminder when the last backup is old. */
function lateBanner() {
  const late = latePayers(data, 3);

  if (!late.length) {
    return '';
  }

  return '<div class="panel notice-box">' +
    '<div class="row-main"><b>' + late.length + ' طالب عليهم ٣ حصص غير مدفوعة أو أكتر</b>' +
    '<small>' + late.slice(0, 3).map(function (student) { return student.name; }).join(' · ') +
    ' — افتح «الحسابات» للمتابعة.</small></div>' +
    '</div>';
}

function backupBanner() {
  const age = backupAgeDays();

  if (age !== null && age < 7) {
    return '';
  }

  return '<div class="panel notice-box">' +
    '<div class="row-main"><b>' + (age === null ? 'مفيش نسخة احتياطية لسه' : 'آخر نسخة احتياطية من ' + age + ' يوم') + '</b>' +
    '<small>نزّل نسخة من إعدادات السنتر تحت عشان بياناتك تبقى في أمان.</small></div>' +
    '</div>';
}

/* Students who stopped showing up, with a ready win-back message. */
function stalledSection() {
  const rows = stalledStudents(data, 3).slice(0, 8);

  if (!rows.length) {
    return '';
  }

  const list = rows.map(function (row) {
    const student = row.student;
    const text = 'أهلاً ' + student.name + '، وحشتنا في ' + data.centre.name +
      '. لو حابب تكمل، رد على الرسالة ونحجزلك مكان في أقرب حصة.';
    const wa = whatsappLink(student.phone, text);

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + student.grade + ' · ' +
      (row.last ? 'آخر حضور ' + row.last : 'ما حضرش خالص') + '</small></div>' +
      '<div class="row-side">' +
      '<a class="wa-btn" href="' + wa + '" target="_blank" rel="noopener" data-winback="' + student.id + '">تواصل</a>' +
      '</div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">طلبة متوقفين <small>' + rows.length + ' محتاجين متابعة</small></div>' +
    '<div class="panel">' + list + '</div>';
}

function bindStalled() {
  byId('view-today').querySelectorAll('[data-winback]').forEach(function (link) {
    link.addEventListener('click', function () {
      const student = findStudent(data, link.dataset.winback);

      if (student) {
        logAction(data, 'winback', 'تواصل مع ' + student.name + ' بعد توقف');
        showToast('اتسجل التواصل مع ' + student.name);
      }
    });
  });
}

/* Teacher requests waiting for an answer. */
function requestsSection() {
  const open = openRequests(data);

  if (!open.length) {
    return '';
  }

  const rows = open.map(function (row) {
    const session = findSession(data, row.sessionId);
    const at = new Date(row.at);
    const when = at.getDate() + '/' + (at.getMonth() + 1);

    return '<div class="row">' +
      '<div class="row-main"><b>' + row.teacher + '</b>' +
      '<small>' + (session ? sessionLabel(session) + ' · ' : '') + row.text + ' · ' + when + '</small></div>' +
      '<div class="row-side">' +
      '<button class="small-btn is-active" type="button" data-request-ok="' + row.id + '">تم</button>' +
      '<button class="small-btn" type="button" data-request-no="' + row.id + '">رفض</button>' +
      '</div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">طلبات المدرسين <small>' + open.length + ' مفتوح</small></div>' +
    '<div class="panel">' + rows + '</div>';
}

function bindRequests() {
  byId('view-today').querySelectorAll('[data-request-ok]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        resolveRequest(data, button.dataset.requestOk, 'done');
        renderToday();
        showToast('اتقفل الطلب');
      });
    });
  });

  byId('view-today').querySelectorAll('[data-request-no]').forEach(function (button) {
    button.addEventListener('click', function () {
      guardButton(button, function () {
        resolveRequest(data, button.dataset.requestNo, 'rejected');
        renderToday();
        showToast('اترفض الطلب');
      });
    });
  });
}

/* End-of-day close: expected cash, counted cash, and the difference. */
function dayCloseSection() {
  const dateKey = todayKey();
  const closed = dayCloseOf(data, dateKey);
  const expected = collectedOn(data, dateKey);
  const past = (data.dayCloses || [])
    .slice()
    .sort(function (a, b) { return a.date < b.date ? 1 : -1; })
    .slice(0, 5);

  const pastRows = past.map(function (row) {
    const tone = row.diff === 0 ? 'badge-ok' : row.diff > 0 ? 'badge-accent' : 'badge-due';
    return '<div class="row">' +
      '<div class="row-main"><b>' + row.date + '</b><small>متوقع ' + money(row.expected) + ' · عُدّ ' + money(row.counted) + '</small></div>' +
      '<div class="row-side"><span class="badge ' + tone + '">' + (row.diff === 0 ? 'مطابق' : (row.diff > 0 ? '+' : '−') + money(row.diff)) + '</span></div>' +
      '</div>';
  }).join('');

  return '<div class="block-title">قفل اليوم ومطابقة الكاش <small>' + dateKey + '</small></div>' +
    '<div class="panel quiz-form">' +
    (closed
      ? '<div class="form-title">اليوم مقفول · فرق الصندوق ' + (closed.diff === 0 ? 'صفر' : money(closed.diff)) + '</div>' +
        '<div class="form-hint">المتوقع ' + money(closed.expected) + ' والعُدّ ' + money(closed.counted) +
        (closed.note ? ' · ' + closed.note : '') + '</div>' +
        '<div class="row-actions"><button class="small-btn" id="reopen-day" type="button">إلغاء القفل</button></div>'
      : '<div class="form-title">المحصل النهاردة ' + money(expected) + '</div>' +
        '<div class="inline-fields">' +
        '<input class="text-input" id="counted-cash" type="number" min="0" inputmode="numeric" placeholder="الكاش اللي في الدرج" />' +
        '<input class="text-input" id="close-note" type="text" placeholder="ملاحظة (اختياري)" />' +
        '</div>' +
        '<div class="row-actions"><button class="small-btn is-active" id="close-day" type="button">قفل اليوم</button></div>' +
        '<div class="form-hint">اكتب المبلغ اللي عدّيته فعلاً. الفرق بينه وبين المحصل هو فرق الصندوق.</div>') +
    '</div>' +
    (past.length ? '<div class="panel log-list">' + pastRows + '</div>' : '');
}

function bindDayClose() {
  const closeButton = byId('close-day');

  if (closeButton) {
    closeButton.addEventListener('click', function () {
      const counted = Number(byId('counted-cash').value);

      if (byId('counted-cash').value === '' || counted < 0) {
        showToast('اكتب المبلغ اللي عدّيته');
        return;
      }

      guardButton(closeButton, function () {
        const row = closeDay(data, { counted: counted, note: byId('close-note').value });
        renderMoney();
        showToast(row.diff === 0 ? 'اتقفل اليوم ومطابق' : 'اتقفل اليوم · فرق ' + money(row.diff));
      });
    });
  }

  const reopen = byId('reopen-day');

  if (reopen) {
    reopen.addEventListener('click', function () {
      guardButton(reopen, function () {
        if (!window.confirm('هيتم فتح اليوم تاني للتعديل. تأكيد؟')) {
          return;
        }

        reopenDay(data, todayKey());
        renderMoney();
        showToast('اتفتح اليوم تاني');
      });
    });
  }
}

function renderView(view) {
  if (view === 'today') {
    renderToday();
  } else if (view === 'students') {
    renderStudents();
  } else if (view === 'sessions') {
    renderSessions();
  } else if (view === 'attendance') {
    renderAttendance();
  } else if (view === 'student') {
    renderStudent();
  } else {
    renderMoney();
  }
}

/* ---------- شارة الحجوزات الجديدة على تبويب «اليوم» ----------
   بتعد الحجوزات اللي اتسجلت بعد آخر مرة فتح فيها تبويب اليوم،
   وبتتصفر أول ما يفتح التبويب. الحجز من غير وقت (at) مابيتعدش كجديد. */

const TODAY_SEEN_KEY = 'nokhba_today_seen';

function todaySeenAt() {
  const seen = localStorage.getItem(TODAY_SEEN_KEY);

  if (!seen) {
    const now = new Date().toISOString();
    localStorage.setItem(TODAY_SEEN_KEY, now);
    return now;
  }

  return seen;
}

function markTodaySeen() {
  localStorage.setItem(TODAY_SEEN_KEY, new Date().toISOString());
}

function newBookingsSinceSeen() {
  const seen = todaySeenAt();

  return data.bookings.filter(function (booking) {
    return booking.at && booking.at > seen;
  });
}

function refreshTodayBadge() {
  const todayTab = document.querySelector('.tab[data-view="today"]');

  if (!todayTab) {
    return;
  }

  const count = newBookingsSinceSeen().length;
  let badge = todayTab.querySelector('.tab-badge');

  if (count > 0) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'tab-badge';
      todayTab.appendChild(badge);
    }

    badge.textContent = count;
    badge.setAttribute('aria-label', count + ' حجز جديد من آخر مرة');
  } else if (badge) {
    badge.remove();
  }
}

function switchView(view) {
  if (view !== 'attendance') {
    stopScan();
  }

  activeView = view;

  document.querySelectorAll('.view').forEach(function (section) {
    section.hidden = section.id !== 'view-' + view;
  });

  document.querySelectorAll('.tab').forEach(function (tab) {
    const active = tab.dataset.view === view;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  renderView(view);

  if (view === 'today') {
    markTodaySeen();
  }

  refreshTodayBadge();
}

function resetData() {
  const answer = window.prompt('ده هيمسح كل التعديلات ويرجع البيانات التجريبية. اكتب كلمة «مسح» للتأكيد:');

  if (String(answer || '').trim() !== 'مسح') {
    showToast('اتلغى المسح');
    return;
  }

  data = resetStore();
  logAction(data, 'reset', 'استعادة البيانات التجريبية');
  searchTerm = '';
  attendanceSessionId = data.sessions[0].id;
  switchView('today');
  showToast('تمت استعادة البيانات التجريبية');
}

function renderTodayLabel() {
  const now = new Date();
  const day = WEEK_DAYS[now.getDay()];
  const month = now.toLocaleDateString('ar-EG', { month: 'long' });
  byId('today-label').textContent = day + '، ' + now.getDate() + ' ' + month;
}


/* ---------- button guard, version, unified search, shortcuts ---------- */

const APP_VERSION = '2.4';

/* Stops a double click from running the same action twice. */
function guardButton(button, work) {
  if (!button || button.dataset.busy === '1') {
    return;
  }

  button.dataset.busy = '1';
  button.disabled = true;
  button.classList.add('is-busy');

  try {
    work();
  } finally {
    setTimeout(function () {
      button.disabled = false;
      button.classList.remove('is-busy');
      delete button.dataset.busy;
    }, 500);
  }
}

const QUICK_COMMANDS = [
  { label: 'اليوم', kind: 'قسم', run: function () { switchView('today'); } },
  { label: 'الطلاب', kind: 'قسم', run: function () { switchView('students'); } },
  { label: 'الحصص', kind: 'قسم', run: function () { switchView('sessions'); } },
  { label: 'الحضور', kind: 'قسم', run: function () { switchView('attendance'); } },
  { label: 'الحسابات', kind: 'قسم', run: function () { switchView('money'); } },
  { label: 'تصدير ملف الطلاب CSV', kind: 'أمر', run: exportStudents },
  { label: 'تصدير ملف الحجوزات CSV', kind: 'أمر', run: exportBookings },
  { label: 'تصدير ملف الحسابات CSV', kind: 'أمر', run: exportMoney },
  { label: 'طباعة كشف الحضور', kind: 'أمر', run: function () { window.print(); } },
  { label: 'استعادة البيانات التجريبية', kind: 'أمر', run: resetData }
];

let paletteItems = [];
let paletteIndex = 0;

/* One search box for students, sessions and commands. */
function searchEverything(query) {
  const term = searchKey(query);
  const digits = query.replace(/[^0-9]/g, '');
  const out = [];

  if (!term && !digits) {
    return QUICK_COMMANDS.slice();
  }

  data.students.forEach(function (student) {
    const byName = term && searchKey(student.name).indexOf(term) !== -1;
    const byPhone = digits && student.phone.indexOf(digits) !== -1;
    const byCode = term && searchKey(codeOf(student)).indexOf(term) !== -1;

    if (byName || byPhone || byCode) {
      out.push({
        kind: 'طالب',
        label: student.name,
        sub: student.grade + ' · ' + student.phone + ' · ' + codeOf(student),
        run: function () { openStudent(student.id); }
      });
    }
  });

  data.sessions.forEach(function (session) {
    const hay = searchKey(session.subject + ' ' + session.grade + ' ' + session.teacher);
    if (term && hay.indexOf(term) !== -1) {
      out.push({
        kind: 'حصة',
        label: sessionLabel(session),
        sub: sessionTime(session) + ' · فاضي ' + seatsLeft(data, session.id) + ' مقعد',
        run: function () { attendanceSessionId = session.id; switchView('attendance'); }
      });
    }
  });

  QUICK_COMMANDS.forEach(function (command) {
    if (term && searchKey(command.label).indexOf(term) !== -1) {
      out.push(command);
    }
  });

  return out.slice(0, 12);
}

function closeSearch() {
  const box = byId('search-results');
  const input = byId('global-search');
  box.hidden = true;
  box.innerHTML = '';
  input.setAttribute('aria-expanded', 'false');
  paletteItems = [];
  paletteIndex = 0;
}

function paintSearchResults() {
  const box = byId('search-results');

  if (!paletteItems.length) {
    box.innerHTML = '<div class="search-empty">مفيش نتايج. جرّب اسم طالب أو رقم موبايل أو كود.</div>';
    box.hidden = false;
    return;
  }

  box.innerHTML = paletteItems.map(function (item, index) {
    return '<button class="search-item' + (index === paletteIndex ? ' is-active' : '') + '" type="button" role="option" data-index="' + index + '">' +
      '<span class="search-kind">' + item.kind + '</span>' +
      '<span><b>' + item.label + '</b>' + (item.sub ? '<br><small>' + item.sub + '</small>' : '') + '</span>' +
      '</button>';
  }).join('');

  box.hidden = false;

  box.querySelectorAll('[data-index]').forEach(function (button) {
    button.addEventListener('mousedown', function (event) {
      event.preventDefault();
      runSearchItem(Number(button.dataset.index));
    });
  });
}

function runSearchItem(index) {
  const item = paletteItems[index];

  if (!item) {
    return;
  }

  closeSearch();
  byId('global-search').value = '';
  item.run();
}

function moveSearch(delta) {
  if (!paletteItems.length) {
    return;
  }

  paletteIndex = (paletteIndex + delta + paletteItems.length) % paletteItems.length;
  paintSearchResults();
}

function bindSearch() {
  const input = byId('global-search');

  input.addEventListener('input', function () {
    paletteItems = searchEverything(input.value.trim());
    paletteIndex = 0;
    input.setAttribute('aria-expanded', 'true');
    paintSearchResults();
  });

  input.addEventListener('focus', function () {
    paletteItems = searchEverything(input.value.trim());
    paletteIndex = 0;
    input.setAttribute('aria-expanded', 'true');
    paintSearchResults();
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveSearch(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveSearch(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runSearchItem(paletteIndex);
    } else if (event.key === 'Escape') {
      closeSearch();
      input.blur();
    }
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.admin-search')) {
      closeSearch();
    }
  });
}

/* Alt+1..5 jump between sections, arrows move inside the tab bar. */
function bindShortcuts() {
  const views = ['today', 'students', 'sessions', 'attendance', 'money'];

  document.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      byId('global-search').focus();
      return;
    }

    if (event.altKey && /^[1-5]$/.test(event.key)) {
      event.preventDefault();
      switchView(views[Number(event.key) - 1]);
      return;
    }

    if (event.key === 'Escape') {
      closeSearch();
    }
  });

  byId('tabbar').addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return;
    }

    const tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
    const at = tabs.indexOf(document.activeElement);

    if (at === -1) {
      return;
    }

    event.preventDefault();
    const step = event.key === 'ArrowRight' ? -1 : 1;
    const next = tabs[(at + step + tabs.length) % tabs.length];
    next.focus();
    switchView(next.dataset.view);
  });
}

/* A short first-run tour so the dashboard explains itself. */
const TOUR_KEY = 'nokhba_tour_done';

const TOUR_STEPS = [
  { title: 'ابحث من فوق', text: 'خانة البحث فوق بتلاقي أي طالب أو حصة، وCtrl+K بتفتحها من أي مكان.' },
  { title: 'التبويبات تحت', text: 'اليوم، الطلاب، الحصص، الحضور، الحسابات. Alt+1 لحد Alt+5 بينقلك بينهم.' },
  { title: 'نسخة احتياطية', text: 'من إعدادات السنتر نزّل نسخة JSON كل أسبوع، عشان بياناتك تبقى في أمان.' }
];

function tourSeen() {
  try {
    return localStorage.getItem(TOUR_KEY) === '1';
  } catch (error) {
    return true;
  }
}

function markTourSeen() {
  try {
    localStorage.setItem(TOUR_KEY, '1');
  } catch (error) {
    /* nothing to do */
  }
}

function showTour() {
  if (tourSeen() || byId('tour')) {
    return;
  }

  const box = document.createElement('div');
  box.className = 'tour-box';
  box.id = 'tour';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'جولة تعريفية');
  document.body.appendChild(box);

  let step = 0;

  const paint = function () {
    const item = TOUR_STEPS[step];

    box.innerHTML =
      '<div class="tour-step">' + (step + 1) + ' من ' + TOUR_STEPS.length + '</div>' +
      '<b>' + item.title + '</b>' +
      '<p>' + item.text + '</p>' +
      '<div class="row-actions">' +
      (step > 0 ? '<button class="small-btn" id="tour-back" type="button">السابق</button>' : '') +
      '<button class="small-btn is-active" id="tour-next" type="button">' + (step === TOUR_STEPS.length - 1 ? 'تمام' : 'التالي') + '</button>' +
      '<button class="small-btn" id="tour-skip" type="button">تخطي</button>' +
      '</div>';

    byId('tour-next').addEventListener('click', function () {
      if (step === TOUR_STEPS.length - 1) {
        close();
        return;
      }

      step = step + 1;
      paint();
    });

    const back = byId('tour-back');

    if (back) {
      back.addEventListener('click', function () {
        step = step - 1;
        paint();
      });
    }

    byId('tour-skip').addEventListener('click', close);
  };

  const close = function () {
    markTourSeen();
    box.remove();
  };

  paint();
}

function paintVersion() {
  const version = byId('app-version');
  const build = byId('app-build');

  if (version) {
    version.textContent = 'النخبة — لوحة الإدارة ' + APP_VERSION;
  }

  if (build) {
    build.textContent = APP_VERSION;
  }
}

function start() {
  const missed = autoMarkAbsences(data);

  renderTodayLabel();
  switchView('today');

  if (missed > 0) {
    showToast('اتسجل غياب ' + missed + ' حصة عدت من غير تسجيل حضور');
  }

  const linked = new URLSearchParams(window.location.search).get('student');

  if (linked && findStudent(data, linked)) {
    openStudent(linked);
  }

  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      switchView(tab.dataset.view);
    });
  });

  window.addEventListener('storage', function (event) {
    if (event.key && event.key.indexOf('nokhba_centre') === -1) {
      return;
    }

    data = loadStore();
    refreshTodayBadge();
  });

  byId('reset-data').addEventListener('click', function () {
    guardButton(byId('reset-data'), resetData);
  });

  if (typeof takeDailySnapshot === 'function') {
    takeDailySnapshot(data, false);
  }

  paintVersion();
  bindSearch();
  bindShortcuts();
  showTour();
}

start();
