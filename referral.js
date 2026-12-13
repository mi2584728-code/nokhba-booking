/* برنامج الإحالة «جيب صاحبك».
   كل طالب ليه كود (codeOf في store.js)، وكل إحالة بتتسجل: مين جاب مين،
   إمتى، والخصم اتصرف ولا لسه. مبلغ الخصم مكتوب بكلام المدير، مش محسوب هنا. */

const data = loadStore();
data.referrals = data.referrals || [];

function byId(id) {
  return document.getElementById(id);
}

function save() {
  saveStore(data);
}

function esc(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function studentById(id) {
  return findStudent(data, id);
}

function nameOf(id) {
  const student = studentById(id);
  return student ? student.name : 'طالب محذوف';
}

function codeOfId(id) {
  const student = studentById(id);
  return student ? codeOf(student) : '—';
}

function toast(message) {
  const box = byId('toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { box.hidden = true; }, 2200);
}

function sortedStudents() {
  return data.students.slice().sort(function (a, b) {
    return a.name.localeCompare(b.name, 'ar');
  });
}

/* تقرير: مين بيجيب طلبة، وكام إحالة، وكوبون لكل واحد منهم. */
function renderReport() {
  const host = byId('ref-report');

  if (!host) return;

  const people = {};

  (data.referrals || []).forEach(function (row) {
    const line = people[row.referrerId] || { count: 0, paid: 0 };
    line.count += 1;
    if (row.paid) line.paid += 1;
    people[row.referrerId] = line;
  });

  const ids = Object.keys(people).sort(function (a, b) {
    return people[b].count - people[a].count;
  });

  if (!ids.length) {
    host.innerHTML = '<p class="ref-hint">مفيش إحالات مسجلة لسه.</p>';
    return;
  }

  const rows = ids.map(function (id) {
    const student = studentById(id);
    const line = people[id];
    const coupon = (data.discounts || []).find(function (item) {
      return item.ownerStudentId === id;
    });

    return '<div class="ref-row">' +
      '<div class="ref-main"><b>' + esc(student ? student.name : 'طالب محذوف') + '</b>' +
      '<small>' + line.count + ' إحالة · ' + line.paid + ' اتصرف خصمها</small></div>' +
      '<div class="ref-side">' +
      (coupon
        ? '<span class="code-line">' + esc(coupon.code) + '</span>'
        : '<button class="ref-btn ghost" data-coupon="' + id + '" type="button">كوبون</button>') +
      '</div></div>';
  }).join('');

  host.innerHTML = rows;

  Array.prototype.forEach.call(host.querySelectorAll('[data-coupon]'), function (button) {
    button.addEventListener('click', function () {
      const student = studentById(button.getAttribute('data-coupon'));

      if (!student) return;

      const code = issueStudentCoupon(data, student, 10);
      renderReport();
      toast('الكوبون: ' + code + ' — خصم ١٠٪ لمرة واحدة');
    });
  });
}

function renderStats() {
  const list = data.referrals;
  const people = {};
  let due = 0;

  list.forEach(function (row) {
    people[row.referrerId] = true;
    if (!row.paid) {
      due = due + 1;
    }
  });

  byId('stat-total').textContent = list.length;
  byId('stat-people').textContent = Object.keys(people).length;
  byId('stat-due').textContent = due;
}

function fillSelects() {
  const students = sortedStudents();
  const options = students.map(function (student) {
    return '<option value="' + student.id + '">' + esc(student.name) + ' · ' + codeOf(student) + '</option>';
  }).join('');

  byId('ref-referrer').innerHTML = '<option value="">اختار طالب</option>' + options;
  byId('ref-friend').innerHTML = '<option value="">اختار طالب</option>' + options;
}

function filtered() {
  const term = byId('ref-search').value.trim();

  if (!term) {
    return data.referrals.slice();
  }

  return data.referrals.filter(function (row) {
    const hay = [nameOf(row.referrerId), nameOf(row.referredId), row.code || '', row.note || ''].join(' ');
    return hay.indexOf(term) !== -1;
  });
}

function renderList() {
  const list = filtered();

  if (!list.length) {
    byId('ref-list').innerHTML = '<div class="ref-empty">مفيش إحالات مسجلة لسه.</div>';
    return;
  }

  byId('ref-list').innerHTML = list.map(function (row) {
    const status = row.paid
      ? '<span class="chip paid">الخصم اتصرف</span>'
      : '<span class="chip due">مستحق</span>';

    return '<div class="ref-row">' +
      '<div>' +
        '<b>' + esc(nameOf(row.referrerId)) + ' ← ' + esc(nameOf(row.referredId)) + '</b>' +
        '<small>كود ' + esc(codeOfId(row.referrerId)) + ' · ' + esc(row.date || row.at || '') +
        (row.note ? ' · ' + esc(row.note) : '') + '</small>' +
      '</div>' +
      '<div class="ref-side">' + status +
        '<button class="ref-btn ghost" data-toggle="' + row.id + '" type="button">' +
          (row.paid ? 'رجّع مستحق' : 'اتصرف') + '</button>' +
        '<button class="ref-btn warn" data-delete="' + row.id + '" type="button">حذف</button>' +
      '</div>' +
    '</div>';
  }).join('');

  Array.prototype.forEach.call(byId('ref-list').querySelectorAll('[data-toggle]'), function (button) {
    button.addEventListener('click', function () {
      togglePaid(button.getAttribute('data-toggle'));
    });
  });

  Array.prototype.forEach.call(byId('ref-list').querySelectorAll('[data-delete]'), function (button) {
    button.addEventListener('click', function () {
      removeReferral(button.getAttribute('data-delete'));
    });
  });
}

function register() {
  const referrerId = byId('ref-referrer').value;
  const referredId = byId('ref-friend').value;
  const date = byId('ref-date').value || todayKey();
  const note = byId('ref-note').value.trim();

  if (!referrerId || !referredId) {
    toast('اختار الطالب اللي جاب والطالب الجديد');
    return;
  }

  if (referrerId === referredId) {
    toast('ما ينفعش الطالب يجيب نفسه');
    return;
  }

  const duplicate = data.referrals.find(function (row) {
    return row.referrerId === referrerId && row.referredId === referredId;
  });

  if (duplicate) {
    toast('الإحالة دي متسجلة قبل كده');
    return;
  }

  data.referrals.unshift({
    id: 'ref-' + Date.now().toString(36),
    referrerId: referrerId,
    referredId: referredId,
    code: codeOfId(referrerId),
    date: date,
    note: note,
    paid: false,
    at: new Date().toISOString()
  });

  logAction(data, 'referral', 'إحالة: ' + nameOf(referrerId) + ' جاب ' + nameOf(referredId));
  byId('ref-note').value = '';
  byId('ref-referrer').value = '';
  byId('ref-friend').value = '';
  renderStats();
  renderReport();
  renderList();
  toast('اتسجلت الإحالة');
}

function togglePaid(id) {
  const row = data.referrals.find(function (item) { return item.id === id; });

  if (!row) {
    return;
  }

  row.paid = !row.paid;
  row.paidAt = row.paid ? new Date().toISOString() : '';

  logAction(data, 'referral', (row.paid ? 'اتصرف خصم إحالة ' : 'رجع مستحق خصم إحالة ') +
    nameOf(row.referrerId) + ' (' + nameOf(row.referredId) + ')');

  renderStats();
  renderReport();
  renderList();
}

function removeReferral(id) {
  const row = data.referrals.find(function (item) { return item.id === id; });

  if (!row) {
    return;
  }

  data.referrals = data.referrals.filter(function (item) { return item.id !== id; });
  logAction(data, 'referral', 'حذف إحالة: ' + nameOf(row.referrerId) + ' ← ' + nameOf(row.referredId));
  renderStats();
  renderReport();
  renderList();
}

function exportReferrals() {
  const rows = [['الطالب اللي جاب', 'الكود', 'الطالب الجديد', 'التاريخ', 'الحالة', 'الملاحظة']];

  data.referrals.forEach(function (row) {
    rows.push([
      nameOf(row.referrerId),
      codeOfId(row.referrerId),
      nameOf(row.referredId),
      row.date || row.at || '',
      row.paid ? 'اتصرف' : 'مستحق',
      row.note || ''
    ]);
  });

  downloadCsv('nokhba-referrals-' + todayKey() + '.csv', rows);
  toast('اتنزل ملف الإحالات');
}

function renderCodes() {
  const term = byId('code-search').value.trim();
  const students = sortedStudents().filter(function (student) {
    if (!term) {
      return true;
    }

    return (student.name + ' ' + student.phone + ' ' + codeOf(student)).indexOf(term) !== -1;
  }).slice(0, 40);

  if (!students.length) {
    byId('code-list').innerHTML = '<div class="ref-empty">مفيش طالب بالاسم ده.</div>';
    return;
  }

  byId('code-list').innerHTML = students.map(function (student) {
    return '<div class="code-line">' +
      '<span>' + esc(student.name) + ' <small style="color:#64778a;">· ' + esc(student.grade) + '</small></span>' +
      '<span style="display:flex; gap:6px; align-items:center;">' +
        '<code>' + esc(codeOf(student)) + '</code>' +
        '<button class="ref-btn ghost" data-copy="' + esc(codeOf(student)) + '" type="button">نسخ</button>' +
      '</span>' +
    '</div>';
  }).join('');

  Array.prototype.forEach.call(byId('code-list').querySelectorAll('[data-copy]'), function (button) {
    button.addEventListener('click', function () {
      const code = button.getAttribute('data-copy');

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          toast('اتنسخ الكود ' + code);
        }, function () {
          toast('الكود: ' + code);
        });
      } else {
        toast('الكود: ' + code);
      }
    });
  });
}

function start() {
  byId('ref-date').value = todayKey();
  fillSelects();
  renderStats();
  renderReport();
  renderList();
  renderCodes();

  byId('ref-save').addEventListener('click', register);
  byId('ref-export').addEventListener('click', exportReferrals);
  byId('print-ref').addEventListener('click', function () { window.print(); });
  byId('ref-search').addEventListener('input', renderList);
  byId('code-search').addEventListener('input', renderCodes);
}

start();
