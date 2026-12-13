/* بحث شامل: اسم طالب، رقم تليفون، كود، مادة/صف/مدرس، أو رقم إيصال — وكله في مكان واحد. */

let data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function norm(value) {
  return String(value == null ? '' : value)
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ًٌٍَُِّْـ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' ج.م';
}

function rowHtml(href, title, sub, tag) {
  return '<a class="gs-row" href="' + href + '">' +
    '<div><b>' + title + '</b><small>' + sub + '</small></div>' +
    '<span>' + tag + '</span></a>';
}

function searchStudents(q) {
  const hits = data.students.filter(function (student) {
    if (student.archived) return false;

    return norm(student.name).indexOf(q) !== -1 ||
      norm(student.phone).indexOf(q) !== -1 ||
      norm(student.code).indexOf(q) !== -1 ||
      norm(student.school).indexOf(q) !== -1;
  });

  if (!hits.length) return '';

  return '<div class="gs-group"><h2>طلبة · ' + hits.length + '</h2>' +
    hits.slice(0, 12).map(function (student) {
      const balance = studentBalance(data, student.id);

      return rowHtml(
        'file.html?student=' + encodeURIComponent(student.id),
        student.name,
        (student.grade || '') + (student.phone ? ' · ' + student.phone : ''),
        balance.due > 0 ? 'باقي ' + money(balance.due) : 'مسدد'
      );
    }).join('') + '</div>';
}

function searchSessions(q) {
  const hits = data.sessions.filter(function (session) {
    if (session.archived) return false;

    return norm(session.subject).indexOf(q) !== -1 ||
      norm(session.grade).indexOf(q) !== -1 ||
      norm(session.teacher).indexOf(q) !== -1;
  });

  if (!hits.length) return '';

  return '<div class="gs-group"><h2>حصص · ' + hits.length + '</h2>' +
    hits.slice(0, 12).map(function (session) {
      const seats = bookingsOfSession(data, session.id).filter(function (booking) {
        return !booking.cancelled;
      }).length;

      return rowHtml(
        'timetable.html',
        session.subject + ' — ' + session.grade,
        formatDay(session.day) + ' · ' + session.time + ' · ' + session.teacher,
        'محجوز ' + seats
      );
    }).join('') + '</div>';
}

function searchTeachers(q) {
  const names = [];

  data.sessions.forEach(function (session) {
    if (!session.archived && session.teacher && norm(session.teacher).indexOf(q) !== -1 &&
      names.indexOf(session.teacher) === -1) {
      names.push(session.teacher);
    }
  });

  if (!names.length) return '';

  return '<div class="gs-group"><h2>مدرسين · ' + names.length + '</h2>' +
    names.map(function (name) {
      const count = data.sessions.filter(function (session) {
        return !session.archived && session.teacher === name;
      }).length;

      return rowHtml('teachers.html', name, 'بيدرّس ' + count + ' حصة', 'المدرسين');
    }).join('') + '</div>';
}

function searchReceipts(q) {
  const hits = (data.receipts || []).filter(function (receipt) {
    return norm(receipt.no).indexOf(q) !== -1 ||
      norm(receipt.note).indexOf(q) !== -1 ||
      norm(receipt.reason).indexOf(q) !== -1;
  });

  if (!hits.length) return '';

  return '<div class="gs-group"><h2>إيصالات · ' + hits.length + '</h2>' +
    hits.slice(0, 12).map(function (receipt) {
      const student = findStudent(data, receipt.studentId);

      return rowHtml(
        'receipt.html?no=' + encodeURIComponent(receipt.no),
        'إيصال ' + receipt.no + (student ? ' · ' + student.name : ''),
        (receipt.note || '') + ' · ' + money(receipt.amount),
        receipt.at || ''
      );
    }).join('') + '</div>';
}

/* آخر نتيجة واحدة ظهرت في البحث — بنستخدمها لما يدوس إنتر. */
let singleHref = null;

function render() {
  data = loadStore(); /* نقرا البيانات من جديد عشان أي حجز أو إيصال اتضاف في تاب تاني يظهر */
  const raw = byId('gs-q').value;
  const q = norm(raw);
  const body = byId('gs-body');

  singleHref = null;

  if (q.length < 2) {
    byId('gs-sum').textContent = '';
    byId('gs-hint').textContent = 'لو النتيجة واحدة بس، زرار إنتر بينقلك عليها على طول.';
    body.innerHTML = '<div class="gs-empty">اكتب حرفين على الأقل عشان البحث يبدأ. البحث بيغطي الطلبة والحصص والمدرسين والإيصالات.</div>';
    return;
  }

  const groups = [
    searchStudents(q),
    searchSessions(q),
    searchTeachers(q),
    searchReceipts(q)
  ].filter(function (block) { return block; });

  if (!groups.length) {
    byId('gs-sum').textContent = '';
    byId('gs-hint').textContent = 'لو النتيجة واحدة بس، زرار إنتر بينقلك عليها على طول.';
    body.innerHTML = '<div class="gs-empty">مفيش حاجة بالاسم «' + raw + '» في الطلبة ولا الحصص ولا المدرسين ولا الإيصالات.<br>' +
      'جرّب جزء من الاسم أو أول ٤ أرقام من التليفون.</div>';
    return;
  }

  const html = groups.join('');
  const total = html.split('class="gs-row"').length - 1;
  const firstHref = (html.match(/class="gs-row" href="([^"]+)"/) || [])[1] || null;

  singleHref = total === 1 ? firstHref : null;

  byId('gs-sum').textContent = total + ' نتيجة لـ «' + raw + '»';
  byId('gs-hint').textContent = singleHref
    ? 'نتيجة واحدة — إنتر بينقلك عليها.'
    : 'لو النتيجة واحدة بس، زرار إنتر بينقلك عليها على طول.';
  body.innerHTML = html;
}

/* إنتر: لو فيه نتيجة واحدة بس، ننقله عليها بدل ما يدوس على صف لوحده. */
byId('gs-form').addEventListener('submit', function (event) {
  event.preventDefault();
  render();

  if (singleHref) {
    window.location.href = singleHref;
  }
});

byId('gs-q').addEventListener('input', function () {
  clearTimeout(render.timer);
  render.timer = setTimeout(render, 180);
});

render();
