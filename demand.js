/* الحصص الأكثر والأقل طلبًا: نسبة امتلاء كل حصة، والأقل طلبًا مع اقتراح عملي. */

let data = loadStore();
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function byId(id) {
  return document.getElementById(id);
}

function monthLabel(key) {
  if (key === 'all') return 'كل الشهور';
  const parts = key.split('-');
  return MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
}

function monthsWithData() {
  const keys = {};

  (data.bookings || []).forEach(function (booking) {
    const key = String(booking.createdAt || '').slice(0, 7);
    if (key) keys[key] = true;
  });

  return Object.keys(keys).sort().reverse();
}

function sessionRows(monthKeyValue) {
  return data.sessions.filter(function (session) {
    return !session.archived;
  }).map(function (session) {
    const bookings = bookingsOfSession(data, session.id).filter(function (booking) {
      if (booking.cancelled) return false;
      if (monthKeyValue === 'all') return true;
      return String(booking.createdAt || '').slice(0, 7) === monthKeyValue;
    });

    const seats = session.capacity || 0;
    const taken = bookings.length;
    const collected = bookings.reduce(function (sum, booking) {
      return sum + (Number(booking.paid) || 0);
    }, 0);

    return {
      id: session.id,
      label: session.subject + ' — ' + session.grade,
      teacher: session.teacher,
      time: formatDay(session.day) + ' ' + session.time,
      seats: seats,
      taken: taken,
      fill: seats ? Math.round((taken / seats) * 100) : 0,
      collected: collected,
      cancelled: sessionCancelled(session)
    };
  });
}

function row(item) {
  return '<div class="dm-row">' +
    '<div><b>' + item.label + '</b>' +
    '<small>' + item.time + ' · ' + item.teacher + ' · محصل ' + money(item.collected) + '</small></div>' +
    '<div><span class="dm-fill' + (item.fill < 40 ? ' low' : '') + '">' + item.fill + '%</span>' +
    '<small>' + item.taken + ' من ' + item.seats + '</small></div>' +
    '</div>';
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' ج.م';
}

function suggestion(rows) {
  const weak = rows.filter(function (item) {
    return !item.cancelled && item.seats && item.fill < 40;
  });

  if (!weak.length) return '';

  const worst = weak[0];
  const partner = rows.find(function (item) {
    return item.id !== worst.id && !item.cancelled && item.taken > 0 &&
      item.label.split(' — ')[1] === worst.label.split(' — ')[1];
  });

  return '<div class="dm-note">أقل حصة طلبًا: <b>' + worst.label + '</b> (' + worst.time + ') بـ ' + worst.fill + '%.' +
    (partner
      ? ' فيه حصة بنفس الصف عليها حجوزات (' + partner.label + ') — لو الطلب مش هيزيد، ادمجهم من تبويب الحصص عشان توفر قاعة ومدرس.'
      : ' راجع الميعاد أو السعر، أو اعلن عنها في رسالة الصف.') +
    '</div>';
}

function render(monthKeyValue) {
  const rows = sessionRows(monthKeyValue).sort(function (a, b) {
    return b.fill - a.fill;
  });

  const sessionsWord = rows.length >= 3 && rows.length <= 10 ? 'حصص' : 'حصة';

  byId('dm-sub').textContent = monthLabel(monthKeyValue) + ' · ' + rows.length + ' ' + sessionsWord + ' في الجدول';

  byId('dm-pick').innerHTML = ['all'].concat(monthsWithData()).map(function (key) {
    return '<a href="demand.html?month=' + key + '"' + (key === monthKeyValue ? ' class="on"' : '') + '>' +
      monthLabel(key) + '</a>';
  }).join('');

  if (!rows.length) {
    byId('dm-body').innerHTML = '<div class="dm-block"><div class="dm-empty">مفيش حصص في الجدول.</div></div>';
    return;
  }

  const top = rows.slice(0, 5);
  const bottom = rows.slice().reverse().slice(0, 5).reverse();

  byId('dm-body').innerHTML =
    '<div class="dm-block"><h2>الأكثر طلبًا</h2>' + top.map(row).join('') + '</div>' +
    '<div class="dm-block"><h2>الأقل طلبًا</h2>' + bottom.map(row).join('') + suggestion(bottom) + '</div>';
}

byId('dm-print').addEventListener('click', function () {
  window.print();
});

const initial = new URLSearchParams(location.search).get('month');
render(initial && (initial === 'all' || monthsWithData().indexOf(initial) !== -1) ? initial : 'all');
