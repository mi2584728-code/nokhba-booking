/* الغياب حسب اليوم وحسب المدرس: نسبة الغياب من الحصص اللي اتسجل حضورها. */

let data = loadStore();
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function monthLabel(key) {
  if (key === 'all') return 'كل الشهور';
  const parts = key.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
}

function monthsWithData() {
  const keys = {};

  (data.bookings || []).forEach(function (booking) {
    const key = String(booking.createdAt || '').slice(0, 7);
    if (key) keys[key] = true;
  });

  return Object.keys(keys).sort().reverse();
}

function markedRows(monthKeyValue) {
  return (data.bookings || []).filter(function (booking) {
    if (booking.cancelled) return false;
    if (booking.attended !== true && booking.attended !== false) return false;
    if (monthKeyValue !== 'all' && String(booking.createdAt || '').slice(0, 7) !== monthKeyValue) return false;

    return true;
  });
}

function emptyBucket(label) {
  return { label: label, present: 0, absent: 0 };
}

function addRow(bucket, booking) {
  if (booking.attended === true) bucket.present += 1;
  else bucket.absent += 1;
}

function rateText(bucket) {
  const total = bucket.present + bucket.absent;

  if (!total) return '—';

  return Math.round((bucket.absent / total) * 100) + '%';
}

function renderList(buckets, title, emptyText) {
  const rows = buckets.filter(function (bucket) {
    return bucket.present + bucket.absent > 0;
  });

  if (!rows.length) {
    return '<div class="ab-block"><h2>' + title + '</h2><div class="ab-total">' + emptyText + '</div></div>';
  }

  rows.sort(function (a, b) {
    const ra = a.absent / (a.present + a.absent);
    const rb = b.absent / (b.present + b.absent);
    return rb - ra;
  });

  const total = rows.reduce(function (acc, bucket) {
    acc.present += bucket.present;
    acc.absent += bucket.absent;
    return acc;
  }, { present: 0, absent: 0 });

  return '<div class="ab-block"><h2>' + title + '</h2>' +
    rows.map(function (bucket) {
      const all = bucket.present + bucket.absent;
      return '<div class="ab-row"><div><b>' + bucket.label + '</b>' +
        '<small>حضر ' + bucket.present + ' · غاب ' + bucket.absent + ' من ' + all + '</small></div>' +
        '<span class="ab-rate' + (bucket.absent / all <= 0.15 ? ' ok' : '') + '">' + rateText(bucket) + '</span>' +
        '</div>';
    }).join('') +
    '<div class="ab-total">الإجمالي: حضر ' + total.present + ' · غاب ' + total.absent +
    ' · نسبة الغياب ' + rateText(total) + '</div>' +
    '</div>';
}

let currentMonth = 'all';

function render(monthKeyValue) {
  currentMonth = monthKeyValue;

  const rows = markedRows(monthKeyValue);
  const byDay = {};
  const byTeacher = {};

  for (let i = 0; i < 7; i += 1) {
    byDay[i] = emptyBucket(formatDay(i));
  }

  rows.forEach(function (booking) {
    const session = findSession(data, booking.sessionId);

    if (!session) return;

    if (!byDay[session.day]) byDay[session.day] = emptyBucket(formatDay(session.day));
    addRow(byDay[session.day], booking);

    const teacher = session.teacher || 'بدون مدرس';
    if (!byTeacher[teacher]) byTeacher[teacher] = emptyBucket(teacher);
    addRow(byTeacher[teacher], booking);
  });

  byId('ab-month').textContent = monthLabel(monthKeyValue) + ' · ' + rows.length + ' حضور مسجل';

  byId('ab-pick').innerHTML = ['all'].concat(monthsWithData()).map(function (key) {
    return '<a href="absences.html?month=' + key + '"' + (key === monthKeyValue ? ' class="on"' : '') + '>' +
      monthLabel(key) + '</a>';
  }).join('');

  byId('ab-body').innerHTML =
    renderList(Object.keys(byDay).map(function (key) { return byDay[key]; }), 'حسب يوم الأسبوع', 'مفيش حضور مسجل في الفترة دي.') +
    renderList(Object.keys(byTeacher).map(function (key) { return byTeacher[key]; }), 'حسب المدرس', 'مفيش بيانات مدرسين في الفترة دي.');
}

byId('ab-print').addEventListener('click', function () {
  window.print();
});

/* تنزيل جدول الغياب حسب اليوم والمدرس كـ CSV. */
byId('ab-csv').addEventListener('click', function () {
  const rows = markedRows(currentMonth);
  const byDay = {};
  const byTeacher = {};

  rows.forEach(function (booking) {
    const session = findSession(data, booking.sessionId);

    if (!session) return;

    const dayLabel = formatDay(session.day);
    const teacher = session.teacher || 'بدون مدرس';

    if (!byDay[dayLabel]) byDay[dayLabel] = emptyBucket(dayLabel);
    addRow(byDay[dayLabel], booking);

    if (!byTeacher[teacher]) byTeacher[teacher] = emptyBucket(teacher);
    addRow(byTeacher[teacher], booking);
  });

  const csv = [['النوع', 'الاسم', 'حضر', 'غاب', 'نسبة الغياب']];

  Object.keys(byDay).forEach(function (key) {
    const bucket = byDay[key];
    csv.push(['يوم', bucket.label, bucket.present, bucket.absent, rateText(bucket)]);
  });

  Object.keys(byTeacher).forEach(function (key) {
    const bucket = byTeacher[key];
    csv.push(['مدرس', bucket.label, bucket.present, bucket.absent, rateText(bucket)]);
  });

  downloadCsv('absences-' + currentMonth + '.csv', csv);
});

const initial = new URLSearchParams(location.search).get('month');
render(initial && (initial === 'all' || monthsWithData().indexOf(initial) !== -1) ? initial : 'all');
