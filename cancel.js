/* إلغاء حجز من الطالب: رقم الحجز + الموبايل + سبب مكتوب. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);

function byId(id) {
  return document.getElementById(id);
}

function note(text, isError) {
  const box = byId('cancel-note');
  box.textContent = text;
  box.hidden = false;
  box.style.background = isError ? '#fdecea' : '#e8f5f0';
  box.style.color = isError ? '#8a1c12' : '#0f4c46';
}

function submit() {
  const result = cancelBooking(data, byId('cancel-ref').value, byId('cancel-phone').value,
    byId('cancel-reason').value);

  if (result.error) {
    note(result.error, true);
    return;
  }

  const session = findSession(data, result.booking.sessionId) || {};

  note('اتلغى الحجز ' + (result.booking.ref || '') + ' — ' + (session.subject || '') +
    '. المقعد رجع متاح، والمركز شاف السبب.', false);
  byId('cancel-send').disabled = true;
}

function start() {
  byId('cancel-send').addEventListener('click', submit);

  if (params.get('ref')) {
    byId('cancel-ref').value = params.get('ref');
  }
}

start();
