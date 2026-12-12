/* Public booking page: session list, booking form and confirmation. */

const data = loadStore();

let activeGrade = 'all';
let selectedSessionId = null;

function byId(id) {
  return document.getElementById(id);
}

function renderCentre() {
  byId('footer-name').textContent = data.centre.name;
  byId('footer-address').textContent = data.centre.address;
  byId('footer-phone').textContent = data.centre.phone;
}

function renderStats() {
  const seats = data.sessions.reduce(function (sum, session) {
    return sum + seatsLeft(data, session.id);
  }, 0);

  byId('stat-students').textContent = data.students.length;
  byId('stat-sessions').textContent = data.sessions.length;
  byId('stat-seats').textContent = seats;
}

function gradeList() {
  const grades = data.sessions.map(function (session) { return session.grade; });
  return ['all'].concat(Array.from(new Set(grades)));
}

function renderFilters() {
  const box = byId('grade-filters');

  box.innerHTML = gradeList().map(function (grade) {
    const label = grade === 'all' ? 'كل الصفوف' : grade;
    const active = grade === activeGrade ? ' is-active' : '';
    return '<button type="button" class="chip' + active + '" data-grade="' + grade + '">' + label + '</button>';
  }).join('');

  box.querySelectorAll('[data-grade]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeGrade = chip.dataset.grade;
      renderFilters();
      renderSessions();
    });
  });
}

function capacityClass(left, capacity) {
  if (left === 0) {
    return ' is-full';
  }

  if (left <= Math.ceil(capacity / 4)) {
    return ' is-low';
  }

  return '';
}

function sessionCard(session) {
  const left = seatsLeft(data, session.id);
  const taken = session.capacity - left;
  const percent = Math.round((taken / session.capacity) * 100);
  const seatsLabel = left === 0 ? 'العدد مكتمل' : left + ' مقعد متاح';
  const button = left === 0
    ? '<button class="btn-book" type="button" disabled>مكتمل</button>'
    : '<button class="btn-book" type="button" data-book="' + session.id + '">احجز</button>';

  return [
    '<article class="session-card">',
    '  <div class="session-top">',
    '    <span class="subject-chip">' + session.subject + '</span>',
    '    <span class="grade-chip">' + session.grade + '</span>',
    '  </div>',
    '  <h3 class="session-title">' + session.teacher + '</h3>',
    '  <div class="session-meta">',
    '    <span><i class="meta-dot"></i>' + formatDay(session.day) + '</span>',
    '    <span>' + session.time + '</span>',
    '    <span>' + seatsLabel + '</span>',
    '  </div>',
    '  <div class="capacity">',
    '    <div class="capacity-bar' + capacityClass(left, session.capacity) + '"><i style="width: ' + percent + '%"></i></div>',
    '    <div class="capacity-text"><span>محجوز <b>' + taken + '</b> من ' + session.capacity + '</span><span>' + percent + '%</span></div>',
    '  </div>',
    '  <div class="session-foot">',
    '    <div class="price"><strong>' + session.price + ' ج.م</strong><small>للحصة الواحدة</small></div>',
    button,
    '  </div>',
    '</article>'
  ].join('\n');
}

function renderSessions() {
  const list = byId('session-list');
  const rows = activeGrade === 'all'
    ? data.sessions
    : data.sessions.filter(function (session) { return session.grade === activeGrade; });

  if (rows.length === 0) {
    list.innerHTML = '<div class="empty-state">مفيش حصص متاحة للصف ده حاليًا.</div>';
    return;
  }

  list.innerHTML = rows.map(sessionCard).join('\n');

  list.querySelectorAll('[data-book]').forEach(function (button) {
    button.addEventListener('click', function () {
      openSheet(button.dataset.book);
    });
  });
}

function openSheet(sessionId) {
  const session = findSession(data, sessionId);

  if (!session) {
    return;
  }

  byId('booking-form').reset();
  selectedSessionId = session.id;
  byId('student-grade').value = session.grade;
  byId('session-name').value = session.subject + ' — ' + formatDay(session.day) + ' ' + session.time;
  byId('session-price').textContent = session.price + ' ج.م';
  byId('form-error').hidden = true;
  renderPackageOptions(session);
  updatePrice();

  byId('sheet-backdrop').hidden = false;
  byId('booking-sheet').hidden = false;
  byId('student-name').focus();
}

function renderPackageOptions(session) {
  const select = byId('package-select');
  const options = data.packages.map(function (item) {
    const saving = session.price * item.sessions - item.price;
    return '<option value="' + item.id + '">' + item.name + ' — ' + item.price + ' ج.م (توفر ' + saving + ' ج.م)</option>';
  }).join('');

  select.innerHTML = '<option value="">حصة واحدة — الدفع عند الحضور</option>' + options;
}

function currentPrice() {
  const session = findSession(data, selectedSessionId);
  const packageId = byId('package-select').value;

  if (packageId) {
    return perSessionPrice(findPackage(data, packageId));
  }

  return session.price - discountValue(data, byId('discount-code').value, session.price);
}

function updatePrice() {
  byId('session-price').textContent = currentPrice() + ' ج.م';
}

function closeSheet() {
  byId('sheet-backdrop').hidden = true;
  byId('booking-sheet').hidden = true;
  selectedSessionId = null;
}

function showError(message) {
  const box = byId('form-error');
  box.textContent = message;
  box.hidden = false;
}

function readForm() {
  return {
    name: byId('student-name').value.trim(),
    phone: byId('student-phone').value.trim(),
    sessionId: selectedSessionId,
    packageId: byId('package-select').value,
    discount: byId('discount-code').value.trim()
  };
}

function validate(form) {
  if (form.name.length < 3) {
    return 'اكتب اسم الطالب كامل.';
  }

  if (!/^01[0-9]{9}$/.test(form.phone)) {
    return 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.';
  }

  return '';
}

function handleSubmit(event) {
  event.preventDefault();

  const form = readForm();
  const problem = validate(form);

  if (problem) {
    showError(problem);
    return;
  }

  const result = addBooking(data, form);

  if (result.error) {
    showError(result.error);
    return;
  }

  closeSheet();
  renderStats();
  renderSessions();
  showConfirmation(result);
}

function showConfirmation(result) {
  const session = result.session;

  byId('confirm-ref').textContent = result.booking.ref;
  byId('confirm-name').textContent = result.student.name;
  byId('confirm-session').textContent = session.subject + ' — ' + session.grade;
  byId('confirm-teacher').textContent = session.teacher;
  byId('confirm-time').textContent = formatDay(session.day) + ' — ' + session.time;
  byId('confirm-price').textContent = bookingPrice(data, result.booking) + ' ج.م';

  const extra = byId('confirm-extra');
  const extraRow = byId('confirm-extra-row');

  if (result.purchase) {
    extra.textContent = result.purchase.sessions + ' حصص — باقي ' + result.purchase.sessionsLeft + ' حصص';
    extraRow.hidden = false;
  } else if (bookingPrice(data, result.booking) !== session.price) {
    extra.textContent = 'خصم ' + (session.price - bookingPrice(data, result.booking)) + ' ج.م';
    extraRow.hidden = false;
  } else {
    extraRow.hidden = true;
  }
  byId('whatsapp-details').href = whatsappLink(data.centre.phone, bookingMessage(data, result.booking));
  byId('student-card').href = 'card.html?code=' + codeOf(result.student);
  byId('confirmation').hidden = false;
  byId('confirmation').scrollTop = 0;
}

function copyReference() {
  const reference = byId('confirm-ref').textContent;
  const button = byId('copy-ref');

  const done = function () {
    button.textContent = 'تم النسخ ✓';
    setTimeout(function () { button.textContent = 'نسخ رقم الحجز'; }, 2000);
  };

  if (navigator.clipboard) {
    navigator.clipboard.writeText(reference).then(done).catch(done);
  } else {
    done();
  }
}

function bookAnother() {
  byId('confirmation').hidden = true;
  document.getElementById('sessions').scrollIntoView({ behavior: 'smooth' });
}

function limitToDigits(event) {
  event.target.value = event.target.value.replace(/[^0-9]/g, '').slice(0, 11);
}

function start() {
  renderCentre();
  renderStats();
  renderFilters();
  renderSessions();

  byId('close-sheet').addEventListener('click', closeSheet);
  byId('sheet-backdrop').addEventListener('click', closeSheet);
  byId('booking-form').addEventListener('submit', handleSubmit);
  byId('student-phone').addEventListener('input', limitToDigits);
  byId('package-select').addEventListener('change', updatePrice);
  byId('discount-code').addEventListener('input', updatePrice);
  byId('copy-ref').addEventListener('click', copyReference);
  byId('book-another').addEventListener('click', bookAnother);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !byId('booking-sheet').hidden) {
      closeSheet();
    }
  });
}

start();
