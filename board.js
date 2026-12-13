/* لوحة «حضور النهاردة»: كل حصص النهاردة في شاشة واحدة، وتسجيل الحضور بكبسة لكل طالب.
   كل كبسة بتتحفظ على طول (setAttendance)، فالريفريش مابيضيعش حاجة. */

let data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function toast(message) {
  const box = byId('toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { box.hidden = true; }, 1800);
}

function todaySessions() {
  const weekday = new Date().getDay();

  return data.sessions
    .filter(function (session) { return session.day === weekday; })
    .sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
}

function bookingsOf(sessionId) {
  return data.bookings.filter(function (booking) {
    return booking.sessionId === sessionId;
  });
}

function summary() {
  const sessions = todaySessions();
  let students = 0;
  let marked = 0;

  sessions.forEach(function (session) {
    bookingsOf(session.id).forEach(function (booking) {
      students = students + 1;
      if (booking.attended === true || booking.attended === false) {
        marked = marked + 1;
      }
    });
  });

  byId('b-sum').innerHTML =
    '<div><b>' + sessions.length + '</b><small>حصة النهاردة</small></div>' +
    '<div><b>' + students + '</b><small>طالب محجوز</small></div>' +
    '<div><b>' + marked + ' من ' + students + '</b><small>حضور متسجل</small></div>';
}

function studentRow(booking) {
  const student = findStudent(data, booking.studentId);
  const present = booking.attended === true;
  const absent = booking.attended === false;

  return '<div class="b-student">' +
    '<div><b>' + (student ? student.name : 'طالب') + '</b>' +
    '<small>' + booking.ref + (present ? ' · حاضر' + (booking.arrivedAt ? ' ' + booking.arrivedAt : '') : absent ? ' · غايب' : ' · لسه') + '</small></div>' +
    '<div class="b-acts">' +
    '<button class="b-btn' + (present ? ' on-ok' : '') + '" type="button" data-mark="' + booking.id + '" data-value="1">حاضر</button>' +
    '<button class="b-btn' + (absent ? ' on-bad' : '') + '" type="button" data-mark="' + booking.id + '" data-value="0">غايب</button>' +
    (absent
      ? '<span class="b-reason">' +
        '<button class="b-chip' + (booking.absenceReason === 'excused' ? ' on' : '') + '" type="button" data-reason="excused" data-id="' + booking.id + '">بعذر</button>' +
        '<button class="b-chip' + (booking.absenceReason !== 'excused' ? ' on' : '') + '" type="button" data-reason="unexcused" data-id="' + booking.id + '">بدون عذر</button>' +
        '</span>'
      : '') +
    '</div>' +
    '</div>';
}

function sessionCard(session) {
  const rows = bookingsOf(session.id);
  const marked = rows.filter(function (booking) {
    return booking.attended === true || booking.attended === false;
  }).length;
  const percent = rows.length ? Math.round((marked / rows.length) * 100) : 0;

  return '<div class="b-session">' +
    '<div class="b-head"><div><b>' + session.subject + ' — ' + session.grade + '</b>' +
    (sessionCancelled(session) ? ' <span style="background:#fdecea;color:#8a1c12;border-radius:999px;padding:2px 8px;font-size:11px">ملغاة</span>' : '') +
    '<small>' + session.teacher + ' · ' + session.time + '</small></div>' +
    '<small>' + marked + ' من ' + rows.length + '</small></div>' +
    '<div class="b-bar"><span style="width:' + percent + '%"></span></div>' +
    (rows.length ? rows.map(studentRow).join('') : '<div class="b-empty">مفيش طلبة محجوزين في الحصة دي.</div>') +
    '</div>';
}

function render() {
  summary();

  const sessions = todaySessions();

  byId('b-board').innerHTML = sessions.length
    ? sessions.map(sessionCard).join('')
    : '<div class="b-empty">مفيش حصص النهاردة في الجدول.</div>';

  byId('b-board').querySelectorAll('[data-mark]').forEach(function (button) {
    button.addEventListener('click', function () {
      const value = button.dataset.value === '1';
      const booking = data.bookings.find(function (item) { return item.id === button.dataset.mark; });

      if (!booking) {
        return;
      }

      const student = findStudent(data, booking.studentId);
      setAttendance(data, booking.id, value);
      render();
      toast((value ? 'حضور ' : 'غياب ') + (student ? student.name : ''));
    });
  });

  byId('b-board').querySelectorAll('[data-reason]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      setAbsenceReason(data, chip.getAttribute('data-id'), chip.getAttribute('data-reason'));
      render();
    });
  });
}

byId('b-print').addEventListener('click', function () { window.print(); });
render();
