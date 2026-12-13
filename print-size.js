/* مقاس الطباعة: A4 أو A5 — الاختيار بيتحفظ على الجهاز وبيتطبق وقت الطباعة بس. */
(function () {
  var KEY = 'nokhba-print-size';
  var SIZES = [
    { id: 'a4', label: 'A4', dims: '210mm 297mm', font: '13px' },
    { id: 'a5', label: 'A5', dims: '148mm 210mm', font: '11.5px' }
  ];

  function savedSize() {
    try {
      return localStorage.getItem(KEY) || 'a4';
    } catch (error) {
      return 'a4';
    }
  }

  function apply(sizeId) {
    var size = SIZES.filter(function (item) { return item.id === sizeId; })[0] || SIZES[0];
    var style = document.getElementById('print-size-style');

    if (!style) {
      style = document.createElement('style');
      style.id = 'print-size-style';
      document.head.appendChild(style);
    }

    style.textContent = '@media print { @page { size: ' + size.dims + '; margin: 8mm; } ' +
      'body { font-size: ' + size.font + '; } }';

    try {
      localStorage.setItem(KEY, size.id);
    } catch (error) {}

    var buttons = document.querySelectorAll('[data-print-size]');

    for (var i = 0; i < buttons.length; i += 1) {
      var active = buttons[i].getAttribute('data-print-size') === size.id;
      buttons[i].className = active ? 'active' : '';
      buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function build() {
    var bar = document.createElement('div');
    var buttons = SIZES.map(function (size) {
      return '<button type="button" data-print-size="' + size.id + '">' + size.label + '</button>';
    }).join('');

    bar.className = 'print-size-bar';
    bar.innerHTML = '<span>مقاس الطباعة</span>' + buttons;

    var all = bar.querySelectorAll('button');

    for (var i = 0; i < all.length; i += 1) {
      all[i].addEventListener('click', function () {
        apply(this.getAttribute('data-print-size'));
      });
    }

    var css = document.createElement('style');
    css.textContent =
      '.print-size-bar{display:flex;gap:6px;align-items:center;justify-content:flex-end;max-width:900px;' +
      'margin:10px auto 0;padding:0 12px;font-family:Cairo,Tahoma,sans-serif;font-size:12px;color:#64778a}' +
      '.print-size-bar button{border:1px solid #cfdbe3;background:#fff;color:#0f4c46;border-radius:999px;' +
      'padding:4px 12px;font-family:inherit;font-size:12px;cursor:pointer}' +
      '.print-size-bar button.active{background:#0f4c46;color:#fff;border-color:#0f4c46}' +
      '@media print{.print-size-bar{display:none}}';

    document.head.appendChild(css);
    document.body.insertBefore(bar, document.body.firstChild);
    apply(savedSize());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
