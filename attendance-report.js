/* تقرير الانتظام: كل طالب ونسبة حضوره في الشهر، الأقل انتظامًا الأول
   عشان تشوف مين محتاج متابعة على طول. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function monthLabel(key) {
  const parts = key.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
}

function monthsWithData() {
  const keys = {};

  data.bookings.forEach(function (booking) {
    keys[String(booking.createdAt || '').slice(0, 7)] = true;
  });

  return Object.keys(keys).filter(Boolean).sort().reverse();
}

function rowsFor(monthKey) {
  const map = {};

  data.bookings.forEach(function (booking) {
    if (String(booking.createdAt || '').slice(0, 7) !== monthKey) {
      return;
    }

    const student = findStudent(data, booking.studentId);

    if (!student) {
      return;
    }

    const row = map[student.id] || (map[student.id] = {
      student: student,
      booked: 0,
      present: 0,
      absent: 0,
      unmarked: 0
    });

    row.booked = row.booked + 1;

    if (booking.attended === true) {
      row.present = row.present + 1;
    } else if (booking.attended === false) {
      row.absent = row.absent + 1;
    } else {
      row.unmarked = row.unmarked + 1;
    }
  });

  return Object.keys(map).map(function (id) {
    const row = map[id];
    const marked = row.present + row.absent;

    row.marked = marked;
    row.rate = marked ? Math.round((row.present / marked) * 100) : null;
    return row;
  });
}

function tone(rate) {
  if (rate === null) {
    return '';
  }

  if (rate < 60) {
    return 'low';
  }

  return rate < 80 ? 'mid' : '';
}

function toneLabel(rate) {
  if (rate === null) {
    return 'مفيش تسجيل';
  }

  if (rate < 60) {
    return 'محتاج متابعة';
  }

  return rate < 80 ? 'متوسط' : 'منتظم';
}

function table(rows) {
  if (!rows.length) {
    return '<div class="empty">مفيش حجوزات في الشهر ده.</div>';
  }

  return '<table><thead><tr><th>الطالب</th><th>حجز</th><th>حضر</th><th>غاب</th>' +
    '<th>نسبة الحضور</th><th>الحالة</th></tr></thead><tbody>' +
    rows.map(function (row) {
      const rate = row.rate === null ? '—' : row.rate + '%';

      return '<tr>' +
        '<td data-label="الطالب">' + row.student.name + '</td>' +
        '<td data-label="حجز">' + row.booked + '</td>' +
        '<td data-label="حضر">' + row.present + '</td>' +
        '<td data-label="غاب">' + row.absent + '</td>' +
        '<td data-label="نسبة الحضور">' + rate +
        (row.rate === null ? '' : '<div class="ar-bar"><span class="' + tone(row.rate) + '" style="width:' + row.rate + '%"></span></div>') +
        '</td>' +
        '<td data-label="الحالة">' + toneLabel(row.rate) + '</td>' +
        '</tr>';
    }).join('') + '</tbody></table>';
}

function summaryLine(rows) {
  const marked = rows.filter(function (row) { return row.rate !== null; });
  const average = marked.length
    ? Math.round(marked.reduce(function (sum, row) { return sum + row.rate; }, 0) / marked.length)
    : null;
  const weak = marked.filter(function (row) { return row.rate < 60; }).length;

  return '<p>' + rows.length + ' طالب في الشهر · ' +
    (average === null ? 'مفيش حضور متسجل' : 'متوسط الحضور ' + average + '%') +
    (weak ? ' · ' + weak + ' طالب تحت 60%' : '') + '</p>';
}

function render(monthKey) {
  const rows = rowsFor(monthKey).sort(function (a, b) {
    const ra = a.rate === null ? 101 : a.rate;
    const rb = b.rate === null ? 101 : b.rate;
    return ra - rb;
  });

  byId('ar-report').innerHTML =
    reportHeader(data, 'تقرير الانتظام', monthLabel(monthKey)) +
    '<section class="student-block">' +
    '<div>' + summaryLine(rows) + '</div>' +
    '<div class="month-picker no-print"><label for="ar-month">الشهر</label>' +
    '<select id="ar-month">' + monthsWithData().map(function (key) {
      return '<option value="' + key + '"' + (key === monthKey ? ' selected' : '') + '>' + monthLabel(key) + '</option>';
    }).join('') + '</select></div>' +
    '</section>' +
    table(rows);

  byId('ar-month').addEventListener('change', function (event) {
    const url = 'attendance-report.html?month=' + encodeURIComponent(event.target.value);
    window.history.replaceState(null, '', url);
    render(event.target.value);
  });
}

function exportCsv() {
  const monthKey = byId('ar-month').value;
  const rows = [['الطالب', 'الصف', 'حجز', 'حضر', 'غاب', 'نسبة الحضور', 'الحالة']];

  rowsFor(monthKey).forEach(function (row) {
    rows.push([
      row.student.name,
      row.student.grade,
      row.booked,
      row.present,
      row.absent,
      row.rate === null ? '' : row.rate,
      toneLabel(row.rate)
    ]);
  });

  downloadCsv('nokhba-attendance-' + monthKey + '.csv', rows);
}

function start() {
  const months = monthsWithData();
  const requested = params.get('month');
  const monthKey = requested && months.indexOf(requested) !== -1 ? requested : months[0];

  if (!monthKey) {
    byId('ar-report').innerHTML = reportHeader(data, 'تقرير الانتظام', '') +
      '<div class="empty">مفيش بيانات لسه.</div>';
    return;
  }

  render(monthKey);
  byId('ar-print').addEventListener('click', function () { window.print(); });
  byId('ar-export').addEventListener('click', exportCsv);
}

start();
