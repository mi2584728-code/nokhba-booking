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
