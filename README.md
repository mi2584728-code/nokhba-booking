# النخبة — نظام حجز وإدارة لمركز تعليمي

**نسخة شغالة:** https://mi2584728-code.github.io/nokhba-booking/
**لوحة الإدارة:** https://mi2584728-code.github.io/nokhba-booking/admin.html

نظام كامل لسنتر تعليمي: صفحة حجز للطالب، ولوحة إدارة للسنتر، وتقارير للمدرسين وأولياء الأمور. عربي بالكامل ومن اليمين للشمال، ومبني للموبايل الأول، بـ HTML و CSS و JavaScript من غير أي فريمورك ومن غير خطوة build.

## الطالب

- يختار الصف، ويشوف حصصه: المدرس، اليوم، الميعاد، السعر، والمقاعد الفاضية مع شريط إشغال.
- يحجز في أربع خطوات (الاسم، الموبايل، الصف، الحصة) مع تحقق من رقم الموبايل المصري (١١ رقم يبدأ بـ 01).
- ياخد رقم حجز زي `NK-1052`، وزرار كوبي، وكارت عليه QR.
- باقات، وأكواد خصم، وبرنامج ولاء: ٨ حصص والتاسعة مجانًا.

## السنتر (لوحة الإدارة)

- **اليوم:** حجوزات النهاردة، المحصل، الطلاب، المتأخرات، وحصص اليوم.
- **الطلاب:** بحث بالاسم أو الموبايل بيفهم اختلاف الهمزة والياء والتاء المربوطة (تكتب «احمد» يلاقي «أحمد»)، وكل طالب بديونه وحضوضه وإيصالاته.
- **استيراد الطلبة من CSV:** زرار «استيراد CSV» بيقرأ ملف من Excel (اسم، موبايل، صف، بعربي أو إنجليزي)، بيتحقق من رقم الموبايل المصري، وبيتخطى الأرقام المتكررة والصفوف الغلط، وبيقولك كام طالب اتضاف وكام اتخطى.
- **سجل العمليات:** آخر ١٢ عملية (تحصيل، حضور وغياب، استيراد، استعادة بيانات) في آخر صفحة «اليوم» بالوقت والتاريخ.
- **الحصص:** كل حصة بسعتها والمقاعد الفاضية، والمدرسين، والقاعات، وتعارض المواعيد.
- **الحضور:** حاضر / غايب لكل حصة، بيتحفظ فورًا.
- **الحسابات:** تحصيل، وتقرير شهري للمركز (الدخل، الحضور، المتأخرات، الحصص الأكثر إيرادًا).
- **الغياب بيتحسب لوحده:** أي حجز ليه حصة عدت من غير تسجيل حضور بيتحول غياب، مع زرار إبلاغ ولي الأمر على واتساب.
- **الإيصالات:** كل دفعة ليها رقم (`R-1001`) وصفحة إيصال تتطبع A4 بخطين توقيع.

## التقارير

- **تقرير أسبوعي لولي الأمر:** صفحة واحدة تتطبع: الحضور، متوسط درجات الكويز، المدفوع، المتبقي، وفقرة مكتوبة لولي الأمر، وزرار يفتح واتساب والرسالة مكتوبة. الأسبوع يبدأ السبت زي ما السنتر شغال.
- **تقرير شهري للمركز** و**تقرير طالب** و**كارت طالب** بكود QR.
- **كويز بعد كل حصة**، والدرجة بتنزل في تقرير ولي الأمر.

## مدرس لكل حصة

كل مدرس بيدخل بكود ويشوف حصصه وطلابه من غير ما يشوف حسابات السنتر.

## على الموبايل

- PWA: بيتثبت على الشاشة الرئيسية ويفتح من غير نت (service worker بيخزن التطبيق كله، والصفحات بتتجاب من الشبكة الأول عشان أي تحديث يوصل فورًا).
- وضع ليلي، ونسخة إنجليزية للصفحة العامة.
- تنقل كامل بالكيبورد: زرار «تخطَّ إلى الأقسام»، حلقة تركيز واضحة على كل عنصر، وصفوف الطلبة بتتفتح بـEnter أو المسافة، والتبويبات معلمة بـrole=tab وaria-selected، ورسائل التنبيه بتتقرأ لقارئ الشاشة (aria-live).

## التشغيل

افتح `index.html` في أي متصفح، أو ارفع المجلد زي ما هو على GitHub Pages. مفيش سيرفر ومفيش build.

## البيانات (مهم)

البيانات محفوظة في `localStorage` على الجهاز اللي بتستخدمه. يعني حجز من الموبايل مش هيظهر على اللابتوب، والبيانات بتتمسح لو المستخدم نضّف بيانات المتصفح. النسخة دي ديمو كامل الشغل: **14 طالب، 8 حصص، 51 حجز**، وفي زرار «استعادة البيانات» بيرجّع الديمو في أي وقت.

لو عايز بيانات مشتركة بين الأجهزة، الخطوة اللي بعدها سيرفر وقاعدة بيانات (Render + Postgres مثلًا)، والواجهة جاهزة للتوصيل.

## الملفات

```
index.html  admin.html  teacher.html  report.html
weekly.html monthly.html receipt.html card.html quiz.html offline.html
style.css  admin.css  report.css  card.css  quiz.css
script.js  admin.js  report.js  weekly.js  monthly.js  receipt.js
quiz.js  teacher.js  store.js  pwa.js  qr.js  csv.js  i18n.js  theme.js
sw.js  manifest.webmanifest
```

---

## In English

A booking and management system for a tutoring centre, in Arabic and right-to-left, built for phones first in plain HTML, CSS and JavaScript with no framework and no build step. Students pick their grade, see each session's teacher, day, price and free seats, and book in four taps with a booking reference and a QR card. The admin side runs attendance, packages, discount codes, a quiz after each session, a loyalty rule (the ninth session free), numbered receipts for every payment, rooms and schedule clashes, and a monthly report for the centre. Each parent gets a printable weekly report with attendance, quiz average, paid and remaining, plus a WhatsApp button with the message already written. Absences are worked out from sessions that ran unmarked. It installs on a phone and opens with no connection. Data lives in the browser (localStorage), so this build is a full demo with sample data; a shared server and database is the next step.
