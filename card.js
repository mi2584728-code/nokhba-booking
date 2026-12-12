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

/* Draws the card on a canvas at phone-friendly size so it can be shared on WhatsApp. */
function downloadCardImage(student) {
  const width = 720;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  const brand = '#0f4c46';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = brand;
  ctx.fillRect(0, 0, width, 190);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Cairo, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(data.centre.name, width / 2, 92);
  ctx.font = '26px Cairo, Tahoma, sans-serif';
  ctx.fillText(data.centre.phone, width / 2, 140);

  ctx.fillStyle = '#12212b';
  ctx.font = 'bold 52px Cairo, Tahoma, sans-serif';
  ctx.fillText(student.name, width / 2, 300);
  ctx.font = '30px Cairo, Tahoma, sans-serif';
  ctx.fillStyle = '#64778a';
  ctx.fillText(student.grade, width / 2, 352);

  const qrSource = byId('qr-canvas');
  const qrSize = 420;
  const qrX = (width - qrSize) / 2;

  if (qrSource) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrSource, qrX, 410, qrSize, qrSize);
  }

  ctx.fillStyle = '#12212b';
  ctx.font = 'bold 40px Cairo, Tahoma, sans-serif';
  ctx.fillText(codeOf(student), width / 2, 900);

  ctx.fillStyle = '#64778a';
  ctx.font = '26px Cairo, Tahoma, sans-serif';
  ctx.fillText('اعرض الكارت ده على المسؤول عشان يسجل حضورك', width / 2, 960);
  ctx.fillText(data.centre.address, width / 2, 1010);

  const link = document.createElement('a');
  link.download = 'card-' + codeOf(student) + '.png';
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function start() {
  const student = studentFromUrl();

  if (!student) {
    byId('card').innerHTML = '<div class="missing">الكارت غير موجود. تأكد من الكود أو افتح الكارت من لوحة الإدارة.</div>';
    return;
  }

  renderCard(student);

  const button = byId('download-card');

  if (button) {
    button.addEventListener('click', function () {
      downloadCardImage(student);
    });
  }

  const back = byId('card-back');

  if (back) {
    back.href = 'admin.html?student=' + encodeURIComponent(student.id);
  }
}

start();
