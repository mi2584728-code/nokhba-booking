/* Renders the card of the student named in ?code= or ?student=. */

const data = loadStore();

const params = new URLSearchParams(window.location.search);

function byId(id) {
  return document.getElementById(id);
}

function studentFromUrl() {
  const code = params.get('code');

  if (code) {
    return findStudentByCode(data, code);
  }

  return findStudent(data, params.get('student'));
}

/* Loyalty progress on the card: 8 attended sessions make the next one free. */
function loyaltyBlock(student) {
  const state = loyaltyState(data, student.id);

  if (state.attended === 0) {
    return '';
  }

  const dots = [];

  for (let i = 0; i < state.size; i++) {
    dots.push('<i class="' + (i < state.cycle ? 'is-on' : '') + '"></i>');
  }

  const label = state.available > 0
    ? 'الحصة الجاية مجانية'
    : state.cycle + ' من ' + state.size;

  return '<div class="card-loyalty' + (state.available > 0 ? ' is-free' : '') + '">' +
    '<div class="loyalty-head"><span>برنامج الولاء</span><b>' + label + '</b></div>' +
    '<div class="card-dots">' + dots.join('') + '</div>' +
    '</div>';
}

function renderCard(student) {
  byId('card').innerHTML =
    '<div class="card-head">' +
    '<span class="mark">ن</span>' +
    '<div><strong>' + data.centre.name + '</strong><small>' + data.centre.phone + '</small></div>' +
    '</div>' +
    '<h1 class="student-name">' + student.name + '</h1>' +
    '<p class="student-meta">' + student.grade + '</p>' +
    '<div class="qr-frame"><canvas id="qr-canvas"></canvas></div>' +
    '<p class="code-text">' + codeOf(student) + '</p>' +
    '<p class="code-hint">اعرض الكارت ده على المسؤول عشان يسجل حضورك.</p>' +
    loyaltyBlock(student) +
    '<div class="card-foot">' + data.centre.address + '</div>';

  drawQr(byId('qr-canvas'), codeOf(student), 8);
}

function start() {
  const student = studentFromUrl();

  if (!student) {
    byId('card').innerHTML = '<div class="missing">الكارت غير موجود. تأكد من الكود أو افتح الكارت من لوحة الإدارة.</div>';
    return;
  }

  renderCard(student);
}

start();
