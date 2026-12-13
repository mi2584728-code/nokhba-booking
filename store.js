/* Data layer for the centre booking demo.
   Everything is saved in localStorage so the app runs with no server. */

const STORAGE_KEY = 'nokhba_centre_v1';

const WEEK_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const LOG_LIMIT = 300;

/* One line per admin action, newest first. The admin screen reads the last few. */
function logAction(data, kind, text) {
  if (!data.log) {
    data.log = [];
  }

  data.log.unshift({ at: new Date().toISOString(), kind: kind, text: text });

  if (data.log.length > LOG_LIMIT) {
    data.log.length = LOG_LIMIT;
  }

  saveStore(data);
  return data.log[0];
}

function recentLog(data, count) {
  return (data.log || []).slice(0, count || 12);
}

/* Search key: alef, ya and ta-marbuta variants and diacritics fold together,
   so typing "احمد" finds "أحمد" and "مصطفي" finds "مصطفى". */
function searchKey(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/* لحظة حقيقية قبل كام يوم، عشان «جديد من آخر مرة» تشتغل على بيانات العرض. */
function stampDaysAgo(days) {
  return new Date(Date.now() - days * 86400000 - 3600000).toISOString();
}

function daysAgo(count) {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return date.toISOString().slice(0, 10);
}

function todayKey() {
  return daysAgo(0);
}

/* كام يوم عدّوا من تاريخ معين لحد النهاردة. */
function daysSince(value) {
  const then = new Date(String(value) + 'T12:00:00');
  const now = new Date(todayKey() + 'T12:00:00');

  return Math.max(0, Math.round((now - then) / 86400000));
}

/* Demo dataset. Booking rows are [session, student ids]. */
function findPrice(sessions, sessionId) {
  const session = sessions.find(function (item) { return item.id === sessionId; });
  return session ? session.price : 0;
}

function buildSeed() {
  const rooms = [
    { id: 'r1', name: 'قاعة 1', capacity: 12 },
    { id: 'r2', name: 'قاعة 2', capacity: 12 },
    { id: 'r3', name: 'معمل الحاسب', capacity: 8 },
    { id: 'r4', name: 'قاعة 3', capacity: 14 }
  ];

  const sessions = [
    { id: 's1', subject: 'رياضيات', subjectEn: 'Mathematics', grade: 'الصف الثالث الثانوي', gradeEn: 'Grade 12', teacher: 'أ. محمد إبراهيم', day: 6, time: '4:00 م', price: 150, capacity: 12, roomId: 'r1' },
    { id: 's2', subject: 'فيزياء', subjectEn: 'Physics', grade: 'الصف الثالث الثانوي', gradeEn: 'Grade 12', teacher: 'أ. كريم مصطفى', day: 6, time: '6:00 م', price: 150, capacity: 12, roomId: 'r1' },
    { id: 's3', subject: 'لغة إنجليزية', subjectEn: 'English', grade: 'الصف الثاني الثانوي', gradeEn: 'Grade 11', teacher: 'أ. سارة أحمد', day: 0, time: '3:00 م', price: 120, capacity: 10, roomId: 'r2' },
    { id: 's4', subject: 'برمجة و ICT', subjectEn: 'Programming and ICT', grade: 'الصف الأول الثانوي', gradeEn: 'Grade 10', teacher: 'أ. هبة سالم', day: 0, time: '5:00 م', price: 130, capacity: 10, roomId: 'r3' },
    { id: 's5', subject: 'رياضيات', subjectEn: 'Mathematics', grade: 'الصف الثاني الثانوي', gradeEn: 'Grade 11', teacher: 'أ. محمد إبراهيم', day: 1, time: '4:30 م', price: 140, capacity: 12, roomId: 'r2' },
    { id: 's6', subject: 'كيمياء', subjectEn: 'Chemistry', grade: 'الصف الثالث الثانوي', gradeEn: 'Grade 12', teacher: 'أ. منى فؤاد', day: 2, time: '5:00 م', price: 150, capacity: 10, roomId: 'r1' },
    { id: 's7', subject: 'لغة عربية', subjectEn: 'Arabic', grade: 'الصف الثالث الإعدادي', gradeEn: 'Grade 9', teacher: 'أ. أحمد سمير', day: 3, time: '2:00 م', price: 100, capacity: 10, roomId: 'r4' },
    { id: 's8', subject: 'فيزياء', subjectEn: 'Physics', grade: 'الصف الثاني الثانوي', gradeEn: 'Grade 11', teacher: 'أ. كريم مصطفى', day: 6, time: '6:00 م', price: 140, capacity: 10, roomId: 'r1' }
  ];

  const students = [
    { id: 'st1', name: 'مريم أحمد سعيد', phone: '01012345678', grade: 'الصف الثالث الثانوي', joined: daysAgo(24) },
    { id: 'st2', name: 'يوسف طارق عبد الله', phone: '01123456789', grade: 'الصف الثالث الثانوي', joined: daysAgo(22) },
    { id: 'st3', name: 'حبيبة محمود فتحي', phone: '01234567890', grade: 'الصف الثالث الثانوي', joined: daysAgo(21) },
    { id: 'st4', name: 'عمر خالد شعبان', phone: '01098765432', grade: 'الصف الثالث الثانوي', joined: daysAgo(18) },
    { id: 'st5', name: 'سلمى إبراهيم حسن', phone: '01187654321', grade: 'الصف الثالث الثانوي', joined: daysAgo(17) },
    { id: 'st6', name: 'أدهم وليد كامل', phone: '01276543210', grade: 'الصف الثالث الثانوي', joined: daysAgo(15) },
    { id: 'st7', name: 'نور الدين سامي', phone: '01065432109', grade: 'الصف الثالث الثانوي', joined: daysAgo(12) },
    { id: 'st8', name: 'جنى مصطفى عادل', phone: '01154321098', grade: 'الصف الثاني الثانوي', joined: daysAgo(11) },
    { id: 'st9', name: 'زياد أيمن رشاد', phone: '01243210987', grade: 'الصف الثاني الثانوي', joined: daysAgo(9) },
    { id: 'st10', name: 'ملك هاني الشريف', phone: '01032109876', grade: 'الصف الثاني الثانوي', joined: daysAgo(8) },
    { id: 'st11', name: 'كريم عادل منصور', phone: '01121098765', grade: 'الصف الأول الثانوي', joined: daysAgo(6) },
    { id: 'st12', name: 'فريدة شريف نبيل', phone: '01210987654', grade: 'الصف الأول الثانوي', joined: daysAgo(4) },
    { id: 'st13', name: 'مروان حسام الدين', phone: '01009876543', grade: 'الصف الثالث الإعدادي', joined: daysAgo(3) },
    { id: 'st14', name: 'ريم أشرف عبد الحميد', phone: '01198765430', grade: 'الصف الثاني الثانوي', joined: daysAgo(1) }
  ];

  const plan = [
    ['s1', ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7']],
    ['s2', ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st9', 'st10']],
    ['s3', ['st8', 'st9', 'st10', 'st14', 'st1', 'st2', 'st4']],
    ['s4', ['st11', 'st12', 'st13', 'st9', 'st10', 'st8']],
    ['s5', ['st8', 'st9', 'st10', 'st14']],
    ['s6', ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st9', 'st10', 'st14']],
    ['s7', ['st13', 'st11', 'st12']],
    ['s8', ['st8', 'st9', 'st10', 'st11', 'st12']]
  ];

  const bookings = [];
  let counter = 1000;

  plan.forEach(function (entry, sessionIndex) {
    const sessionId = entry[0];
    const session = sessions.find(function (item) { return item.id === sessionId; });
    const paymentPlan = [session.price, 0, Math.round(session.price / 2), session.price];

    entry[1].forEach(function (studentId, index) {
      counter = counter + 1;
      const fresh = sessionIndex < 3 && index < 2;
      bookings.push({
        id: 'b' + counter,
        ref: 'NK-' + counter,
        studentId: studentId,
        sessionId: sessionId,
        createdAt: daysAgo(fresh ? 0 : (index % 5) + 1),
        at: stampDaysAgo(fresh ? 0 : (index % 5) + 1),
        paid: paymentPlan[index % 4],
        attended: fresh ? null : index % 5 !== 0
      });
    });
  });

  /* Two older maths sessions for ملك, so her loyalty card sits on the free session. */
  [9, 2].forEach(function (age) {
    counter = counter + 1;
    bookings.push({
      id: 'b' + counter,
      ref: 'NK-' + counter,
      studentId: 'st10',
      sessionId: 's5',
      createdAt: daysAgo(age),
      at: stampDaysAgo(age),
      paid: 140,
      attended: true
    });
  });

  /* Two older bookings left unmarked, so the absence rule has something to catch. */
  [{ studentId: 'st4', sessionId: 's1', age: 8 }, { studentId: 'st9', sessionId: 's2', age: 9 }].forEach(function (row) {
    counter = counter + 1;
    bookings.push({
      id: 'b' + counter,
      ref: 'NK-' + counter,
      studentId: row.studentId,
      sessionId: row.sessionId,
      createdAt: daysAgo(row.age),
      paid: findPrice(sessions, row.sessionId),
      attended: null
    });
  });

  students.forEach(function (student) {
    student.code = studentCode(student.phone);
  });

  const packages = [
    { id: 'pk1', name: 'باقة 4 حصص', nameEn: '4-session pack', sessions: 4, price: 520, validDays: 30 },
    { id: 'pk2', name: 'باقة 8 حصص', nameEn: '8-session pack', sessions: 8, price: 960, validDays: 45 }
  ];

  const discounts = [
    { code: 'WELCOME10', percent: 10 },
    { code: 'FRIEND50', amount: 50 }
  ];

  return {
    packages: packages,
    discounts: discounts,
    purchases: [],
    quizzes: buildQuizzes(sessions),
    attempts: [],
    receipts: [],
    receiptCounter: 1000,
    centre: {
      name: 'مركز النخبة التعليمي',
      phone: '0100 123 4567',
      address: 'شارع النصر، أمام مسجد النور'
    },
    rooms: rooms,
    teachers: buildTeachers(sessions),
    sessions: sessions,
    students: students,
    bookings: bookings,
    counter: counter
  };
}

/* ---------- teachers ---------- */

/* Each teacher gets a short code they use to open their own dashboard. */
function buildTeachers(sessions) {
  const names = Array.from(new Set(sessions.map(function (session) { return session.teacher; })));

  return names.map(function (name, index) {
    return { id: 't' + (index + 1), name: name, code: 'T-' + (101 + index) };
  });
}

function findTeacherByCode(data, code) {
  const clean = String(code || '').trim().toUpperCase();

  return (data.teachers || []).find(function (teacher) { return teacher.code === clean; });
}

function sessionsOfTeacher(data, teacherName) {
  return data.sessions.filter(function (session) { return session.teacher === teacherName; });
}

function studentsOfTeacher(data, teacherName) {
  const ids = [];

  sessionsOfTeacher(data, teacherName).forEach(function (session) {
    bookingsOfSession(data, session.id).forEach(function (booking) {
      if (ids.indexOf(booking.studentId) === -1) {
        ids.push(booking.studentId);
      }
    });
  });

  return ids.map(function (id) { return findStudent(data, id); }).filter(Boolean);
}

/* ---------- rooms and clashes ---------- */

function findRoom(data, roomId) {
  return (data.rooms || []).find(function (room) { return room.id === roomId; });
}

function roomName(data, session) {
  const room = findRoom(data, session.roomId);
  return room ? room.name : 'بدون قاعة';
}

function cleanTime(value) {
  return String(value).replace(/\s+/g, '');
}

/* ترويسة موحدة لكل تقرير: اسم السنتر وتليفونه وعنوانه، عنوان التقرير،
   وتاريخ الطباعة واسم المستخدم اللي مطبوع في الإعدادات. */
function printedAtLabel() {
  const now = new Date();
  const pad = function (value) { return String(value).padStart(2, '0'); };

  return pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear() +
    ' · ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
}

function reportHeader(data, title, subtitle) {
  const centre = data.centre || {};
  const who = String(centre.operator || '').trim();
  const contact = [centre.address, centre.phone].filter(Boolean).join(' · ');

  return '<header class="report-head">' +
    '<div class="brandline"><span class="mark">ن</span><div><strong>' + (centre.name || '') + '</strong>' +
    '<small>' + contact + '</small></div></div>' +
    '<div class="report-title"><h1>' + title + '</h1>' +
    (subtitle ? '<p>' + subtitle + '</p>' : '') +
    '<p class="print-meta">اتطبع ' + printedAtLabel() + (who ? ' · ' + who : '') + '</p></div>' +
    '</header>';
}

/* Two sessions in the same room, same day, same time. */
function sessionClashes(data) {
  const rows = [];

  data.sessions.forEach(function (first, index) {
    data.sessions.slice(index + 1).forEach(function (second) {
      if (!first.roomId || first.roomId !== second.roomId) {
        return;
      }

      if (first.day !== second.day || cleanTime(first.time) !== cleanTime(second.time)) {
        return;
      }

      rows.push({ first: first, second: second, room: findRoom(data, first.roomId) });
    });
  });

  return rows;
}

/* A group bigger than the room it sits in. */
function roomOverflows(data) {
  return data.sessions.filter(function (session) {
    const room = findRoom(data, session.roomId);
    return room && session.capacity > room.capacity;
  });
}

function roomsWithLoad(data) {
  return (data.rooms || []).map(function (room) {
    const sessions = data.sessions.filter(function (session) { return session.roomId === room.id; });

    return {
      room: room,
      sessions: sessions,
      seats: sessions.reduce(function (sum, session) { return sum + session.capacity; }, 0)
    };
  });
}

/* ---------- monthly centre report ---------- */

function monthOf(key) {
  return key.slice(0, 7);
}

function monthBookings(data, monthKey) {
  return data.bookings.filter(function (booking) {
    return monthOf(booking.createdAt) === monthKey;
  });
}

/* Everything the monthly one-pager needs, worked out in one place. */
function centreMonthSummary(data, monthKey) {
  const rows = monthBookings(data, monthKey);
  const purchases = (data.purchases || []).filter(function (purchase) {
    return monthOf(purchase.createdAt) === monthKey;
  });
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;
  const absent = rows.filter(function (booking) { return booking.attended === false; }).length;
  const charged = rows.reduce(function (sum, booking) { return sum + bookingPrice(data, booking); }, 0);
  const collected = rows.reduce(function (sum, booking) { return sum + booking.paid; }, 0) +
    purchases.reduce(function (sum, purchase) { return sum + purchase.price; }, 0);

  const overdue = data.students
    .map(function (student) {
      const balance = studentBalance(data, student.id);
      return { student: student, due: Math.max(balance.due, 0), paid: balance.paid, charged: balance.charged };
    })
    .filter(function (row) { return row.due > 0; })
    .sort(function (a, b) { return b.due - a.due; });

  const busiest = data.sessions.map(function (session) {
    const sessionRows = rows.filter(function (booking) { return booking.sessionId === session.id; });
    const attended = sessionRows.filter(function (booking) { return booking.attended === true; }).length;
    return {
      session: session,
      bookings: sessionRows.length,
      attended: attended,
      taken: seatsTaken(data, session.id),
      capacity: session.capacity
    };
  }).filter(function (row) { return row.bookings > 0; })
    .sort(function (a, b) { return b.bookings - a.bookings; });

  const newStudents = data.students.filter(function (student) {
    return monthOf(student.joined) === monthKey;
  }).length;

  return {
    rows: rows,
    present: present,
    absent: absent,
    unmarked: rows.length - present - absent,
    charged: charged,
    collected: collected,
    due: Math.max(charged - collected, 0),
    attendanceRate: present + absent > 0 ? Math.round((present / (present + absent)) * 100) : null,
    overdue: overdue,
    overdueTotal: overdue.reduce(function (sum, row) { return sum + row.due; }, 0),
    busiest: busiest,
    newStudents: newStudents
  };
}

function monthsWithData(data) {
  const keys = data.bookings.map(function (booking) { return monthOf(booking.createdAt); });
  const unique = Array.from(new Set(keys)).sort().reverse();
  const current = monthOf(todayKey());

  if (unique.indexOf(current) === -1) {
    unique.unshift(current);
  }

  return unique;
}

/* ---------- quick quiz after each session ---------- */

/* Three short questions per subject. Same bank on every device, so a quiz
   link opens on the student phone even without the centre's data. */
const QUIZ_BANK = {
  'رياضيات': [
    { q: 'حل المعادلة: 2س + 6 = 14', options: ['س = 4', 'س = 5', 'س = 8', 'س = 10'], answer: 0 },
    { q: 'مشتقة س² بالنسبة لـ س هي:', options: ['2س', 'س', 'س³ ÷ 3', '2'], answer: 0 },
    { q: 'إذا كان جا س = 0.6 في الربع الأول، فما قيمة جتا س؟', options: ['0.8', '0.6', '0.4', '1'], answer: 0 }
  ],
  'فيزياء': [
    { q: 'وحدة قياس القوة هي:', options: ['نيوتن', 'جول', 'واط', 'أمبير'], answer: 0 },
    { q: 'سرعة الضوء في الفراغ تساوي تقريبًا:', options: ['3 × 10⁸ م/ث', '3 × 10⁶ م/ث', '3 × 10¹⁰ م/ث', '3 × 10⁵ م/ث'], answer: 0 },
    { q: 'قانون نيوتن الثاني ينص على أن القوة تساوي:', options: ['الكتلة × العجلة', 'الكتلة ÷ العجلة', 'العجلة ÷ الكتلة', 'الكتلة × السرعة'], answer: 0 }
  ],
  'لغة إنجليزية': [
    { q: 'Choose the correct form: She ___ to school every day.', options: ['goes', 'go', 'going', 'gone'], answer: 0 },
    { q: 'The past tense of "teach" is:', options: ['taught', 'teached', 'teachd', 'teaches'], answer: 0 },
    { q: 'I have lived here ___ 2019.', options: ['since', 'for', 'from', 'ago'], answer: 0 }
  ],
  'برمجة و ICT': [
    { q: 'أي نوع بيانات يخزن قيمة صح أو خطأ؟', options: ['Boolean', 'String', 'Number', 'Array'], answer: 0 },
    { q: 'ما ناتج 2 ** 3 في JavaScript؟', options: ['8', '6', '9', '5'], answer: 0 },
    { q: 'الأمر اللي بيطبع رسالة في الـ console هو:', options: ['console.log', 'console.print', 'print.console', 'log.console'], answer: 0 }
  ],
  'كيمياء': [
    { q: 'الرقم الهيدروجيني للماء النقي يساوي:', options: ['7', '0', '14', '1'], answer: 0 },
    { q: 'عدد ذرات الهيدروجين في جزيء الميثان CH₄ هو:', options: ['4', '1', '2', '3'], answer: 0 },
    { q: 'العنصر اللي رمزه Na هو:', options: ['الصوديوم', 'النيتروجين', 'النيكل', 'النيون'], answer: 0 }
  ],
  'لغة عربية': [
    { q: 'جمع كلمة "كتاب" هو:', options: ['كتب', 'كاتبون', 'مكتبات', 'كتابات'], answer: 0 },
    { q: 'المفعول به في جملة "قرأ الطالب الدرس":', options: ['الدرس', 'الطالب', 'قرأ', 'لا يوجد'], answer: 0 },
    { q: 'كلمة "لكن" نوعها:', options: ['حرف استدراك', 'اسم إشارة', 'فعل ماضٍ', 'ضمير'], answer: 0 }
  ]
};

function buildQuizzes(sessions) {
  return sessions.map(function (session) {
    return {
      sessionId: session.id,
      title: 'اختبار سريع — ' + session.subject,
      questions: QUIZ_BANK[session.subject] || []
    };
  });
}

function quizFor(data, sessionId) {
  return (data.quizzes || []).find(function (quiz) { return quiz.sessionId === sessionId; });
}

function attemptsOfStudent(data, studentId) {
  return (data.attempts || [])
    .filter(function (attempt) { return attempt.studentId === studentId; })
    .sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
}

function attemptsOfSession(data, studentId, sessionId) {
  return attemptsOfStudent(data, studentId).filter(function (attempt) {
    return attempt.sessionId === sessionId;
  });
}

/* Best attempt on one session, used for the weekly report. */
function bestAttempt(data, studentId, sessionId) {
  const rows = attemptsOfSession(data, studentId, sessionId).slice();
  return rows.sort(function (a, b) {
    return (b.score / b.total) - (a.score / a.total);
  })[0] || null;
}

/* Average score in percent across every quiz the student took, or null. */
function quizAverage(data, studentId) {
  const rows = attemptsOfStudent(data, studentId);

  if (!rows.length) {
    return null;
  }

  const sum = rows.reduce(function (total, attempt) {
    return total + (attempt.score / attempt.total) * 100;
  }, 0);

  return Math.round(sum / rows.length);
}

function saveAttempt(data, attempt) {
  const row = {
    id: 'qa' + Date.now() + Math.floor(Math.random() * 1000),
    studentId: attempt.studentId,
    sessionId: attempt.sessionId,
    score: attempt.score,
    total: attempt.total,
    at: attempt.at || todayKey(),
    source: attempt.source || 'quiz'
  };

  data.attempts = data.attempts || [];
  data.attempts.push(row);
  saveStore(data);
  return row;
}

/* Absolute folder of the site, so a WhatsApp link works outside the browser. */
function siteBase() {
  if (typeof location === 'undefined') {
    return '';
  }

  return location.href.split('?')[0].replace(/[^/]*$/, '');
}

/* The quiz link the teacher sends to a student. */
function quizLink(sessionId, studentId) {
  return siteBase() + 'quiz.html?session=' + encodeURIComponent(sessionId) +
    (studentId ? '&student=' + encodeURIComponent(studentId) : '');
}

/* The message the teacher sends with the quiz link. */
function quizInviteMessage(data, session, student) {
  const quiz = quizFor(data, session.id);
  const count = quiz && quiz.questions.length ? quiz.questions.length : 3;

  return 'اختبار سريع بعد حصة ' + session.subject + '\n' +
    'الطالب: ' + student.name + '\n' +
    'افتح اللينك وجاوب ' + count + ' أسئلة، وبعدها ابعت درجتك هنا.\n' +
    'اللينك: ' + quizLink(session.id, student.id) + '\n' +
    data.centre.name;
}

function loadStore() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    try {
      const data = JSON.parse(saved);
      const seed = buildSeed();
      data.packages = data.packages || seed.packages;
      data.discounts = data.discounts || seed.discounts;
      data.purchases = data.purchases || [];
      data.quizzes = data.quizzes || seed.quizzes;
      data.attempts = data.attempts || [];
      data.rooms = data.rooms || seed.rooms;
      data.teachers = data.teachers || buildTeachers(data.sessions);
      data.sessions.forEach(function (session) {
        if (!session.roomId) {
          const match = seed.sessions.find(function (item) { return item.id === session.id; });
          session.roomId = match ? match.roomId : '';
        }
      });
      data.receipts = data.receipts || [];
      data.receiptCounter = data.receiptCounter || 1000;
      data.log = data.log || [];
      data.gate = data.gate || [];
      data.expenses = data.expenses || [];
      data.dayCloses = data.dayCloses || [];
      data.requests = data.requests || [];
      data.leads = data.leads || [];
      data.reminders = data.reminders || [];
      data.complaints = data.complaints || [];
      data.calls = data.calls || [];
      data.events = data.events || [];
      data.ratings = data.ratings || [];
      data.referrals = data.referrals || [];
      data.makeups = data.makeups || [];
      data.packageValidityDays = data.packageValidityDays || 30;
      data.absenceAlerts = data.absenceAlerts || [];
      data.weeklySends = data.weeklySends || [];
      data.studentCounter = data.studentCounter || 100;
      return data;
    } catch (error) {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const seed = buildSeed();
  saveStore(seed);
  return seed;
}

function saveStore(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function resetStore() {
  const seed = buildSeed();
  saveStore(seed);
  return seed;
}

function findSession(data, sessionId) {
  return data.sessions.find(function (session) { return session.id === sessionId; });
}

function findStudent(data, studentId) {
  return data.students.find(function (student) { return student.id === studentId; });
}

/* Adds one student from the booking form or an imported row.
   Returns { error } or { student }. */
function addStudent(data, form) {
  const name = String(form.name || '').replace(/\s+/g, ' ').trim();
  const phone = String(form.phone || '').replace(/[^0-9]/g, '');
  const grade = String(form.grade || '').trim();

  if (name.length < 3) {
    return { error: 'الاسم قصير' };
  }

  if (!/^01[0-9]{9}$/.test(phone)) {
    return { error: 'رقم الموبايل مش صح' };
  }

  if (findStudentByPhone(data, phone)) {
    return { error: 'الرقم متسجل قبل كده' };
  }

  data.studentCounter = (data.studentCounter || 100) + 1;

  const student = {
    id: 'st' + data.studentCounter,
    name: name,
    phone: phone,
    grade: grade,
    joined: todayKey()
  };

  data.students.push(student);
  saveStore(data);
  return { student: student };
}

/* A short note about a student: level, behaviour, a follow-up. */
function addStudentNote(data, studentId, text) {
  const student = findStudent(data, studentId);
  const clean = String(text || '').replace(/\s+/g, ' ').trim();

  if (!student || !clean) {
    return null;
  }

  if (!Array.isArray(student.notes)) {
    student.notes = [];
  }

  const note = { at: new Date().toISOString(), text: clean.slice(0, 300) };
  student.notes.unshift(note);
  saveStore(data);
  return note;
}

/* Archiving keeps the history but takes the student off the working lists. */
/* Centre expenses: rent, printing, electricity. Kept in the same store. */
function addExpense(data, form) {
  data.expenses = data.expenses || [];

  const item = {
    id: 'ex-' + Date.now().toString(36),
    at: new Date().toISOString(),
    label: String(form.label || '').trim(),
    amount: Math.max(Number(form.amount) || 0, 0)
  };

  data.expenses.push(item);
  logAction(data, 'expense', 'مصروف: ' + item.label + ' — ' + item.amount + ' ج.م');
  saveStore(data);
  return item;
}

function removeExpense(data, expenseId) {
  data.expenses = (data.expenses || []).filter(function (item) {
    return item.id !== expenseId;
  });
  saveStore(data);
  return data.expenses;
}

function expensesOfMonth(data, monthKey) {
  return (data.expenses || []).filter(function (item) {
    return String(item.at).slice(0, 7) === monthKey;
  }).sort(function (a, b) {
    return a.at < b.at ? 1 : -1;
  });
}

function expenseTotal(data, monthKey) {
  return expensesOfMonth(data, monthKey).reduce(function (sum, item) {
    return sum + item.amount;
  }, 0);
}

/* ---------- session housekeeping ---------- */

/* One click copies a session to the other six weekdays. */
function duplicateToWeek(data, sessionId) {
  const source = findSession(data, sessionId);

  if (!source) {
    return [];
  }

  const made = [];

  [0, 1, 2, 3, 4, 5, 6].forEach(function (day) {
    if (day === source.day) {
      return;
    }

    const copy = {
      id: 's-' + day + '-' + Date.now().toString(36) + Math.floor(Math.random() * 100),
      subject: source.subject,
      grade: source.grade,
      teacher: source.teacher,
      day: day,
      time: source.time,
      price: source.price,
      capacity: source.capacity,
      roomId: source.roomId || '',
      content: source.content || ''
    };

    data.sessions.push(copy);
    made.push(copy);
  });

  logAction(data, 'session', 'تكرار ' + source.subject + ' — ' + source.grade + ' على باقي أيام الأسبوع');
  saveStore(data);
  return made;
}

function setSessionArchived(data, sessionId, archived) {
  const session = findSession(data, sessionId);

  if (!session) {
    return null;
  }

  session.archived = archived;
  logAction(data, 'session', (archived ? 'أرشفة ' : 'استرجاع ') + session.subject + ' — ' + session.grade);
  saveStore(data);
  return session;
}

/* ---------- reminder log so the same parent is not messaged twice a day ---------- */

function logReminder(data, studentId, kind) {
  data.reminders = data.reminders || [];
  data.reminders.push({ at: new Date().toISOString(), studentId: studentId, kind: kind || 'reminder' });
  saveStore(data);
  return data.reminders;
}

/* ---------- حد الرسائل اليومي ----------
   حماية لرقم السنتر من الحظر: كل رسالة بتتسجل في reminders أو absenceAlerts
   أو weeklySends، والسقف اليومي بيتقرأ من الإعدادات (٦٠ افتراضي). */

function dailyMessageLimit(data) {
  const value = Number(data && data.settings && data.settings.dailyMessageLimit);

  return isFinite(value) && value > 0 ? Math.round(value) : 60;
}

function messagesSentToday(data) {
  const today = todayKey();
  const sameDay = function (row) {
    return String(row && row.at ? row.at : '').slice(0, 10) === today;
  };

  return (data.reminders || []).filter(sameDay).length +
    (data.absenceAlerts || []).filter(sameDay).length +
    (data.weeklySends || []).filter(sameDay).length;
}

function messageCapReached(data) {
  return messagesSentToday(data) >= dailyMessageLimit(data);
}

function messageCapText(data) {
  return 'وصلت لحد الرسائل النهاردة (' + dailyMessageLimit(data) + ' رسالة). كمّل بكرة أو ارفع الحد من الإعدادات.';
}

/* رسالة تذكير بالدفع: المبلغ المتبقي الحقيقي على الطالب، من غير أي أرقام مخترعة. */
function paymentReminderMessage(data, student) {
  const balance = studentBalance(data, student.id);

  return 'تذكير بسيط من ' + data.centre.name + '\n' +
    'الطالب: ' + student.name + '\n' +
    'المتبقي عليه: ' + Math.max(balance.due, 0) + ' ج.م\n' +
    'لو الدفعة اتدفعت خلاص، ابعتلنا ونحدث الحساب.\n' +
    'للاستفسار: ' + data.centre.phone;
}

/* نوع التذكير اللي اتبعت النهاردة (حصة أو دفع) عشان مايتبعتش مرتين بالغلط. */
function reminderSentToday(data, studentId, kind) {
  return remindersToday(data, studentId).some(function (row) {
    return (row.kind || 'reminder') === kind;
  });
}

function remindersToday(data, studentId) {
  const today = todayKey();

  return (data.reminders || []).filter(function (row) {
    return row.studentId === studentId && String(row.at).slice(0, 10) === today;
  });
}

/* ---------- enquiries: a lead moves from a call to a trial to a subscriber ---------- */

const LEAD_STAGES = [
  { key: 'lead', label: 'استفسار' },
  { key: 'trial', label: 'تجربة' },
  { key: 'joined', label: 'مشترك' },
  { key: 'lost', label: 'مش هيجي' }
];

function addLead(data, form) {
  data.leads = data.leads || [];

  const row = {
    id: 'ld-' + Date.now().toString(36),
    at: new Date().toISOString(),
    name: String(form.name || '').trim(),
    phone: String(form.phone || '').trim(),
    source: String(form.source || '').trim(),
    note: String(form.note || '').trim(),
    stage: form.stage || 'lead'
  };

  data.leads.push(row);
  logAction(data, 'lead', 'استفسار جديد: ' + row.name);
  saveStore(data);
  return row;
}

function setLeadStage(data, leadId, stage) {
  (data.leads || []).forEach(function (row) {
    if (row.id === leadId) {
      row.stage = stage;
      row.updatedAt = new Date().toISOString();
    }
  });
  saveStore(data);
  return data.leads;
}

function leadsOfStage(data, stage) {
  return (data.leads || []).filter(function (row) {
    return row.stage === stage;
  }).sort(function (a, b) {
    return a.at < b.at ? 1 : -1;
  });
}

function leadStageLabel(key) {
  const found = LEAD_STAGES.find(function (stage) { return stage.key === key; });
  return found ? found.label : key;
}

/* ---------- centre calendar: holidays, exams and room bookings ---------- */

const EVENT_TYPES = [
  { key: 'holiday', label: 'إجازة' },
  { key: 'exam', label: 'امتحان' },
  { key: 'meeting', label: 'اجتماع أو حجز قاعة' },
  { key: 'other', label: 'حدث تاني' }
];

function addEvent(data, form) {
  data.events = data.events || [];

  const row = {
    id: 'ev-' + Date.now().toString(36),
    date: form.date || todayKey(),
    title: String(form.title || '').trim(),
    type: form.type || 'other',
    roomId: form.roomId || '',
    at: new Date().toISOString()
  };

  data.events.push(row);
  logAction(data, 'event', 'حدث: ' + row.title + ' — ' + row.date);
  saveStore(data);
  return row;
}

function removeEvent(data, eventId) {
  data.events = (data.events || []).filter(function (row) {
    return row.id !== eventId;
  });
  saveStore(data);
  return data.events;
}

function eventsFrom(data, dateKey) {
  return (data.events || []).filter(function (row) {
    return row.date >= dateKey;
  }).sort(function (a, b) {
    return a.date < b.date ? -1 : 1;
  });
}

function isHoliday(data, dateKey) {
  return (data.events || []).some(function (row) {
    return row.date === dateKey && row.type === 'holiday';
  });
}

/* ---------- teacher notes, development plans and the leavers log ---------- */

function setTeacherNote(data, teacherName, note) {
  const teacher = (data.teachers || []).find(function (row) {
    return row.name === teacherName;
  });

  if (!teacher) {
    return null;
  }

  teacher.adminNote = String(note || '').trim();
  saveStore(data);
  logAction(data, 'teacher', 'ملاحظة إدارية على ' + teacherName);
  return teacher;
}

function setTeacherPlan(data, teacherName, plan) {
  const teacher = (data.teachers || []).find(function (row) {
    return row.name === teacherName;
  });

  if (!teacher) {
    return null;
  }

  teacher.devPlan = String(plan || '').trim();
  saveStore(data);
  logAction(data, 'teacher', 'خطة تطوير لـ ' + teacherName);
  return teacher;
}

function setTeacherStatus(data, teacherName, status, reason) {
  const teacher = (data.teachers || []).find(function (row) {
    return row.name === teacherName;
  });

  if (!teacher) {
    return null;
  }

  teacher.status = status;

  if (status === 'left') {
    teacher.leftAt = todayKey();
    teacher.leftReason = String(reason || '').trim();
  }

  saveStore(data);
  logAction(data, 'teacher', (status === 'left' ? 'خروج ' : 'رجوع ') + teacherName);
  return teacher;
}

function formerTeachers(data) {
  return (data.teachers || []).filter(function (row) {
    return row.status === 'left';
  });
}

/* Students who already have three or more unpaid sessions. */
function latePayers(data, threshold) {
  const limit = threshold || 3;

  return data.students.filter(function (student) {
    if (student.archived) {
      return false;
    }

    const unpaid = bookingsOfStudent(data, student.id).filter(function (booking) {
      return bookingPrice(data, booking) - booking.paid > 0;
    }).length;

    return unpaid >= limit;
  });
}

/* ---------- teacher ratings ---------- */

function addRating(data, form) {
  data.ratings = data.ratings || [];

  const row = {
    id: 'rt-' + Date.now().toString(36),
    at: new Date().toISOString(),
    teacher: form.teacher,
    sessionId: form.sessionId || '',
    score: Math.min(Math.max(Number(form.score) || 3, 1), 5),
    note: String(form.note || '').trim()
  };

  data.ratings.push(row);
  logAction(data, 'rating', 'تقييم ' + form.teacher + ': ' + row.score + '/5');
  saveStore(data);
  return row;
}

function teacherRatings(data, teacher, monthKey) {
  return (data.ratings || []).filter(function (row) {
    if (row.teacher !== teacher) {
      return false;
    }

    return monthKey ? String(row.at).slice(0, 7) === monthKey : true;
  });
}

function teacherAverage(data, teacher, monthKey) {
  const rows = teacherRatings(data, teacher, monthKey);

  if (!rows.length) {
    return null;
  }

  const total = rows.reduce(function (sum, row) { return sum + row.score; }, 0);
  return Math.round((total / rows.length) * 10) / 10;
}

/* ---------- data quality ---------- */

function dataQuality(data) {
  const issues = [];

  data.students.forEach(function (student) {
    const problems = [];

    const digits = String(student.phone || '').replace(/[^0-9]/g, '');

    if (!digits || digits.length < 10) {
      problems.push('موبايل ناقص');
    } else if (!/^01[0-9]{9}$/.test(digits)) {
      problems.push('صيغة الرقم مش مصرية');
    }

    if (!student.grade) {
      problems.push('صف ناقص');
    }

    if (String(student.name || '').trim().split(' ').length < 2) {
      problems.push('الاسم مش ثلاثي');
    }

    if (problems.length) {
      issues.push({ student: student, problems: problems });
    }
  });

  return issues;
}

function duplicatePhones(data) {
  const seen = {};

  data.students.forEach(function (student) {
    const key = String(student.phone || '').trim();

    if (!key) {
      return;
    }

    seen[key] = seen[key] || [];
    seen[key].push(student);
  });

  return Object.keys(seen).filter(function (key) {
    return seen[key].length > 1;
  }).map(function (key) {
    return { phone: key, students: seen[key] };
  });
}

/* Moves everything from one student record into another, then drops the empty one. */
function mergeStudents(data, keepId, dropId) {
  if (keepId === dropId) {
    return null;
  }

  const keep = findStudent(data, keepId);
  const drop = findStudent(data, dropId);

  if (!keep || !drop) {
    return null;
  }

  data.bookings.forEach(function (booking) {
    if (booking.studentId === dropId) {
      booking.studentId = keepId;
    }
  });

  (data.receipts || []).forEach(function (receipt) {
    if (receipt.studentId === dropId) {
      receipt.studentId = keepId;
    }
  });

  (data.purchases || []).forEach(function (purchase) {
    if (purchase.studentId === dropId) {
      purchase.studentId = keepId;
    }
  });

  (data.attempts || []).forEach(function (attempt) {
    if (attempt.studentId === dropId) {
      attempt.studentId = keepId;
    }
  });

  keep.notes = (keep.notes || []).concat(drop.notes || []);
  keep.mergedFrom = (keep.mergedFrom || []).concat([{ id: dropId, name: drop.name, at: new Date().toISOString() }]);

  data.students = data.students.filter(function (student) {
    return student.id !== dropId;
  });

  logAction(data, 'student', 'دمج ' + drop.name + ' في ' + keep.name);
  saveStore(data);
  return keep;
}

function updateStudentDetails(data, studentId, form) {
  const student = findStudent(data, studentId);

  if (!student) {
    return null;
  }

  if (form.name) {
    student.name = String(form.name).trim();
  }

  if (form.phone) {
    student.phone = String(form.phone).replace(/\s/g, '');
  }

  if (form.grade) {
    student.grade = String(form.grade).trim();
  }

  saveStore(data);
  logAction(data, 'student', 'تصحيح بيانات ' + student.name);
  return student;
}

/* ---------- substitute teachers ---------- */

function setSubstitute(data, sessionId, form) {
  const session = findSession(data, sessionId);

  if (!session) {
    return null;
  }

  session.substitutes = session.substitutes || [];
  session.substitutes = session.substitutes.filter(function (row) {
    return row.date !== form.date;
  });
  session.substitutes.push({
    date: form.date,
    name: String(form.name || '').trim(),
    pay: Math.max(Number(form.pay) || 0, 0)
  });

  logAction(data, 'substitute', 'مدرس بديل ' + form.name + ' في ' + session.subject);
  saveStore(data);
  return session;
}

function substituteOf(data, sessionId, dateKey) {
  const session = findSession(data, sessionId);

  if (!session || !session.substitutes) {
    return null;
  }

  return session.substitutes.find(function (row) {
    return row.date === dateKey;
  }) || null;
}

function substitutesInMonth(data, monthKey) {
  const rows = [];

  data.sessions.forEach(function (session) {
    (session.substitutes || []).forEach(function (row) {
      if (String(row.date).slice(0, 7) === monthKey) {
        rows.push({ session: session, date: row.date, name: row.name, pay: row.pay });
      }
    });
  });

  return rows.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}

/* A room booking on a date that already has a session in that room at that weekday. */
function roomClashOn(data, dateKey, roomId) {
  if (!roomId) {
    return null;
  }

  const weekday = new Date(dateKey + 'T12:00:00').getDay();

  return data.sessions.find(function (session) {
    return session.roomId === roomId && session.day === weekday && session.archived !== true;
  }) || null;
}

/* ---------- complaints and follow-up calls ---------- */

function addComplaint(data, form) {
  data.complaints = data.complaints || [];

  const row = {
    id: 'cp-' + Date.now().toString(36),
    at: new Date().toISOString(),
    studentId: form.studentId || '',
    text: String(form.text || '').trim(),
    status: 'open',
    reply: ''
  };

  data.complaints.push(row);
  logAction(data, 'complaint', 'شكوى: ' + row.text.slice(0, 40));
  saveStore(data);
  return row;
}

function answerComplaint(data, complaintId, reply) {
  (data.complaints || []).forEach(function (row) {
    if (row.id === complaintId) {
      row.reply = String(reply || '').trim();
      row.status = 'resolved';
      row.resolvedAt = new Date().toISOString();
    }
  });
  saveStore(data);
  return openComplaints(data);
}

function openComplaints(data) {
  return (data.complaints || []).filter(function (row) {
    return row.status === 'open';
  }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
}

function addCall(data, form) {
  data.calls = data.calls || [];

  const row = {
    id: 'cl-' + Date.now().toString(36),
    at: new Date().toISOString(),
    studentId: form.studentId || '',
    mood: form.mood || 'ok',
    note: String(form.note || '').trim()
  };

  data.calls.push(row);
  logAction(data, 'call', 'مكالمة متابعة (' + row.mood + ')');
  saveStore(data);
  return row;
}

/* Share of follow-up calls that ended with a satisfied parent. */
function satisfaction(data) {
  const calls = data.calls || [];

  if (!calls.length) {
    return null;
  }

  const happy = calls.filter(function (row) { return row.mood === 'happy'; }).length;
  return Math.round((happy / calls.length) * 100);
}

/* ---------- backup and restore ---------- */

const BACKUP_KEY = 'nokhba_backup_at';

function backupPayload(data) {
  return {
    app: 'nokhba',
    version: 1,
    exportedAt: new Date().toISOString(),
    centre: data.centre,
    data: data
  };
}

function markBackupNow() {
  try {
    localStorage.setItem(BACKUP_KEY, new Date().toISOString());
  } catch (error) {
    /* storage full or blocked: the export itself still worked */
  }
}

function lastBackupAt() {
  try {
    return localStorage.getItem(BACKUP_KEY) || '';
  } catch (error) {
    return '';
  }
}

function backupAgeDays() {
  const at = lastBackupAt();

  if (!at) {
    return null;
  }

  return Math.floor((Date.now() - new Date(at).getTime()) / 86400000);
}

/* Accepts either a full payload or a raw store object. */
function restorePayload(text) {
  const parsed = JSON.parse(text);
  const candidate = parsed && parsed.data ? parsed.data : parsed;

  if (!candidate || !Array.isArray(candidate.students) || !Array.isArray(candidate.sessions)) {
    throw new Error('الملف مش نسخة احتياطية صحيحة للنظام');
  }

  saveStore(candidate);
  return candidate;
}

/* ---------- students who stopped coming ---------- */

function lastAttendedDate(data, studentId) {
  const dates = bookingsOfStudent(data, studentId)
    .filter(function (booking) { return booking.attended === true; })
    .map(function (booking) { return booking.createdAt; })
    .sort();

  return dates.length ? dates[dates.length - 1] : '';
}

function stalledStudents(data, weeks) {
  const limit = weeks || 3;
  const now = new Date();

  return data.students.filter(function (student) {
    if (student.archived) {
      return false;
    }

    const last = lastAttendedDate(data, student.id);

    if (!last) {
      return true;
    }

    const days = Math.floor((now - new Date(last + 'T12:00:00')) / 86400000);
    return days >= limit * 7;
  }).map(function (student) {
    const last = lastAttendedDate(data, student.id);
    return { student: student, last: last };
  });
}

/* Teacher requests: reschedules and notes that need the admin to look. */
function addTeacherRequest(data, form) {
  data.requests = data.requests || [];

  const row = {
    id: 'rq-' + Date.now().toString(36),
    at: new Date().toISOString(),
    teacher: form.teacher,
    sessionId: form.sessionId || '',
    kind: form.kind || 'reschedule',
    text: String(form.text || '').trim(),
    status: 'open'
  };

  data.requests.push(row);
  logAction(data, 'request', 'طلب من ' + row.teacher + ': ' + row.text);
  saveStore(data);
  return row;
}

function openRequests(data) {
  return (data.requests || []).filter(function (row) {
    return row.status === 'open';
  }).sort(function (a, b) {
    return a.at < b.at ? 1 : -1;
  });
}

function resolveRequest(data, requestId, status) {
  (data.requests || []).forEach(function (row) {
    if (row.id === requestId) {
      row.status = status;
    }
  });
  saveStore(data);
  return openRequests(data);
}

/* End-of-day cash close: what the books say against what is in the drawer. */
function paymentsOn(data, dateKey) {
  return (data.receipts || []).filter(function (receipt) {
    return receipt.at === dateKey;
  });
}

function collectedOn(data, dateKey) {
  return paymentsOn(data, dateKey).reduce(function (sum, receipt) {
    return sum + receipt.amount;
  }, 0);
}

function dayCloseOf(data, dateKey) {
  return (data.dayCloses || []).find(function (row) {
    return row.date === dateKey;
  }) || null;
}

function closeDay(data, form) {
  data.dayCloses = data.dayCloses || [];

  const dateKey = form.date || todayKey();
  const expected = collectedOn(data, dateKey);
  const counted = Math.max(Number(form.counted) || 0, 0);
  const row = {
    id: 'dc-' + Date.now().toString(36),
    date: dateKey,
    expected: expected,
    counted: counted,
    diff: counted - expected,
    note: String(form.note || '').trim(),
    at: new Date().toISOString()
  };

  data.dayCloses = data.dayCloses.filter(function (item) {
    return item.date !== dateKey;
  });
  data.dayCloses.push(row);
  logAction(data, 'close', 'قفل يوم ' + dateKey + ' — فرق ' + row.diff + ' ج.م');
  saveStore(data);
  return row;
}

function reopenDay(data, dateKey) {
  data.dayCloses = (data.dayCloses || []).filter(function (row) {
    return row.date !== dateKey;
  });
  saveStore(data);
  return data.dayCloses;
}

/* Reception check-ins, newest last. Kept small on purpose: the last 200. */
function recordGate(data, studentId) {
  data.gate = data.gate || [];
  data.gate.push({ at: new Date().toISOString(), studentId: studentId });

  if (data.gate.length > 200) {
    data.gate = data.gate.slice(-200);
  }

  saveStore(data);
  return data.gate;
}

function setStudentArchived(data, studentId, archived) {
  const student = findStudent(data, studentId);

  if (!student) {
    return null;
  }

  student.archived = Boolean(archived);
  saveStore(data);
  return student;
}

function findStudentByPhone(data, phone) {
  const clean = phone.replace(/\s/g, '');
  return data.students.find(function (student) { return student.phone === clean; });
}

function sessionPrice(data, sessionId) {
  const session = findSession(data, sessionId);
  return session ? session.price : 0;
}

function findPackage(data, packageId) {
  return data.packages.find(function (item) { return item.id === packageId; });
}

function perSessionPrice(item) {
  return Math.round(item.price / item.sessions);
}

function findDiscount(data, code) {
  const clean = code.trim().toUpperCase();

  return data.discounts.find(function (item) { return item.code === clean; });
}

/* How much a code takes off this price, or 0 when the code is not valid. */
function discountValue(data, code, price) {
  const rule = findDiscount(data, code);

  if (!rule) {
    return 0;
  }

  if (rule.percent) {
    return Math.round((price * rule.percent) / 100);
  }

  return Math.min(rule.amount, price);
}

/* ---------- قواعد أكواد الخصم ----------
   كل استخدام بيتسجل في discountUses، ومنه بنعرف: الكود اتستخدم كام مرة،
   ومين استخدمه، وهل خلص حده أو انتهت صلاحيته. */

function discountUses(data) {
  data.discountUses = data.discountUses || [];
  return data.discountUses;
}

function discountUsesOf(data, code) {
  const clean = String(code || '').trim().toUpperCase();

  return discountUses(data).filter(function (row) { return row.code === clean; });
}

/* بيرجّع { ok, amount, error } — الرسالة بتتقال للموظف زي ما هي. */
function discountCheck(data, code, price, studentId) {
  const clean = String(code || '').trim().toUpperCase();

  if (!clean) {
    return { ok: false, amount: 0, error: 'اكتب كود الخصم' };
  }

  const rule = findDiscount(data, clean);

  if (!rule) {
    return { ok: false, amount: 0, error: 'الكود مش موجود' };
  }

  if (rule.validUntil && rule.validUntil < todayKey()) {
    return { ok: false, amount: 0, error: 'الكود انتهت صلاحيته في ' + rule.validUntil };
  }

  const uses = discountUsesOf(data, clean);

  if (rule.maxUses && uses.length >= rule.maxUses) {
    return { ok: false, amount: 0, error: 'الكود وصل حد استخدامه (' + rule.maxUses + ')' };
  }

  if (rule.ownerStudentId && studentId && rule.ownerStudentId !== studentId) {
    return { ok: false, amount: 0, error: 'الكود ده لطالب تاني' };
  }

  if (rule.oncePerStudent && studentId && uses.some(function (row) {
    return row.studentId === studentId;
  })) {
    return { ok: false, amount: 0, error: 'الطالب ده استخدم الكود قبل كده' };
  }

  return { ok: true, amount: discountValue(data, clean, price), rule: rule };
}

function logDiscountUse(data, code, studentId, amount) {
  const clean = String(code || '').trim().toUpperCase();

  if (!clean) return;

  discountUses(data).push({
    code: clean,
    studentId: studentId || '',
    amount: Math.round(Number(amount) || 0),
    at: new Date().toISOString()
  });

  saveStore(data);
}

/* كود خصم خاص بطالب مُحيل: لمرة واحدة، ومحدود على الطالب ده. */
function issueStudentCoupon(data, student, percent) {
  const base = 'REF-' + codeOf(student);
  let code = base;
  let n = 1;

  while (findDiscount(data, code)) {
    n += 1;
    code = base + '-' + n;
  }

  data.discounts = data.discounts || [];
  data.discounts.push({
    code: code,
    percent: percent || 10,
    ownerStudentId: student.id,
    oncePerStudent: true,
    maxUses: 1
  });

  saveStore(data);
  return code;
}

/* Sessions the student already paid for but has not used yet. */
function prepaidCredit(data, studentId) {
  return data.purchases
    .filter(function (purchase) { return purchase.studentId === studentId; })
    .reduce(function (sum, purchase) {
      return sum + purchase.sessionsLeft * perSessionPrice(purchase);
    }, 0);
}

function packageBalance(data, studentId) {
  return data.purchases
    .filter(function (purchase) { return purchase.studentId === studentId; })
    .reduce(function (sum, purchase) { return sum + purchase.sessionsLeft; }, 0);
}

/* صلاحية الباقة: أيام صلاحية الباقة نفسها، وإلا الإعداد العام (30 يوم افتراضي). */
function packageValidityDays(data, packageId) {
  const item = findPackage(data, packageId);

  return (item && item.validDays) || data.packageValidityDays || 30;
}

function purchaseExpiry(data, purchase) {
  const days = packageValidityDays(data, purchase.packageId);
  const start = new Date(String(purchase.createdAt || todayKey()) + 'T12:00:00');

  return new Date(start.getTime() + days * 86400000).toISOString().slice(0, 10);
}

function purchaseExpired(data, purchase) {
  return purchaseExpiry(data, purchase) < todayKey();
}

/* ترحيل رصيد باقة على باقة أحدث: الحصص المتبقية بتتنقل، والباقة القديمة بتتقفل
   بتاريخ ترحيل واضح، وصلاحية الباقة الجديدة هي اللي بتحكم بعد كده. */
function carryOverSessions(data, studentId, fromId, toId) {
  const from = (data.purchases || []).find(function (row) {
    return row.id === fromId && row.studentId === studentId;
  });
  const to = (data.purchases || []).find(function (row) {
    return row.id === toId && row.studentId === studentId;
  });

  if (!from || !to || from.id === to.id) {
    return { error: 'مفيش الباقتين دول' };
  }

  if (from.carriedTo) {
    return { error: 'رصيد الباقة دي اترحّل قبل كده' };
  }

  const moved = from.sessionsLeft || 0;

  if (moved <= 0) {
    return { error: 'مفيش حصص متبقية في الباقة دي' };
  }

  to.sessionsLeft = (to.sessionsLeft || 0) + moved;
  from.sessionsLeft = 0;
  from.carriedTo = to.id;
  from.carriedAt = new Date().toISOString();
  saveStore(data);

  const student = findStudent(data, studentId);
  logAction(data, 'package', 'ترحيل ' + moved + ' حصة — ' + (student ? student.name : 'طالب') +
    ' · صلاحية جديدة ' + purchaseExpiry(data, to));

  return { moved: moved, expiry: purchaseExpiry(data, to) };
}

/* What the student is charged for one booking: a package or a discount can change it. */
function bookingPrice(data, booking) {
  if (typeof booking.price === 'number') {
    return booking.price;
  }

  return sessionPrice(data, booking.sessionId);
}

function seatsTaken(data, sessionId) {
  return data.bookings.filter(function (booking) {
    return booking.sessionId === sessionId && !booking.cancelled;
  }).length;
}

function seatsLeft(data, sessionId) {
  const session = findSession(data, sessionId);
  return Math.max(session.capacity - seatsTaken(data, sessionId), 0);
}

function bookingsOfSession(data, sessionId) {
  return data.bookings.filter(function (booking) { return booking.sessionId === sessionId; });
}

function bookingsOfStudent(data, studentId) {
  return data.bookings.filter(function (booking) { return booking.studentId === studentId; });
}

function bookingsToday(data) {
  return data.bookings.filter(function (booking) { return booking.createdAt === todayKey(); });
}

function studentBalance(data, studentId) {
  const rows = bookingsOfStudent(data, studentId);
  const charged = rows.reduce(function (sum, booking) {
    return sum + bookingPrice(data, booking);
  }, 0);
  const paid = rows.reduce(function (sum, booking) { return sum + booking.paid; }, 0) +
    prepaidCredit(data, studentId);

  return { charged: charged, paid: paid, due: charged - paid };
}

function moneySummary(data) {
  let charged = 0;
  let paid = 0;

  data.bookings.forEach(function (booking) {
    charged = charged + bookingPrice(data, booking);
    paid = paid + booking.paid;
  });

  data.purchases.forEach(function (purchase) {
    paid = paid + purchase.sessionsLeft * perSessionPrice(purchase);
  });

  return { charged: charged, paid: paid, due: charged - paid };
}

function nextRef(data) {
  data.counter = data.counter + 1;
  return 'NK-' + data.counter;
}

/* Saves a new booking. Returns { error } when the seat cannot be taken. */
function addBooking(data, form) {
  const session = findSession(data, form.sessionId);

  if (!session) {
    return { error: 'الحصة غير موجودة' };
  }

  if (seatsLeft(data, session.id) === 0) {
    return { error: 'الحصة مكتملة، اختار حصة تانية' };
  }

  const phone = form.phone.replace(/\s/g, '');
  let student = findStudentByPhone(data, phone);

  if (!student) {
    student = {
      id: 'st' + Date.now(),
      name: form.name.trim(),
      phone: phone,
      grade: session.grade,
      joined: todayKey(),
      source: String(form.source || '').trim(),
      code: studentCode(phone)
    };
    data.students.push(student);
  }

  let price = session.price;
  let paid = 0;
  let purchase = null;
  let free = false;
  let appliedDiscount = null;
  const item = form.packageId ? findPackage(data, form.packageId) : null;

  if (loyaltyFree(data, student.id)) {
    /* Every 8 attended sessions makes this one free, and it beats package or discount. */
    free = true;
    price = 0;
  } else if (item) {
    purchase = {
      id: 'pu' + Date.now(),
      studentId: student.id,
      packageId: item.id,
      sessions: item.sessions,
      sessionsLeft: item.sessions - 1,
      price: item.price,
      createdAt: todayKey()
    };
    data.purchases.push(purchase);
    price = perSessionPrice(item);
    paid = price;
  } else if (form.discount) {
    const check = discountCheck(data, form.discount, price, student.id);

    if (!check.ok || check.amount === 0) {
      return { error: check.error || 'كود الخصم غير صحيح' };
    }

    price = price - check.amount;
    appliedDiscount = { code: String(form.discount).trim().toUpperCase(), amount: check.amount };
  }

  const booking = {
    id: 'b' + Date.now(),
    ref: nextRef(data),
    studentId: student.id,
    sessionId: session.id,
    createdAt: todayKey(),
    at: new Date().toISOString(),
    price: price,
    paid: paid,
    free: free,
    attended: null
  };

  data.bookings.push(booking);
  saveStore(data);

  if (appliedDiscount) {
    logDiscountUse(data, appliedDiscount.code, student.id, appliedDiscount.amount);
  }

  if (paid > 0) {
    addReceipt(data, {
      studentId: student.id,
      bookingId: booking.id,
      amount: paid,
      note: purchase ? 'باقة ' + purchase.sessions + ' حصص' : 'دفع مع الحجز',
      dueAfter: Math.max(studentBalance(data, student.id).due, 0)
    });
  }

  return {
    booking: booking,
    student: student,
    session: session,
    purchase: purchase,
    free: free,
    discount: appliedDiscount
  };
}

/* سبب الغياب: بعذر أو بدون عذر. */
function setAbsenceReason(data, bookingId, reason) {
  const booking = data.bookings.find(function (item) { return item.id === bookingId; });

  if (!booking || booking.attended !== false) return null;

  booking.absenceReason = reason === 'excused' ? 'excused' : 'unexcused';
  saveStore(data);
  return booking.absenceReason;
}

function absenceReasonLabel(booking) {
  if (booking.absenceReason === 'excused') return 'بعذر';
  if (booking.absenceReason === 'unexcused') return 'بدون عذر';
  return '';
}

/* غيابات متتالية من آخر حصة محسوبة للطالب. */
function consecutiveAbsences(data, studentId) {
  const rows = bookingsOfStudent(data, studentId)
    .filter(function (booking) { return booking.attended === true || booking.attended === false; })
    .slice()
    .sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); });

  let streak = 0;

  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (rows[i].attended === false) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

/* تسجيل تواصل مع ولي الأمر بعد غياب. */
function logAbsenceContact(data, studentId, note) {
  data.calls = data.calls || [];

  const row = {
    id: 'cl-' + Date.now().toString(36),
    at: new Date().toISOString(),
    studentId: studentId,
    mood: 'absence',
    note: String(note || 'تواصل بعد غياب').trim()
  };

  data.calls.push(row);
  saveStore(data);
  return row;
}

function lastAbsenceContact(data, studentId) {
  const rows = (data.calls || []).filter(function (row) {
    return row.studentId === studentId && row.mood === 'absence';
  });

  return rows.length ? rows[rows.length - 1] : null;
}

/* الطلبة المعرضين للتوقف: ٣ غيابات ورا بعض، أو حضور أقل من ٦٠٪. */
function atRiskStudents(data) {
  const rows = [];

  (data.students || []).forEach(function (student) {
    if (student.archived) return;

    const bookings = bookingsOfStudent(data, student.id).filter(function (booking) {
      return booking.attended === true || booking.attended === false;
    });

    if (!bookings.length) return;

    const present = bookings.filter(function (booking) { return booking.attended === true; }).length;
    const rate = Math.round((present / bookings.length) * 100);
    const streak = consecutiveAbsences(data, student.id);

    if (streak >= 3 || (bookings.length >= 4 && rate < 60)) {
      rows.push({
        student: student,
        streak: streak,
        rate: rate,
        marked: bookings.length,
        contact: lastAbsenceContact(data, student.id)
      });
    }
  });

  return rows.sort(function (a, b) {
    return b.streak - a.streak || a.rate - b.rate;
  });
}

/* ---------- الدخول والأدوار (ديمو) ----------
   كل الحسابات دي ديمو وباسورداتها مكتوبة، والبيانات كلها على الجهاز نفسه.
   الدور بيتحفظ في المتصفح عشان الشاشات تعرف تعرض إيه. */

const DEMO_ROLES = {
  manager: {
    label: 'مدير',
    email: 'manager@nokhba.demo',
    password: 'demo-manager',
    home: 'admin.html',
    sees: 'كل حاجة: الطلبة، الحصص، المدفوعات، التقارير، والإعدادات.'
  },
  reception: {
    label: 'استقبال',
    email: 'reception@nokhba.demo',
    password: 'demo-reception',
    home: 'board.html',
    sees: 'حضور النهاردة، الحجز السريع، وقائمة الطلبة — من غير تقارير الفلوس.'
  },
  teacher: {
    label: 'مدرس',
    email: 'teacher@nokhba.demo',
    password: 'demo-teacher',
    home: 'teacher.html',
    sees: 'حصصه هو بس، طلبته، ودرجات الكويز.'
  }
};

const SESSION_KEY = 'nokhba.session';

function currentSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function signIn(roleKey) {
  const role = DEMO_ROLES[roleKey];

  if (!role) return null;

  const session = {
    role: roleKey,
    label: role.label,
    email: role.email,
    at: new Date().toISOString()
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function signOut() {
  localStorage.removeItem(SESSION_KEY);
}

/* ---------- التأخير وسجل تعديلات الحضور ---------- */

function lateGraceMinutes(data) {
  const value = Number(data && data.settings && data.settings.lateGraceMinutes);

  return isFinite(value) && value >= 0 ? Math.round(value) : 20;
}

/* بيقرأ الوقت بصيغته العربية (٤:٠٠ م) أو ٢٤ ساعة، ويرجّع دقايق من نص الليل. */
function clockMinutes(value) {
  const text = String(value || '').trim();
  const match = text.match(/(\d{1,2})\s*:\s*(\d{2})/);

  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (/م|PM|pm/.test(text) && hours < 12) hours += 12;
  if (/ص|AM|am/.test(text) && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

function lateMinutes(booking, session, grace) {
  if (!booking.arrivedAt || !session || !session.time) return 0;

  const arrived = clockMinutes(booking.arrivedAt);
  const start = clockMinutes(session.time);

  if (arrived === null || start === null) return 0;

  const late = arrived - start;

  return late > (grace === undefined ? 20 : grace) ? late : 0;
}

function lateSummary(data) {
  const grace = lateGraceMinutes(data);
  const rows = [];

  (data.students || []).forEach(function (student) {
    if (student.archived) return;

    let sessions = 0;
    let lateCount = 0;
    let totalLate = 0;

    bookingsOfStudent(data, student.id).forEach(function (booking) {
      if (booking.attended !== true) return;

      sessions += 1;

      const minutes = lateMinutes(booking, findSession(data, booking.sessionId), grace);

      if (minutes > 0) {
        lateCount += 1;
        totalLate += minutes;
      }
    });

    if (lateCount > 0) {
      rows.push({
        student: student,
        sessions: sessions,
        lateCount: lateCount,
        average: Math.round(totalLate / lateCount),
        total: totalLate
      });
    }
  });

  return rows.sort(function (a, b) { return b.lateCount - a.lateCount || b.average - a.average; });
}

function attendanceChanges(data) {
  data.attendanceLog = data.attendanceLog || [];
  return data.attendanceLog;
}

function logAttendanceChange(data, booking, before, after) {
  if (before === after) return;

  const label = function (value) {
    if (value === true) return 'حاضر';
    if (value === false) return 'غايب';
    return 'لسه';
  };

  data.attendanceLog = data.attendanceLog || [];
  data.attendanceLog.unshift({
    at: new Date().toISOString(),
    bookingId: booking.id,
    studentId: booking.studentId,
    from: label(before),
    to: label(after)
  });
  data.attendanceLog = data.attendanceLog.slice(0, 500);
}

function setAbsenceNote(data, bookingId, note) {
  const booking = (data.bookings || []).find(function (item) { return item.id === bookingId; });

  if (!booking) return null;

  const clean = String(note || '').trim();
  booking.absenceNote = clean.slice(0, 120);
  saveStore(data);
  return booking.absenceNote;
}

/* ---------- قوائم الانتظار وإشغال الحصص ---------- */

function waitlist(data) {
  data.waitlist = data.waitlist || [];
  return data.waitlist;
}

function waitlistOf(data, sessionId) {
  return waitlist(data)
    .filter(function (row) { return row.sessionId === sessionId && !row.done; })
    .sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
}

function waitlistCount(data, sessionId) {
  return waitlistOf(data, sessionId).length;
}

/* بيضيف طالب لقائمة انتظار حصة مكتملة. لو مسجل قبل كده بيرجع نفس السطر. */
function joinWaitlist(data, sessionId, name, phone) {
  const session = findSession(data, sessionId);

  if (!session) return { error: 'الحصة مش موجودة' };

  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').replace(/[^0-9]/g, '');

  if (cleanName.length < 3) return { error: 'الاسم قصير' };
  if (!/^01[0-9]{9}$/.test(cleanPhone)) return { error: 'رقم الموبايل مش صح' };

  const existing = waitlistOf(data, sessionId).find(function (row) {
    return row.phone === cleanPhone;
  });

  if (existing) return { row: existing, already: true };

  const row = {
    id: 'wl-' + Date.now().toString(36),
    sessionId: sessionId,
    name: cleanName,
    phone: cleanPhone,
    at: new Date().toISOString(),
    done: false
  };

  waitlist(data).push(row);
  saveStore(data);
  return { row: row, position: waitlistOf(data, sessionId).length };
}

/* أول واحد في الانتظار بياخد المقعد اللي فضى. */
function promoteNextFromWaitlist(data, sessionId) {
  const next = waitlistOf(data, sessionId)[0];

  if (!next) return null;
  if (seatsLeft(data, sessionId) === 0) return null;

  const result = addBooking(data, {
    sessionId: sessionId,
    name: next.name,
    phone: next.phone,
    paid: 0,
    source: 'قائمة الانتظار'
  });

  if (result.error) return null;

  next.done = true;
  next.promotedAt = new Date().toISOString();
  next.bookingId = result.booking.id;
  saveStore(data);
  logAction(data, 'waitlist', 'ترقية من الانتظار: ' + next.name + ' — ' + (result.session.subject || ''));
  return { row: next, booking: result.booking };
}

/* إشغال كل حصة: كام محجوز من السعة، والنسبة، وطول قائمة الانتظار. */
function sessionOccupancy(data) {
  return (data.sessions || []).map(function (session) {
    const booked = seatsTaken(data, session.id);
    const capacity = Number(session.capacity) || 0;

    return {
      session: session,
      booked: booked,
      capacity: capacity,
      percent: capacity ? Math.round((booked / capacity) * 100) : 0,
      waiting: waitlistCount(data, session.id)
    };
  });
}

/* ---------- سجل تغييرات الأسعار ---------- */
function priceLog(data) {
  data.priceLog = data.priceLog || [];
  return data.priceLog;
}

function logPriceChange(data, kind, name, oldValue, newValue) {
  if (Number(oldValue) === Number(newValue)) return null;

  const row = {
    at: new Date().toISOString(),
    kind: kind,
    name: name,
    from: Number(oldValue),
    to: Number(newValue)
  };

  priceLog(data).unshift(row);
  data.priceLog = data.priceLog.slice(0, 200);
  saveStore(data);
  return row;
}

/* متوسط سعر الحصة لكل صف. */
function priceByGrade(data) {
  const groups = {};

  (data.sessions || []).forEach(function (session) {
    const grade = session.grade || 'بدون صف';
    const line = groups[grade] || { count: 0, total: 0, min: null, max: null };

    line.count += 1;
    line.total += Number(session.price) || 0;
    line.min = line.min === null ? session.price : Math.min(line.min, session.price);
    line.max = line.max === null ? session.price : Math.max(line.max, session.price);
    groups[grade] = line;
  });

  return Object.keys(groups).map(function (grade) {
    const line = groups[grade];

    return {
      grade: grade,
      count: line.count,
      average: Math.round(line.total / line.count),
      min: line.min,
      max: line.max
    };
  }).sort(function (a, b) { return b.average - a.average; });
}

/* الطلبة اللي رصيد الباقة عندهم خلص ومحتاجين تجديد. */
function exhaustedBalances(data) {
  const rows = [];

  (data.students || []).forEach(function (student) {
    if (student.archived) return;

    const purchases = (data.purchases || []).filter(function (purchase) {
      return purchase.studentId === student.id;
    });

    if (!purchases.length) return;

    if (packageBalance(data, student.id) > 0) return;

    const last = purchases[purchases.length - 1];

    rows.push({
      student: student,
      lastPurchase: last,
      expired: purchaseExpired(data, last),
      days: daysSince(last.createdAt)
    });
  });

  return rows.sort(function (a, b) { return b.days - a.days; });
}

/* ---------- نقل حجز لحصة تانية ----------
   الحجز بينتقل بالمدفوع زي ما هو، وسعره بقى سعر الحصة الجديدة،
   فالفرق (لو فيه) بيظهر على الطالب في المتبقي. ورصيد الباقة بيفضل زي ما هو. */

function moveBooking(data, bookingId, toSessionId) {
  const booking = (data.bookings || []).find(function (item) { return item.id === bookingId; });
  const target = findSession(data, toSessionId);

  if (!booking) return { error: 'الحجز مش موجود' };
  if (!target) return { error: 'الحصة الجديدة مش موجودة' };
  if (booking.cancelled) return { error: 'الحجز ده ملغي' };
  if (booking.sessionId === toSessionId) return { error: 'الحجز في الحصة دي بالفعل' };
  if (seatsLeft(data, toSessionId) === 0) return { error: 'الحصة الجديدة مكتملة' };

  const from = findSession(data, booking.sessionId) || {};
  const oldPrice = bookingPrice(data, booking);
  const newPrice = sessionPrice(data, toSessionId);

  booking.movedFrom = booking.movedFrom || [];
  booking.movedFrom.push({
    sessionId: booking.sessionId,
    price: oldPrice,
    at: new Date().toISOString()
  });
  booking.sessionId = toSessionId;
  booking.price = newPrice;
  saveStore(data);

  const student = findStudent(data, booking.studentId);
  logAction(data, 'move', 'نقل حجز ' + (booking.ref || '') + ' — ' + (student ? student.name : 'طالب') +
    ' من ' + (from.subject || '') + ' لـ ' + (target.subject || ''));

  return {
    booking: booking,
    from: from,
    to: target,
    oldPrice: oldPrice,
    newPrice: newPrice,
    difference: newPrice - oldPrice,
    due: Math.max(studentBalance(data, booking.studentId).due, 0)
  };
}

/* ---------- إلغاء حجز من الطالب ----------
   بيرجع { booking, student } أو { error } — الإلغاء بيفضى المقعد وبيسجل السبب. */

function bookingByRef(data, ref) {
  const clean = String(ref || '').trim().toUpperCase();

  return (data.bookings || []).find(function (booking) {
    return String(booking.ref || '').toUpperCase() === clean;
  });
}

function cancelBooking(data, ref, phone, reason) {
  const booking = bookingByRef(data, ref);

  if (!booking) {
    return { error: 'مفيش حجز بالرقم ده' };
  }

  if (booking.cancelled) {
    return { error: 'الحجز ده ملغي بالفعل' };
  }

  const student = findStudent(data, booking.studentId);
  const clean = String(phone || '').replace(/[^0-9]/g, '');

  if (!student || student.phone !== clean) {
    return { error: 'رقم الموبايل مش مطابق لصاحب الحجز' };
  }

  const text = String(reason || '').trim();

  if (text.length < 4) {
    return { error: 'اكتب سبب الإلغاء (٤ حروف على الأقل)' };
  }

  booking.cancelled = { at: new Date().toISOString(), reason: text, by: 'student' };
  saveStore(data);
  logAction(data, 'cancel', 'إلغاء حجز ' + (booking.ref || '') + ' — ' + student.name + ' · السبب: ' + text);

  return { booking: booking, student: student };
}

function cancellationsIn(data, monthKey) {
  return (data.bookings || []).filter(function (booking) {
    if (!booking.cancelled) return false;
    if (!monthKey) return true;
    return String(booking.cancelled.at || '').slice(0, 7) === monthKey;
  });
}

/* ---------- loyalty: 8 attended sessions, the next one free ---------- */

const LOYALTY_SIZE = 8;

function loyaltyState(data, studentId) {
  const rows = bookingsOfStudent(data, studentId);
  const attended = rows.filter(function (booking) {
    return booking.attended === true && !booking.free;
  }).length;
  const earned = Math.floor(attended / LOYALTY_SIZE);
  const used = rows.filter(function (booking) { return booking.free === true; }).length;

  return {
    attended: attended,
    cycle: attended % LOYALTY_SIZE,
    size: LOYALTY_SIZE,
    earned: earned,
    used: used,
    available: Math.max(earned - used, 0)
  };
}

function loyaltyFree(data, studentId) {
  return loyaltyState(data, studentId).available > 0;
}

/* ---------- weeks and the weekly parent report ---------- */

function shortDay(key) {
  const date = new Date(key + 'T12:00:00');
  return date.getDate() + '/' + (date.getMonth() + 1);
}

/* The week starts on Saturday, the way the centre runs. */
function weekStartKey(value) {
  const date = value ? new Date(value + 'T12:00:00') : new Date();
  const offset = (date.getDay() + 1) % 7;
  date.setDate(date.getDate() - offset);
  return date.toISOString().slice(0, 10);
}

function weekEndKey(startKey) {
  const date = new Date(startKey + 'T12:00:00');
  date.setDate(date.getDate() + 6);
  return date.toISOString().slice(0, 10);
}

function inWeek(dayKey, startKey) {
  return dayKey >= startKey && dayKey <= weekEndKey(startKey);
}

function bookingsInWeek(data, studentId, startKey) {
  return bookingsOfStudent(data, studentId).filter(function (booking) {
    return inWeek(booking.createdAt, startKey);
  });
}

function attemptsInWeek(data, studentId, startKey) {
  return attemptsOfStudent(data, studentId).filter(function (attempt) {
    return inWeek(attempt.at, startKey);
  });
}

/* What was collected from this student during the week. */
function paymentsInWeek(data, studentId, startKey) {
  return bookingsInWeek(data, studentId, startKey).reduce(function (sum, booking) {
    return sum + booking.paid;
  }, 0);
}

function weekSummary(data, studentId, startKey) {
  const rows = bookingsInWeek(data, studentId, startKey);
  const quizzes = attemptsInWeek(data, studentId, startKey);
  const balance = studentBalance(data, studentId);
  const present = rows.filter(function (booking) { return booking.attended === true; }).length;
  const absent = rows.filter(function (booking) { return booking.attended === false; }).length;
  const quizSum = quizzes.reduce(function (total, attempt) {
    return total + (attempt.score / attempt.total) * 100;
  }, 0);

  return {
    rows: rows,
    present: present,
    absent: absent,
    unmarked: rows.length - present - absent,
    paid: paymentsInWeek(data, studentId, startKey),
    due: Math.max(balance.due, 0),
    quizzes: quizzes,
    quizAverage: quizzes.length ? Math.round(quizSum / quizzes.length) : null
  };
}

function weeklyReportLink(studentId, startKey) {
  return siteBase() + 'weekly.html?student=' + encodeURIComponent(studentId) +
    '&week=' + encodeURIComponent(startKey);
}

/* The message the centre sends the parent at the end of the week. */
function parentWeekMessage(data, student, startKey) {
  const summary = weekSummary(data, student.id, startKey);
  const total = summary.rows.length;
  const money = function (value) { return value.toLocaleString('en-US') + ' ج.م'; };
  let text = 'تقرير أسبوعي — ' + data.centre.name + '\n' +
    'الطالب: ' + student.name + '\n' +
    'الأسبوع: من ' + shortDay(startKey) + ' إلى ' + shortDay(weekEndKey(startKey)) + '\n' +
    'الحضور: ' + summary.present + ' من ' + total + ' حصة';

  if (summary.absent > 0) {
    text = text + ' (غاب ' + summary.absent + ')';
  }

  text = text + '\n' +
    'المدفوع هذا الأسبوع: ' + money(summary.paid) + '\n' +
    'المتبقي على الطالب: ' + money(summary.due);

  if (summary.quizAverage !== null) {
    text = text + '\nدرجة الاختبارات: ' + summary.quizAverage + '%';
  }

  return text + '\nالتقرير كامل: ' + weeklyReportLink(student.id, startKey) + '\n' + data.centre.phone;
}

/* ---------- receipts: every payment gets a number ---------- */

function nextReceiptNo(data) {
  data.receiptCounter = (data.receiptCounter || 1000) + 1;
  return 'R-' + data.receiptCounter;
}

function addReceipt(data, receipt) {
  data.receipts = data.receipts || [];
  const row = {
    id: 'rc' + Date.now() + Math.floor(Math.random() * 1000),
    no: nextReceiptNo(data),
    studentId: receipt.studentId,
    bookingId: receipt.bookingId || '',
    amount: receipt.amount,
    dueAfter: receipt.dueAfter === undefined ? null : receipt.dueAfter,
    at: receipt.at || todayKey(),
    note: receipt.note || 'دفعة',
    reason: receipt.reason || ''
  };

  data.receipts.push(row);
  saveStore(data);
  return row;
}

/* آخر الإيصالات في السنتر، الأحدث الأول. */
function recentReceipts(data, limit) {
  return (data.receipts || []).slice()
    .sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; })
    .slice(0, limit || 10);
}

/* تسجيل دفعة على حساب الطالب: بتتوزع على أقدم الحصص اللي عليها متبقي،
   وترجّع المبلغ اللي اتسدد فعلاً (ممكن يكون أقل من المطلوب لو مفيش متبقي). */
function applyPayment(data, studentId, amount) {
  let remaining = Math.max(0, Math.round(Number(amount) || 0));
  let applied = 0;

  bookingsOfStudent(data, studentId).slice().forEach(function (booking) {
    if (remaining <= 0) return;

    const price = bookingPrice(data, booking);
    const short = Math.max(price - (Number(booking.paid) || 0), 0);

    if (short <= 0) return;

    const take = Math.min(short, remaining);

    booking.paid = (Number(booking.paid) || 0) + take;
    remaining -= take;
    applied += take;
  });

  return applied;
}

/* إلغاء دفعة بإيصالها: الفلوس بتترجع من أحدث الحصص (عكس ما اتحصّلت)،
   والإيصال بيفضل موجود وعليه السبب، فمفيش تعديل مباشر على الأرقام. */
function voidReceipt(data, receiptNo, reason) {
  const receipt = findReceipt(data, receiptNo);

  if (!receipt) {
    return { error: 'مفيش إيصال بالرقم ده' };
  }

  if (receipt.void) {
    return { error: 'الإيصال ده ملغي بالفعل' };
  }

  const clean = String(reason || '').trim();

  if (clean.length < 4) {
    return { error: 'اكتب سبب الإلغاء (٤ حروف على الأقل)' };
  }

  let remaining = receipt.amount;
  let taken = 0;

  bookingsOfStudent(data, receipt.studentId).slice().reverse().forEach(function (booking) {
    if (remaining <= 0) {
      return;
    }

    const take = Math.min(booking.paid, remaining);

    if (take <= 0) {
      return;
    }

    booking.paid = booking.paid - take;
    remaining = remaining - take;
    taken = taken + take;
  });

  receipt.void = { at: new Date().toISOString(), reason: clean, amount: taken };
  saveStore(data);

  const student = findStudent(data, receipt.studentId);
  logAction(data, 'payment', 'إلغاء دفعة ' + taken + ' ج.م — ' + (student ? student.name : 'طالب') +
    ' · السبب: ' + clean);

  return { receipt: receipt, amount: taken };
}

function receiptsOfStudent(data, studentId) {
  return (data.receipts || [])
    .filter(function (receipt) { return receipt.studentId === studentId; })
    .sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
}

function findReceipt(data, number) {
  const clean = String(number || '').trim().toUpperCase();

  return (data.receipts || []).find(function (receipt) { return receipt.no === clean; });
}

/* Takes a payment from a student: fills the oldest unpaid sessions first,
   then writes one receipt for what was actually collected. */
function payStudent(data, studentId, amount, note, reason) {
  const due = Math.max(studentBalance(data, studentId).due, 0);
  const value = Math.min(Math.max(Number(amount) || 0, 0), due);

  if (value <= 0) {
    return null;
  }

  let remaining = value;
  let allocated = 0;

  bookingsOfStudent(data, studentId).forEach(function (booking) {
    if (remaining <= 0) {
      return;
    }

    const gap = bookingPrice(data, booking) - booking.paid;

    if (gap <= 0) {
      return;
    }

    const payment = Math.min(gap, remaining);
    booking.paid = booking.paid + payment;
    allocated = allocated + payment;
    remaining = remaining - payment;
  });

  if (allocated <= 0) {
    saveStore(data);
    return null;
  }

  saveStore(data);

  const receipt = addReceipt(data, {
    studentId: studentId,
    amount: allocated,
    note: note || 'دفعة',
    reason: reason || '',
    dueAfter: Math.max(studentBalance(data, studentId).due, 0)
  });

  const student = findStudent(data, studentId);
  logAction(data, 'payment', 'دفعة ' + allocated + ' ج.م — ' + (student ? student.name : 'طالب'));

  return receipt;
}

/* ---------- تعارض الجدول ----------
   نفس اليوم ونفس الوقت: المدرس ماينفعش يبقى في حصتين، والقاعة ماينفعش تتاخد مرتين. */

/* تعارضات حصة واحدة (نفس اليوم والوقت): المدرس أو القاعة. */
function sessionClashesFor(data, session) {
  const rows = [];

  data.sessions.forEach(function (other) {
    if (other.id === session.id || other.archived) {
      return;
    }

    if (other.day !== session.day || cleanTime(other.time) !== cleanTime(session.time)) {
      return;
    }

    const teacher = other.teacher === session.teacher;
    const room = !!(session.roomId && other.roomId === session.roomId);

    if (teacher || room) {
      rows.push({ session: other, teacher: teacher, room: room });
    }
  });

  return rows;
}

/* نص قصير يشرح التعارض: مين مع مين، ولو السبب المدرس أو القاعة. */
function clashText(clashes) {
  return clashes.map(function (row) {
    const what = row.teacher && row.room ? 'نفس المدرس ونفس القاعة' : row.teacher ? 'نفس المدرس' : 'نفس القاعة';
    return row.session.subject + ' — ' + row.session.grade + ' (' + what + ')';
  }).join(' · ');
}

/* تغيير قاعة حصة: مرفوض لو هيسبب تعارض، وبيرجع السبب. */
function setSessionRoom(data, sessionId, roomId) {
  const session = findSession(data, sessionId);

  if (!session) {
    return { error: 'مفيش الحصة' };
  }

  const before = session.roomId;
  session.roomId = roomId;
  const clashes = sessionClashesFor(data, session);

  if (clashes.length) {
    session.roomId = before;
    return { error: 'مينفعش: ' + clashText(clashes) };
  }

  saveStore(data);
  logAction(data, 'session', 'قاعة ' + session.subject + ' اتغيرت');
  return { ok: true };
}

/* ---------- absence tracking ---------- */

/* The first time a session runs on or after the day the student booked it. */
function firstOccurrence(session, fromKey) {
  const start = new Date(fromKey + 'T12:00:00');
  const diff = (session.day - start.getDay() + 7) % 7;
  const date = new Date(start);
  date.setDate(date.getDate() + diff);
  return date.toISOString().slice(0, 10);
}

/* A session that already ran with nobody marking attendance counts as an absence. */
function autoMarkAbsences(data) {
  const today = todayKey();
  let marked = 0;

  data.bookings.forEach(function (booking) {
    if (booking.attended !== null && booking.attended !== undefined) {
      return;
    }

    const session = findSession(data, booking.sessionId);

    if (!session) {
      return;
    }

    const ran = firstOccurrence(session, booking.createdAt);

    if (ran < today) {
      booking.attended = false;
      booking.absentOn = ran;
      marked = marked + 1;
    }
  });

  if (marked > 0) {
    saveStore(data);
  }

  return marked;
}

function absencesOfStudent(data, studentId) {
  return bookingsOfStudent(data, studentId).filter(function (booking) {
    return booking.attended === false;
  });
}

/* The message the centre sends the parent when a student misses a session. */
/* A message for a student who still owes money. */
function duesMessage(data, student) {
  const balance = studentBalance(data, student.id);

  return 'تذكير ودّي من ' + data.centre.name + '\n' +
    'الطالب: ' + student.name + '\n' +
    'المتبقي: ' + Math.max(balance.due, 0) + ' ج.م\n' +
    'لو تحب نراجع الحساب معاك، كلمنا على ' + data.centre.phone + '.';
}

/* The first message to a new student. */
function welcomeMessage(data, student) {
  return 'أهلاً ' + student.name + ' 👋\n' +
    'إحنا ' + data.centre.name + '، ' + data.centre.address + '\n' +
    'كودك عندنا: ' + codeOf(student) + '\n' +
    'أي حاجة تحتاجها كلمنا على ' + data.centre.phone + '.';
}

/* غياب النهاردة: حجوزات حصص النهاردة اللي اتسجل عليها غياب، عشان ولي الأمر
   يتبلغ في نفس اليوم بدل ما يستنى التقرير الأسبوعي. */
function absencesToday(data) {
  const weekday = new Date().getDay();
  const today = todayKey();

  return data.bookings.filter(function (booking) {
    const session = findSession(data, booking.sessionId);

    if (!session || session.day !== weekday) {
      return false;
    }

    if (booking.attended !== false) {
      return false;
    }

    return String(booking.absentOn || booking.createdAt) <= today;
  });
}

function absenceAlertSent(data, bookingId) {
  return (data.absenceAlerts || []).some(function (row) {
    return row.bookingId === bookingId;
  });
}

function logAbsenceAlert(data, booking) {
  data.absenceAlerts = data.absenceAlerts || [];

  if (absenceAlertSent(data, booking.id)) {
    return data.absenceAlerts;
  }

  data.absenceAlerts.push({
    at: new Date().toISOString(),
    bookingId: booking.id,
    studentId: booking.studentId,
    day: todayKey()
  });
  saveStore(data);

  const student = findStudent(data, booking.studentId);
  logAction(data, 'absence-alert', 'تنبيه غياب لولي أمر ' + (student ? student.name : 'طالب'));

  return data.absenceAlerts;
}

/* تقرير ولي الأمر الأسبوعي: بنسجل إن التقرير اتبعت وإمتى، لكل طالب وأسبوع. */
function weeklySentAt(data, studentId, weekKey) {
  const row = (data.weeklySends || []).find(function (item) {
    return item.studentId === studentId && item.week === weekKey;
  });

  return row ? row.at : '';
}

function logWeeklySend(data, studentId, weekKey) {
  data.weeklySends = data.weeklySends || [];

  const row = data.weeklySends.find(function (item) {
    return item.studentId === studentId && item.week === weekKey;
  });

  if (row) {
    row.at = new Date().toISOString();
    row.count = (row.count || 1) + 1;
  } else {
    data.weeklySends.push({
      studentId: studentId,
      week: weekKey,
      at: new Date().toISOString(),
      count: 1
    });
  }

  saveStore(data);

  const student = findStudent(data, studentId);
  logAction(data, 'weekly', 'تقرير أسبوعي لولي أمر ' + (student ? student.name : 'طالب'));

  return data.weeklySends;
}

function absenceMessage(data, booking) {
  const session = findSession(data, booking.sessionId);
  const student = findStudent(data, booking.studentId);
  const day = booking.absentOn || booking.createdAt;

  return 'غياب عن حصة ' + session.subject + '\n' +
    'الطالب: ' + student.name + '\n' +
    'الحصة: ' + session.subject + ' — ' + session.grade + '\n' +
    'الميعاد: ' + formatDay(session.day) + ' — ' + session.time + ' (' + shortDay(day) + ')\n' +
    'رقم الحجز: ' + booking.ref + '\n' +
    'لو الغياب بعذر أو محتاجين نعيد الحصة كلمنا في ' + data.centre.name + ' على ' + data.centre.phone + '.';
}

function setAttendance(data, bookingId, attended, reason) {
  const booking = data.bookings.find(function (item) { return item.id === bookingId; });

  if (booking) {
    const before = booking.attended;
    booking.attended = attended;

    if (attended === true) {
      const now = new Date();
      booking.arrivedAt = String(now.getHours()).padStart(2, '0') + ':' +
        String(now.getMinutes()).padStart(2, '0');
    } else {
      delete booking.arrivedAt;
    }

    if (attended === false) {
      booking.absenceReason = reason === 'excused' ? 'excused' : 'unexcused';
    } else {
      delete booking.absenceReason;
    }

    logAttendanceChange(data, booking, before, attended);

    if (attended === false) {
      issueMakeupCredit(data, booking);
    } else {
      dropMakeupCredit(data, booking.id);
    }

    saveStore(data);

    const student = findStudent(data, booking.studentId);
    logAction(data, 'attendance', (attended ? 'حضور: ' : 'غياب: ') + (student ? student.name : 'طالب'));
  }
}

/* ---------- رصيد حصص التعويض ----------
   الغياب في حصة مدفوعة بيدي الطالب رصيد تعويض واحد. الرصيد بيتخصم لوحده أول
   ما يتحجز التعويض، ولو الحصة اللي غاب عنها كانت غير مدفوعة مابيديش رصيد. */

function makeupList(data, studentId) {
  return (data.makeups || []).filter(function (row) { return row.studentId === studentId; });
}

function makeupValidDays(data) {
  const value = Number(data && data.settings && data.settings.makeupValidDays);

  return isFinite(value) && value > 0 ? Math.round(value) : 30;
}

function makeupExpiry(data, row) {
  const days = makeupValidDays(data);
  const start = new Date(String(row.earnedAt || todayKey()) + 'T12:00:00');

  return new Date(start.getTime() + days * 86400000).toISOString().slice(0, 10);
}

function makeupExpired(data, row) {
  return makeupExpiry(data, row) < todayKey();
}

function makeupCredits(data, studentId) {
  return makeupList(data, studentId).filter(function (row) {
    return !row.usedOn && !makeupExpired(data, row);
  }).length;
}

function makeupAvailable(data, studentId) {
  return makeupList(data, studentId).filter(function (row) {
    return !row.usedOn && !makeupExpired(data, row);
  }).map(function (row) {
    return { row: row, expiry: makeupExpiry(data, row) };
  });
}

function issueMakeupCredit(data, booking) {
  data.makeups = data.makeups || [];

  if (!booking || booking.attended !== false) {
    return null;
  }

  if (booking.paid < bookingPrice(data, booking)) {
    return null;
  }

  const exists = data.makeups.find(function (row) { return row.bookingId === booking.id; });

  if (exists) {
    return exists;
  }

  const row = {
    id: 'mk' + Date.now(),
    studentId: booking.studentId,
    bookingId: booking.id,
    sessionId: booking.sessionId,
    earnedAt: todayKey(),
    usedOn: '',
    usedAt: ''
  };

  data.makeups.push(row);
  return row;
}

function dropMakeupCredit(data, bookingId) {
  data.makeups = (data.makeups || []).filter(function (row) {
    return !(row.bookingId === bookingId && !row.usedOn);
  });
}

function useMakeupCredit(data, studentId, sessionId) {
  const credit = makeupList(data, studentId).find(function (row) {
    return !row.usedOn && !makeupExpired(data, row);
  });

  if (!credit) {
    return { error: 'مفيش رصيد تعويض صالح للطالب ده' };
  }

  const session = findSession(data, sessionId);

  if (!session) {
    return { error: 'اختار الحصة' };
  }

  const booking = {
    id: 'b' + Date.now(),
    ref: nextRef(data),
    studentId: studentId,
    sessionId: session.id,
    createdAt: todayKey(),
    at: new Date().toISOString(),
    price: 0,
    paid: 0,
    free: true,
    makeup: credit.id,
    attended: null
  };

  data.bookings.push(booking);
  credit.usedOn = booking.id;
  credit.usedAt = new Date().toISOString();
  saveStore(data);

  const student = findStudent(data, studentId);
  logAction(data, 'makeup', 'حصة تعويض لـ ' + (student ? student.name : 'طالب') + ' — ' + session.subject);

  return { booking: booking };
}

/* Homework state per booking: true = done, false = not done, null = not checked. */
function setHomework(data, bookingId, state) {
  const booking = data.bookings.find(function (item) { return item.id === bookingId; });

  if (!booking) {
    return;
  }

  booking.homework = state;
  saveStore(data);

  const student = findStudent(data, booking.studentId);
  const label = state === true ? 'واجب مسلّم' : state === false ? 'واجب مش مسلّم' : 'واجب مش محدد';
  logAction(data, 'homework', label + ': ' + (student ? student.name : 'طالب'));
}

function homeworkDone(data, studentId) {
  return bookingsOfStudent(data, studentId).filter(function (booking) {
    return booking.homework === true;
  }).length;
}

function homeworkMissed(data, studentId) {
  return bookingsOfStudent(data, studentId).filter(function (booking) {
    return booking.homework === false;
  }).length;
}

function collectDue(data, studentId) {
  const receipt = payStudent(data, studentId, studentBalance(data, studentId).due, 'تحصيل متأخرات');

  return receipt ? receipt.amount : 0;
}

/* Turns a local number such as 01012345678 into the international form wa.me needs. */
function normalizePhone(phone) {
  let digits = phone.replace(/[^0-9]/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('0')) {
    digits = '20' + digits.slice(1);
  }

  return digits;
}

function whatsappLink(phone, message) {
  return 'https://wa.me/' + normalizePhone(phone) + '?text=' + encodeURIComponent(message);
}

/* The reminder the centre sends to a student before their session. */
function reminderMessage(data, booking) {
  const session = findSession(data, booking.sessionId);
  const student = findStudent(data, booking.studentId);

  return 'تذكير بحصة ' + session.subject + '\n' +
    'الطالب: ' + student.name + '\n' +
    'الميعاد: ' + formatDay(session.day) + ' — ' + session.time + '\n' +
    'المكان: ' + data.centre.name + '، ' + data.centre.address + '\n' +
    'رقم الحجز: ' + booking.ref + '\n' +
    'لو مش هتقدر تحضر كلمنا قبل الحصة.';
}

/* The message the student sends to the centre after booking. */
function bookingMessage(data, booking) {
  const session = findSession(data, booking.sessionId);
  const student = findStudent(data, booking.studentId);

  return 'أنا حجزت مقعد في ' + data.centre.name + '\n' +
    'الطالب: ' + student.name + '\n' +
    'الحصة: ' + session.subject + ' — ' + session.grade + '\n' +
    'الميعاد: ' + formatDay(session.day) + ' — ' + session.time + '\n' +
    'رقم الحجز: ' + booking.ref;
}

/* Short code each student shows as a QR on their card. */
function studentCode(phone) {
  const digits = phone.replace(/[^0-9]/g, '');
  let hash = 0;

  for (let i = 0; i < digits.length; i++) {
    hash = (hash * 31 + digits.charCodeAt(i)) % 1679616;
  }

  return 'NK-' + hash.toString(36).toUpperCase().padStart(4, '0');
}

function codeOf(student) {
  return student.code || studentCode(student.phone);
}

function findStudentByCode(data, code) {
  const clean = code.trim().toUpperCase();

  return data.students.find(function (student) {
    return codeOf(student) === clean;
  });
}

function formatDay(day) {
  return WEEK_DAYS[day];
}

/* ---------------- سجل أخطاء المتصفح ----------------
   Any script error on any page lands here, so a broken screen on a phone can be
   reported with the actual message instead of "مش شغال". Kept to the last 20. */

const ERROR_KEY = 'nokhba_errors_v1';
const ERROR_LIMIT = 20;

function logClientError(message, where) {
  try {
    const list = JSON.parse(localStorage.getItem(ERROR_KEY) || '[]');
    const page = (location.pathname.split('/').pop() || 'index.html');
    list.unshift({
      at: new Date().toISOString(),
      message: String(message || 'خطأ من غير رسالة').slice(0, 300),
      where: String(where || '').slice(0, 160),
      page: page
    });
    localStorage.setItem(ERROR_KEY, JSON.stringify(list.slice(0, ERROR_LIMIT)));
  } catch (error) {
    /* التخزين ممكن يكون مقفول في وضع التصفح الخاص، وساعتها مفيش حاجة نعملها */
  }
}

function clientErrors() {
  try {
    return JSON.parse(localStorage.getItem(ERROR_KEY) || '[]');
  } catch (error) {
    return [];
  }
}

function clearClientErrors() {
  try {
    localStorage.removeItem(ERROR_KEY);
  } catch (error) {
    /* نفس السبب فوق */
  }
}

window.addEventListener('error', function (event) {
  const where = (event.filename || '').split('/').pop() + (event.lineno ? ':' + event.lineno : '');
  logClientError(event.message, where);
});

window.addEventListener('unhandledrejection', function (event) {
  const reason = event.reason;
  logClientError(reason && reason.message ? reason.message : reason, 'promise');
});

/* إلغاء حصة كاملة: بتتعلّم ملغاة بمعاها السبب، وبنطلع رسالة جاهزة لكل طالب محجوز. */
function sessionCancelled(session) {
  return !!(session && session.cancelled);
}

function cancelSession(data, sessionId, reason) {
  const session = findSession(data, sessionId);

  if (!session) return { error: 'الحصة مش موجودة.' };
  if (session.cancelled) return { error: 'الحصة دي ملغاة بالفعل.' };

  session.cancelled = { at: new Date().toISOString(), reason: String(reason || '').trim() };
  saveStore(data);
  logAction(data, 'session-cancel', 'إلغاء حصة ' + session.subject + ' — ' + session.grade +
    (session.cancelled.reason ? ' (' + session.cancelled.reason + ')' : ''));

  return { session: session };
}

function restoreSession(data, sessionId) {
  const session = findSession(data, sessionId);

  if (!session) return { error: 'الحصة مش موجودة.' };
  if (!session.cancelled) return { error: 'الحصة مش ملغاة.' };

  delete session.cancelled;
  saveStore(data);
  logAction(data, 'session-restore', 'رجّع حصة ' + session.subject + ' — ' + session.grade);

  return { session: session };
}

/* رسالة إلغاء جاهزة لكل طالب عنده حجز مش ملغي في الحصة. */
function cancelNotices(data, sessionId) {
  const session = findSession(data, sessionId);

  if (!session) return [];

  const seen = {};
  const rows = [];

  bookingsOfSession(data, sessionId).forEach(function (booking) {
    if (booking.cancelled || seen[booking.studentId]) return;

    const student = findStudent(data, booking.studentId);

    if (!student) return;

    seen[booking.studentId] = true;
    rows.push({
      studentId: student.id,
      name: student.name,
      phone: student.phone || '',
      message: 'أهلاً ' + student.name + '، حصة ' + session.subject + ' يوم ' +
        formatDay(session.day) + ' الساعة ' + session.time + ' اتلغت' +
        (session.cancelled && session.cancelled.reason ? ' (' + session.cancelled.reason + ')' : '') +
        '. رصيدك محفوظ ويمكن تحجز حصة تعويض من ملفك، أو كلمنا نرتب ميعاد تاني.'
    });
  });

  return rows;
}

/* لون العلامة اللي بيتحفظ في الإعدادات، بيتطبق على كل صفحة. */
function applyBrandColour(data) {
  const colour = data && data.centre && data.centre.color;

  if (!colour) return;

  document.documentElement.style.setProperty('--brand', colour);
}

document.addEventListener('DOMContentLoaded', function () {
  applyBrandColour(loadStore());
});
