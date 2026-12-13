/* تكبير الخط: ثلاث درجات (عادي/كبير/أكبر) بتتحفظ على الجهاز وبتتطبق على كل صفحة بتحمّل الملف ده. */

(function () {
  var KEY = 'nokhba.textSize';
  var STEPS = [
    { key: 'normal', label: 'عادي', size: '100%' },
    { key: 'large', label: 'كبير', size: '112%' },
    { key: 'larger', label: 'أكبر', size: '124%' }
  ];

  function current() {
    var saved = localStorage.getItem(KEY);
    return STEPS.some(function (step) { return step.key === saved; }) ? saved : 'normal';
  }

  function apply(key) {
    var step = STEPS.find(function (item) { return item.key === key; }) || STEPS[0];

    document.documentElement.style.fontSize = step.size;
    localStorage.setItem(KEY, step.key);

    var buttons = document.querySelectorAll('[data-text-size]');
    Array.prototype.forEach.call(buttons, function (button) {
      button.classList.toggle('is-active', button.getAttribute('data-text-size') === step.key);
    });
  }

  function mount() {
    var host = document.getElementById('text-size-chip');

    if (!host) return;

    host.innerHTML = STEPS.map(function (step) {
      return '<button class="mini-btn" type="button" data-text-size="' + step.key + '">' + step.label + '</button>';
    }).join('');

    Array.prototype.forEach.call(host.querySelectorAll('[data-text-size]'), function (button) {
      button.addEventListener('click', function () {
        apply(button.getAttribute('data-text-size'));
      });
    });

    apply(current());
  }

  apply(current());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
