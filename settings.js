/* شاشة إعدادات المركز: بيانات السنتر، لون العلامة، الباقات، وأكواد الخصم. */

const data = loadStore();

function byId(id) {
  return document.getElementById(id);
}

function note(text, isError) {
  const box = byId('settings-note');

  if (!box) return;

  box.textContent = text;
  box.hidden = false;
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

function packageRow(item, index) {
  return '<tr>' +
    '<td data-label="الباقة"><input class="text-input" data-pk="name" data-i="' + index + '" value="' + item.name + '" /></td>' +
    '<td data-label="حصص"><input class="text-input" type="number" min="1" data-pk="sessions" data-i="' + index + '" value="' + item.sessions + '" /></td>' +
    '<td data-label="السعر"><input class="text-input" type="number" min="0" data-pk="price" data-i="' + index + '" value="' + item.price + '" /></td>' +
    '<td data-label="صلاحية (يوم)"><input class="text-input" type="number" min="1" data-pk="validDays" data-i="' + index + '" value="' + (item.validDays || 30) + '" /></td>' +
    '</tr>';
}

function discountRow(item, index) {
  const uses = discountUsesOf(data, item.code).length;

  return '<tr>' +
    '<td data-label="الكود"><input class="text-input" data-dc="code" data-i="' + index + '" value="' + item.code + '" /></td>' +
    '<td data-label="نسبة %"><input class="text-input" type="number" min="0" data-dc="percent" data-i="' + index + '" value="' + (item.percent || 0) + '" /></td>' +
    '<td data-label="مبلغ ثابت"><input class="text-input" type="number" min="0" data-dc="amount" data-i="' + index + '" value="' + (item.amount || 0) + '" /></td>' +
    '<td data-label="ينتهي في"><input class="text-input" type="date" data-dc="validUntil" data-i="' + index + '" value="' + (item.validUntil || '') + '" /></td>' +
    '<td data-label="أقصى استخدام"><input class="text-input" type="number" min="0" data-dc="maxUses" data-i="' + index + '" value="' + (item.maxUses || 0) + '" /></td>' +
    '<td data-label="مرة للطالب"><input type="checkbox" data-dc="oncePerStudent" data-i="' + index + '"' + (item.oncePerStudent ? ' checked' : '') + ' /></td>' +
    '<td data-label="استُخدم"><span class="tag tag-none">' + uses + '</span></td>' +
    '<td data-label=""><button class="mini-remove" data-remove="' + index + '" type="button">حذف</button></td>' +
    '</tr>';
}

function render() {
  const centre = data.centre || {};
  const packages = data.packages || [];
  const discounts = data.discounts || [];

  byId('settings').innerHTML =
    '<h2 class="month-head">بيانات المركز</h2>' +
    '<section class="settings-grid">' +
    '<label>اسم المركز<input class="text-input" id="set-name" value="' + (centre.name || '') + '" /></label>' +
    '<label>التليفون<input class="text-input" id="set-phone" value="' + (centre.phone || '') + '" /></label>' +
    '<label>العنوان<input class="text-input" id="set-address" value="' + (centre.address || '') + '" /></label>' +
    '<label>لون العلامة<input class="text-input" id="set-color" type="color" value="' + (centre.color || '#0f4c46') + '" /></label>' +
    '<label>حد الرسائل في اليوم<input class="text-input" id="set-limit" type="number" min="1" value="' + dailyMessageLimit(data) + '" /></label>' +
    '<label>حد السماح في التأخير (دقيقة)<input class="text-input" id="set-grace" type="number" min="0" value="' + lateGraceMinutes(data) + '" /></label>' +
    '<label>صلاحية رصيد التعويض (يوم)<input class="text-input" id="set-makeup" type="number" min="1" value="' + makeupValidDays(data) + '" /></label>' +
    '<label>الحد الأدنى للدفعة الجزئية (ج.م)<input class="text-input" id="set-min-partial" type="number" min="0" value="' + minPartialPayment(data) + '" /></label>' +
    '<label>الخروج التلقائي بعد سكون (دقيقة، صفر = مقفول)<input class="text-input" id="set-idle" type="number" min="0" value="' + sessionIdleMinutes(data) + '" /></label>' +
    '</section>' +

    '<h2 class="month-head">الباقات</h2>' +
    '<table><thead><tr><th>الباقة</th><th>حصص</th><th>السعر</th><th>صلاحية (يوم)</th></tr></thead>' +
    '<tbody>' + packages.map(packageRow).join('') + '</tbody></table>' +

    '<h2 class="month-head">أكواد الخصم</h2>' +
    (discounts.length
      ? '<table><thead><tr><th>الكود</th><th>نسبة %</th><th>مبلغ ثابت</th><th>ينتهي في</th>' +
        '<th>أقصى استخدام</th><th>مرة للطالب</th><th>استُخدم</th><th></th></tr></thead>' +
        '<tbody>' + discounts.map(discountRow).join('') + '</tbody></table>'
      : '<div class="empty">مفيش أكواد خصم.</div>') +
    '<p class="login-note" id="settings-note" hidden></p>';

  byId('set-color').addEventListener('input', function (event) {
    document.documentElement.style.setProperty('--brand', event.target.value);
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-remove]'), function (button) {
    button.addEventListener('click', function () {
      data.discounts.splice(Number(button.getAttribute('data-remove')), 1);
      saveStore(data);
      render();
      note('الكود اتشال.', false);
    });
  });
}

function save() {
  const name = byId('set-name').value.trim();
  const phone = byId('set-phone').value.trim();
  const address = byId('set-address').value.trim();
  const color = byId('set-color').value;

  if (name.length < 3) {
    note('اسم المركز قصير.', true);
    return;
  }

  data.centre = data.centre || {};
  data.centre.name = name;
  data.centre.phone = phone;
  data.centre.address = address;
  data.centre.color = color;

  const limit = Math.round(Number(byId('set-limit').value) || 0);

  data.settings = data.settings || {};
  data.settings.dailyMessageLimit = limit > 0 ? limit : 60;

  const grace = Math.round(Number(byId('set-grace').value) || 0);

  data.settings.lateGraceMinutes = grace >= 0 ? grace : 20;

  const makeupDays = Math.round(Number(byId('set-makeup').value) || 0);

  data.settings.makeupValidDays = makeupDays > 0 ? makeupDays : 30;

  const minPartial = Math.round(Number(byId('set-min-partial').value) || 0);

  data.settings.minPartial = minPartial > 0 ? minPartial : 0;

  const idle = Math.round(Number(byId('set-idle').value) || 0);

  data.settings.sessionIdleMinutes = idle > 0 ? idle : 0;

  let badPackages = 0;

  Array.prototype.forEach.call(document.querySelectorAll('[data-pk]'), function (input) {
    const item = data.packages[Number(input.getAttribute('data-i'))];
    const field = input.getAttribute('data-pk');

    if (!item) return;

    const before = item[field];

    if (field === 'name') {
      const value = input.value.trim();

      if (value.length < 2) {
        badPackages += 1;
        return;
      }

      item.name = value;
    } else {
      const value = Number(input.value);

      if (!isFinite(value) || value < 0) {
        badPackages += 1;
        return;
      }

      item[field] = field === 'sessions' || field === 'validDays'
        ? Math.max(1, Math.round(value))
        : Math.round(value);

      if (field === 'price' || field === 'sessions') {
        const label = field === 'price' ? 'السعر' : 'عدد الحصص';
        logPriceChange(data, 'package', item.name + ' — ' + label, before, item[field]);
      }
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-dc]'), function (input) {
    const item = data.discounts[Number(input.getAttribute('data-i'))];
    const field = input.getAttribute('data-dc');

    if (!item) return;

    if (field === 'code') {
      item.code = input.value.trim().toUpperCase();
      return;
    }

    if (field === 'validUntil') {
      item.validUntil = input.value || '';
      return;
    }

    if (field === 'oncePerStudent') {
      item.oncePerStudent = input.checked;
      return;
    }

    item[field] = Math.max(0, Math.round(Number(input.value) || 0));
  });

  saveStore(data);
  document.documentElement.style.setProperty('--brand', color);

  note(badPackages
    ? 'اتحفظ، بس فيه ' + badPackages + ' خانة في الباقات محتاجة تصحيح.'
    : 'اتحفظ. البيانات دي بتظهر في التقارير والرسائل.', badPackages > 0);
}

/* آخر عمليات الدخول: مين دخل وامتى. */
function loginsBlock() {
  const rows = recentLogins(data, 12);

  if (!rows.length) return '';

  return '<h2 class="month-head">آخر عمليات الدخول</h2>' +
    '<div class="panel">' +
    rows.map(function (row) {
      const at = new Date(row.at);
      const when = at.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' ' +
        at.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

      return '<div class="log-row"><span>' + row.label + (row.email ? ' · ' + row.email : '') + '</span>' +
        '<small>' + when + '</small></div>';
    }).join('') +
    '</div>';
}

render();

byId('settings-save').addEventListener('click', save);

const loginsHost = document.getElementById('settings-logins');

if (loginsHost) {
  loginsHost.innerHTML = loginsBlock();
}
