/* أرشيف التقارير: نسخ التقارير الشهرية المحفوظة + تقارير الطلبة،
   وبحث واحد يفلتر الاتنين بالشهر أو باسم الطالب. */

const data = loadStore();
const SNAP_KEY = 'nokhba_month_snapshots';

function byId(id) {
  return document.getElementById(id);
}

function esc(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function toast(message) {
  const box = byId('toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { box.hidden = true; }, 2200);
}

function snapshots() {
  try {
    const list = JSON.parse(localStorage.getItem(SNAP_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function writeSnapshots(list) {
  localStorage.setItem(SNAP_KEY, JSON.stringify(list));
}

function term() {
  return byId('arc-search').value.trim();
}

function whenLabel(iso) {
  const at = new Date(iso);

  if (isNaN(at.getTime())) {
    return '';
  }

  return at.getDate() + '/' + (at.getMonth() + 1) + ' · ' +
    String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
}

function renderMonths() {
  const search = term();
  const list = snapshots().filter(function (row) {
    return !search || (row.label || '').indexOf(search) !== -1 || (row.month || '').indexOf(search) !== -1;
  });

  if (!list.length) {
    byId('arc-months').innerHTML = '<div class="arc-empty">' +
      (snapshots().length ? 'مفيش نسخة محفوظة بالبحث ده.' : 'مفيش نسخ محفوظة. افتح التقرير الشهري واضغط «احفظ نسخة».') +
      '</div>';
    return;
  }

  byId('arc-months').innerHTML = list.map(function (row) {
    return '<div class="arc-row">' +
      '<div><b>' + esc(row.label || row.month) + '</b><small>محفوظة ' + whenLabel(row.at) + '</small></div>' +
      '<div class="arc-side">' +
      '<button class="arc-btn" type="button" data-open="' + row.id + '">افتح</button>' +
      '<a class="arc-btn ghost" href="monthly.html?month=' + encodeURIComponent(row.month) + '">الشهر</a>' +
      '<button class="arc-btn warn" type="button" data-drop="' + row.id + '">حذف</button>' +
      '</div></div>';
  }).join('');

  bindMonths();
}

function bindMonths() {
  byId('arc-months').querySelectorAll('[data-open]').forEach(function (button) {
    button.addEventListener('click', function () {
      openSnapshot(button.dataset.open);
    });
  });

  byId('arc-months').querySelectorAll('[data-drop]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!window.confirm('هتتمسح النسخة المحفوظة دي. تأكيد؟')) {
        return;
      }

      writeSnapshots(snapshots().filter(function (row) { return row.id !== button.dataset.drop; }));
      renderMonths();
      toast('اتمسحت النسخة');
    });
  });
}

function openSnapshot(id) {
  const snap = snapshots().find(function (row) { return row.id === id; });

  if (!snap) {
    toast('النسخة مش موجودة');
    return;
  }

  byId('arc-viewer').innerHTML =
    '<div class="sheet" id="arc-sheet">' + snap.html + '</div>';

  byId('arc-viewer').scrollIntoView({ behavior: 'smooth', block: 'start' });
  toast('بتشوف نسخة ' + (snap.label || snap.month));
}

function renderStudents() {
  const search = term();
  const list = data.students.filter(function (student) {
    if (!search) {
      return true;
    }

    return (student.name + ' ' + student.phone + ' ' + codeOf(student)).indexOf(search) !== -1;
  }).slice(0, 30);

  if (!list.length) {
    byId('arc-students').innerHTML = '<div class="arc-empty">مفيش طالب بالبحث ده.</div>';
    return;
  }

  byId('arc-students').innerHTML = list.map(function (student) {
    return '<div class="arc-row">' +
      '<div><b>' + esc(student.name) + '</b><small>' + esc(student.grade) + ' · ' + esc(student.phone) +
      ' · كود ' + esc(codeOf(student)) + '</small></div>' +
      '<div class="arc-side">' +
      '<a class="arc-btn" href="report.html?student=' + encodeURIComponent(student.id) + '">تقرير شهري</a>' +
      '<a class="arc-btn ghost" href="weekly.html?student=' + encodeURIComponent(student.id) + '">أسبوعي</a>' +
      '<a class="arc-btn ghost" href="file.html?student=' + encodeURIComponent(student.id) + '">الملف</a>' +
      '</div></div>';
  }).join('');
}

function render() {
  renderMonths();
  renderStudents();
}

function start() {
  render();
  byId('arc-search').addEventListener('input', render);
  byId('arc-print').addEventListener('click', function () { window.print(); });
}

start();
