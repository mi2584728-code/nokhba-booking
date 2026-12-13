/* Teacher dashboard: a teacher opens it with their code and sees only their own
   sessions and students. Money is read-only here: no amounts are shown at all. */

const data = loadStore();
const CODE_KEY = 'nokhba_teacher';
let teacher = null;
let sessionId = null;

function byId(id) {
  return document.getElementById(id);
}

function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(function () { toast.hidden = true; }, 2200);
}

function renderLogin() {
  byId('teacher').innerHTML =
    '<div class="teacher-card">' +
    '<h1>دخول المدرس</h1>' +
    '<p>اكتب الكود اللي أداه لك المركز عشان تشوف حصصك وطلابك.</p>' +
    '<input class="text-input" id="teacher-code" type="text" inputmode="text" autocomplete="off" placeholder="T-101" />' +
    '<div class="quiz-error" id="teacher-error" hidden></div>' +
    '<button class="small-btn is-active teacher-btn" id="teacher-enter" type="button">دخول</button>' +
    '<div class="form-hint">الأكواد بتتظبط من لوحة الإدارة. المدرس بيشوف حصصه وطلابه بس، والحسابات للقراءة فقط.</div>' +
    '</div>';

  byId('teacher-enter').addEventListener('click', function () {
    const code = byId('teacher-code').value.trim();
    const found = findTeacherByCode(data, code);

    if (!found) {
      const error = byId('teacher-error');
      error.textContent = 'الكود غير صحيح. اسأل إدارة المركز.';
      error.hidden = false;
      return;
    }

    teacher = found;
    sessionStorage.setItem(CODE_KEY, found.code);
    renderDashboard();
  });

  byId('teacher-code').addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      byId('teacher-enter').click();
    }
  });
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

function attendancePanel() {
  const session = findSession(data, sessionId);

  if (!session) {
    return '<div class="panel"><div class="row"><div class="row-main"><small>اختار حصة من فوق عشان تسجل الحضور.</small></div></div></div>';
  }

  const rows = bookingsOfSession(data, session.id);
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;

  const list = rows.length ? rows.map(function (booking) {
    const student = findStudent(data, booking.studentId);

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b><small>' + student.phone + ' · ' + attendanceBadge(booking) +
      (typeof studentExtras === 'function' && studentExtras(student).needs
        ? ' · احتياج: ' + studentExtras(student).needs : '') + '</small></div>' +
      '<div class="attend-actions">' +
      '<button class="small-btn ' + (booking.attended === true ? 'is-active' : '') + '" type="button" data-present="' + booking.id + '">حاضر</button>' +
      '<button class="small-btn ' + (booking.attended === false ? 'is-absent' : '') + '" type="button" data-absent="' + booking.id + '">غايب</button>' +
      '</div>' +
      '</div>';
  }).join('') : '<div class="row"><div class="row-main"><small>مفيش طلاب محجوزين في الحصة دي.</small></div></div>';

  return '<div class="block-title">حضور ' + session.subject + ' — ' + session.grade +
    (sessionCancelled(session) ? ' <span style="background:#fdecea;color:#8a1c12;border-radius:999px;padding:2px 8px;font-size:11px">ملغاة</span>' : '') +
    ' <small>حضر ' + present + ' من ' + rows.length + '</small></div>' +
    '<div class="panel">' + list + '</div>';
}

function renderDashboard() {
  const mySessions = sessionsOfTeacher(data, teacher.name);
  const myStudents = studentsOfTeacher(data, teacher.name);

  if (!sessionId && mySessions.length) {
    sessionId = mySessions[0].id;
  }

  const sessionRows = mySessions.map(function (session) {
    const taken = seatsTaken(data, session.id);
    const active = session.id === sessionId ? ' is-active' : '';

    return '<div class="row">' +
      '<div class="row-main"><b>' + session.subject + ' — ' + session.grade + '</b>' +
      '<small>' + formatDay(session.day) + ' ' + session.time + ' · ' + roomName(data, session) + ' · ' + taken + ' من ' + session.capacity + ' طالب</small></div>' +
      '<div class="row-side"><button class="small-btn' + active + '" type="button" data-session="' + session.id + '">الحضور</button>' +
      '<button class="small-btn" type="button" data-ask="' + session.id + '">طلب تأجيل</button></div>' +
      '</div>';
  }).join('');

  const studentRows = myStudents.map(function (student) {
    const rows = bookingsOfStudent(data, student.id).filter(function (booking) {
      return mySessions.some(function (session) { return session.id === booking.sessionId; });
    });
    const present = rows.filter(function (booking) { return booking.attended === true; }).length;
    const absent = rows.filter(function (booking) { return booking.attended === false; }).length;

    const average = quizAverage(data, student.id);

    return '<div class="row">' +
      '<div class="avatar">' + student.name.trim().charAt(0) + '</div>' +
      '<div class="row-main"><b>' + student.name + '</b>' +
      '<small>' + student.phone + ' · ' + student.grade + ' · حضر ' + present + ' · غاب ' + absent +
      (average === null ? '' : ' · اختبارات ' + average + '%') + '</small></div>' +
      '<div class="row-side"><button class="small-btn" type="button" data-note="' + student.id + '">ملاحظة</button></div>' +
      '</div>';
  }).join('');

  byId('teacher').innerHTML =
    '<h2 class="view-title">حصص ' + teacher.name + '</h2>' +
    '<div class="stat-grid">' +
    '<div class="stat-card"><span>حصصي</span><strong>' + mySessions.length + '</strong></div>' +
    '<div class="stat-card"><span>طلابي</span><strong>' + myStudents.length + '</strong></div>' +
    '</div>' +
    '<div class="block-title">حصصي <small>كود ' + teacher.code + '</small></div>' +
    '<div class="panel">' + sessionRows + '</div>' +
    attendancePanel() +
    '<div class="block-title">طلابي <small>' + myStudents.length + ' طالب</small></div>' +
    '<div class="panel">' + (studentRows || '<div class="row"><div class="row-main"><small>مفيش طلاب في حصصك لسه.</small></div></div>') + '</div>' +
    '<div class="block-title">ملاحظة على طالب <small>بتوصل للإدارة</small></div>' +
    '<div class="panel quiz-form" id="note-box" hidden>' +
    '<div class="form-title" id="note-name">—</div>' +
    '<textarea class="text-input" id="note-text" rows="3" placeholder="مستوى الطالب، سلوك، واجب…"></textarea>' +
    '<div class="row-actions">' +
    '<button class="small-btn is-active" id="note-save" type="button">حفظ الملاحظة</button>' +
    '<button class="small-btn" id="note-cancel" type="button">إلغاء</button>' +
    '</div>' +
    '</div>' +
    (openRequests(data).filter(function (row) { return row.teacher === teacher.name; }).length
      ? '<div class="block-title">طلباتي <small>مستنية الإدارة</small></div><div class="panel log-list">' +
        openRequests(data).filter(function (row) { return row.teacher === teacher.name; }).map(function (row) {
          const session = findSession(data, row.sessionId);
          return '<div class="log-row"><span>' + (session ? session.subject + ' — ' + session.grade : 'طلب') + ' · ' + row.text + '</span><small>مستني الإدارة</small></div>';
        }).join('') + '</div>'
      : '') +
    '<p class="form-hint" style="margin-top:14px">الحسابات والمدفوعات مش ظاهرة هنا. لو محتاج تفاصيل مالية كلم إدارة المركز.</p>';

  byId('teacher-out').hidden = false;

  byId('teacher').querySelectorAll('[data-session]').forEach(function (button) {
    button.addEventListener('click', function () {
      sessionId = button.dataset.session;
      renderDashboard();
    });
  });

  let noteStudent = null;

  byId('teacher').querySelectorAll('[data-note]').forEach(function (button) {
    button.addEventListener('click', function () {
      noteStudent = findStudent(data, button.dataset.note);
      byId('note-box').hidden = false;
      byId('note-name').textContent = 'ملاحظة على ' + noteStudent.name;
      byId('note-text').value = '';
      byId('note-text').focus();
    });
  });

  byId('note-cancel').addEventListener('click', function () {
    byId('note-box').hidden = true;
    noteStudent = null;
  });

  byId('note-save').addEventListener('click', function () {
    const text = byId('note-text').value.trim();

    if (!noteStudent || !text) {
      showToast('اكتب الملاحظة الأول');
      return;
    }

    addStudentNote(data, noteStudent.id, teacher.name + ': ' + text);
    byId('note-box').hidden = true;
    noteStudent = null;
    renderDashboard();
    showToast('اتحفظت الملاحظة');
  });

  byId('teacher').querySelectorAll('[data-ask]').forEach(function (button) {
    button.addEventListener('click', function () {
      const session = findSession(data, button.dataset.ask);
      const text = window.prompt('اكتب سبب طلب التأجيل والوقت المقترح لحصة ' + session.subject + ' ' + session.grade + ':');

      if (!text || !text.trim()) {
        return;
      }

      addTeacherRequest(data, {
        teacher: teacher.name,
        sessionId: session.id,
        kind: 'reschedule',
        text: text.trim()
      });
      renderDashboard();
      showToast('طلبك وصل للإدارة');
    });
  });

  byId('teacher').querySelectorAll('[data-present]').forEach(function (button) {
    button.addEventListener('click', function () {
      setAttendance(data, button.dataset.present, true);
      renderDashboard();
      showToast('تم تسجيل الحضور');
    });
  });

  byId('teacher').querySelectorAll('[data-absent]').forEach(function (button) {
    button.addEventListener('click', function () {
      setAttendance(data, button.dataset.absent, false);
      renderDashboard();
      showToast('تم تسجيل الغياب');
    });
  });
}

function signOut() {
  sessionStorage.removeItem(CODE_KEY);
  teacher = null;
  sessionId = null;
  byId('teacher-out').hidden = true;
  renderLogin();
}

function start() {
  const saved = sessionStorage.getItem(CODE_KEY);
  const found = saved ? findTeacherByCode(data, saved) : null;

  if (found) {
    teacher = found;
    renderDashboard();
  } else {
    renderLogin();
  }

  byId('teacher-out').addEventListener('click', signOut);
}

start();
