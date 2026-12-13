/* سجل التواصل: كل رسالة واتساب بتتبعت من صفحة الطالب بتتسجل هنا (النوع والوقت والنص المختصر). */

function logContact(data, studentId, kind, text) {
  data.contacts = data.contacts || [];
  data.contacts.push({
    studentId: studentId,
    kind: kind || 'رسالة',
    text: String(text || '').slice(0, 120),
    at: new Date().toISOString()
  });

  if (data.contacts.length > 500) {
    data.contacts = data.contacts.slice(-500);
  }

  saveStore(data);

  return data.contacts[data.contacts.length - 1];
}

function contactLog(data, studentId, limit) {
  return (data.contacts || [])
    .filter(function (row) {
      return row.studentId === studentId;
    })
    .reverse()
    .slice(0, limit || 10);
}

/* بتربط أي لينك واتساب في صفحة الطالب بتسجيل في سجل التواصل. */
function bindContactLogging(root, studentId) {
  if (!root) return;

  root.querySelectorAll('a.wa-btn, a[href^="https://wa.me"]').forEach(function (link) {
    link.addEventListener('click', function () {
      const label = (link.textContent || '').trim() || 'رسالة';
      const text = link.getAttribute('data-contact-text') || label;

      logContact(data, studentId, link.getAttribute('data-contact-kind') || label, text);
    });
  });
}
