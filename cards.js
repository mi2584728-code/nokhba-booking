/* Prints the attendance cards of a whole class on one sheet.
   Reads ?grade= (empty means every grade). */

const data = loadStore();
const params = new URLSearchParams(window.location.search);

function byId(id) {
  return document.getElementById(id);
}

function grades() {
  const list = [];

  data.students.forEach(function (student) {
    if (!student.archived && list.indexOf(student.grade) === -1) {
      list.push(student.grade);
    }
  });

  return list;
}

function studentsOf(grade) {
  return data.students.filter(function (student) {
    if (student.archived) {
      return false;
    }

    return !grade || student.grade === grade;
  });
}

function cardHtml(student, index) {
  return '<article class="mini-card">' +
    '<div class="mini-head"><span class="mark">ن</span><span class="mini-centre">' + data.centre.name + '</span></div>' +
    '<div class="mini-body">' +
    '<div class="mini-text"><b>' + student.name + '</b><small>' + student.grade + '</small>' +
    '<span class="mini-code">' + codeOf(student) + '</span></div>' +
    '<canvas class="mini-qr" id="qr-' + index + '" aria-hidden="true"></canvas>' +
    '</div>' +
    '</article>';
}

function render(grade) {
  const students = studentsOf(grade);

  if (!students.length) {
    byId('cards').innerHTML = '<p class="empty">مفيش طلاب في الصف ده.</p>';
    return;
  }

  byId('cards').innerHTML =
    '<div class="mini-grid">' + students.map(cardHtml).join('') + '</div>' +
    '<p class="mini-note no-print">' + students.length + ' كارت · قص على الخطوط، والمقاس مناسب لكارت بلاستيك ٨٥×٥٤ مم.</p>';

  students.forEach(function (student, index) {
    const canvas = byId('qr-' + index);

    if (canvas) {
      drawQr(canvas, codeOf(student), 4);
    }
  });
}

function start() {
  const chosen = params.get('grade') || '';
  const list = grades();

  byId('grade-select').innerHTML =
    '<option value="">كل الصفوف</option>' +
    list.map(function (grade) {
      return '<option value="' + grade + '"' + (grade === chosen ? ' selected' : '') + '>' + grade + '</option>';
    }).join('');

  render(chosen);

  byId('grade-select').addEventListener('change', function (event) {
    const value = event.target.value;
    window.history.replaceState(null, '', 'cards.html' + (value ? '?grade=' + encodeURIComponent(value) : ''));
    render(value);
  });

  byId('print-cards').addEventListener('click', function () {
    window.print();
  });
}

start();
