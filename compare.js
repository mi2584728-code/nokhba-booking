/* Two months side by side. Reads ?a=YYYY-MM&b=YYYY-MM. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(value).toLocaleString('en-US') + ' ج.م';
}

function monthLabel(key) {
  const parts = key.split('-');
  return monthNames[Number(parts[1]) - 1] + ' ' + parts[0];
}

function shiftMonth(key, delta) {
  const parts = key.split('-');
  let year = Number(parts[0]);
  let month = Number(parts[1]) + delta;

  while (month > 12) {
    month = month - 12;
    year = year + 1;
  }

  while (month < 1) {
    month = month + 12;
    year = year - 1;
  }

  return year + '-' + String(month).padStart(2, '0');
}

function changeText(current, previous) {
  if (!previous) {
    return '—';
  }

  const diff = current - previous;

  if (diff === 0) {
    return 'زي الشهر التاني';
  }

  return (diff > 0 ? '▲ ' : '▼ ') + Math.abs(diff).toLocaleString('en-US');
}

function row(label, first, second, isMoney) {
  const fmt = isMoney ? money : function (value) { return String(value); };

  return '<tr>' +
    '<td data-label="البند">' + label + '</td>' +
    '<td data-label="الشهر الأول">' + fmt(first) + '</td>' +
    '<td data-label="الشهر التاني">' + fmt(second) + '</td>' +
    '<td data-label="الفرق">' + changeText(second, first) + '</td>' +
    '</tr>';
}

function render(firstKey, secondKey) {
  const months = monthsWithData(data);
  const first = centreMonthSummary(data, firstKey);
  const second = centreMonthSummary(data, secondKey);

  const list = months.slice();

  [firstKey, secondKey].forEach(function (key) {
    if (list.indexOf(key) === -1) {
      list.push(key);
    }
  });

  list.sort().reverse();

  const options = function (selected) {
    return list.map(function (key) {
      return '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + monthLabel(key) + '</option>';
    }).join('');
  };

  byId('compare').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>مقارنة شهرين</h1><p>' + monthLabel(firstKey) + ' و' + monthLabel(secondKey) + '</p></div>' +
    '</header>' +

    '<div class="month-picker no-print">' +
    '<label for="month-a">الشهر الأول</label><select id="month-a">' + options(firstKey) + '</select>' +
    '<label for="month-b">الشهر التاني</label><select id="month-b">' + options(secondKey) + '</select>' +
    '</div>' +

    '<table><thead><tr><th>البند</th><th>' + monthLabel(firstKey) + '</th><th>' + monthLabel(secondKey) + '</th><th>الفرق</th></tr></thead><tbody>' +
    row('حجوزات', first.rows.length, second.rows.length) +
    row('محصل', first.collected, second.collected, true) +
    row('مستحق', first.charged, second.charged, true) +
    row('متأخرات', first.overdueTotal, second.overdueTotal, true) +
    row('طلبة جداد', first.newStudents, second.newStudents) +
    row('نسبة الحضور', first.attendanceRate || 0, second.attendanceRate || 0) +
    '</tbody></table>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';

  const selectA = byId('month-a');
  const selectB = byId('month-b');

  const go = function () {
    const url = 'compare.html?a=' + selectA.value + '&b=' + selectB.value;
    window.history.replaceState(null, '', url);
    render(selectA.value, selectB.value);
  };

  selectA.addEventListener('change', go);
  selectB.addEventListener('change', go);
}

function start() {
  const months = monthsWithData(data);
  const newest = months[0] || todayKey().slice(0, 7);
  const older = shiftMonth(newest, -1);
  const firstKey = params.get('a') || older;
  const secondKey = params.get('b') || newest;

  render(firstKey, secondKey);

  byId('print-compare').addEventListener('click', function () {
    window.print();
  });
}

start();
