/* Weekly attendance sheet: every student on one printable page for the week.
   Reads ?week= (the Saturday the week starts on); defaults to the current week. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);
const start = params.get('week') || weekStartKey();
const end = weekEndKey(start);

const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5];

function byId(id) {
  return document.getElementById(id);
}

function dayOf(dateKey) {
  return new Date(dateKey + 'T12:00:00').getDay();
}

function inWeek(dateKey) {
  return dateKey >= start && dateKey <= end;
}

function marksFor(student) {
  const marks = {};

  bookingsOfStudent(data, student.id).forEach(function (booking) {
    if (!inWeek(booking.createdAt)) {
      return;
    }

    const day = dayOf(booking.createdAt);
    const state = booking.attended === true ? 'present' : booking.attended === false ? 'absent' : 'waiting';

    /* Two sessions on the same day: present wins over waiting, absent stays visible. */
    if (marks[day] === 'present' || (marks[day] === 'waiting' && state !== 'absent')) {
      return;
    }

    marks[day] = state;
  });

  return marks;
}

function cell(state) {
  if (state === 'present') {
    return '<td class="is-present">حاضر</td>';
  }

  if (state === 'absent') {
    return '<td class="is-absent">غايب</td>';
  }

  if (state === 'waiting') {
    return '<td class="is-waiting">—</td>';
  }

  return '<td></td>';
}

function render() {
  const students = data.students.filter(function (student) { return !student.archived; });

  const rows = students.map(function (student) {
    const marks = marksFor(student);
    const cells = DAY_ORDER.map(function (day) { return cell(marks[day]); }).join('');

    return '<tr><td>' + student.name + '<br><small>' + student.grade + '</small></td>' + cells + '</tr>';
  }).join('');

  byId('sheet').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>كشف الحضور الأسبوعي</h1><p>' + shortDay(start) + ' — ' + shortDay(end) + '</p></div>' +
    '</header>' +
    '<table class="sheet-grid">' +
    '<thead><tr><th>الطالب</th>' +
    DAY_ORDER.map(function (day) { return '<th>' + formatDay(day) + '</th>'; }).join('') +
    '</tr></thead><tbody>' + rows + '</tbody></table>' +
    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(todayKey()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';
}

function start_() {
  render();

  byId('print-sheet').addEventListener('click', function () {
    window.print();
  });
}

start_();
