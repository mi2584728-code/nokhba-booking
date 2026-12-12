/* Admin dashboard: today, students, sessions, attendance and money. */

let data = loadStore();
let activeView = 'today';
let searchTerm = '';
let attendanceSessionId = data.sessions[0].id;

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

function emptyPanel(message) {
  return '<div class="panel"><div class="row"><div class="row-main"><small>' + message + '</small></div></div></div>';
}

/* ---------- today ---------- */

function renderToday() {
  const todays = bookingsToday(data);
  const collectedToday = todays.reduce(function (sum, booking) { return sum + booking.paid; }, 0);
  const summary = moneySummary(data);
  const weekday = new Date().getDay();
  const todaySessions = data.sessions.filter(function (session) { return session.day === weekday; });

  const stats = [
    { label: 'حجوزات النهاردة', value: todays.length, tone: 'is-brand' },
    { label: 'محصل النهاردة', value: money(collectedToday) },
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

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + session.subject + ' · ' + booking.ref + '</small></div>' +
      '<div class="row-side">' + badge +
      '<a class="wa-btn" href="' + reminder + '" target="_blank" rel="noopener">تذكير</a>' +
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

  byId('view-today').innerHTML =
    '<h2 class="view-title">ملخص اليوم</h2>' +
    '<div class="stat-grid">' + statHtml + '</div>' +
    '<div class="block-title">حجوزات النهاردة <small>' + todays.length + ' حجز</small>' +
    '<button class="small-btn" id="export-bookings" type="button">تصدير CSV</button></div>' +
    (todays.length ? '<div class="panel">' + bookingRows + '</div>' : emptyPanel('مفيش حجوزات جديدة النهاردة لحد الآن.')) +
    (todaySessions.length
      ? '<div class="block-title">حصص النهاردة <small>' + formatDay(weekday) + '</small></div><div class="panel">' + sessionRows + '</div>'
      : '');

  byId('export-bookings').addEventListener('click', exportBookings);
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

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + student.phone + ' · ' + student.grade + ' · ' + count + ' حصة' + packageLine + '</small></div>' +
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
  const term = searchTerm.trim();

  if (!term) {
    return data.students;
  }

  return data.students.filter(function (student) {
    return student.name.includes(term) || student.phone.includes(term);
  });
}

function renderStudents() {
  const students = filterStudents();

  byId('view-students').innerHTML =
    '<h2 class="view-title">الطلاب</h2>' +
    '<div class="search-box">' +
    '<input id="student-search" type="search" placeholder="ابحث بالاسم أو رقم الموبايل" value="' + searchTerm + '" />' +
    '</div>' +
    '<div class="block-title">' + (searchTerm ? 'نتيجة البحث' : 'كل الطلاب') + ' <small>' + students.length + ' طالب</small>' +
    '<button class="small-btn" id="export-students" type="button">تصدير CSV</button></div>' +
    (students.length ? '<div class="panel">' + studentRows(students) + '</div>' : emptyPanel('مفيش طالب بالاسم أو الرقم ده.'));

  byId('export-students').addEventListener('click', exportStudents);

  byId('student-search').addEventListener('input', function (event) {
    searchTerm = event.target.value;
    renderStudents();
    byId('student-search').focus();
    byId('student-search').setSelectionRange(searchTerm.length, searchTerm.length);
  });
}

/* ---------- sessions ---------- */

function renderSessions() {
  const rows = data.sessions.map(function (session) {
    const left = seatsLeft(data, session.id);
    return '<div class="row">' +
      '<div class="row-main">' +
      '<b>' + sessionLabel(session) + '</b>' +
      '<small>' + session.teacher + ' · ' + sessionTime(session) + ' · ' + money(session.price) + '</small>' +
      capacityBar(session) +
      '</div>' +
      '<div class="row-side">' +
      '<div style="margin-bottom: 6px"><span class="badge ' + (left === 0 ? 'badge-due' : 'badge-accent') + '">' + (left === 0 ? 'مكتمل' : left + ' متاح') + '</span></div>' +
      '<button class="small-btn" type="button" data-attend="' + session.id + '">الحضور</button>' +
      '</div>' +
      '</div>';
  }).join('');

  byId('view-sessions').innerHTML =
    '<h2 class="view-title">الحصص والسعة</h2>' +
    '<div class="block-title">الأسبوع الحالي <small>' + data.sessions.length + ' حصة</small></div>' +
    '<div class="panel">' + rows + '</div>';

  byId('view-sessions').querySelectorAll('[data-attend]').forEach(function (button) {
    button.addEventListener('click', function () {
      attendanceSessionId = button.dataset.attend;
      switchView('attendance');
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

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + student.phone + ' · ' + state + '</small></div>' +
      '<div class="attend-actions">' +
      '<button class="small-btn ' + (booking.attended === true ? 'is-active' : '') + '" type="button" data-present="' + booking.id + '">حاضر</button>' +
      '<button class="small-btn ' + (booking.attended === false ? 'is-absent' : '') + '" type="button" data-absent="' + booking.id + '">غايب</button>' +
      '</div>' +
      '</div>';
  }).join('');

  const cameraSupported = 'BarcodeDetector' in window && !!navigator.mediaDevices;

  byId('view-attendance').innerHTML =
    '<h2 class="view-title">تسجيل الحضور</h2>' +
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

  const cards =
    '<div class="money-grid">' +
    '<div class="money-card is-wide"><span>المتأخر على الطلاب</span><strong>' + money(summary.due) + '</strong></div>' +
    '<div class="money-card"><span>إجمالي المحصل</span><strong>' + money(summary.paid) + '</strong></div>' +
    '<div class="money-card"><span>إجمالي المستحق</span><strong>' + money(summary.charged) + '</strong></div>' +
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

  byId('view-money').innerHTML =
    '<h2 class="view-title">الحسابات</h2>' +
    cards +
    '<div class="block-title">مستحقات الطلاب <small>' + debtors.length + ' طالب</small>' +
    '<button class="small-btn" id="export-money" type="button">تصدير CSV</button></div>' +
    (debtors.length ? '<div class="panel">' + rows + '</div>' : emptyPanel('كل الطلاب مسددين.'));

  byId('export-money').addEventListener('click', exportMoney);

  byId('view-money').querySelectorAll('[data-collect]').forEach(function (button) {
    button.addEventListener('click', function () {
      const amount = collectDue(data, button.dataset.collect);
      renderMoney();
      showToast('تم تحصيل ' + money(amount));
    });
  });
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

function renderView(view) {
  if (view === 'today') {
    renderToday();
  } else if (view === 'students') {
    renderStudents();
  } else if (view === 'sessions') {
    renderSessions();
  } else if (view === 'attendance') {
    renderAttendance();
  } else {
    renderMoney();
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
    tab.classList.toggle('is-active', tab.dataset.view === view);
  });

  renderView(view);
}

function resetData() {
  const sure = window.confirm('هيتم مسح أي تعديلات واستعادة البيانات التجريبية. تكمل؟');

  if (!sure) {
    return;
  }

  data = resetStore();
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

function start() {
  renderTodayLabel();
  switchView('today');

  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      switchView(tab.dataset.view);
    });
  });

  byId('reset-data').addEventListener('click', resetData);
}

start();
