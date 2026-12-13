/* بيانات إضافية في ملف الطالب: المدرسة، الميلاد، التصنيف، ولي الأمر التاني، واحتياج خاص.
   ملف صغير لوحده عشان يتحمّل بعد store.js في صفحات الإدارة وملف الطالب. */

function studentExtras(student) {
  const clean = student || {};

  return {
    school: clean.school || '',
    birthDate: clean.birthDate || '',
    category: clean.category || '',
    guardian2Name: clean.guardian2Name || '',
    guardian2Phone: clean.guardian2Phone || '',
    needs: clean.needs || ''
  };
}

/* بيحفظ بس الحقول اللي المستخدم كتبها، وبيسيب الباقي زي ما هو. */
function saveStudentExtras(data, studentId, fields) {
  const student = findStudent(data, studentId);

  if (!student) return { error: 'الطالب مش موجود.' };

  const next = {
    school: String((fields && fields.school) || '').trim(),
    birthDate: String((fields && fields.birthDate) || '').trim(),
    category: String((fields && fields.category) || '').trim(),
    guardian2Name: String((fields && fields.guardian2Name) || '').trim(),
    guardian2Phone: String((fields && fields.guardian2Phone) || '').trim(),
    needs: String((fields && fields.needs) || '').trim()
  };

  student.school = next.school;
  student.birthDate = next.birthDate;
  student.category = next.category;
  student.guardian2Name = next.guardian2Name;
  student.guardian2Phone = next.guardian2Phone;
  student.needs = next.needs;

  saveStore(data);
  logAction(data, 'student-extras', 'بيانات إضافية اتحدثت لـ ' + student.name);

  return { student: student };
}

/* سطر مختصر بيتعرض في ملف الطالب وصفحة المدرس. */
function studentExtrasLine(student) {
  const extras = studentExtras(student);
  const parts = [];

  if (extras.school) parts.push(extras.school);
  if (extras.category) parts.push(extras.category);
  if (extras.birthDate) parts.push('ميلاد ' + extras.birthDate);
  if (extras.guardian2Name) {
    parts.push('ولي أمر تاني: ' + extras.guardian2Name +
      (extras.guardian2Phone ? ' · ' + extras.guardian2Phone : ''));
  }

  return parts.join(' · ');
}
