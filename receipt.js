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
    ['التاريخ', shortDay(receipt.at) + ' / ' + receipt.at.slice(0, 4)],
    ['الطالب', student ? student.name : '—'],
    ['الموبايل', student ? student.phone : '—'],
    ['الصف', student ? student.grade : '—'],
    ['البيان', receipt.note + (receipt.reason ? ' · ' + receipt.reason : '')]
  ];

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

function start() {
  if (!receipt || !student) {
    byId('receipt').innerHTML = '<div class="empty">الإيصال ده مش موجود. افتحه من صفحة الطالب في لوحة الإدارة.</div>';
    return;
  }

  render();
  byId('print-receipt').addEventListener('click', function () {
    window.print();
  });
}

start();
