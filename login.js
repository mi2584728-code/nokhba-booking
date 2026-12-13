/* صفحة الدخول: أزرار لكل دور بتملّي الإيميل والباسورد وتدخل فعلاً على شاشته. */

function byId(id) {
  return document.getElementById(id);
}

function note(text, isError) {
  const box = byId('login-note');
  box.textContent = text;
  box.hidden = false;
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

function cards() {
  return Object.keys(DEMO_ROLES).map(function (key) {
    const role = DEMO_ROLES[key];

    return '<button class="role-card" type="button" data-role="' + key + '">' +
      '<b>' + role.label + '</b>' +
      '<span dir="ltr">' + role.email + '</span>' +
      '<small>' + role.sees + '</small>' +
      '</button>';
  }).join('');
}

function enter(roleKey) {
  const role = DEMO_ROLES[roleKey];

  if (!role) {
    note('الدور مش موجود.', true);
    return;
  }

  byId('login-email').value = role.email;
  byId('login-password').value = role.password;
  const session = signIn(roleKey);

  if (typeof logLogin === 'function') {
    logLogin(loadStore(), session);
    markActivity();
  }

  note('داخل كـ ' + role.label + ' — بنوديك على شاشتك.');
  window.location.href = role.home;
}

function submitTyped() {
  const email = byId('login-email').value.trim().toLowerCase();
  const key = Object.keys(DEMO_ROLES).find(function (item) {
    return DEMO_ROLES[item].email === email;
  });

  if (!key) {
    note('الإيميل ده مش من حسابات الديمو. اختار دور من فوق.', true);
    return;
  }

  if (byId('login-password').value !== DEMO_ROLES[key].password) {
    note('كلمة السر مش مطابقة لدور ' + DEMO_ROLES[key].label + '.', true);
    return;
  }

  signIn(key);
  window.location.href = DEMO_ROLES[key].home;
}

byId('role-cards').innerHTML = cards();

Array.prototype.forEach.call(document.querySelectorAll('[data-role]'), function (button) {
  button.addEventListener('click', function () {
    enter(button.getAttribute('data-role'));
  });
});

byId('login-go').addEventListener('click', submitTyped);

byId('login-password').addEventListener('keydown', function (event) {
  if (event.key === 'Enter') submitTyped();
});
