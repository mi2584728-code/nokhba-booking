/* The whole student file on one printable page: details, attendance,
   payments, receipts, quiz results and notes. Reads ?student=. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const student = findStudent(data, params.get('student'));

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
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

function render() {
  const balance = studentBalance(data, student.id);
  const bookings = bookingsOfStudent(data, student.id).slice().reverse();
  const receipts = receiptsOfStudent(data, student.id);
  const notes = (student.notes || []).slice().reverse();
  const attempts = attemptsOfStudent(data, student.id);
  const average = quizAverage(data, student.id);
  const present = bookings.filter(function (booking) { return booking.attended === true; }).length;
  const absent = bookings.filter(function (booking) { return booking.attended === false; }).length;

  const bookingRows = bookings.length
    ? '<table><thead><tr><th>التاريخ</th><th>الحصة</th><th>الحضور</th><th>السعر</th><th>مدفوع</th></tr></thead><tbody>' +
      bookings.map(function (booking) {
        const session = findSession(data, booking.sessionId);
        return '<tr>' +
          '<td data-label="التاريخ">' + shortDay(booking.createdAt) + '</td>' +
          '<td data-label="الحصة">' + (session ? session.subject + ' — ' + session.grade : '') + '</td>' +
          '<td data-label="الحضور">' + attendanceTag(booking) + '</td>' +
          '<td data-label="السعر">' + money(bookingPrice(data, booking)) + '</td>' +
          '<td data-label="مدفوع">' + money(booking.paid) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table>'
    : '<div class="empty">مفيش حجوزات للطالب ده.</div>';

  const receiptRows = receipts.length
    ? '<table><thead><tr><th>الإيصال</th><th>التاريخ</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
      receipts.map(function (receipt) {
        return '<tr>' +
          '<td data-label="الإيصال">' + receipt.no + '</td>' +
          '<td data-label="التاريخ">' + shortDay(receipt.at) + '</td>' +
          '<td data-label="المبلغ">' + money(receipt.amount) + '</td>' +
          '<td data-label="البيان">' + receipt.note + (receipt.reason ? ' · ' + receipt.reason : '') + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table>'
    : '<div class="empty">مفيش مدفوعات مسجلة.</div>';

  const quizRows = attempts.length
    ? '<table><thead><tr><th>الحصة</th><th>الدرجة</th><th>النسبة</th></tr></thead><tbody>' +
      attempts.map(function (attempt) {
        const session = findSession(data, attempt.sessionId);
        const percent = Math.round((attempt.score / attempt.total) * 100);
        return '<tr>' +
          '<td data-label="الحصة">' + (session ? session.subject : 'اختبار') + '</td>' +
          '<td data-label="الدرجة">' + attempt.score + ' من ' + attempt.total + '</td>' +
          '<td data-label="النسبة">' + percent + '%</td>' +
          '</tr>';
      }).join('') + '</tbody></table>'
    : '<div class="empty">مفيش نتايج اختبارات.</div>';

  const noteList = notes.length
    ? '<ul class="file-notes">' + notes.map(function (note) {
        return '<li><small>' + shortDay(String(note.at).slice(0, 10)) + '</small> ' + note.text + '</li>';
      }).join('') + '</ul>'
    : '<div class="empty">مفيش ملاحظات.</div>';

  byId('file').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>ملف الطالب</h1><p>' + codeOf(student) + '</p></div>' +
    '</header>' +

    '<section class="student-block">' +
    '<div><h2>' + student.name + '</h2>' +
    '<p>' + student.grade + ' · ' + student.phone + '</p>' +
    (typeof studentExtrasLine === 'function' && studentExtrasLine(student)
      ? '<p class="extras-line">' + studentExtrasLine(student) + '</p>' : '') +
    (typeof studentExtras === 'function' && studentExtras(student).needs
      ? '<p class="extras-needs">احتياج خاص: ' + studentExtras(student).needs + '</p>' : '') +
    '</div>' +
    '<div class="stat-row">' +
    '<div class="stat"><span>حضر</span><strong>' + present + '</strong></div>' +
    '<div class="stat"><span>غاب</span><strong>' + absent + '</strong></div>' +
    '<div class="stat"><span>مدفوع</span><strong>' + money(balance.paid) + '</strong></div>' +
    '<div class="stat"><span>متبقي</span><strong>' + money(Math.max(balance.due, 0)) + '</strong></div>' +
    '</div>' +
    '</section>' +

    '<h3 class="report-sub">الحجوزات والحضور</h3>' + bookingRows +
    '<h3 class="report-sub">المدفوعات والإيصالات</h3>' + receiptRows +
    '<h3 class="report-sub">الاختبارات' + (average === null ? '' : ' · متوسط ' + average + '%') + '</h3>' + quizRows +
    '<h3 class="report-sub">الملاحظات</h3>' + noteList +
    quickForm(balance) +

    moveForm(bookings) +
    makeupForm() +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  byId('back-link').href = 'admin.html?student=' + encodeURIComponent(student.id);
  byId('week-link').href = 'weekly.html?student=' + encodeURIComponent(student.id);
}

/* سند استلام سريع: مبلغ وملاحظة، ويتسجل إيصال برقمه على طول. */
function quickForm(balance) {
  const due = Math.max(Math.round(balance.due), 0);

  return '<section class="quick-pay no-print">' +
    '<h3 class="report-sub">سند استلام سريع</h3>' +
    '<label>المبلغ<input class="text-input" id="qp-amount" type="number" min="1" step="1" value="' + due + '" /></label>' +
    '<label>ملاحظة<input class="text-input" id="qp-note" value="دفعة" /></label>' +
    '<button id="qp-save" type="button">سجّل الدفعة واطبع السند</button>' +
    '<p class="login-note" id="qp-msg" hidden></p>' +
    '</section>';
}

function saveQuickReceipt() {
  const amount = Math.round(Number(byId('qp-amount').value) || 0);
  const balance = studentBalance(data, student.id);

  if (amount <= 0) {
    quickNote('اكتب مبلغ أكبر من صفر.', true);
    return;
  }

  if (amount > Math.round(balance.due)) {
    quickNote('المبلغ أكبر من المتبقي (' + money(balance.due) + ').', true);
    return;
  }

  const applied = applyPayment(data, student.id, amount);

  if (applied <= 0) {
    quickNote('مفيش مستحقات على الطالب تتسدد.', true);
    return;
  }

  const row = addReceipt(data, {
    studentId: student.id,
    amount: applied,
    dueAfter: Math.round(balance.due) - applied,
    note: byId('qp-note').value.trim() || 'دفعة',
    at: todayKey()
  });

  render();
  quickNote('اتسجل سند رقم ' + row.no + ' بمبلغ ' + money(applied) +
    '. افتحه من <a href="receipt.html?no=' + encodeURIComponent(row.no) + '">هنا</a> للطباعة.', false);
}

function quickNote(text, isError) {
  const box = byId('qp-msg');

  if (!box) return;

  box.innerHTML = text;
  box.hidden = false;
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

/* نقل حجز لحصة تانية: المدفوع بيفضل زي ما هو، والسعر بيتبع الحصة الجديدة. */
function moveForm(bookings) {
  const open = bookings.filter(function (booking) {
    return !booking.cancelled;
  });

  if (!open.length) return '';

  const bookingOptions = open.map(function (booking) {
    const session = findSession(data, booking.sessionId) || {};

    return '<option value="' + booking.id + '">' + (booking.ref || '') + ' — ' +
      (session.subject || '') + ' (' + (session.grade || '') + ')</option>';
  }).join('');

  const sessionOptions = data.sessions.filter(function (session) {
    return seatsLeft(data, session.id) > 0;
  }).map(function (session) {
    return '<option value="' + session.id + '">' + session.subject + ' — ' + session.grade +
      ' · ' + session.teacher + '</option>';
  }).join('');

  return '<section class="quick-pay no-print">' +
    '<h3 class="report-sub">نقل حجز لحصة تانية</h3>' +
    '<label>الحجز<select class="text-input" id="mv-booking">' + bookingOptions + '</select></label>' +
    '<label>الحصة الجديدة<select class="text-input" id="mv-session">' + sessionOptions + '</select></label>' +
    '<button id="mv-save" type="button">انقل الحجز</button>' +
    '<p class="login-note" id="mv-msg" hidden></p>' +
    '</section>';
}

function moveNote(text, isError) {
  const box = byId('mv-msg');

  if (!box) return;

  box.innerHTML = text;
  box.hidden = false;
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

function saveMove() {
  const result = moveBooking(data, byId('mv-booking').value, byId('mv-session').value);

  if (result.error) {
    moveNote(result.error, true);
    return;
  }

  render();

  const diff = result.difference === 0
    ? 'نفس السعر.'
    : result.difference > 0
      ? 'الفرق ' + money(result.difference) + ' زيادة على الطالب.'
      : 'الفرق ' + money(Math.abs(result.difference)) + ' أقل للطالب.';

  moveNote('اتنقل الحجز من ' + (result.from.subject || '') + ' لـ ' + (result.to.subject || '') +
    '. ' + diff + ' المتبقي الكلي: ' + money(result.due) + '.', false);
}

/* تعويض غياب: الرصيد المتاح بصلاحيته، وتحويله لحصة في يوم تاني. */
function makeupForm() {
  const credits = makeupAvailable(data, student.id);

  if (!credits.length) {
    return '';
  }

  const list = credits.map(function (item) {
    return '<li>رصيد من ' + item.row.earnedAt + ' · صالح لحد ' + item.expiry + '</li>';
  }).join('');

  const sessionOptions = data.sessions.filter(function (session) {
    return seatsLeft(data, session.id) > 0;
  }).map(function (session) {
    return '<option value="' + session.id + '">' + session.subject + ' — ' + session.grade +
      ' · ' + session.teacher + '</option>';
  }).join('');

  return '<section class="quick-pay no-print">' +
    '<h3 class="report-sub">تعويض غياب (' + credits.length + ' متاح)</h3>' +
    '<ul class="makeup-list">' + list + '</ul>' +
    '<label>الحصة البديلة<select class="text-input" id="mk-session">' + sessionOptions + '</select></label>' +
    '<button id="mk-save" type="button">احجز التعويض</button>' +
    '</section>';
}

function makeupNote(text, isError) {
  const box = byId('mk-msg');

  if (!box) return;

  box.textContent = text;
  box.hidden = false;
  box.style.margin = '0 0 14px';
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

function saveMakeup() {
  const result = useMakeupCredit(data, student.id, byId('mk-session').value);

  if (result.error) {
    makeupNote(result.error, true);
    return;
  }

  const session = findSession(data, result.booking.sessionId) || {};

  render();
  makeupNote('اتحجز التعويض برقم ' + (result.booking.ref || '') + ' في ' +
    (session.subject || '') + '.', false);
}

function start() {
  if (!student) {
    byId('file').innerHTML = '<div class="empty">الطالب مش موجود. افتح الملف من صفحة الطالب في لوحة الإدارة.</div>';
    return;
  }

  render();

  byId('print-file').addEventListener('click', function () {
    window.print();
  });

  const quickButton = byId('qp-save');

  if (quickButton) {
    quickButton.addEventListener('click', saveQuickReceipt);
  }

  const moveButton = byId('mv-save');

  if (moveButton) {
    moveButton.addEventListener('click', saveMove);
  }

  const makeupButton = byId('mk-save');

  if (makeupButton) {
    makeupButton.addEventListener('click', saveMakeup);
  }
}

start();
