/* شريط صغير بيوضح مين داخل دلوقتي + خروج. بيتحط في أي صفحة إدارة. */

(function () {
  function chip() {
    var session = currentSession();
    var host = document.getElementById('session-chip');

    if (!host) return;

    if (!session) {
      host.innerHTML = '<a class="mini-btn" href="login.html">دخول</a>';
      return;
    }

    host.innerHTML = '<span class="session-who">داخل كـ <b>' + session.label + '</b></span>' +
      '<button class="mini-btn" type="button" id="session-out">خروج</button>';

    document.getElementById('session-out').addEventListener('click', function () {
      signOut();
      window.location.href = 'login.html';
    });
  }

  function activity() {
    if (typeof markActivity === 'function' && typeof currentSession === 'function' && currentSession()) {
      markActivity();
    }
  }

  function guard() {
    if (typeof enforceIdle === 'function' && enforceIdle(loadStore())) {
      return;
    }

    activity();
    chip();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', guard);
  } else {
    guard();
  }

  ['click', 'keydown', 'touchstart'].forEach(function (name) {
    document.addEventListener(name, activity, { passive: true });
  });
})();
