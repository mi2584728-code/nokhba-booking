/* لوحة القاعة: شاشة تتعلّق عند باب القاعة، بتوريك حصص النهاردة في القاعة دي بس. */

let data = loadStore();
let roomId = new URLSearchParams(location.search).get('room') || '';

function byId(id) {
  return document.getElementById(id);
}

function roomSessionsToday(room) {
  const weekday = new Date().getDay();

  return data.sessions
    .filter(function (session) {
      return session.roomId === room.id && session.day === weekday && !session.archived;
    })
    .sort(function (a, b) {
      return String(a.time).localeCompare(String(b.time), 'ar');
    });
}

function roomCard(session) {
  const taken = seatsTaken(data, session.id);
  const percent = session.capacity ? Math.round((taken / session.capacity) * 100) : 0;

  return '<div class="rb-card">' +
    '<div class="rb-time">' + session.time + '</div>' +
    '<div class="rb-sub">' + session.subject + ' — ' + session.grade + '</div>' +
    '<div class="rb-meta">' + session.teacher + '</div>' +
    '<div class="rb-seats"><div class="rb-bar"><span style="width:' + percent + '%"></span></div>' +
    '<b>' + taken + ' من ' + session.capacity + '</b></div>' +
    (sessionCancelled(session) ? '<div class="rb-off">ملغاة</div>' : '') +
    '</div>';
}

function render() {
  const rooms = data.rooms || [];

  if (!rooms.length) {
    byId('rb-list').innerHTML = '<div class="rb-empty">مفيش قاعات متسجلة.</div>';
    return;
  }

  if (!roomId || !rooms.some(function (room) { return room.id === roomId; })) {
    roomId = rooms[0].id;
  }

  const room = rooms.find(function (item) { return item.id === roomId; });
  const sessions = roomSessionsToday(room);

  byId('rb-room').textContent = room.name;
  byId('rb-day').textContent = formatDay(new Date().getDay()) + ' · ' + sessions.length + ' حصة النهاردة';

  byId('rb-pick').innerHTML = rooms.map(function (item) {
    return '<a href="room-board.html?room=' + item.id + '"' + (item.id === roomId ? ' class="on"' : '') + '>' +
      item.name + '</a>';
  }).join('');

  byId('rb-list').innerHTML = sessions.length
    ? sessions.map(roomCard).join('')
    : '<div class="rb-empty">مفيش حصص في القاعة دي النهاردة.</div>';
}

byId('rb-print').addEventListener('click', function () {
  window.print();
});

render();
setInterval(function () {
  data = loadStore();
  render();
}, 60000);
