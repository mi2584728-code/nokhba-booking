/* Reception kiosk: type or scan a student code and see who they are,
   what they owe and whether they are booked in a session today. */

const data = loadStore();
let current = null;

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(function () { toast.hidden = true; }, 2400);
}

function todaySessions() {
  const weekday = new Date().getDay();
  return data.sessions.filter(function (session) { return session.day === weekday; });
}

function todaysBookings(student) {
  const today = todaySessions();

  return bookingsOfStudent(data, student.id).filter(function (booking) {
    return today.some(function (session) { return session.id === booking.sessionId; });
  });
}

function gateStamp(value) {
  const at = new Date(value);
  const time = String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
  return time;
}

function renderRecent() {
  const entries = (data.gate || []).slice(-8).reverse();

  if (!entries.length) {
    byId('gate-recent').innerHTML = '';
    return;
  }

  const rows = entries.map(function (entry) {
    const student = findStudent(data, entry.studentId);
    return '<div class="gate-row">' +
      '<b>' + (student ? student.name : 'طالب محذوف') + '</b>' +
      '<small>' + gateStamp(entry.at) + '</small>' +
      '</div>';
  }).join('');

  byId('gate-recent').innerHTML =
    '<div class="gate-block-title">آخر اللي دخلوا</div><div class="gate-list">' + rows + '</div>';
}

function attendanceLine(booking) {
  const session = findSession(data, booking.sessionId);
  const state = booking.attended === true
    ? '<span class="pill is-ok">حاضر</span>'
    : booking.attended === false
      ? '<span class="pill is-bad">غايب</span>'
      : '<span class="pill">لسه متسجلش</span>';

  const action = booking.attended === true
    ? ''
    : '<button class="gate-mark" type="button" data-mark="' + booking.id + '">سجل حضور</button>';

  return '<div class="gate-session">' +
    '<div><b>' + session.subject + ' — ' + session.grade + '</b><small>' + session.time + ' · ' + session.teacher + '</small></div>' +
    '<div class="gate-session-side">' + state + action + '</div>' +
    '</div>';
}

function renderStudent(student) {
  current = student;

  const balance = studentBalance(data, student.id);
  const bookings = todaysBookings(student);
  const due = Math.max(balance.due, 0);

  byId('gate-result').innerHTML =
    '<div class="gate-card">' +
    '<div class="gate-name">' + student.name + '</div>' +
    '<div class="gate-meta">' + student.grade + ' · ' + student.phone + ' · ' + codeOf(student) + '</div>' +
    '<div class="gate-flags">' +
    (due > 0
      ? '<span class="pill is-bad">متأخر ' + money(due) + '</span>'
      : '<span class="pill is-ok">مفيش متأخرات</span>') +
    (student.archived ? '<span class="pill is-bad">مؤرشف</span>' : '') +
    '</div>' +
    (bookings.length
      ? '<div class="gate-block-title">حصص النهاردة</div>' + bookings.map(attendanceLine).join('')
      : '<div class="gate-empty">مفيش حجز في حصص النهاردة. تقدر تسجله من لوحة الإدارة.</div>') +
    '<div class="gate-foot"><button class="gate-clear" id="gate-clear" type="button">مسح</button></div>' +
    '</div>';

  byId('gate-clear').addEventListener('click', clearResult);

  byId('gate-result').querySelectorAll('[data-mark]').forEach(function (button) {
    button.addEventListener('click', function () {
      setAttendance(data, button.dataset.mark, true);
      recordGate(data, student.id);
      showToast('اتسجل حضور ' + student.name);
      renderStudent(student);
      renderRecent();
    });
  });
}

function clearResult() {
  current = null;
  byId('gate-result').innerHTML = '';
  byId('gate-code').value = '';
  byId('gate-code').focus();
}

function submitCode(raw) {
  const code = String(raw || '').trim().toUpperCase();

  if (!code) {
    return;
  }

  const student = findStudentByCode(data, code);

  if (!student) {
    byId('gate-result').innerHTML =
      '<div class="gate-card is-missing">مفيش طالب بالكود ده: <b>' + code + '</b>' +
      '<div class="gate-foot"><button class="gate-clear" id="gate-clear" type="button">مسح</button></div></div>';
    byId('gate-clear').addEventListener('click', clearResult);
    return;
  }

  recordGate(data, student.id);
  renderStudent(student);
  renderRecent();
  byId('gate-code').value = '';
}

function start() {
  const now = new Date();
  byId('gate-date').textContent = now.toLocaleDateString('ar-EG', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  byId('gate-form').addEventListener('submit', function (event) {
    event.preventDefault();
    submitCode(byId('gate-code').value);
  });

  byId('kiosk-toggle').addEventListener('click', function () {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(function () {
        showToast('المتصفح مش سامح بملء الشاشة');
      });
    }
  });

  renderRecent();
  byId('gate-code').focus();
}

start();
