/* Quiz page: a short quiz after the session.
   The student answers on the phone, sees the score, and sends it to the
   teacher on WhatsApp. When the student is known (?student= or ?code=) the
   attempt is also saved on this device, so the admin sees it. */

const data = loadStore();
const params = new URLSearchParams(window.location.search);

const session = findSession(data, params.get('session'));
const quiz = session ? quizFor(data, session.id) : null;
const student = params.get('student')
  ? findStudent(data, params.get('student'))
  : (params.get('code') ? findStudentByCode(data, params.get('code')) : null);

let answers = {};

function byId(id) {
  return document.getElementById(id);
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function quizMessage(score, total, name) {
  const percent = Math.round((score / total) * 100);

  return 'نتيجة اختبار ' + session.subject + ' — ' + data.centre.name + '\n' +
    'الطالب: ' + name + '\n' +
    'الحصة: ' + session.subject + ' — ' + session.grade + ' (' + formatDay(session.day) + ' ' + session.time + ')\n' +
    'الدرجة: ' + score + ' من ' + total + ' — ' + percent + '%\n' +
    'التاريخ: ' + todayKey();
}

function emptyPage(message) {
  byId('quiz').innerHTML =
    '<div class="quiz-empty">' + message + '</div>' +
    '<p class="quiz-note"><a href="index.html">رجوع للحصص</a></p>';
}

function questionHtml(question, index) {
  const options = question.options.map(function (option, optionIndex) {
    return '<label class="opt" data-opt="' + index + '-' + optionIndex + '">' +
      '<input type="radio" name="q' + index + '" value="' + optionIndex + '" />' +
      '<span>' + esc(option) + '</span>' +
      '</label>';
  }).join('');

  return '<div class="q-block">' +
    '<h3><span class="q-num">' + (index + 1) + '</span>' + esc(question.q) + '</h3>' +
    options +
    '</div>';
}

function renderQuiz() {
  const nameValue = student ? student.name : '';

  byId('quiz').innerHTML =
    '<div class="quiz-head">' +
    '<span class="quiz-pill">' + esc(session.subject) + ' · ' + esc(session.grade) + '</span>' +
    '<h1>' + esc(quiz.title) + '</h1>' +
    '<p>' + quiz.questions.length + ' أسئلة قصيرة على اللي خدته في الحصة. جاوب وبعدها ابعت درجتك للمدرس على واتساب.</p>' +
    '</div>' +
    '<div class="quiz-card">' +
    '<label class="field-label" for="quiz-name" style="display:block;font-size:12.5px;color:var(--muted);margin-bottom:6px">اسم الطالب</label>' +
    '<input class="quiz-name" id="quiz-name" type="text" placeholder="اكتب اسمك" value="' + esc(nameValue) + '" />' +
    '</div>' +
    quiz.questions.map(questionHtml).join('') +
    '<div id="quiz-error" class="quiz-error" hidden></div>' +
    '<button class="btn btn-solid btn-block" id="quiz-submit" type="button">صحّح الاختبار</button>' +
    '<p class="quiz-note">الاختبار ده للتدريب بعد الحصة، ودرجتك بتوصل للمدرس على واتساب.</p>';

  byId('quiz').querySelectorAll('input[type="radio"]').forEach(function (input) {
    input.addEventListener('change', function () {
      answers[input.name] = Number(input.value);
      byId('quiz').querySelectorAll('[data-opt^="' + input.name.slice(1) + '-"]').forEach(function (label) {
        label.classList.toggle('is-picked', label.dataset.opt === input.name.slice(1) + '-' + input.value);
      });
    });
  });

  byId('quiz-submit').addEventListener('click', grade);
}

function grade() {
  const name = byId('quiz-name').value.trim();
  const error = byId('quiz-error');
  const missing = quiz.questions.filter(function (question, index) {
    return answers['q' + index] === undefined;
  });

  if (name.length < 3) {
    error.textContent = 'اكتب اسمك الأول.';
    error.hidden = false;
    return;
  }

  if (missing.length > 0) {
    error.textContent = 'فيه ' + missing.length + ' سؤال لسه مجاوبتش عليه.';
    error.hidden = false;
    return;
  }

  error.hidden = true;

  const total = quiz.questions.length;
  const score = quiz.questions.filter(function (question, index) {
    return answers['q' + index] === question.answer;
  }).length;

  if (student) {
    saveAttempt(data, {
      studentId: student.id,
      sessionId: session.id,
      score: score,
      total: total,
      at: todayKey()
    });
  }

  renderResult(score, total, name);
}

function renderResult(score, total, name) {
  const percent = Math.round((score / total) * 100);
  const headline = percent >= 80 ? 'ممتاز، شغل حلو!' : percent >= 50 ? 'كويس، محتاج مراجعة بسيطة.' : 'محتاج تراجع الحصة تاني.';
  const link = whatsappLink(data.centre.phone, quizMessage(score, total, name));

  byId('quiz').innerHTML =
    '<div class="result-card">' +
    '<div class="score-ring" style="--pct: ' + percent + '%"><span><b>' + score + '/' + total + '</b><small>' + percent + '%</small></span></div>' +
    '<h2>' + headline + '</h2>' +
    '<p>' + esc(name) + ' — ' + esc(session.subject) + ' (' + formatDay(session.day) + ' ' + session.time + ')</p>' +
    '<div class="result-actions">' +
    '<a class="btn btn-wa btn-block" href="' + link + '" target="_blank" rel="noopener">إرسال الدرجة للمدرس على واتساب</a>' +
    '<button class="btn btn-soft btn-block" id="quiz-again" type="button">أعد الاختبار</button>' +
    '<a class="btn btn-ghost btn-block" href="index.html">رجوع للحصص</a>' +
    '</div>' +
    '</div>' +
    '<p class="quiz-note">' + (student ? 'اتسجلت الدرجة في سجل الطالب على الجهاز ده.' : 'لو فتحت الاختبار من لينك المدرس، درجتك بتوصل له على واتساب.') + '</p>';

  byId('quiz-again').addEventListener('click', function () {
    answers = {};
    renderQuiz();
  });
}

function start() {
  if (!session) {
    emptyPage('الاختبار ده مش موجود. افتح اللينك اللي بعته لك المدرس.');
    return;
  }

  if (!quiz || !quiz.questions.length) {
    emptyPage('مفيش اختبار متسجل للحصة دي.');
    return;
  }

  renderQuiz();
}

start();
