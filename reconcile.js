/* كشف المطابقة اليومي: إيصالات يوم واحد مجمّعة بطريقة الدفع، ومعاها الإجمالي والعدد. */

let data = loadStore();
let day = new URLSearchParams(location.search).get('day') || todayKey();

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' ج.م';
}

function receiptsOfDay(dayKey) {
  return (data.receipts || [])
    .filter(function (receipt) {
      return String(receipt.at || '').slice(0, 10) === dayKey;
    })
    .sort(function (a, b) {
      return String(a.no).localeCompare(String(b.no));
    });
}

function dayTotals(rows) {
  const totals = {};

  rows.forEach(function (receipt) {
    const key = receipt.method || 'cash';

    if (!totals[key]) totals[key] = { count: 0, amount: 0 };
    totals[key].count += 1;
    totals[key].amount += Number(receipt.amount) || 0;
  });

  return totals;
}

function render() {
  const rows = receiptsOfDay(day);
  const totals = dayTotals(rows);
  const methods = Object.keys(totals).map(function (key) {
    return { key: key, label: payMethodLabel(key), count: totals[key].count, amount: totals[key].amount };
  });
  const sum = rows.reduce(function (acc, receipt) {
    return acc + (Number(receipt.amount) || 0);
  }, 0);

  byId('rc-date').value = day;
  byId('rc-day').textContent = shortDay(day) + '/' + day.slice(0, 4) + ' · ' + rows.length + ' إيصال';

  const methodRows = methods.map(function (row) {
    return '<div class="rc-method"><span>' + row.label + ' <small>(' + row.count + ')</small></span>' +
      '<b>' + money(row.amount) + '</b></div>';
  }).join('');

  const list = rows.map(function (receipt) {
    const student = findStudent(data, receipt.studentId);

    return '<div class="rc-row">' +
      '<div><b>' + receipt.no + '</b>' +
      '<small>' + (student ? student.name : 'طالب محذوف') + ' · ' + receipt.note +
      (receipt.reason ? ' · ' + receipt.reason : '') + '</small></div>' +
      '<div><b>' + money(receipt.amount) + '</b>' +
      '<small>' + payMethodLabel(receipt.method) + '</small></div>' +
      '</div>';
  }).join('');

  byId('rc-body').innerHTML =
    '<div class="rc-sum">' +
    '<div><b>' + money(sum) + '</b><small>إجمالي اليوم</small></div>' +
    '<div><b>' + rows.length + '</b><small>عدد الإيصالات</small></div>' +
    '<div><b>' + methods.length + '</b><small>طرق دفع مستخدمة</small></div>' +
    '</div>' +
    (methods.length
      ? '<div class="rc-methods">' + methodRows + '</div>'
      : '<div class="rc-empty">مفيش إيصالات في اليوم ده.</div>') +
    (rows.length ? '<div class="rc-rows">' + list + '</div>' : '');
}

byId('rc-date').addEventListener('change', function () {
  day = byId('rc-date').value || todayKey();
  render();
});

byId('rc-today').addEventListener('click', function () {
  day = todayKey();
  render();
});

byId('rc-print').addEventListener('click', function () {
  window.print();
});

/* تنزيل إيصالات اليوم كملف CSV يفتح في إكسل. */
byId('rc-csv').addEventListener('click', function () {
  const rows = receiptsOfDay(day);
  const csv = [['رقم الإيصال', 'الطالب', 'البيان', 'طريقة الدفع', 'المبلغ', 'التاريخ']];

  rows.forEach(function (receipt) {
    const student = findStudent(data, receipt.studentId);

    csv.push([
      receipt.no,
      student ? student.name : '',
      receipt.note + (receipt.reason ? ' - ' + receipt.reason : ''),
      payMethodLabel(receipt.method),
      receipt.amount,
      receipt.at
    ]);
  });

  downloadCsv('receipts-' + day + '.csv', csv);
});

render();
