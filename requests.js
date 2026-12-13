/* طلبات المدرسين: بتتسجل من صفحة المدرس (addTeacherRequest) وبتظهر للإدارة هنا لحد ما تتقفل. */

function openRequests(data) {
  return (data.requests || [])
    .filter(function (row) {
      return row.status === 'open';
    })
    .sort(function (a, b) {
      return String(a.at) < String(b.at) ? 1 : -1;
    });
}

function closeRequest(data, requestId, by) {
  const row = (data.requests || []).find(function (item) {
    return item.id === requestId;
  });

  if (!row) return { error: 'الطلب مش موجود.' };
  if (row.status !== 'open') return { error: 'الطلب مقفول بالفعل.' };

  row.status = 'done';
  row.closedAt = new Date().toISOString();
  row.closedBy = by || 'الإدارة';
  saveStore(data);
  logAction(data, 'request-done', 'طلب ' + row.teacher + ' اتقفل: ' + row.text);

  return { request: row };
}

function requestKindLabel(kind) {
  if (kind === 'reschedule') return 'طلب تأجيل';
  if (kind === 'room') return 'طلب قاعة';
  if (kind === 'note') return 'ملاحظة';

  return 'طلب';
}
