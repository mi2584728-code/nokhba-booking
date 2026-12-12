/* Public page language: Arabic by default, English on demand.
   The choice is remembered on this device. The admin stays Arabic. */

const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const STRINGS = {
  ar: {
    heroTag: 'التسجيل مفتوح للترم الثاني',
    heroTitle: 'احجز مقعدك في الحصة القادمة',
    heroLead: 'مجموعات من ١٢ طالب بالكتير، مدرسين متخصصين، وتقرير أسبوعي لولي الأمر.',
    heroCta: 'شوف الحصص المتاحة',
    statStudents: 'طالب مسجل',
    statSessions: 'حصة أسبوعيًا',
    statSeats: 'مقعد متاح',
    sessionsTitle: 'الحصص المتاحة',
    sessionsSub: 'اختار الصف عشان تشوف حصصه، وبعدها اضغط احجز.',
    filterAll: 'كل الصفوف',
    emptySessions: 'مفيش حصص متاحة للصف ده حاليًا.',
    seatsLeft: '{n} مقعد متاح',
    seatsFull: 'العدد مكتمل',
    book: 'احجز',
    bookFull: 'مكتمل',
    bookedOf: 'محجوز {taken} من {capacity}',
    perSession: 'للحصة الواحدة',
    sheetTitle: 'تأكيد الحجز',
    sheetSubtitle: 'املأ البيانات وسيتم حجز المقعد فورًا.',
    labelName: 'اسم الطالب',
    placeholderName: 'الاسم ثلاثي',
    labelPhone: 'رقم الموبايل',
    phoneHint: '11 رقم يبدأ بـ 01، بنستخدمه للتواصل وتأكيد الحضور.',
    labelGrade: 'الصف الدراسي',
    labelSession: 'الحصة',
    labelPayment: 'طريقة الدفع',
    paySingle: 'حصة واحدة — الدفع عند الحضور',
    payHint: 'الباقة بتوفر فلوس، والحصص بتتخصم من رصيدك حصة بحصة.',
    packageOption: '{name} — {price} (توفر {saving})',
    labelDiscount: 'كود الخصم (اختياري)',
    placeholderDiscount: 'مثال: WELCOME10',
    priceLabel: 'المطلوب عند الحضور',
    loyaltyFree: 'الحصة دي مجانية — كملت {size} حصص في برنامج الولاء.',
    loyaltyProgress: 'برنامج الولاء: {cycle} من {size} حصص، والحصة الجاية مجانية.',
    freeExtra: 'حصة مجانية — برنامج الولاء',
    submit: 'تأكيد الحجز',
    errName: 'اكتب اسم الطالب كامل.',
    errPhone: 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.',
    errDiscount: 'كود الخصم غير صحيح',
    confirmTitle: 'تم حجز المقعد',
    confirmLead: 'احتفظ برقم الحجز، هتحتاجه عند الاستفسار أو التعديل.',
    refLabel: 'رقم الحجز',
    copyRef: 'نسخ رقم الحجز',
    copied: 'تم النسخ ✓',
    waDetails: 'إرسال التفاصيل على واتساب',
    cardLink: 'كارت الطالب بكود الحضور',
    bookAnother: 'حجز حصة تانية',
    rowStudent: 'الطالب',
    rowSession: 'الحصة',
    rowTeacher: 'المدرس',
    rowTime: 'الميعاد',
    rowAmount: 'المبلغ',
    rowExtra: 'الباقة / الخصم',
    packageExtra: '{sessions} حصص — باقي {left} حصص',
    discountExtra: 'خصم {amount}',
    footerBook: 'للحجز والاستفسار:',
    adminLink: 'لوحة الإدارة',
    installBtn: 'ثبّت التطبيق',
    themeDark: 'ليلي',
    themeLight: 'نهاري',
    close: 'إغلاق',
    currency: 'ج.م'
  },
  en: {
    heroTag: 'Enrolment open for the spring term',
    heroTitle: 'Book your seat in the next session',
    heroLead: 'Groups of at most 12 students, specialist teachers, and a weekly report for parents.',
    heroCta: 'See available sessions',
    statStudents: 'students enrolled',
    statSessions: 'weekly sessions',
    statSeats: 'seats available',
    sessionsTitle: 'Available sessions',
    sessionsSub: 'Pick a grade to see its sessions, then tap book.',
    filterAll: 'All grades',
    emptySessions: 'No sessions are open for this grade right now.',
    seatsLeft: '{n} seats left',
    seatsFull: 'Fully booked',
    book: 'Book',
    bookFull: 'Full',
    bookedOf: 'Booked {taken} of {capacity}',
    perSession: 'per session',
    sheetTitle: 'Confirm your booking',
    sheetSubtitle: 'Fill this in and the seat is booked right away.',
    labelName: 'Student name',
    placeholderName: 'Full name',
    labelPhone: 'Mobile number',
    phoneHint: '11 digits starting with 01. We use it to confirm attendance.',
    labelGrade: 'Grade',
    labelSession: 'Session',
    labelPayment: 'Payment',
    paySingle: 'Single session — pay at the door',
    payHint: 'A package saves money and the sessions come off your balance one at a time.',
    packageOption: '{name} — {price} (save {saving})',
    labelDiscount: 'Discount code (optional)',
    placeholderDiscount: 'e.g. WELCOME10',
    priceLabel: 'Due at the door',
    loyaltyFree: 'This session is free — you completed {size} sessions on the loyalty card.',
    loyaltyProgress: 'Loyalty card: {cycle} of {size} sessions. The next one is free.',
    freeExtra: 'Free session — loyalty card',
    submit: 'Confirm booking',
    errName: 'Please write the student full name.',
    errPhone: 'The mobile number must be 11 digits and start with 01.',
    errDiscount: 'That discount code is not valid',
    confirmTitle: 'Seat booked',
    confirmLead: 'Keep the booking reference. You will need it for any change.',
    refLabel: 'Booking reference',
    copyRef: 'Copy reference',
    copied: 'Copied ✓',
    waDetails: 'Send the details on WhatsApp',
    cardLink: 'Student card with the attendance code',
    bookAnother: 'Book another session',
    rowStudent: 'Student',
    rowSession: 'Session',
    rowTeacher: 'Teacher',
    rowTime: 'Time',
    rowAmount: 'Amount',
    rowExtra: 'Package / discount',
    packageExtra: '{sessions} sessions — {left} left',
    discountExtra: '{amount} off',
    footerBook: 'Bookings and enquiries:',
    adminLink: 'Admin',
    installBtn: 'Install app',
    themeDark: 'Dark',
    themeLight: 'Light',
    close: 'Close',
    currency: 'EGP'
  }
};

let lang = localStorage.getItem('nokhba_lang') === 'en' ? 'en' : 'ar';

function t(key, vars) {
  const table = STRINGS[lang] || STRINGS.ar;
  let text = table[key] !== undefined ? table[key] : STRINGS.ar[key];

  if (text === undefined) {
    return key;
  }

  if (vars) {
    Object.keys(vars).forEach(function (name) {
      text = text.split('{' + name + '}').join(vars[name]);
    });
  }

  return text;
}

function dayName(index) {
  return lang === 'en' ? EN_DAYS[index] : WEEK_DAYS[index];
}

function clockTime(time) {
  if (lang !== 'en') {
    return time;
  }

  return time.replace('م', 'PM').replace('ص', 'AM');
}

function money(value) {
  return value.toLocaleString('en-US') + ' ' + t('currency');
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';

  document.querySelectorAll('[data-i18n]').forEach(function (element) {
    element.textContent = t(element.dataset.i18n);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (element) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });

  const toggle = document.getElementById('lang-toggle');

  if (toggle) {
    toggle.textContent = lang === 'en' ? 'عربي' : 'EN';
  }

  if (typeof paintTheme === 'function') {
    paintTheme(currentTheme());
  }

  if (typeof refreshPublicPage === 'function') {
    refreshPublicPage();
  }
}

function toggleLanguage() {
  lang = lang === 'en' ? 'ar' : 'en';
  localStorage.setItem('nokhba_lang', lang);
  applyLanguage();
}
