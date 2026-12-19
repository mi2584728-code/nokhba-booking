/* استوديو المركز: عشر أدوات على نفس بيانات المركز المحفوظة على الجهاز. */

var data = loadStore();

var PAGES = [
  { name: 'الرئيسية', url: 'index.html' },
  { name: 'لوحة الإدارة', url: 'admin.html' },
  { name: 'لوحة المدرّس', url: 'teacher.html' },
  { name: 'بوابة ولي الأمر', url: 'parent.html' },
  { name: 'الحصص القادمة', url: 'upcoming.html' },
  { name: 'الحضور والغياب', url: 'absences.html' },
  { name: 'المتأخرات', url: 'arrears.html' },
  { name: 'الطلبة المعرضون للخطر', url: 'at-risk.html' },
  { name: 'التقارير', url: 'report.html' },
  { name: 'الشهادات والإيصالات', url: 'receipt.html' },
  { name: 'الأسعار والباقات', url: 'pricing.html' },
  { name: 'الخصومات وأكواد الخصم', url: 'referral.html' },
  { name: 'الأرصدة والمدفوعات', url: 'balances.html' },
  { name: 'الجدول الأسبوعي', url: 'timetable.html' },
  { name: 'لوحة القاعات', url: 'room-board.html' },
  { name: 'المقارنة', url: 'compare.html' },
  { name: 'الدليل', url: 'guide.html' },
  { name: 'الإعدادات', url: 'settings.html' }
];

var TABS = [
  { id: 'wait', label: 'الانتظار' },
  { id: 'ics', label: 'التقويم' },
  { id: 'cert', label: 'شهادة' },
  { id: 'books', label: 'المذكرات' },
  { id: 'hw', label: 'الواجبات' },
  { id: 'points', label: 'النقاط' },
  { id: 'sib', label: 'الأشقاء' },
  { id: 'wa', label: 'واتساب' },
  { id: 'search', label: 'بحث سريع' },
  { id: 'statement', label: 'كشف حساب' }
];

var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function byId(id) { return document.getElementById(id); }

function esc(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function money(value) { return Number(value || 0).toLocaleString('en-US') + ' ج.م'; }

function save() { saveStore(data); }

/* ---------- helpers ---------- */

function activeSessions() {
  return (data.sessions || []).filter(function (s) { return !s.archived; });
}

function sessionLabel(session) {
  return session.subject + ' — ' + session.grade + ' — ' + DAY_NAMES[session.day] + ' ' + session.time;
}

function studentName(id) {
  var student = findStudent(data, id);
  return student ? student.name : 'طالب محذوف';
}

function parseSessionTime(value) {
  var text = String(value || '').replace(/\s+/g, ' ');
  var match = text.match(/(\d{1,2}):(\d{2})\s*([مص]?)/);
  if (!match) return { hours: 16, minutes: 0 };
  var hours = Number(match[1]);
  var minutes = Number(match[2]);
  if (match[3] === 'م' && hours < 12) hours += 12;
  if (match[3] === 'ص' && hours === 12) hours = 0;
  return { hours: hours, minutes: minutes };
}

function pad2(value) { return String(value).padStart(2, '0'); }

function dateKeyOf(date) {
  return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
}

function nextDatesForWeekday(weekday, count) {
  var dates = [];
  var cursor = new Date();
  while (cursor.getDay() !== Number(weekday)) {
    cursor.setDate(cursor.getDate() + 1);
  }
  for (var i = 0; i < count; i += 1) {
    dates.push(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + i * 7));
  }
  return dates;
}

function download(filename, text, mime) {
  var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function fillSelect(select, rows, value, label) {
  if (!select) return;
  select.innerHTML = rows.map(function (row) {
    return '<option value="' + esc(value(row)) + '">' + esc(label(row)) + '</option>';
  }).join('');
}

/* ---------- 1. قائمة الانتظار ---------- */

function renderWaitlist() {
  var full = activeSessions().filter(function (session) { return seatsLeft(data, session.id) === 0; });
  var body = byId('wait-body');

  if (!full.length) {
    body.innerHTML = '<div class="st-empty">مفيش حصة مكتملة دلوقتي. أول ما حصة توصل لآخر مقعد هتظهر هنا مع طابور الانتظار بتاعها.</div>';
    return;
  }

  body.innerHTML = full.map(function (session) {
    var rows = waitlistOf(data, session.id);
    var rowsHtml = rows.length
      ? rows.map(function (row, index) {
        return '<div class="st-item"><div><b>' + (index + 1) + '. ' + esc(row.name) + '</b>' +
          '<small>' + esc(row.phone) + ' — ' + new Date(row.at).toLocaleDateString('ar-EG') + '</small></div>' +
          '<button class="st-btn small ghost" type="button" data-promote="' + esc(row.id) + '" data-session="' + esc(session.id) + '">رقّيه لمقعد</button></div>';
      }).join('')
      : '<div class="st-empty">مفيش حد في الانتظار لسه.</div>';

    return '<div class="st-card" style="border-color:#d7e2e0">' +
      '<h2>' + esc(session.subject) + ' — ' + esc(session.grade) + '</h2>' +
      '<p class="hint">' + esc(DAY_NAMES[session.day] + ' ' + session.time) + ' · مكتملة (' + seatsTaken(data, session.id) + '/' + session.capacity + ') · في الانتظار: ' + rows.length + '</p>' +
      '<div class="st-row">' +
      '<label>الاسم <input type="text" id="wl-name-' + esc(session.id) + '" placeholder="اسم الطالب" /></label>' +
      '<label>الموبايل <input type="text" id="wl-phone-' + esc(session.id) + '" placeholder="01xxxxxxxxx" /></label>' +
      '<button class="st-btn small" type="button" data-join="' + esc(session.id) + '">أضف للانتظار</button>' +
      '</div><div class="st-list">' + rowsHtml + '</div></div>';
  }).join('');

  body.querySelectorAll('[data-join]').forEach(function (button) {
    button.addEventListener('click', function () {
      var sessionId = button.getAttribute('data-join');
      var result = joinWaitlist(data, sessionId, byId('wl-name-' + sessionId).value, byId('wl-phone-' + sessionId).value);
      if (result.error) { alert(result.error); return; }
      renderWaitlist();
    });
  });

  body.querySelectorAll('[data-promote]').forEach(function (button) {
    button.addEventListener('click', function () {
      var sessionId = button.getAttribute('data-session');
      var rowId = button.getAttribute('data-promote');
      var rows = waitlistOf(data, sessionId);
      if (!rows.length || rows[0].id !== rowId) { alert('الترقية بتبدأ بأول واحد في القائمة.'); return; }
      var promoted = promoteNextFromWaitlist(data, sessionId);
      if (!promoted) { alert('مقدرناش نرقّي — المقعد لسه مش فاضي.'); return; }
      renderWaitlist();
      renderWa();
      renderPoints();
    });
  });
}

/* ---------- 2. تصدير التقويم ---------- */

function icsStamp(date, hours, minutes) {
  return date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate()) + 'T' + pad2(hours) + pad2(minutes) + '00';
}

function buildIcs(sessions, weeks) {
  var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nokhba Centre//Studio//AR', 'CALSCALE:GREGORIAN'];

  sessions.forEach(function (session) {
    var time = parseSessionTime(session.time);
    nextDatesForWeekday(session.day, weeks).forEach(function (date) {
      var end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.hours + 2, time.minutes);
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + session.id + '-' + dateKeyOf(date) + '@nokhba');
      lines.push('DTSTAMP:' + icsStamp(new Date(), 9, 0));
      lines.push('DTSTART:' + icsStamp(date, time.hours, time.minutes));
      lines.push('DTEND:' + icsStamp(end, end.getHours(), end.getMinutes()));
      lines.push('SUMMARY:' + session.subject + ' — ' + session.grade);
      lines.push('LOCATION:مركز النخبة التعليمي');
      lines.push('DESCRIPTION:المدرّس: ' + session.teacher + ' · السعر: ' + session.price + ' ج.م');
      lines.push('END:VEVENT');
    });
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function renderIcs() {
  var select = byId('ics-session');
  var options = [{ id: 'all', subject: 'كل الحصص', grade: '', day: '', time: '', teacher: '', price: '' }].concat(activeSessions());
  select.innerHTML = options.map(function (session) {
    var label = session.id === 'all' ? 'كل الحصص (' + activeSessions().length + ')' : sessionLabel(session);
    return '<option value="' + esc(session.id) + '">' + esc(label) + '</option>';
  }).join('');

  var list = activeSessions().map(function (session) {
    var next = nextDatesForWeekday(session.day, 1)[0];
    return '<div class="st-item"><div><b>' + esc(session.subject) + ' — ' + esc(session.grade) + '</b>' +
      '<small>' + esc(DAY_NAMES[session.day] + ' ' + session.time) + ' · أقرب حصة: ' + next.toLocaleDateString('ar-EG') + '</small></div>' +
      '<span class="st-pill b">' + esc(session.teacher) + '</span></div>';
  }).join('');

  byId('ics-list').innerHTML = list;
}

function icsGo() {
  var id = byId('ics-session').value;
  var weeks = Number(byId('ics-weeks').value) || 8;
  var sessions = id === 'all' ? activeSessions() : activeSessions().filter(function (s) { return s.id === id; });
  var text = buildIcs(sessions, weeks);
  download('nokhba-sessions.ics', text, 'text/calendar;charset=utf-8');
}

/* ---------- 3. شهادة الحضور ---------- */

function monthKeyOf(date) { return date.getFullYear() + '-' + pad2(date.getMonth() + 1); }

function renderCert() {
  var select = byId('cert-student');
  fillSelect(select, data.students, function (s) { return s.id; }, function (s) { return s.name + ' — ' + s.grade; });
  if (!byId('cert-month').value) byId('cert-month').value = monthKeyOf(new Date());
}

function certGo() {
  var studentId = byId('cert-student').value;
  var month = byId('cert-month').value || monthKeyOf(new Date());
  var student = findStudent(data, studentId);
  var rows = bookingsOfStudent(data, studentId).filter(function (booking) {
    var key = String(booking.createdAt || '').slice(0, 7);
    return key === month && !booking.cancelled;
  });
  var marked = rows.filter(function (booking) { return booking.attended !== null && booking.attended !== undefined; });
  var attended = marked.filter(function (booking) { return booking.attended === true; });
  var percent = marked.length ? Math.round((attended.length / marked.length) * 100) : 0;
  var average = Math.round(quizAverage(data, studentId) || 0);
  var grade = percent >= 90 ? 'ممتاز' : percent >= 75 ? 'جيد جدًا' : percent >= 60 ? 'جيد' : 'محتاج متابعة';
  var monthName = new Date(month + '-01T12:00:00').toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });

  byId('cert-out').innerHTML =
    '<div class="cert">' +
    '<h2>' + esc((data.centre && data.centre.name) || 'مركز النخبة التعليمي') + '</h2>' +
    '<p>شهادة حضور وتقدّم</p>' +
    '<div class="big">' + esc(student ? student.name : '') + '</div>' +
    '<p>' + esc(student ? student.grade : '') + ' — شهر ' + esc(monthName) + '</p>' +
    '<p>عدد الحصص المسجّلة: <b>' + rows.length + '</b> · الحضور: <b>' + attended.length + '</b> · النسبة: <b>' + percent + '%</b></p>' +
    '<p>متوسط الكويزات: <b>' + average + '%</b> · التقدير: <b>' + grade + '</b></p>' +
    '<div class="sign"><span>توقيع المدرّس</span><span>ختم المركز</span></div>' +
    '</div>';
}

/* ---------- 4. المذكرات ---------- */

function ensureBooks() {
  data.booklets = data.booklets || [];
  data.bookletSales = data.bookletSales || [];
}

function renderBooks() {
  ensureBooks();
  var studentSelect = byId('bk-student');
  var itemSelect = byId('bk-item');

  fillSelect(studentSelect, data.students, function (s) { return s.id; }, function (s) { return s.name; });
  fillSelect(itemSelect, data.booklets, function (b) { return b.id; }, function (b) { return b.name + ' — ' + b.stock + ' متاح'; });

  var revenue = data.bookletSales.reduce(function (sum, sale) { return sum + sale.total; }, 0);
  var body = byId('bk-body');

  if (!data.booklets.length) {
    body.innerHTML = '<div class="st-empty" style="margin-top:10px">مفيش مذكرات في المخزون. ضيف أول مذكرة من الفورم فوق.</div>';
    return;
  }

  body.innerHTML =
    '<table class="st-table"><thead><tr><th>المذكرة</th><th>السعر</th><th>المخزون</th><th>اتباع</th><th>الإيراد</th></tr></thead><tbody>' +
    data.booklets.map(function (book) {
      var sold = data.bookletSales.filter(function (sale) { return sale.bookletId === book.id; }).reduce(function (sum, sale) { return sum + sale.qty; }, 0);
      var income = data.bookletSales.filter(function (sale) { return sale.bookletId === book.id; }).reduce(function (sum, sale) { return sum + sale.total; }, 0);
      var pill = book.stock === 0 ? 'r' : book.stock <= 3 ? 'y' : 'g';
      return '<tr><td><b>' + esc(book.name) + '</b></td><td>' + money(book.price) + '</td>' +
        '<td><span class="st-pill ' + pill + '">' + book.stock + '</span></td><td>' + sold + '</td><td>' + money(income) + '</td></tr>';
    }).join('') +
    '</tbody></table>' +
    '<p class="hint" style="margin-top:10px">إجمالي إيراد المذكرات: <b>' + money(revenue) + '</b></p>';

  var recent = data.bookletSales.slice(-6).reverse().map(function (sale) {
    return '<div class="st-item"><div><b>' + esc(sale.bookletName) + '</b><small>' + esc(sale.studentName) + ' — ' + new Date(sale.at).toLocaleDateString('ar-EG') + '</small></div><span>' + money(sale.total) + '</span></div>';
  }).join('');

  if (recent) body.innerHTML += '<div class="st-list">' + recent + '</div>';
}

function addBooklet() {
  ensureBooks();
  var name = byId('bk-name').value.trim();
  var price = Number(byId('bk-price').value) || 0;
  var stock = Number(byId('bk-stock').value) || 0;
  if (name.length < 3) { alert('اسم المذكرة قصير'); return; }
  data.booklets.push({ id: 'bk' + Date.now().toString(36), name: name, price: price, stock: stock });
  logAction(data, 'booklet', 'مذكرة جديدة: ' + name + ' (' + stock + ')');
  save();
  byId('bk-name').value = '';
  renderBooks();
}

function sellBooklet() {
  ensureBooks();
  var studentId = byId('bk-student').value;
  var bookletId = byId('bk-item').value;
  var qty = Number(byId('bk-qty').value) || 1;
  var book = data.booklets.find(function (item) { return item.id === bookletId; });
  if (!book) { alert('اختار مذكرة'); return; }
  if (book.stock < qty) { alert('المخزون مش كفاية — المتاح ' + book.stock); return; }
  book.stock -= qty;
  data.bookletSales.push({
    id: 'bs' + Date.now().toString(36),
    bookletId: book.id,
    bookletName: book.name,
    studentId: studentId,
    studentName: studentName(studentId),
    qty: qty,
    total: qty * book.price,
    at: new Date().toISOString()
  });
  logAction(data, 'booklet', 'بيع مذكرة: ' + book.name + ' × ' + qty + ' — ' + studentName(studentId));
  save();
  renderBooks();
}

/* ---------- 5. الواجبات ---------- */

function ensureHomework() { data.homework = data.homework || []; }

function renderHomework() {
  ensureHomework();
  var select = byId('hw-session');
  fillSelect(select, activeSessions(), function (s) { return s.id; }, sessionLabel);

  var body = byId('hw-body');
  var rows = data.homework.slice().reverse();

  if (!rows.length) {
    body.innerHTML = '<div class="st-empty" style="margin-top:10px">مفيش واجبات مسجلة. اختار حصة واكتب عنوان الواجب.</div>';
    return;
  }

  body.innerHTML = rows.map(function (homework) {
    var session = findSession(data, homework.sessionId);
    var students = bookingsOfSession(data, homework.sessionId).filter(function (b) { return !b.cancelled; });
    var statuses = homework.statuses || {};
    var done = students.filter(function (s) { return statuses[s.studentId] === 'done'; }).length;
    var percent = students.length ? Math.round((done / students.length) * 100) : 0;

    var studentRows = students.map(function (booking) {
      var state = statuses[booking.studentId] || '';
      return '<div class="st-item"><div><b>' + esc(studentName(booking.studentId)) + '</b>' +
        '<small>' + (state === 'done' ? 'سلّم' : state === 'late' ? 'متأخر' : state === 'missing' ? 'مش سلّم' : 'لسه متصححش') + '</small></div>' +
        '<div class="st-row">' +
        '<button class="st-btn small ghost" type="button" data-hw="' + esc(homework.id) + '" data-student="' + esc(booking.studentId) + '" data-state="done">سلّم</button>' +
        '<button class="st-btn small ghost" type="button" data-hw="' + esc(homework.id) + '" data-student="' + esc(booking.studentId) + '" data-state="late">متأخر</button>' +
        '<button class="st-btn small ghost" type="button" data-hw="' + esc(homework.id) + '" data-student="' + esc(booking.studentId) + '" data-state="missing">مش سلّم</button>' +
        '</div></div>';
    }).join('');

    return '<div class="st-card" style="border-color:#d7e2e0">' +
      '<h2>' + esc(homework.title) + '</h2>' +
      '<p class="hint">' + esc(session ? session.subject + ' — ' + session.grade : 'حصة محذوفة') +
      ' · التسليم: ' + esc(homework.due || 'مفتوح') + ' · سلّم ' + done + ' من ' + students.length + ' (' + percent + '%)</p>' +
      '<div class="st-list">' + (studentRows || '<div class="st-empty">مفيش طلبة في الحصة دي.</div>') + '</div></div>';
  }).join('');

  body.querySelectorAll('[data-hw]').forEach(function (button) {
    button.addEventListener('click', function () {
      var homework = data.homework.find(function (item) { return item.id === button.getAttribute('data-hw'); });
      if (!homework) return;
      homework.statuses = homework.statuses || {};
      homework.statuses[button.getAttribute('data-student')] = button.getAttribute('data-state');
      save();
      renderHomework();
      renderPoints();
    });
  });
}

function addHomework() {
  ensureHomework();
  var sessionId = byId('hw-session').value;
  var title = byId('hw-title').value.trim();
  if (title.length < 3) { alert('اكتب عنوان الواجب'); return; }
  data.homework.push({
    id: 'hw' + Date.now().toString(36),
    sessionId: sessionId,
    title: title,
    due: byId('hw-due').value,
    statuses: {},
    at: new Date().toISOString()
  });
  logAction(data, 'homework', 'واجب جديد: ' + title);
  save();
  byId('hw-title').value = '';
  renderHomework();
}

/* ---------- 6. النقاط ---------- */

function studentPoints(studentId) {
  var rows = bookingsOfStudent(data, studentId).filter(function (b) { return !b.cancelled; });
  var attended = rows.filter(function (b) { return b.attended === true; }).length;
  var paid = rows.filter(function (b) { return Number(b.paid) >= bookingPrice(data, b); }).length;
  var quiz = Math.round(quizAverage(data, studentId) || 0);
  var points = attended * 10 + paid * 5 + Math.round(quiz / 2);
  var badge = points >= 220 ? 'بلاتيني' : points >= 150 ? 'ذهبي' : points >= 90 ? 'فضي' : 'برونزي';
  return { attended: attended, paid: paid, quiz: quiz, points: points, badge: badge };
}

function renderPoints() {
  var rows = data.students.map(function (student) {
    var stats = studentPoints(student.id);
    return { student: student, stats: stats };
  }).sort(function (a, b) { return b.stats.points - a.stats.points; });

  byId('pt-body').innerHTML =
    '<table class="st-table"><thead><tr><th>#</th><th>الطالب</th><th>حضور</th><th>كويز</th><th>نقاط</th><th>شارة</th></tr></thead><tbody>' +
    rows.map(function (row, index) {
      var pill = row.stats.badge === 'بلاتيني' ? 'b' : row.stats.badge === 'ذهبي' ? 'y' : row.stats.badge === 'فضي' ? 'g' : 'r';
      return '<tr><td>' + (index + 1) + '</td><td><b>' + esc(row.student.name) + '</b></td><td>' + row.stats.attended + '</td>' +
        '<td>' + row.stats.quiz + '%</td><td><b>' + row.stats.points + '</b></td>' +
        '<td><span class="st-pill ' + pill + '">' + row.stats.badge + '</span></td></tr>';
    }).join('') + '</tbody></table>';
}

/* ---------- 7. الأشقاء ---------- */

function familyGroups() {
  data.siblingLinks = data.siblingLinks || [];
  var groups = {};
  data.students.forEach(function (student) {
    var phone = String(student.phone || '').replace(/[^0-9]/g, '');
    if (!phone) return;
    groups[phone] = groups[phone] || [];
    groups[phone].push(student);
  });

  /* الأشقاء اللي اتصلوا بإيد المدير بيتجمعوا في مجموعة لوحدهم. */
  data.siblingLinks.forEach(function (link) {
    var a = findStudent(data, link.a);
    var b = findStudent(data, link.b);
    if (!a || !b) return;
    groups['link-' + link.a] = groups['link-' + link.a] || [];
    if (!groups['link-' + link.a].some(function (s) { return s.id === a.id; })) groups['link-' + link.a].push(a);
    if (!groups['link-' + link.a].some(function (s) { return s.id === b.id; })) groups['link-' + link.a].push(b);
  });

  return groups;
}

function linkSiblings() {
  var a = byId('sib-a').value;
  var b = byId('sib-b').value;
  if (!a || !b || a === b) { alert('اختار طالبين مختلفين'); return; }
  data.siblingLinks = data.siblingLinks || [];
  data.siblingLinks.push({ a: a, b: b, at: new Date().toISOString() });
  logAction(data, 'siblings', 'ربط أشقاء: ' + studentName(a) + ' + ' + studentName(b));
  save();
  renderSiblings();
}

function renderSiblings() {
  var groups = familyGroups();

  var families = Object.keys(groups).filter(function (phone) { return groups[phone].length > 1; });
  var body = byId('sib-body');
  var linker =
    '<div class="st-card" style="border-color:#d7e2e0">' +
    '<h2>اربط شقيقين</h2>' +
    '<p class="hint">لو الأشقاء مسجلين بأرقام مختلفة، اربطهم هنا مرة واحدة وهيفضلوا مجموعة أشقاء.</p>' +
    '<div class="st-row">' +
    '<label>الطالب الأول <select id="sib-a">' + data.students.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') + '</select></label>' +
    '<label>الطالب التاني <select id="sib-b">' + data.students.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') + '</select></label>' +
    '<button class="st-btn" type="button" id="sib-link">اربط</button>' +
    '</div></div>';

  if (!families.length) {
    body.innerHTML = linker + '<div class="st-empty">مفيش أشقاء على نفس رقم الموبايل في البيانات الحالية — استخدم الربط اليدوي فوق.</div>';
    byId('sib-link').addEventListener('click', linkSiblings);
    return;
  }

  body.innerHTML = families.map(function (phone) {
    var members = groups[phone];
    var charged = members.reduce(function (sum, student) { return sum + studentBalance(data, student.id).charged; }, 0);
    var discount = Math.round(charged * 0.1);

    return '<div class="st-card" style="border-color:#d7e2e0">' +
      '<h2>' + esc(members[0].name) + ' وأشقاؤه</h2>' +
      '<p class="hint">نفس الرقم: ' + esc(phone) + ' · عدد الأشقاء: ' + members.length + '</p>' +
      members.map(function (student) {
        var balance = studentBalance(data, student.id);
        return '<div class="st-item"><div><b>' + esc(student.name) + '</b><small>' + esc(student.grade) + '</small></div>' +
          '<span>محسوب: ' + money(balance.charged) + ' · باقي: ' + money(balance.due) + '</span></div>';
      }).join('') +
      '<p class="hint" style="margin-top:10px">إجمالي المحسوب: <b>' + money(charged) + '</b> · خصم الأشقاء المقترح ١٠٪: <b>' + money(discount) + '</b></p>' +
      '</div>';
  }).join('') + linker;

  byId('sib-link').addEventListener('click', linkSiblings);
}

/* ---------- 8. واتساب ---------- */

function waMessage(kind, student, session) {
  var centre = (data.centre && data.centre.name) || 'المركز';
  if (kind === 'due') {
    var balance = studentBalance(data, student.id);
    return 'أهلاً ' + student.name + '، تذكير بسيط من ' + centre + ': المتبقي على حجز حصة ' + session.subject + ' هو ' + balance.due + ' ج.م. شكرًا ليك.';
  }
  if (kind === 'absent') {
    return 'أهلاً ' + student.name + '، لاحظنا غيابك عن حصة ' + session.subject + ' (' + session.grade + '). تحب نحجزلك تعويض؟';
  }
  return 'أهلاً ' + student.name + '، فاكرينك في حصة ' + session.subject + ' — ' + session.grade + ' يوم ' + DAY_NAMES[session.day] + ' الساعة ' + session.time + ' في ' + centre + '.';
}

function renderWa() {
  var select = byId('wa-session');
  if (select.options.length !== activeSessions().length) {
    fillSelect(select, activeSessions(), function (s) { return s.id; }, sessionLabel);
  }
  var session = findSession(data, select.value || (activeSessions()[0] || {}).id);
  var kind = byId('wa-kind').value;
  var list = byId('wa-list');
  if (!session) { list.innerHTML = '<div class="st-empty">مفيش حصص.</div>'; return; }

  var rows = bookingsOfSession(data, session.id).filter(function (b) { return !b.cancelled; });
  if (!rows.length) { list.innerHTML = '<div class="st-empty">مفيش طلبة في الحصة دي.</div>'; return; }

  list.innerHTML = rows.map(function (booking) {
    var student = findStudent(data, booking.studentId);
    if (!student) return '';
    var text = waMessage(kind, student, session);
    var phone = String(student.phone || '').replace(/[^0-9]/g, '');
    var link = 'https://wa.me/2' + phone + '?text=' + encodeURIComponent(text);
    return '<div class="st-item"><div><b>' + esc(student.name) + '</b><small>' + esc(text) + '</small></div>' +
      '<a class="st-btn small" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(link) + '">واتساب</a></div>';
  }).join('');
}

/* ---------- 9. البحث السريع ---------- */

var palIndex = [];
var palCursor = 0;

function buildPaletteIndex() {
  palIndex = [];
  PAGES.forEach(function (page) { palIndex.push({ title: page.name, sub: 'صفحة', url: page.url }); });
  data.students.forEach(function (student) {
    palIndex.push({ title: student.name, sub: 'طالب — ' + student.grade + ' — ' + student.phone, url: 'file.html?id=' + student.id });
  });
  activeSessions().forEach(function (session) {
    palIndex.push({ title: session.subject + ' — ' + session.grade, sub: 'حصة — ' + DAY_NAMES[session.day] + ' ' + session.time, url: 'index.html#sessions' });
  });
}

function palQuery() {
  var term = searchKey(byId('st-pal-input').value);
  var results = palIndex.filter(function (item) {
    if (!term) return true;
    return searchKey(item.title).indexOf(term) > -1 || searchKey(item.sub).indexOf(term) > -1;
  }).slice(0, 12);

  palCursor = 0;
  byId('st-pal-res').innerHTML = results.length
    ? results.map(function (item, index) {
      return '<a href="' + esc(item.url) + '" class="' + (index === 0 ? 'hl' : '') + '"><b>' + esc(item.title) + '</b><small>' + esc(item.sub) + '</small></a>';
    }).join('')
    : '<div class="st-empty">مفيش نتيجة.</div>';
}

function openPalette() {
  byId('st-palette').classList.add('on');
  byId('st-pal-input').value = '';
  palQuery();
  byId('st-pal-input').focus();
}

function closePalette() { byId('st-palette').classList.remove('on'); }

function palKeys(event) {
  var links = Array.from(byId('st-pal-res').querySelectorAll('a'));
  if (event.key === 'Escape') { closePalette(); return; }
  if (!links.length) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    palCursor = (palCursor + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links.forEach(function (link, index) { link.classList.toggle('hl', index === palCursor); });
  }
  if (event.key === 'Enter') { window.location.href = links[palCursor].getAttribute('href'); }
}

/* ---------- 10. كشف الحساب ---------- */

function renderStatement() {
  var select = byId('stm-student');
  if (!select.options.length) fillSelect(select, data.students, function (s) { return s.id; }, function (s) { return s.name; });
}

function statementRows(studentId) {
  ensureBooks();
  var rows = [];
  bookingsOfStudent(data, studentId).filter(function (b) { return !b.cancelled; }).forEach(function (booking) {
    var session = findSession(data, booking.sessionId);
    rows.push([
      'حصة',
      session ? session.subject + ' — ' + session.grade : 'حصة محذوفة',
      booking.createdAt || '',
      String(bookingPrice(data, booking)),
      String(Number(booking.paid) || 0),
      String(bookingPrice(data, booking) - (Number(booking.paid) || 0))
    ]);
  });
  data.bookletSales.filter(function (sale) { return sale.studentId === studentId; }).forEach(function (sale) {
    rows.push(['مذكرة', sale.bookletName + ' × ' + sale.qty, String(sale.at).slice(0, 10), String(sale.total), String(sale.total), '0']);
  });
  return rows;
}

function statementGo() {
  var studentId = byId('stm-student').value;
  var student = findStudent(data, studentId);
  var rows = statementRows(studentId);
  var charged = rows.reduce(function (sum, row) { return sum + Number(row[3]); }, 0);
  var paid = rows.reduce(function (sum, row) { return sum + Number(row[4]); }, 0);

  byId('stm-out').innerHTML =
    '<h2 style="font-size:16px;color:#0f4c46;margin:0 0 4px">كشف حساب — ' + esc(student ? student.name : '') + '</h2>' +
    '<p class="hint" style="font-size:12.5px;color:#64778a">' + esc(student ? student.grade + ' · ' + student.phone : '') + '</p>' +
    '<table class="st-table"><thead><tr><th>النوع</th><th>البيان</th><th>التاريخ</th><th>المطلوب</th><th>المدفوع</th><th>الباقي</th></tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr><td>' + esc(row[0]) + '</td><td>' + esc(row[1]) + '</td><td>' + esc(row[2]) + '</td><td>' + money(row[3]) + '</td><td>' + money(row[4]) + '</td><td>' + money(row[5]) + '</td></tr>';
    }).join('') +
    '</tbody><tfoot><tr><th colspan="3">الإجمالي</th><th>' + money(charged) + '</th><th>' + money(paid) + '</th><th>' + money(charged - paid) + '</th></tr></tfoot></table>';
}

function statementCsv() {
  var studentId = byId('stm-student').value;
  var student = findStudent(data, studentId);
  var rows = [['النوع', 'البيان', 'التاريخ', 'المطلوب', 'المدفوع', 'الباقي']].concat(statementRows(studentId));
  downloadCsv('statement-' + (student ? student.id : 'student') + '.csv', rows);
}

/* ---------- تشغيل ---------- */

function openFromHash() {
  var id = String(location.hash || '').replace('#', '');
  var button = byId('st-tabs').querySelector('[data-tab="' + id + '"]');
  if (button) button.click();
}

function buildTabs() {
  byId('st-tabs').innerHTML = TABS.map(function (tab, index) {
    return '<button class="st-tab' + (index === 0 ? ' on' : '') + '" type="button" data-tab="' + tab.id + '">' + esc(tab.label) + '</button>';
  }).join('');

  byId('st-tabs').querySelectorAll('[data-tab]').forEach(function (button) {
    button.addEventListener('click', function () {
      var id = button.getAttribute('data-tab');
      byId('st-tabs').querySelectorAll('.st-tab').forEach(function (item) { item.classList.remove('on'); });
      button.classList.add('on');
      document.querySelectorAll('.st-panel').forEach(function (panel) {
        panel.classList.toggle('on', panel.getAttribute('data-panel') === id);
      });
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function wire() {
  byId('ics-go').addEventListener('click', icsGo);
  byId('cert-go').addEventListener('click', certGo);
  byId('bk-add').addEventListener('click', addBooklet);
  byId('bk-sell').addEventListener('click', sellBooklet);
  byId('hw-add').addEventListener('click', addHomework);
  byId('wa-session').addEventListener('change', renderWa);
  byId('wa-kind').addEventListener('change', renderWa);
  byId('pal-open').addEventListener('click', openPalette);
  byId('st-pal-input').addEventListener('input', palQuery);
  byId('st-pal-input').addEventListener('keydown', palKeys);
  byId('st-palette').addEventListener('click', function (event) { if (event.target.id === 'st-palette') closePalette(); });
  byId('stm-go').addEventListener('click', statementGo);
  byId('stm-csv').addEventListener('click', statementCsv);
  byId('st-print').addEventListener('click', function () { window.print(); });
  document.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openPalette();
    }
  });
}

buildTabs();
wire();
openFromHash();
renderWaitlist();
renderIcs();
renderCert();
renderBooks();
renderHomework();
renderPoints();
renderSiblings();
renderWa();
renderStatement();
buildPaletteIndex();
byId('pal-pages').innerHTML = PAGES.slice(0, 8).map(function (page) {
  return '<a class="st-item" style="text-decoration:none" href="' + esc(page.url) + '">' + esc(page.name) + '</a>';
}).join('');
