/* استيراد طلبة من ملف CSV: مراجعة كل سطر الأول (اسم/رقم/صف) وبعدين الإضافة.
   الصفوف الغلط أو المكررة بتظهر بسببها ومابتتضافش. */

const data = loadStore();
let rows = [];

function byId(id) {
  return document.getElementById(id);
}

function note(text, isError) {
  const box = byId('import-note');
  box.textContent = text;
  box.hidden = false;
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

/* CSV بسيط: فواصل وجمل بين علامات تنصيص، وسطر عنوان بيتشال. */
function parseCsv(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
    .filter(function (line) { return line.trim() !== ''; });

  return lines.map(function (line) {
    const cells = [];
    let cell = '';
    let quoted = false;

    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];

      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          quoted = false;
        } else {
          cell += ch;
        }
        continue;
      }

      if (ch === '"') {
        quoted = true;
      } else if (ch === ',' || ch === ';' || ch === '\t') {
        cells.push(cell.trim());
        cell = '';
      } else {
        cell += ch;
      }
    }

    cells.push(cell.trim());
    return cells;
  }).filter(function (cells) {
    const first = String(cells[0] || '').toLowerCase();
    return !(first === 'الاسم' || first === 'name' || first === 'اسم الطالب');
  });
}

function check(cells) {
  const name = String(cells[0] || '').replace(/\s+/g, ' ').trim();
  const phone = String(cells[1] || '').replace(/[^0-9]/g, '');
  const grade = String(cells[2] || '').trim();

  if (name.length < 3) {
    return { name: name, phone: phone, grade: grade, error: 'الاسم قصير' };
  }

  if (!/^01[0-9]{9}$/.test(phone)) {
    return { name: name, phone: phone, grade: grade, error: 'رقم الموبايل مش صح' };
  }

  if (findStudentByPhone(data, phone)) {
    return { name: name, phone: phone, grade: grade, error: 'الرقم متسجل قبل كده' };
  }

  return { name: name, phone: phone, grade: grade, error: '' };
}

function renderPreview() {
  const valid = rows.filter(function (row) { return !row.error && !row.added; });

  const body = rows.map(function (row) {
    return '<tr>' +
      '<td data-label="الاسم">' + row.name + '</td>' +
      '<td data-label="الموبايل">' + row.phone + '</td>' +
      '<td data-label="الصف">' + (row.grade || '—') + '</td>' +
      '<td data-label="الحالة">' + (row.error
        ? '<span class="tag tag-bad">' + row.error + '</span>'
        : row.added
          ? '<span class="tag tag-ok">اتضاف</span>'
          : '<span class="tag tag-ok">جاهز</span>') + '</td>' +
      '</tr>';
  }).join('');

  byId('import-preview').innerHTML = rows.length
    ? '<h3 class="month-head">مراجعة الملف <small>' + valid.length + ' جاهز من ' + rows.length + '</small></h3>' +
      '<table><thead><tr><th>الاسم</th><th>الموبايل</th><th>الصف</th><th>الحالة</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table>'
    : '';

  const button = byId('import-run');
  button.disabled = valid.length === 0;
  button.textContent = valid.length ? 'أضف ' + valid.length + ' طالب' : 'أضف الطلبة';
}

function review(text) {
  const cells = parseCsv(text);

  if (!cells.length) {
    rows = [];
    renderPreview();
    note('الملف فاضي أو مش مقروء. اتأكد إن كل سطر فيه: الاسم, الموبايل, الصف.', true);
    return;
  }

  rows = cells.map(check);
  renderPreview();
  note('اتقرأ ' + rows.length + ' سطر. راجعهم قبل الإضافة.', false);
}

function commit() {
  let added = 0;
  const failed = [];

  rows.forEach(function (row) {
    if (row.error) return;

    const result = addStudent(data, { name: row.name, phone: row.phone, grade: row.grade });

    if (result.error) {
      row.error = result.error;
      failed.push(row.name);
    } else {
      row.added = true;
      added += 1;
    }
  });

  renderPreview();

  const message = added + ' طالب اتضاف' + (failed.length ? '، و' + failed.length + ' ما اتضافوش' : '') + '.';

  note(message, failed.length > 0);
}

function start() {
  byId('import-review').addEventListener('click', function () {
    review(byId('import-text').value);
  });

  byId('import-file').addEventListener('change', function (event) {
    const file = event.target.files && event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function () {
      byId('import-text').value = String(reader.result || '');
      review(String(reader.result || ''));
    };

    reader.readAsText(file, 'utf-8');
  });

  byId('import-run').addEventListener('click', commit);
}

start();
