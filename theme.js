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
    const label = theme === 'dark'
      ? (typeof t === 'function' ? t('themeLight') : 'نهاري')
      : (typeof t === 'function' ? t('themeDark') : 'ليلي');

    button.textContent = label;
    button.setAttribute('aria-label', label);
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
