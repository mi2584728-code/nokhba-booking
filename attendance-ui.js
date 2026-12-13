/* تباين عالي لشاشة الحضور.
   القاعات المضيئة بتبهّت الجداول، فالزرار ده بيغيّر ألوان الخطوط والحدود
   على مستوى الصفحة كلها، والاختيار بيتحفظ على الجهاز. */

(function () {
  var KEY = 'nokhba_contrast';
  var root = document.documentElement;

  function saved() {
    try {
      return localStorage.getItem(KEY) === 'on';
    } catch (error) {
      return false;
    }
  }

  function apply(on) {
    root.classList.toggle('high-contrast', on);

    var button = document.getElementById('att-contrast');

    if (button) {
      button.classList.toggle('is-active', on);
      button.textContent = on ? 'تباين عالي: شغال' : 'تباين عالي';
    }

    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch (error) {
      /* وضع التصفح الخاص ممكن يمنع التخزين */
    }
  }

  function addButton() {
    var tools = document.querySelector('#view-attendance .att-tools');

    if (!tools || document.getElementById('att-contrast')) {
      return;
    }

    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'att-contrast';
    button.className = 'small-btn';
    button.textContent = 'تباين عالي';
    button.addEventListener('click', function () {
      apply(!root.classList.contains('high-contrast'));
    });

    tools.appendChild(button);
    apply(root.classList.contains('high-contrast'));
  }

  var original = window.renderAttendance;

  if (typeof original === 'function') {
    window.renderAttendance = function () {
      var result = original.apply(this, arguments);
      addButton();
      return result;
    };
  }

  apply(saved());
  document.addEventListener('DOMContentLoaded', addButton);
  window.addEventListener('load', addButton);
})();
