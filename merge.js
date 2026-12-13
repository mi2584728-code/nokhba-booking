/* دمج حصتين: الحجوزات بتتنقل من حصة لحصة، والحصة الفاضية بتتعلّم ملغاة بسبب الدمج.
   ملف صغير لوحده عشان يتحمّل بعد store.js وpostpone.js في صفحات الإدارة. */

function mergeCandidates(data, sessionId) {
  return data.sessions.filter(function (session) {
    return session.id !== sessionId && !session.archived && !sessionCancelled(session);
  });
}

function mergeSessions(data, fromId, toId) {
  const from = findSession(data, fromId);
  const to = findSession(data, toId);

  if (!from || !to) return { error: 'الحصة مش موجودة.' };
  if (from.id === to.id) return { error: 'اختار حصتين مختلفتين.' };
  if (sessionCancelled(from)) return { error: 'الحصة المصدر ملغاة بالفعل.' };
  if (sessionCancelled(to)) return { error: 'الحصة اللي بتنقل عليها ملغاة.' };

  const bookings = bookingsOfSession(data, fromId).filter(function (booking) {
    return !booking.cancelled;
  });

  if (!bookings.length) return { error: 'مفيش حجوزات في الحصة دي تنقل.' };

  let moved = 0;
  let left = 0;

  bookings.forEach(function (booking) {
    if (seatsLeft(data, to.id) > 0) {
      booking.sessionId = to.id;
      booking.mergedFrom = from.id;
      moved += 1;
      return;
    }

    left += 1;
  });

  from.cancelled = {
    at: new Date().toISOString(),
    reason: 'اتدمجت مع ' + to.subject + ' — ' + to.grade + ' (' + formatDay(to.day) + ' ' + to.time + ')'
  };

  saveStore(data);
  logAction(data, 'session-merge', 'دمج ' + from.subject + ' — ' + from.grade + ' في ' +
    to.subject + ' — ' + to.grade + ' (' + moved + ' حجز اتنقل' + (left ? '، ' + left + ' فضلوا برة' : '') + ')');

  return { from: from, to: to, moved: moved, left: left };
}

/* رسالة جاهزة لكل طالب اتنقل حجزه للحصة الجديدة. */
function mergeNotices(data, toId, fromId) {
  const from = findSession(data, fromId);
  const to = findSession(data, toId);

  if (!from || !to) return [];

  const seen = {};
  const rows = [];

  bookingsOfSession(data, toId).forEach(function (booking) {
    if (booking.cancelled || booking.mergedFrom !== fromId || seen[booking.studentId]) return;

    const student = findStudent(data, booking.studentId);

    if (!student) return;

    seen[student.id] = true;
    rows.push({
      studentId: student.id,
      name: student.name,
      phone: student.phone || '',
      message: 'أهلاً ' + student.name + '، حصتك في ' + from.subject + ' يوم ' + formatDay(from.day) +
        ' الساعة ' + from.time + ' اتنقلت لحصة ' + to.subject + ' يوم ' + formatDay(to.day) +
        ' الساعة ' + to.time + '. لو الميعاد الجديد مش مناسب كلمنا نرتب ميعاد تاني.'
    });
  });

  return rows;
}
