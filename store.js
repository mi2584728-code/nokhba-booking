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
 { id: 's1', subject: 'رياضيات', subjectEn: 'Mathematics', grade: 'الصف الثالث الثانوي', gradeEn: 'Grade 12', teacher: 'أ. عمر خالد', day: 6, time: '4:00 م', price: 150, capacity: 12, roomId: 'r1' },
 { id: 's2', subject: 'فيزياء', subjectEn: 'Physics', grade: 'الصف الثالث الثانوي', gradeEn: 'Grade 12', teacher: 'أ. كريم مصطفى', day: 6, time: '6:00 م', price: 150, capacity: 12, roomId: 'r1' },
 { id: 's3', subject: 'لغة إنجليزية', subjectEn: 'English', grade: 'الصف الثاني الثانوي', gradeEn: 'Grade 11', teacher: 'أ. سارة أحمد', day: 0, time: '3:00 م', price: 120, capacity: 10, roomId: 'r2' },
 { id: 's4', subject: 'برمجة و ICT', subjectEn: 'Programming and ICT', grade: 'الصف الأول الثانوي', gradeEn: 'Grade 10', teacher: 'أ. هبة سالم', day: 0, time: '5:00 م', price: 130, capacity: 10, roomId: 'r3' },
 { id: 's5', subject: 'رياضيات', subjectEn: 'Mathematics', grade: 'الصف الثاني الثانوي', gradeEn: 'Grade 11', teacher: 'أ. عمر خالد', day: 1, time: '4:30 م', price: 140, capacity: 12, roomId: 'r2' },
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

 return ' ' +
 ' ن ' + (centre.name || '') + ' ' +
 ' ' + contact + ' ' +
 ' ' + title + ' ' +
 (subtitle ? ' ' + subtitle + ' ' : '') +
 ' اتطبع ' + printedAtLabel() + (who ? ' · ' + who : '') + ' ' +
 ' ';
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

 data.pur
