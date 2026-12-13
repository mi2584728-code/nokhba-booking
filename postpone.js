/* حجز التعويض والتأجيل: تأجيل حصة كاملة ورسالة جاهزة لكل طالب محجوز.
   ملف صغير لوحده عشان يتحمّل بعد store.js في صفحات الإدارة. */

/* تأجيل حصة: اليوم والوقت بيتغيروا، والتغيير القديم بيتحفظ في postponed، ورسالة جاهزة لكل محجوز. */
function postponeSession(data, sessionId, day, time, reason) {
  const session = findSession(data, sessionId);
  const newDay = Number(day);
  const newTime = String(time || '').trim();

  if (!session) return { error: 'الحصة مش موجودة.' };
  if (sessionCancelled(session)) return { error: 'الحصة ملغاة — ارجعها الأول.' };
  if (isNaN(newDay) || newDay < 0 || newDay > 6) return { error: 'اختار يوم صحيح.' };
  if (!newTime) return { error: 'اكتب وقت الحصة الجديد.' };
  if (newDay === session.day && newTime === session.time) return { error: 'نفس الميعاد الحالي.' };

  session.postponed = session.postponed || [];
  session.postponed.push({
    from: { day: session.day, time: session.time },
    to: { day: newDay, time: newTime },
    at: new Date().toISOString(),
    reason: String(reason || '').trim()
  });
  session.day = newDay;
  session.time = newTime;
  saveStore(data);
  logAction(data, 'session-postpone', 'تأجيل حصة ' + session.subject + ' — ' + session.grade +
    ' لـ ' + formatDay(newDay) + ' ' + newTime);

  return { session: session };
}

function postponeNotices(data, sessionId) {
  const session = findSession(data, sessionId);

  if (!session || !session.postponed || !session.postponed.length) return [];

  const last = session.postponed[session.postponed.length - 1];
  const seen = {};
  const rows = [];

  bookingsOfSession(data, sessionId).forEach(function (booking) {
    if (booking.cancelled || seen[booking.studentId]) return;

    const student = findStudent(data, booking.studentId);

    if (!student) return;

    seen[student.id] = true;
    rows.push({
      studentId: student.id,
      name: student.name,
      phone: student.phone || '',
      message: 'أهلاً ' + student.name + '، حصة ' + session.subject + ' اللي كانت ' +
        formatDay(last.from.day) + ' الساعة ' + last.from.time + ' اتأجلت لـ ' +
        formatDay(session.day) + ' الساعة ' + session.time +
        (last.reason ? ' (' + last.reason + ')' : '') +
        '. لو الميعاد الجديد مش مناسب كلمنا نرتب ميعاد تاني.'
    });
  });

  return rows;
}
