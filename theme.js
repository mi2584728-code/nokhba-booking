/* Dark mode: the choice is remembered on this device and applied
   before the page paints, so there is no flash of the light theme. */

const THEME_KEY = 'nokhba_theme';

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function paintTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);

  const button = document.getElementById('theme-toggle');

  if (button) {
    button.textContent = theme === 'dark' ? 'نهاري' : 'ليلي';
    button.setAttribute('aria-label', theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي');
  }
}

function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  paintTheme(next);
}

paintTheme(localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light');

document.addEventListener('DOMContentLoaded', function () {
  paintTheme(currentTheme());

  const button = document.getElementById('theme-toggle');

  if (button) {
    button.addEventListener('click', toggleTheme);
  }
});
