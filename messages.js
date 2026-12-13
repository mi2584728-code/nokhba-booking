/* رسائل جاهزة: تختار طالب ونوع الرسالة، النص بيتكتب من بيانات المركز نفسها
   (مفيش نص مخترع)، وتقدر تفتح واتساب أو تنسخ النص. */

const data = loadStore();

let chosenStudent = null;
let chosenCase = '';

const CASES = [
  { key: 'welcome', label: 'ترحيب' },
  { key: 'reminder', label: 'تذكير بحصة' },
  { key: 'absence', label: 'غياب' },
  { key: 'arrears', label: 'متأخرات' }
];

function byId(id) {
  return document.getElementById(id);
}

function toast(message) {
  const box = byId('toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { box.hidden = true; }, 2000);
}

function latestBooking(student) {
  const rows = bookingsOfStudent(data, student.id);

  return rows.length ? rows[rows.length - 1] : null;
}

function messageFor(student, kind) {
  const booking = latestBooking(student);

  if (kind === 'welcome') {
    return welcomeMessage(data, student);
  }

  if (kind === 'reminder') {
    return booking ? reminderMessage(data, booking) : 'مفيش حجز للطالب ده لسه، فمفيش حصة أذكّره بيها.';
  }

  if (kind === 'absence') {
    const absent = bookingsOfStudent(data, student.id).filter(function (row) {
      return row.attended === false;
    });

    if (!absent.length) {
      return 'الطالب مفيش عليه غياب مسجل.';
    }

    return absenceMessage(data, absent[absent.length - 1]);
  }

  if (kind === 'arrears') {
    const balance = studentBalance(data, student.id);

    if (balance.due <= 0) {
      return 'الطالب مفيش عليه متأخرات.';
    }

    return paymentReminderMessage(data, student);
  }

  return '';
}

function recordSend(student, kind) {
  if (kind === 'reminder') {
    logReminder(data, student.id, 'reminder');
  } else if (kind === 'arrears') {
    logReminder(data, student.id, 'payment');
  } else if (kind === 'absence') {
    const absent = bookingsOfStudent(data, student.id).filter(function (row) {
      return row.attended === false;
    });

    if (absent.length) {
      logAbsenceAlert(data, absent[absent.length - 1]);
    }
  } else {
    logAction(data, 'message', 'رسالة ترحيب لـ ' + student.name);
  }
}

function renderStudents() {
  const term = byId('m-search').value.trim();
  const list = data.students.filter(function (student) {
    if (student.archived) {
      return false;
    }

    if (!term) {
      return true;
    }

    return (student.name + ' ' + student.phone + ' ' + codeOf(student)).indexOf(term) !== -1;
  }).slice(0, 12);

  byId('m-students').innerHTML = list.length
    ? list.map(function (student) {
      return '<div class="m-row" data-pick="' + student.id + '">' +
        '<div><b>' + student.name + '</b><small>' + student.grade + ' · ' + student.phone + '</small></div>' +
        '<small>' + codeOf(student) + '</small>' +
        '</div>';
    }).join('')
    : '<div class="m-hint">مفيش طالب بالاسم ده.</div>';

  byId('m-students').querySelectorAll('[data-pick]').forEach(function (row) {
    row.addEventListener('click', function () {
      chosenStudent = findStudent(data, row.dataset.pick);
      renderCases();
      renderMessage();
    });
  });
}

function renderCases() {
  byId('m-cases').innerHTML = CASES.map(function (item) {
    return '<button class="m-case' + (item.key === chosenCase ? ' is-on' : '') +
      '" type="button" data-case="' + item.key + '">' + item.label + '</button>';
  }).join('');

  byId('m-cases').querySelectorAll('[data-case]').forEach(function (button) {
    button.addEventListener('click', function () {
      chosenCase = button.dataset.case;
      renderCases();
      renderMessage();
    });
  });
}

function renderMessage() {
  const title = byId('m-title');
  const body = byId('m-body');
  const status = byId('m-status');
  const send = byId('m-send');
  const copy = byId('m-copy');

  if (!chosenStudent) {
    title.textContent = 'اختار طالب الأول';
    body.value = '';
    status.textContent = '';
    send.hidden = true;
    copy.hidden = true;
    return;
  }

  title.textContent = chosenStudent.name;

  if (!chosenCase) {
    body.value = '';
    status.textContent = 'اختار نوع الرسالة.';
    send.hidden = true;
    copy.hidden = true;
    return;
  }

  const text = messageFor(chosenStudent, chosenCase);
  body.value = text;

  const ready = text.indexOf('مفيش') !== 0 && text.indexOf('الطالب مفيش') !== 0;
  send.hidden = !ready;
  copy.hidden = !ready;

  if (!ready) {
    status.textContent = text;
    return;
  }

  const sentToday = reminderSentToday(data, chosenStudent.id,
    chosenCase === 'arrears' ? 'payment' : chosenCase === 'reminder' ? 'reminder' : chosenCase);

  status.textContent = sentToday ? 'اتبعت للطالب ده النهاردة قبل كده.' : 'جاهزة للإرسال.';
}

function sendNow() {
  if (!chosenStudent || !chosenCase) {
    return;
  }

  const text = messageFor(chosenStudent, chosenCase);

  if (!text || text.indexOf('مفيش') === 0) {
    return;
  }

  if (messageCapReached(data)) {
    toast(messageCapText(data));
    return;
  }

  recordSend(chosenStudent, chosenCase);
  window.open(whatsappLink(chosenStudent.phone, text), '_blank');
  renderMessage();
  toast('اتفتحت رسالة واتساب واتسجلت');
}

function copyNow() {
  const body = byId('m-body');

  if (!body.value) {
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(body.value).then(function () {
      toast('اتنسخ النص');
    }, function () {
      body.select();
      toast('اختار النص وانسخه');
    });
    return;
  }

  body.select();
  toast('اختار النص وانسخه');
}

function start() {
  renderStudents();
  renderCases();
  renderMessage();

  byId('m-search').addEventListener('input', renderStudents);
  byId('m-send').addEventListener('click', function (event) {
    event.preventDefault();
    sendNow();
  });
  byId('m-copy').addEventListener('click', copyNow);
}

start();
