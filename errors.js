/* سجل أخطاء المتصفح في تبويب الطلاب.
   store.js بيسجل أي خطأ بيحصل في أي صفحة، والملف ده بيعرضه جوه لوحة الإدارة
   من غير ما admin.js يعرف عنه حاجة: بيلف حوالين renderStudents ويضيف البلوك. */

(function () {
  if (typeof clientErrors !== 'function' || typeof clearClientErrors !== 'function') {
    return;
  }

  function blockHtml(list) {
    var wrap = document.createElement('div');
    wrap.id = 'client-errors';
    wrap.innerHTML =
      '<div class="block-title">أخطاء حصلت على الجهاز <small>' + list.length + ' خطأ</small>' +
      '<button class="small-btn" id="clear-errors" type="button">مسح السجل</button></div>' +
      '<div class="panel" id="client-error-rows"></div>';

    var host = wrap.querySelector('#client-error-rows');

    list.slice(0, 8).forEach(function (row) {
      var at = new Date(row.at);
      var when = at.getDate() + '/' + (at.getMonth() + 1) + ' · ' +
        String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
      var line = document.createElement('div');
      line.className = 'row';
      var main = document.createElement('div');
      main.className = 'row-main';
      var title = document.createElement('b');
      title.textContent = row.message;
      var meta = document.createElement('small');
      meta.textContent = row.page + ' · ' + when + (row.where ? ' · ' + row.where : '');
      main.appendChild(title);
      main.appendChild(meta);
      line.appendChild(main);
      host.appendChild(line);
    });

    var clear = wrap.querySelector('#clear-errors');
    clear.addEventListener('click', function () {
      clearClientErrors();
      draw();
    });

    return wrap;
  }

  function draw() {
    var view = document.getElementById('view-students');
    if (!view) {
      return;
    }

    var existing = document.getElementById('client-errors');
    var list = clientErrors();

    if (!list.length) {
      if (existing) {
        existing.remove();
      }
      return;
    }

    var fresh = blockHtml(list);

    if (existing) {
      existing.replaceWith(fresh);
      return;
    }

    var anchor = view.querySelector('#student-list');
    if (anchor) {
      anchor.parentNode.insertBefore(fresh, anchor);
    } else {
      view.appendChild(fresh);
    }
  }

  var original = window.renderStudents;

  if (typeof original === 'function') {
    window.renderStudents = function () {
      var result = original.apply(this, arguments);
      draw();
      return result;
    };
  }

  document.addEventListener('DOMContentLoaded', draw);
  window.addEventListener('load', draw);
})();
