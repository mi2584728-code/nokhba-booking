/* سجل العمليات: بحث ونوع لكل حركة اتعملت في البرنامج. */

const data = loadStore();
let kind = '';
let term = '';

function byId(id) {
  return document.getElementById(id);
}

function logRows() {
  return (data.log || []).filter(function (row) {
    if (kind && row.kind !== kind) return false;
    if (!term) return true;

    return (String(row.text || '') + ' ' + String(row.kind || '')).toLowerCase().indexOf(term) !== -1;
  });
}

function whenOf(row) {
  const at = new Date(row.at);
  return at.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' ' +
    at.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function render() {
  const rows = logRows();
  const kinds = {};

  (data.log || []).forEach(function (row) {
    if (row.kind) kinds[row.kind] = (kinds[row.kind] || 0) + 1;
  });

  byId('lg-kind').innerHTML = '<option value="">كل الأنواع (' + (data.log || []).length + ')</option>' +
    Object.keys(kinds).sort().map(function (key) {
      return '<option value="' + key + '"' + (key === kind ? ' selected' : '') + '>' + key + ' (' + kinds[key] + ')</option>';
    }).join('');

  byId('lg-sub').textContent = rows.length + ' حركة' + (rows.length !== (data.log || []).length ? ' من ' + (data.log || []).length : '');

  if (!rows.length) {
    byId('lg-body').innerHTML = '<div class="lg-empty">مفيش حركات مطابقة للبحث.</div>';
    return;
  }

  byId('lg-body').innerHTML = '<div class="lg-list">' + rows.slice(0, 200).map(function (row) {
    return '<div class="lg-row"><div><b>' + row.text + '</b>' +
      '<small>' + whenOf(row) + '</small></div>' +
      '<span class="lg-kind">' + (row.kind || 'عام') + '</span></div>';
  }).join('') + '</div>';
}

byId('lg-search').addEventListener('input', function (event) {
  term = event.target.value.trim().toLowerCase();
  render();
});

byId('lg-kind').addEventListener('change', function (event) {
  kind = event.target.value;
  render();
});

byId('lg-print').addEventListener('click', function () {
  window.print();
});

render();
