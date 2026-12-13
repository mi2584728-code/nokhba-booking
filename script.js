/* Public booking page: session list, booking form and confirmation. */

const data = loadStore();

let activeGrade = 'all';
let selectedSessionId = null;
let lastResult = null;

function byId(id) {
  return document.getElementById(id);
}

function subjectOf(session) {
  return lang === 'en' && session.subjectEn ? session.subjectEn : session.subject;
}

function gradeOf(session) {
  return lang === 'en' && session.gradeEn ? session.gradeEn : session.grade;
}

function sessionTime(session) {
  return dayName(session.day) + ' · ' + clockTime(session.time);
}

function renderCentre() {
  byId('footer-name').textContent = data.centre.name;
  byId('footer-address').textContent = data.centre.address;
  byId('footer-phone').textContent = data.centre.phone;
  renderAccess();
}

/* الوصول والمواعيد: لينك بحث بالخريطة من نفس عنوان السنتر، وأوقات الحصص
   الحقيقية من الجدول. مفيش مواعيد عمل مخترعة. */
function minutesOfTime(text) {
  const match = String(text || '').match(/(\d{1,2}):(\d{2})\s*([صم]|AM|PM)?/);

  if (!match) {
    return 0;
  }

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const suffix = match[3] || '';

  if ((suffix === 'م' || suffix === 'PM') && hour < 12) hour += 12;
  if ((suffix === 'ص' || suffix === 'AM') && hour === 12) hour = 0;

  return hour * 60 + minute;
}

function timeText(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const suffix = hour >= 12 ? 'م' : 'ص';
  const shown = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);

  return shown + ':' + String(minute).padStart(2, '0') + ' ' + suffix;
}

function renderAccess() {
  const box = byId('access-body');

  if (!box) {
    return;
  }

  const address = data.centre.address;
  const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(data.centre.name + ' — ' + address);
  const minutes = data.sessions.map(function (session) { return minutesOfTime(session.time); })
    .filter(function (value) { return value > 0; });
  const days = Array.from(new Set(data.sessions.map(function (session) { return session.day; })))
    .sort(function (a, b) { return ((a + 1) % 7) - ((b + 1) % 7); });

  const span = minutes.length
    ? '<div class="access-card"><b>' + (lang === 'en' ? 'First and last session' : 'أول وآخر حصة') + '</b>' +
      '<p>' + timeText(Math.min.apply(null, minutes)) + ' — ' + timeText(Math.max.apply(null, minutes)) + '</p>' +
      '<small>' + days.map(dayName).join(' · ') + '</small></div>'
    : '';

  box.innerHTML =
    '<div class="access-card"><b>' + (lang === 'en' ? 'Address' : 'العنوان') + '</b>' +
    '<p>' + address + '</p>' +
    '<a class="access-link" href="' + mapUrl + '" target="_blank" rel="noopener">' +
    (lang === 'en' ? 'Open in Maps' : 'افتح على الخريطة') + '</a></div>' +
    span +
    '<div class="access-card"><b>' + (lang === 'en' ? 'Phone' : 'التليفون') + '</b>' +
    '<p dir="ltr">' + data.centre.phone + '</p>' +
    '<a class="access-link" href="tel:' + data.centre.phone.replace(/\s/g, '') + '">' +
    (lang === 'en' ? 'Call' : 'اتصل') + '</a></div>';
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
    const label = grade === 'all' ? t('filterAll') : gradeOf(findSessionByGrade(grade));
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

function findSessionByGrade(grade) {
  return data.sessions.find(function (session) { return session.grade === grade; });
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
  const seatsLabel = left === 0 ? t('seatsFull') : t('seatsLeft', { n: left });
  const button = left === 0
    ? '<button class="btn-book" type="button" disabled>' + t('bookFull') + '</button>'
    : '<button class="btn-book" type="button" data-book="' + session.id + '">' + t('book') + '</button>' +
      '<button class="btn-quick" type="button" data-quick="' + session.id + '">' +
      (lang === 'en' ? 'Quick book' : 'حجز سريع') + '</button>';

  return [
    '<article class="session-card">',
    '  <div class="session-top">',
    '    <span class="subject-chip">' + subjectOf(session) + '</span>',
    '    <span class="grade-chip">' + gradeOf(session) + '</span>',
    '  </div>',
    '  <h3 class="session-title">' + session.teacher + '</h3>',
    '  <div class="session-meta">',
    '    <span><i class="meta-dot"></i>' + dayName(session.day) + '</span>',
    '    <span>' + clockTime(session.time) + '</span>',
    '    <span>' + seatsLabel + '</span>',
    '  </div>',
    '  <div class="capacity">',
    '    <div class="capacity-bar' + capacityClass(left, session.capacity) + '"><i style="width: ' + percent + '%"></i></div>',
    '    <div class="capacity-text"><span>' + t('bookedOf', { taken: taken, capacity: session.capacity }) + '</span><span>' + percent + '%</span></div>',
    '  </div>',
    '  <div class="session-foot">',
    '    <div class="price"><strong>' + money(session.price) + '</strong><small>' + t('perSession') + '</small></div>',
    button,
    '  </div>',
    '</article>'
  ].join('\n');
}

let showFull = false;

function renderSessions() {
  const list = byId('session-list');
  const forGrade = activeGrade === 'all'
    ? data.sessions
    : data.sessions.filter(function (session) { return session.grade === activeGrade; });
  /* الحصص المكتملة بتختفي من العرض، وفيه زرار يرجّعها لو حد عايز يشوفها. */
  const rows = forGrade.filter(function (session) {
    return showFull || seatsLeft(data, session.id) > 0;
  });

  renderFullToggle(forGrade.length - rows.length);

  if (rows.length === 0) {
    list.innerHTML = '<div class="empty-state">' + t('emptySessions') + '</div>';
    return;
  }

  list.innerHTML = rows.map(sessionCard).join('\n');

  list.querySelectorAll('[data-book]').forEach(function (button) {
    button.addEventListener('click', function () {
      openSheet(button.dataset.book);
    });
  });

  list.querySelectorAll('[data-quick]').forEach(function (button) {
    button.addEventListener('click', function () {
      openQuickForm(button);
    });
  });
}

function renderFullToggle(hiddenCount) {
  const box = byId('full-toggle');

  if (!box) {
    return;
  }

  if (!hiddenCount && !showFull) {
    box.innerHTML = '';
    return;
  }

  box.innerHTML = '<button class="chip' + (showFull ? ' is-active' : '') + '" type="button" id="toggle-full">' +
    (showFull
      ? (lang === 'en' ? 'Hide full sessions' : 'اخفي الحصص المكتملة')
      : (lang === 'en' ? 'Show ' + hiddenCount + ' full' : 'اعرض ' + hiddenCount + ' حصة مكتملة')) +
    '</button>';

  const button = byId('toggle-full');

  if (button) {
    button.addEventListener('click', function () {
      showFull = !showFull;
      renderSessions();
    });
  }
}

/* ---------------- حجز سريع ----------------
   نفس تحقق الفورم الكبير، بس الاسم والموبايل جوه الكارت نفسه، وبضغطة واحدة. */

function openQuickForm(button) {
  const card = button.closest('.session-card');

  if (!card || card.querySelector('.quick-form')) {
    return;
  }

  const sessionId = button.dataset.quick;
  const form = document.createElement('form');
  form.className = 'quick-form';
  form.innerHTML =
    '<input class="quick-name" type="text" placeholder="اسم الطالب" autocomplete="name" />' +
    '<input class="quick-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" />' +
    '<div class="quick-actions">' +
    '<button class="btn-book" type="submit">' + (lang === 'en' ? 'Book the seat' : 'احجز المقعد') + '</button>' +
    '<button class="btn-quick" type="button" data-quick-cancel>' + (lang === 'en' ? 'Cancel' : 'إلغاء') + '</button>' +
    '</div>' +
    '<p class="quick-error" hidden></p>';

  const foot = card.querySelector('.session-foot');
  foot.after(form);
  form.querySelector('.quick-name').focus();

  form.querySelector('[data-quick-cancel]').addEventListener('click', function () {
    form.remove();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const name = form.querySelector('.quick-name').value.trim();
    const phone = form.querySelector('.quick-phone').value.trim();
    const error = form.querySelector('.quick-error');
    const problem = name.length < 3 ? t('errName') : (!/^01[0-9]{9}$/.test(phone) ? t('errPhone') : '');

    if (problem) {
      error.textContent = problem;
      error.hidden = false;
      return;
    }

    const result = addBooking(data, {
      name: name,
      phone: phone,
      sessionId: sessionId,
      packageId: data.packages[0] ? data.packages[0].id : '',
      discount: '',
      source: 'حجز سريع'
    });

    if (result.error) {
      error.textContent = result.error;
      error.hidden = false;
      return;
    }

    renderStats();
    renderSessions();

    const fresh = byId('session-list').querySelector('[data-quick="' + sessionId + '"]');

    if (fresh) {
      const target = fresh.closest('.session-card');
      const note = document.createElement('p');
      note.className = 'quick-done';
      note.textContent = (lang === 'en' ? 'Booked · ref ' : 'تم الحجز · رقم الحجز ') +
        result.booking.ref + ' — ' + result.student.name;
      target.appendChild(note);
    }
  });
}

function renderPackageOptions(session) {
  const select = byId('package-select');
  const options = data.packages.map(function (item) {
    const saving = session.price * item.sessions - item.price;
    const name = lang === 'en' && item.nameEn ? item.nameEn : item.name;
    return '<option value="' + item.id + '">' +
      t('packageOption', { name: name, price: money(item.price), saving: money(saving) }) +
      '</option>';
  }).join('');

  select.innerHTML = '<option value="">' + t('paySingle') + '</option>' + options;
}

/* The loyalty card of whoever is typed in the phone field, or null. */
function loyaltyOfForm() {
  const phone = byId('student-phone').value.trim();

  if (!/^01[0-9]{9}$/.test(phone)) {
    return null;
  }

  const student = findStudentByPhone(data, phone);

  return student ? loyaltyState(data, student.id) : null;
}

function currentPrice() {
  const session = findSession(data, selectedSessionId);
  const packageId = byId('package-select').value;
  const loyalty = loyaltyOfForm();

  if (loyalty && loyalty.available > 0) {
    return 0;
  }

  if (packageId) {
    return perSessionPrice(findPackage(data, packageId));
  }

  return session.price - discountValue(data, byId('discount-code').value, session.price);
}

function renderLoyaltyHint() {
  const box = byId('loyalty-hint');
  const state = loyaltyOfForm();

  if (!state || state.attended === 0) {
    box.hidden = true;
    return;
  }

  box.hidden = false;
  box.classList.toggle('is-free', state.available > 0);
  box.textContent = state.available > 0
    ? t('loyaltyFree', { size: state.size })
    : t('loyaltyProgress', { cycle: state.cycle, size: state.size });
}

function updatePrice() {
  byId('session-price').textContent = money(currentPrice());
  renderLoyaltyHint();
  renderDiscountHint();
}

/* كود الخصم: لو مش سليم بنقول السبب (منتهي، خلص حده، مستخدم قبل كده، لطالب تاني). */
function renderDiscountHint() {
  const box = byId('discount-hint');
  const code = byId('discount-code').value.trim();
  const session = findSession(data, selectedSessionId);

  if (!box) return;

  if (!code || !session) {
    box.hidden = true;
    return;
  }

  const phone = (byId('student-phone').value || '').replace(/[^0-9]/g, '');
  const existing = phone ? findStudentByPhone(data, phone) : null;
  const check = discountCheck(data, code, session.price, existing ? existing.id : '');

  box.hidden = false;

  if (!check.ok) {
    box.textContent = check.error;
    box.style.background = '#fdecea';
    box.style.color = '#8a1c12';
    return;
  }

  box.textContent = 'الخصم ' + money(check.amount) + ' على السعر.';
  box.style.background = '#e8f5f0';
  box.style.color = '#0f4c46';
}

function openSheet(sessionId) {
  const session = findSession(data, sessionId);

  if (!session) {
    return;
  }

  byId('booking-form').reset();
  selectedSessionId = session.id;
  byId('student-grade').value = gradeOf(session);
  byId('session-name').value = subjectOf(session) + ' — ' + sessionTime(session);
  byId('form-error').hidden = true;
  renderPackageOptions(session);
  updatePrice();

  byId('sheet-backdrop').hidden = false;
  byId('booking-sheet').hidden = false;
  byId('student-name').focus();
}

function refreshSheet() {
  const session = findSession(data, selectedSessionId);

  if (!session) {
    return;
  }

  byId('student-grade').value = gradeOf(session);
  byId('session-name').value = subjectOf(session) + ' — ' + sessionTime(session);
  renderPackageOptions(session);
  updatePrice();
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
    discount: byId('discount-code').value.trim(),
    source: byId('source-select') ? byId('source-select').value : ''
  };
}

function validate(form) {
  if (form.name.length < 3) {
    return t('errName');
  }

  if (!/^01[0-9]{9}$/.test(form.phone)) {
    return t('errPhone');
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
    showError(lang === 'en' && result.error === 'كود الخصم غير صحيح' ? t('errDiscount') : result.error);
    return;
  }

  lastResult = result;
  closeSheet();
  renderStats();
  renderSessions();
  showConfirmation(result);
}

function showConfirmation(result) {
  const session = result.session;

  byId('confirm-ref').textContent = result.booking.ref;
  byId('confirm-name').textContent = result.student.name;
  byId('confirm-session').textContent = subjectOf(session) + ' — ' + gradeOf(session);
  byId('confirm-teacher').textContent = session.teacher;
  byId('confirm-time').textContent = dayName(session.day) + ' — ' + clockTime(session.time);
  byId('confirm-price').textContent = money(bookingPrice(data, result.booking));
  byId('whatsapp-details').href = whatsappLink(data.centre.phone, bookingMessage(data, result.booking));
  byId('student-card').href = 'card.html?code=' + codeOf(result.student);

  const extra = byId('confirm-extra');
  const extraRow = byId('confirm-extra-row');

  if (result.free) {
    extra.textContent = t('freeExtra');
    extraRow.hidden = false;
  } else if (result.purchase) {
    extra.textContent = t('packageExtra', { sessions: result.purchase.sessions, left: result.purchase.sessionsLeft });
    extraRow.hidden = false;
  } else if (bookingPrice(data, result.booking) !== session.price) {
    extra.textContent = t('discountExtra', { amount: money(session.price - bookingPrice(data, result.booking)) });
    extraRow.hidden = false;
  } else {
    extraRow.hidden = true;
  }

  byId('confirmation').hidden = false;
  byId('confirmation').scrollTop = 0;
}

function copyReference() {
  const reference = byId('confirm-ref').textContent;
  const button = byId('copy-ref');

  const done = function () {
    button.textContent = t('copied');
    setTimeout(function () { button.textContent = t('copyRef'); }, 2000);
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

/* Called by the language toggle so everything on screen is redrawn. */
function refreshPublicPage() {
  renderStats();
  renderFilters();
  renderSessions();

  if (!byId('booking-sheet').hidden && selectedSessionId) {
    refreshSheet();
  }

  if (!byId('confirmation').hidden && lastResult) {
    showConfirmation(lastResult);
  }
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
  byId('student-phone').addEventListener('input', updatePrice);
  byId('package-select').addEventListener('change', updatePrice);
  byId('discount-code').addEventListener('input', updatePrice);
  byId('copy-ref').addEventListener('click', copyReference);
  byId('book-another').addEventListener('click', bookAnother);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !byId('booking-sheet').hidden) {
      closeSheet();
    }
  });

  applyLanguage();
  openLinkedSession();
}

/* لينك قصير للحصة: index.html?s=<كود الحصة> بيفتح نموذج الحجز بتاعها على طول. */
function openLinkedSession() {
  const code = new URLSearchParams(location.search).get('s');

  if (!code) return;

  const button = document.querySelector('[data-quick="' + code + '"]');

  if (!button) return;

  const card = button.closest('.session-card');

  openQuickForm(button);

  if (card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

start();
