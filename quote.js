/* عرض سعر للعميل: بنود يكتبها المدير بأسعاره، وبيتطبع A4.
   مفيش أي سعر جاهز في الكود — كل بند بيبدأ فاضي لحد ما يتكتب. */

const data = loadStore();
const STORE_KEY = 'nokhba_quotes';

const SERVICES = {
  booking: {
    title: 'نظام حجز وإدارة سنتر',
    items: ['صفحة حجز للطلاب', 'لوحة إدارة للسنتر', 'تقارير ولي الأمر والمدرس', 'تدريب فريق السنتر']
  },
  store: {
    title: 'متجر أونلاين',
    items: ['واجهة المتجر والمنتجات', 'سلة وصفحة دفع', 'لوحة إدارة الطلبات', 'ربط الشحن والدفع']
  },
  quiz: {
    title: 'تطبيق اختبارات',
    items: ['بنك أسئلة واختبارات', 'نتايج فورية للطالب', 'تقارير للمدرس', 'واجهة موبايل']
  },
  school: {
    title: 'نظام مدرسة',
    items: ['تسجيل الطلاب والفصول', 'حضور ودرجات', 'تقارير أولياء الأمور', 'حسابات المصروفات']
  },
  portfolio: {
    title: 'موقع شخصي / بورتفوليو',
    items: ['صفحة تعريفية عربي/إنجليزي', 'صفحات المشاريع', 'تحسين الظهور في البحث', 'ربط الدومين']
  },
  custom: {
    title: 'مشروع مخصص',
    items: ['تحليل المطلوب', 'التنفيذ', 'الاختبار والتسليم']
  }
};

let items = [];
let editingId = null;

function byId(id) {
  return document.getElementById(id);
}

function money(value) {
  return Math.abs(Number(value) || 0).toLocaleString('en-US') + ' ج.م';
}

function today() {
  return todayKey();
}

function quotes() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function writeQuotes(list) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch (error) {
    /* التخزين ممكن يكون مقفول */
  }
}

function defaultItems(service) {
  return SERVICES[service].items.map(function (title) {
    return { title: title, price: '' };
  });
}

function renderItems() {
  const host = byId('quote-items');

  host.innerHTML = items.map(function (item, index) {
    return '<div class="quote-item">' +
      '<input type="text" data-item-title="' + index + '" value="' + escapeAttr(item.title) + '" placeholder="البند" />' +
      '<input type="number" min="0" step="50" data-item-price="' + index + '" value="' + escapeAttr(item.price) + '" placeholder="السعر" />' +
      '<button type="button" data-item-del="' + index + '" title="امسح البند">×</button>' +
      '</div>';
  }).join('');

  Array.prototype.forEach.call(host.querySelectorAll('[data-item-title]'), function (input) {
    input.addEventListener('input', function () {
      items[Number(input.dataset.itemTitle)].title = input.value;
      renderSheet();
    });
  });

  Array.prototype.forEach.call(host.querySelectorAll('[data-item-price]'), function (input) {
    input.addEventListener('input', function () {
      items[Number(input.dataset.itemPrice)].price = input.value;
      renderSheet();
    });
  });

  Array.prototype.forEach.call(host.querySelectorAll('[data-item-del]'), function (button) {
    button.addEventListener('click', function () {
      items.splice(Number(button.dataset.itemDel), 1);
      renderItems();
      renderSheet();
    });
  });
}

function escapeAttr(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value) {
  return escapeAttr(value);
}

function totals() {
  const sum = items.reduce(function (total, item) {
    return total + (Number(item.price) || 0);
  }, 0);
  const discount = Number(byId('quote-discount').value) || 0;
  return { sum: sum, discount: discount, net: Math.max(sum - discount, 0) };
}

function renderSheet() {
  const client = byId('client-name').value.trim();
  const phone = byId('client-phone').value.trim();
  const service = byId('quote-service').value;
  const valid = Number(byId('quote-valid').value) || 14;
  const notes = byId('quote-notes').value.trim();
  const sum = totals();

  const rows = items.filter(function (item) {
    return item.title.trim();
  }).map(function (item) {
    return '<tr>' +
      '<td data-label="البند">' + escapeText(item.title) + '</td>' +
      '<td data-label="السعر">' + (item.price === '' ? '—' : money(item.price)) + '</td>' +
      '</tr>';
  }).join('');

  const until = new Date(today() + 'T12:00:00');
  until.setDate(until.getDate() + valid);

  byId('quote').innerHTML =
    '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + data.centre.name + '</strong>' +
    '<small>' + data.centre.address + ' · ' + data.centre.phone + '</small></div></div>' +
    '<div class="report-title"><h1>عرض سعر</h1><p>' + SERVICES[service].title + '</p></div>' +
    '</header>' +

    '<section class="student-block">' +
    '<div><h2>' + (client || 'اسم العميل') + '</h2>' +
    '<p>' + (phone || 'من غير رقم') + ' · ' + shortDay(today()) + '/' + today().slice(0, 4) + '</p></div>' +
    '</section>' +

    (rows
      ? '<table><thead><tr><th>البند</th><th>السعر</th></tr></thead><tbody>' + rows + '</tbody></table>'
      : '<div class="empty">لسه مفيش بنود في العرض.</div>') +

    '<div class="quote-total-row"><span>الإجمالي</span><b>' + money(sum.sum) + '</b></div>' +
    (sum.discount > 0
      ? '<div class="quote-total-row"><span>الخصم</span><b>' + money(sum.discount) + '</b></div>'
      : '') +
    '<div class="quote-total-row net"><span>الصافي</span><b>' + money(sum.net) + '</b></div>' +

    '<p class="summary">العرض صالح لمدة ' + valid + ' يوم من ' + shortDay(today()) + '/' + today().slice(0, 4) +
    (notes ? '. ' + escapeText(notes) : '.') +
    ' الأسعار بالجنيه المصري، وأي إضافة خارج البنود دي بتتسعّر لوحدها.</p>' +

    '<div class="sign-line"><div>توقيع العميل</div><div>' + data.centre.name + '</div></div>' +

    '<footer class="report-foot">' +
    '<span>صدر في ' + shortDay(today()) + '</span>' +
    '<span>' + data.centre.name + ' · ' + data.centre.phone + '</span>' +
    '</footer>';
}

function currentQuote() {
  return {
    id: editingId || 'quote-' + Date.now(),
    at: new Date().toISOString(),
    client: byId('client-name').value.trim(),
    phone: byId('client-phone').value.trim(),
    service: byId('quote-service').value,
    valid: Number(byId('quote-valid').value) || 14,
    notes: byId('quote-notes').value.trim(),
    discount: Number(byId('quote-discount').value) || 0,
    items: items.map(function (item) {
      return { title: item.title, price: item.price };
    }),
    net: totals().net
  };
}

function fillForm(quote) {
  editingId = quote.id;
  byId('client-name').value = quote.client || '';
  byId('client-phone').value = quote.phone || '';
  byId('quote-service').value = quote.service || 'booking';
  byId('quote-valid').value = quote.valid || 14;
  byId('quote-notes').value = quote.notes || '';
  byId('quote-discount').value = quote.discount || 0;
  items = (quote.items || []).map(function (item) {
    return { title: item.title, price: item.price };
  });
  renderItems();
  renderSheet();
}

function renderSaved() {
  const host = byId('saved-quotes');
  const list = quotes();

  if (!list.length) {
    host.innerHTML = '';
    return;
  }

  host.innerHTML = '<div class="block-title">عروض محفوظة <small>' + list.length + '</small></div>' +
    '<div class="panel">' + list.map(function (quote) {
      const at = new Date(quote.at);
      const when = at.getDate() + '/' + (at.getMonth() + 1) + ' · ' +
        String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
      return '<div class="row">' +
        '<div class="row-main"><b>' + escapeText(quote.client || 'بدون اسم') + '</b>' +
        '<small>' + SERVICES[quote.service].title + ' · ' + money(quote.net) + ' · ' + when + '</small></div>' +
        '<div class="row-side">' +
        '<button class="small-btn" type="button" data-quote-open="' + quote.id + '">افتح</button>' +
        '<button class="small-btn" type="button" data-quote-del="' + quote.id + '">امسح</button>' +
        '</div></div>';
    }).join('') + '</div>';

  Array.prototype.forEach.call(host.querySelectorAll('[data-quote-open]'), function (button) {
    button.addEventListener('click', function () {
      const quote = quotes().find(function (row) {
        return row.id === button.dataset.quoteOpen;
      });
      if (quote) fillForm(quote);
    });
  });

  Array.prototype.forEach.call(host.querySelectorAll('[data-quote-del]'), function (button) {
    button.addEventListener('click', function () {
      writeQuotes(quotes().filter(function (row) {
        return row.id !== button.dataset.quoteDel;
      }));
      if (editingId === button.dataset.quoteDel) editingId = null;
      renderSaved();
    });
  });
}

function start() {
  items = defaultItems('booking');
  renderItems();
  renderSheet();
  renderSaved();

  ['client-name', 'client-phone', 'quote-valid', 'quote-notes', 'quote-discount'].forEach(function (id) {
    byId(id).addEventListener('input', renderSheet);
  });

  byId('quote-service').addEventListener('change', function (event) {
    items = defaultItems(event.target.value);
    renderItems();
    renderSheet();
  });

  byId('add-item').addEventListener('click', function () {
    items.push({ title: '', price: '' });
    renderItems();
  });

  byId('save-quote').addEventListener('click', function () {
    const quote = currentQuote();
    const list = quotes().filter(function (row) {
      return row.id !== quote.id;
    });
    list.unshift(quote);
    writeQuotes(list);
    editingId = quote.id;
    renderSaved();
  });

  byId('new-quote').addEventListener('click', function () {
    editingId = null;
    byId('client-name').value = '';
    byId('client-phone').value = '';
    byId('quote-notes').value = '';
    byId('quote-discount').value = 0;
    byId('quote-valid').value = 14;
    items = defaultItems(byId('quote-service').value);
    renderItems();
    renderSheet();
  });

  byId('print-quote').addEventListener('click', function () {
    window.print();
  });
}

start();
