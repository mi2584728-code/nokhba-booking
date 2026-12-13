/* صفحة النسخ الاحتياطي: بتعرض النسخ المحفوظة وتسمح بالاسترجاع. */

let data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function render() {
  const dates = backupDates();

  byId('bk-sub').textContent = dates.length
    ? dates.length + ' نسخة محفوظة · آخر نسخة ' + dates[0]
    : 'مفيش نسخ محفوظة لسه';

  if (!dates.length) {
    byId('bk-list').innerHTML = '<div class="bk-empty">لسه مفيش نسخ. اضغط «خد نسخة دلوقتي» وهتتحفظ نسخة بتاريخ النهاردة.</div>';
    return;
  }

  byId('bk-list').innerHTML = dates.map(function (date) {
    const snapshot = readSnapshot(date);
    const summary = snapshotSummary(snapshot);

    return '<div class="bk-card"><b>' + date + '</b>' +
      '<small>' + summary.students + ' طالب · ' + summary.sessions + ' حصة · ' +
      summary.bookings + ' حجز · ' + summary.receipts + ' إيصال</small>' +
      '<div class="bk-acts">' +
      '<button class="small-btn" type="button" data-restore-backup="' + date + '">استرجاع النسخة دي</button>' +
      '</div></div>';
  }).join('');

  byId('bk-list').querySelectorAll('[data-restore-backup]').forEach(function (button) {
    button.addEventListener('click', function () {
      const date = button.dataset.restoreBackup;
      const sure = window.confirm('هترجع البيانات لنسخة ' + date + '؟ الوضع الحالي هيتحفظ كنسخة قبل الاسترجاع.');

      if (!sure) return;

      const result = restoreSnapshot(date);

      if (result.error) {
        window.alert(result.error);
        return;
      }

      data = loadStore();
      render();
      window.alert('رجعت بيانات ' + date + ' (' + result.students + ' طالب).');
    });
  });
}

byId('bk-now').addEventListener('click', function () {
  takeDailySnapshot(loadStore(), true);
  render();
});

render();
