/* رسالة أسبوعية لولي الأمر: ملخص آخر ٧ أيام (حضور، غياب، اختبارات، متبقي) ورسالة واتساب جاهزة. */

function weeklyParentSummary(data, studentId) {
  const student = findStudent(data, studentId);

  if (!student) return null;

  const today = new Date();
  const weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const fromKey = weekAgo.toISOString().slice(0, 10);

  const rows = bookingsOfStudent(data, studentId).filter(function (booking) {
    return !booking.cancelled && String(booking.createdAt || '') >= fromKey;
  });

  const present = rows.filter(function (booking) {
    return booking.attended === true;
  }).length;
  const absent = rows.filter(function (booking) {
    return booking.attended === false;
  }).length;

  const balance = studentBalance(data, studentId);
  const due = Math.max(balance.due, 0);
  const average = typeof quizAverage === 'function' ? quizAverage(data, studentId) : null;

  return {
    student: student,
    sessions: rows.length,
    present: present,
    absent: absent,
    due: due,
    average: average
  };
}

function weeklyParentMessage(data, studentId) {
  const summary = weeklyParentSummary(data, studentId);

  if (!summary) return '';

  const student = summary.student;
  const centre = (data.centre && data.centre.name) || 'المركز';
  const parts = [];

  parts.push('أهلاً، دي متابعة أسبوعية لـ ' + student.name + ' من ' + centre + ':');

  if (summary.sessions) {
    const unmarked = summary.sessions - summary.present - summary.absent;

    parts.push('الأسبوع ده كان فيه ' + summary.sessions + ' حصص: حضر ' + summary.present +
      '، غاب ' + summary.absent +
      (unmarked > 0 ? '، و' + unmarked + ' لسه ماتسجلوش' : '') + '.');
  } else {
    parts.push('مفيش حصص مسجلة الأسبوع ده.');
  }

  if (summary.average !== null) {
    parts.push('متوسط اختباراته ' + summary.average + '٪.');
  }

  parts.push(summary.due > 0
    ? 'المتبقي عليه ' + Math.round(summary.due).toLocaleString('en-US') + ' ج.م.'
    : 'حسابه مسدد بالكامل.');

  parts.push('لو تحب نراجع أي حاجة كلمنا في أي وقت.');

  return parts.join(' ');
}
