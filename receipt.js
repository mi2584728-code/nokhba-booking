/* Payment receipt: one printable page per recorded payment, read by ?no=R-1001. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const receipt = findReceipt(data, params.get('no'));
const english = params.get('lang') === 'en';
const student = receipt ? findStudent(data, receipt.studentId) : null;

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function render() {
  const rows = english ? [
    ['Receipt no.', receipt.no],
    ['Date', receipt.at],
    ['Student', student ? student.name : '—'],
    ['Phone', student ? student.phone : '—'],
    ['Grade', student ? student.grade : '—'],
    ['For', receipt.note]
  ] : [
    ['رقم الإيصال', receipt.no],
    ['التاريخ', shortDay(receipt.at) + '/' + receipt.at.slice(0, 4)],
    ['الطالب', student ? student.name : '—'],
    ['الموبايل', student ? student.phone : '—'],
    ['الصف', student ? student.grade : '—'],
    ['البيان', receipt.note + (receipt.reason ? ' · ' + receipt.reason : '')]
  ];

  if (typeof payMethodLabel === 'function') {
    rows.push(english ? ['Payment method', payMethodLabel(receipt.method)] : ['طريقة الدفع', payMethodLabel(receipt.method)]);
  }

  if (receipt.dueAfter !== null) {
    rows.push(english ? ['Remaining after this payment', money(receipt.dueAfter)] : ['المتبقي بعد الدفعة', money(receipt.dueAfter)]);
  }

  byId('receipt').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>' + (english ? 'Payment receipt' : 'إيصال دفع') + '</h1><p>' + receipt.no + '</p></div>' +
    '</header>' +

    '<div class="receipt-amount"><span>' + (english ? 'Amount paid' : 'المبلغ المدفوع') + '</span><strong>' + money(receipt.amount) + '</strong></div>' +

    '<div class="receipt-rows">' +
    rows.map(function (row) {
      return '<div class="receipt-row"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>';
    }).join('') +
    '</div>' +

    (english
      ? '<p class="summary">Official receipt from ' + data.centre.name + ' for <b>' + money(receipt.amount) +
        '</b> received from <b>' + (student ? student.name : '') + '</b>. Keep this receipt for your records.</p>'
      : '<p class="summary">إيصال رسمي من ' + data.centre.name + ' باستلام مبلغ <b>' + money(receipt.amount) +
        '</b> من الطالب <b>' + (student ? student.name : '') + '</b>. احتفظ بالإيصال للمراجعة.</p>') +

    '<div class="receipt-qr"><canvas id="receipt-qr" aria-hidden="true"></canvas>' +
    '<small>امسح الكود للتحقق من الإيصال</small></div>' +

    '<div class="sign-line">' +
    '<div>' + (english ? 'Received by' : 'توقيع المستلم') + '</div>' +
    '<div>' + (english ? 'Parent signature' : 'توقيع ولي الأمر') + '</div>' +
    '</div>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  if (student) {
    byId('back-link').href = 'admin.html?student=' + encodeURIComponent(student.id);
  }

  const qrCanvas = byId('receipt-qr');

  if (qrCanvas && typeof drawQr === 'function') {
    drawQr(qrCanvas, receipt.no, 4);
  }

  document.documentElement.lang = english ? 'en' : 'ar';
  document.documentElement.dir = english ? 'ltr' : 'rtl';

  const toggle = byId('lang-toggle');

  if (toggle) {
    toggle.textContent = english ? 'عربي' : 'English';
    toggle.href = 'receipt.html?no=' + encodeURIComponent(receipt.no) + (english ? '' : '&lang=en');
  }
}


/* ---------------- طباعة حرارية 80mm ----------------
   الإيصال العادي A5. الطابعة الحرارية في الكاشير ورقها 80mm مستمر، فبنحوّل
   الصفحة لورق ضيق من غير تقسيم لصفحات، ونرجع تاني بعد الطباعة. */

function thermalStyle(on) {
  var style = byId('thermal-page');

  if (!on) {
    if (style) style.remove();
    return;
  }

  /* طول الورقة بيتقاس من الإيصال نفسه: الورق الحراري مستمر، وأي طول زيادة
     بيتحوّل ورق فاضي في الطابعة. */
  var sheet = byId('receipt');
  var px = 0;

  if (sheet && sheet.lastElementChild) {
    /* من أول الإيصال لآخر سطر، من غير بادينج الشاشة */
    px = sheet.lastElementChild.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top;
  }

  var height = px ? Math.ceil(px / (96 / 25.4)) + 4 : 140;

  if (!style) {
    style = document.createElement('style');
    style.id = 'thermal-page';
    document.head.appendChild(style);
  }

  style.textContent = '@media print { @page { size: 80mm ' + height + 'mm; margin: 3mm; } }';
}

function setThermal(on) {
  var sheet = byId('receipt');

  if (!sheet) return;

  if (on) {
    document.body.classList.add('thermal');
    sheet.setAttribute('data-print-page', 'THERMAL');
  } else {
    document.body.classList.remove('thermal');
    sheet.setAttribute('data-print-page', 'A5 8');
  }

  thermalStyle(on);

  if (typeof window.printPagesRefresh === 'function') {
    window.printPagesRefresh();
  }
}

window.setThermal = setThermal;

window.addEventListener('afterprint', function () {
  if (document.body.classList.contains('thermal')) {
    setThermal(false);
  }
});

function start() {
  if (!receipt || !student) {
    byId('receipt').innerHTML = '<div class="empty">الإيصال ده مش موجود. افتحه من صفحة الطالب في لوحة الإدارة.</div>';
    return;
  }

  render();
  byId('print-receipt').addEventListener('click', function () {
    window.print();
  });

  var thermal = byId('print-thermal');

  if (thermal) {
    thermal.addEventListener('click', function () {
      setThermal(true);
      window.print();
    });
  }
}

start();
