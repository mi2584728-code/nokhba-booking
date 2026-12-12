/* Registers the service worker so the app opens with no connection,
   and shows the install button when the browser offers one. */

let installPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {
      /* The site still works without it. */
    });
  });
}

window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  installPrompt = event;

  const button = document.getElementById('install-app');

  if (button) {
    button.hidden = false;
  }
});

function installApp() {
  const button = document.getElementById('install-app');

  if (!installPrompt) {
    return;
  }

  installPrompt.prompt();
  installPrompt.userChoice.then(function () {
    installPrompt = null;

    if (button) {
      button.hidden = true;
    }
  });
}
