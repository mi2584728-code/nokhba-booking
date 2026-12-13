'use strict';
const express=require('express'), {randomBytes,timingSafeEqual,createHmac}=require('node:crypto');
const demo=process.env.DEMO_MODE!=='false';
const pg=process.env.DATABASE_URL ? new (require('pg').Pool)({connectionString:process.env.DATABASE_URL}) : null;
if(process.env.RENDER && !pg) throw Error('DATABASE_URL is required on Render');
const password=process.env.ADMIN_PASSWORD;
if(!demo && (!password || password.length<14 || !pg)) throw Error('Non-demo mode requires a strong admin password and Postgres');
const sqlite=pg?null:new (require('node:sqlite').DatabaseSync)(process.env.SQLITE_PATH||'nokhba.sqlite');
const secret=process.env.SESSION_SECRET||randomBytes(48).toString('hex');
const app=express(); app.disable('x-powered-by'); app.set('trust proxy',process.env.RENDER?1:false);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const hh=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
const datePlus=(s,k)=>{const d=new Date(s+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+k);return d.toISOString().slice(0,10)};
const week=()=>{const t=today(); return datePlus(t,-((new Date(t+'T12:00:00Z').getUTCDay()+1)%7))};
const future=s=>s.date>today()||(s.date===today()&&s.time>hh());
const id=()=>randomBytes(10).toString('hex');
const code=()=>[...randomBytes(6)].map(n=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[n%32]).join('');
const clone=x=>JSON.parse(JSON.stringify(x));
const initial=()=>{const groups=demo?[
 {id:'g1',subject:'الرياضيات',name:'رياضيات · أولى ثانوي',teacher:'أ. عمر الشناوي',grade:'أولى ثانوي',room:'قاعة ١',capacity:12,active:true},
 {id:'g2',subject:'البرمجة',name:'برمجة · أولى ثانوي',teacher:'أ. مريم عادل',grade:'أولى ثانوي',room:'معمل ٢',capacity:10,active:true},
 {id:'g3',subject:'اللغة الإنجليزية',name:'إنجليزي · تانية إعدادي',teacher:'أ. سلمى مصطفى',grade:'تانية إعدادي',room:'قاعة ٣',capacity:12,active:true},
 {id:'g4',subject:'اللغة العربية',name:'عربي · تالتة إعدادي',teacher:'أ. أحمد شريف',grade:'تالتة إعدادي',room:'قاعة ٢',capacity:12,active:true}]:[];
 const slots=[], bookings=[]; if(!demo)return {groups,slots,bookings}; const base=today();
 groups.forEach((g,i)=>{for(const offset of [0,2,5,8,12,16,20]) slots.push({id:`s${i}-${offset}`,groupId:g.id,date:datePlus(base,offset+(offset===0?0:i%2)),time:['16:00','17:30','15:00','18:00'][i],duration:60,capacity:g.capacity,active:true})});
 ['ليلى حسام','آدم خالد','سلمى طارق','يوسف شريف','ملك عادل','عمر كريم','نور محمود','فريدة أحمد','سيف وائل','ريم إبراهيم'].forEach((name,i)=>bookings.push({id:id(),slotId:slots[(i%4)*7+(i>5?1:0)].id,name,phone:'',sample:true,code:code(),status:'confirmed',attendance:i===0?'present':i===1?'absent':'pending'}));
 return {groups,slots,bookings,seedDate:base}};
async function init(){if(pg){await pg.query('CREATE TABLE IF NOT EXISTS centre_demo (id integer PRIMARY KEY, state jsonb NOT NULL)'); await pg.query('INSERT INTO centre_demo (id,state) VALUES (1,$1::jsonb) ON CONFLICT DO NOTHING',[JSON.stringify(initial())]);}
 else {sqlite.exec('CREATE TABLE IF NOT EXISTS centre_demo (id integer PRIMARY KEY, state text NOT NULL)');sqlite.prepare('INSERT OR IGNORE INTO centre_demo VALUES(1,?)').run(JSON.stringify(initial()));}}
async function read(){return pg?(await pg.query('SELECT state FROM centre_demo WHERE id=1')).rows[0].state:JSON.parse(sqlite.prepare('SELECT state FROM centre_demo WHERE id=1').get().state);}
async function change(fn){if(!pg){sqlite.exec('BEGIN IMMEDIATE');try{const state=JSON.parse(sqlite.prepare('SELECT state FROM centre_demo WHERE id=1').get().state);const result=fn(state);sqlite.prepare('UPDATE centre_demo SET state=? WHERE id=1').run(JSON.stringify(state));sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}
const conn=await pg.connect();try{await conn.query('BEGIN');const state=(await conn.query('SELECT state FROM centre_demo WHERE id=1 FOR UPDATE')).rows[0].state;const result=fn(state);await conn.query('UPDATE centre_demo SET state=$1::jsonb WHERE id=1',[JSON.stringify(state)]);await conn.query('COMMIT');return result}catch(e){await conn.query('ROLLBACK');throw e}finally{conn.release()}}
function roll(state){if(!demo)return false;const t=today();if(state.seedDate===t)return false;state.seedDate=t;
 state.groups.filter(g=>/^g[1-4]$/.test(g.id)&&g.active).forEach(g=>{const i=Number(g.id.slice(1))-1;for(let k=0;k<21;k+=3){const date=datePlus(t,k),time=['16:00','17:30','15:00','18:00'][i],candidate={id:'demo-'+t+'-'+g.id+'-'+k,groupId:g.id,date,time,duration:60,capacity:g.capacity,active:true};if(!conflict(state,candidate,g))state.slots.push(candidate)}});return true}
const by=(arr,key)=>arr.find(x=>x.id===key);
const confirmed=(s,key)=>s.bookings.filter(b=>b.slotId===key&&b.status==='confirmed');
const norm=v=>String(v??'').normalize('NFKC').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06EDـ]/g,'').replace(/[أإآٱ]/g,'ا').trim().replace(/\s+/g,' ').toLowerCase();
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const overlaps=(a,b)=>a.date===b.date&&minutes(a.time)<minutes(b.time)+(b.duration||60)&&minutes(b.time)<minutes(a.time)+(a.duration||60);
const reserves=(state,s,g)=>s.active&&g?.active||confirmed(state,s.id).length>0;
const works=(s)=>s.date>=today();
function conflict(state,candidate,g,excluded){if(!reserves(state,candidate,g)||!works(candidate))return null;
 for(const other of state.slots){if(other.id===candidate.id||other.id===excluded||!overlaps(candidate,other))continue;
  const og=by(state.groups,other.groupId);if(!og||!reserves(state,other,og))continue;
  const sameTeacher=norm(g.teacher)===norm(og.teacher),sameRoom=norm(ascii(g.room))===norm(ascii(og.room)),sameGroup=g.id===og.id;
  if(sameTeacher||sameRoom||sameGroup)return {reason:sameTeacher&&sameRoom?'المدرّس والقاعة':sameTeacher?'المدرّس':sameRoom?'القاعة':'المجموعة',date:candidate.date,other,group:og};
 }return null;
}
const friendlyDate=date=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Cairo'}).format(new Date(date+'T12:00:00Z'));
function noConflict(state,candidate,g,excluded){const c=conflict(state,candidate,g,excluded); if(c)err(409,`فيه تعارض في ${c.reason} يوم ${friendlyDate(c.date)} مع «${c.group.name}» الساعة ${num(c.other.time)}. مفيش مواعيد اتغيّرت.`);}
const clean=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/.test(v)?v.trim().normalize('NFC'):'';
const ascii=v=>String(v??'').replace(/[٠-٩۰-۹]/g,d=>String(d.codePointAt(0)-(d.codePointAt(0)>=1776?1776:1632)));
const phone=v=>{let n=ascii(v).replace(/[ ()-]/g,'');if(/^\+201[0125]\d{8}$/.test(n))n='0'+n.slice(3);return /^01[0125]\d{8}$/.test(n)?n:''};
const err=(status,message)=>{throw Object.assign(new Error(message),{status})};
function cookie(req){return (req.headers.cookie||'').match(/(?:^|;\s*)nokhba=([^;]+)/)?.[1]||''}
const sign=p=>createHmac('sha256',secret).update(p).digest('base64url');
function safe(a,b){const aa=Buffer.from(a||''),bb=Buffer.from(b||'');return aa.length===bb.length&&timingSafeEqual(aa,bb)}
function auth(req,res,next){const [exp,nonce,sig]=cookie(req).split('.');if(!nonce||!Number.isFinite(Number(exp))||Number(exp)<Date.now()||!safe(sig,sign(`${exp}.${nonce}`)))return next(Object.assign(new Error('سجّل الدخول الأول.'),{status:401})); next()}
const attempts=new Map();
function limit(prefix,max,ms){return (req,res,next)=>{const t=Date.now(),key=prefix+req.ip; if(attempts.size>2000)for(const [k,v] of attempts)if(v.exp<t)attempts.delete(k); if(attempts.size>5000) return next(Object.assign(new Error('محاولات كتير. جرّب بعد شوية.'),{status:429}));let a=attempts.get(key);if(!a||a.exp<t){a={count:0,exp:t+ms};attempts.set(key,a)} if(++a.count>max)return next(Object.assign(new Error('محاولات كتير. جرّب بعد شوية.'),{status:429}));next()}}
const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
app.use((req,res,next)=>{res.set({'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'});next()});
app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD'].includes(req.method)){if(req.get('Sec-Fetch-Site')==='cross-site'||!req.is('application/json'))return res.status(403).json({message:'الطلب غير مسموح.'})}next()},express.json({limit:'8kb'}));
app.get('/health',wrap(async(req,res)=>{await read();res.send('ok')}));
app.get('/api/catalog',wrap(async(req,res)=>{let state=await read();if(demo&&roll(clone(state))){await change(roll);state=await read()}const end=datePlus(today(),21), groups=state.groups.filter(g=>g.active);const slots=state.slots.filter(s=>s.active&&future(s)&&s.date<=end&&groups.some(g=>g.id===s.groupId)).map(s=>({...s,left:Math.max(0,s.capacity-confirmed(state,s.id).length)})).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));res.json({demo,groups,slots,today:today()})}));
app.post('/api/book',limit('b',18,60000),wrap(async(req,res)=>{const {slotId}=req.body;const name=clean(req.body.name,3,80);const ph=phone(req.body.phone);if(!name||(!demo&&!ph))err(400,'اكتب اسم الطالب ورقم موبايل مصري صحيح.');
 if(demo&&(!['مريم حسن (تجربة)','زياد محمود (تجربة)','جنى كريم (تجربة)'].includes(name)||req.body.phone))err(400,'النسخة التجريبية بتستخدم رقم افتراضي. متدخلش بيانات حقيقية.');
 const result=await change(state=>{const s=by(state.slots,slotId),g=s&&by(state.groups,s.groupId);if(!s||!s.active||!g?.active||!future(s)||s.date>datePlus(today(),21))err(409,'المعاد ده مش متاح دلوقتي. اختار معاد تاني.');if(confirmed(state,s.id).length>=s.capacity)err(409,'المعاد اتملى. اختار معاد تاني.');
 if(!demo&&confirmed(state,s.id).some(b=>b.phone===ph&&b.name===name))err(409,'فيه حجز مسجّل للطالب ده في نفس المعاد.');
 let ref;do{ref=code()}while(state.bookings.some(b=>b.code===ref));const item={id:id(),slotId:s.id,name,phone:demo?'':ph,sample:demo,code:ref,status:'confirmed',attendance:'pending'};state.bookings.push(item);return {code:ref,date:s.date,time:s.time,group:g.name,room:g.room}});res.status(201).json(result)}));
app.post('/api/login',limit('l',15,300000),wrap(async(req,res)=>{if(!((demo&&req.body.demo===true)||(!demo&&typeof req.body.password==='string'&&safe(req.body.password,password))))err(401,'بيانات الدخول مش صحيحة.');const exp=Date.now()+2*3600000, nonce=randomBytes(16).toString('hex');const payload=`${exp}.${nonce}`;res.cookie('nokhba',`${payload}.${sign(payload)}`,{httpOnly:true,sameSite:'strict',secure:req.secure,maxAge:7200000,path:'/'}).json({ok:true});}));
app.get('/api/mode',(req,res)=>res.json({demo}));
app.post('/api/logout',(req,res)=>res.clearCookie('nokhba',{httpOnly:true,sameSite:'strict',secure:req.secure,path:'/'}).json({ok:true}));
app.use('/api/admin',auth);
app.get('/api/admin',wrap(async(req,res)=>{let state=await read();if(demo&&roll(clone(state))){await change(roll);state=await read()}res.json({...state,today:today(),week:week(),clock:hh(),demo})}));
app.post('/api/admin/group',wrap(async(req,res)=>{const p=req.body;const values={};for(const k of ['subject','name','teacher','grade','room'])values[k]=clean(p[k],2,70);const cap=Number(ascii(p.capacity));if(Object.values(values).some(v=>!v)||!Number.isInteger(cap)||cap<1||cap>60)err(400,'كمّل بيانات المجموعة. السعة من ١ لـ٦٠ طالب.');
 const result=await change(state=>{let g=by(state.groups,p.id);if(p.id&&!g)err(404,'المجموعة مش موجودة.');if(g){const proposed={...g,...values,capacity:cap,active:p.active!==false};if(norm(proposed.teacher)!==norm(g.teacher)||norm(ascii(proposed.room))!==norm(ascii(g.room))||(!g.active&&proposed.active)){for(const slot of state.slots.filter(x=>x.groupId===g.id))noConflict(state,slot,proposed,slot.id)}Object.assign(g,proposed)}else {g={id:id(),...values,capacity:cap,active:true};state.groups.push(g)}return g});res.json(result)}));
app.post('/api/admin/slot',wrap(async(req,res)=>{const p=req.body;const date=ascii(p.date),time=ascii(p.time),cap=Number(ascii(p.capacity)),duration=Number(ascii(p.duration??60)),weeks=Number(ascii(p.weeks??1));
 if(!/^20\d\d-\d\d-\d\d$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isInteger(cap)||cap<1||cap>60)err(400,'راجع التاريخ والوقت والسعة. السعة من ١ لـ٦٠ طالب.');
 if(!Number.isInteger(duration)||duration<15||duration>240||minutes(time)+duration>1440)err(400,'مدة الحصة من ١٥ لـ٢٤٠ دقيقة، ولازم تخلص قبل نهاية اليوم أو عندها.');
 if(!Number.isInteger(weeks)||weeks<1||weeks>12||(p.id&&weeks!==1))err(400,'التكرار من حصة واحدة لـ١٢ أسبوع ومتاح عند إضافة معاد جديد بس.');
 const result=await change(state=>{const g=by(state.groups,p.groupId);if(!g)err(404,'المجموعة مش موجودة.');const s=by(state.slots,p.id);if(p.id&&!s)err(404,'المعاد مش موجود.');
 const booked=s?confirmed(state,s.id).length:0;
 if((!s||date!==s.date||time!==s.time)&&!future({date,time}))err(400,'لازم تختار تاريخ ووقت لسه مجوش.');
 if(booked>cap)err(409,'مينفعش تقلّل السعة عن عدد الحجوزات الحالية.');if(booked&&p.groupId!==s.groupId)err(409,'المعاد فيه حجوزات. انقلها قبل تغيير المجموعة.');
 const values={groupId:g.id,date,time,duration,capacity:cap,active:p.active!==false};
 if(s){const next={...s,...values};noConflict(state,next,g,s.id);Object.assign(s,values);return {created:0}}
 const series=weeks>1?id():undefined;
 const newSlots=Array.from({length:weeks},(_,i)=>({id:id(),...values,date:datePlus(date,i*7),series}));
 for(const slot of newSlots)noConflict(state,slot,g);
 state.slots.push(...newSlots);return {created:newSlots.length};});res.json(result)}));
app.post('/api/admin/booking',wrap(async(req,res)=>{const p=req.body;const result=await change(state=>{const b=by(state.bookings,p.id);if(!b)err(404,'الحجز مش موجود.');if(b.status!=='confirmed')err(409,'الحجز اتلغى بالفعل.');if(p.action==='cancel'){b.status='cancelled';b.attendance='pending'}else if(p.action==='attendance'&&['pending','present','absent'].includes(p.value)){b.attendance=p.value}else if(p.action==='move'){const s=by(state.slots,p.slotId);if(!s||s.id===b.slotId||!s.active||!by(state.groups,s.groupId)?.active||!future(s)||confirmed(state,s.id).length>=s.capacity)err(409,'المعاد الجديد مش متاح.');if(!demo&&confirmed(state,s.id).some(x=>x.phone===b.phone&&x.name===b.name))err(409,'الطالب ده عنده حجز في المعاد الجديد.');b.slotId=s.id;b.attendance='pending'}else err(400,'اختار إجراء صحيح.');return b});res.json(result)}));
const range=p=>p==='day'?[today(),today()]:p==='week'?[week(),datePlus(week(),6)]:null;
const num=v=>String(v).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const csv=v=>{let s=String(v??'');if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
app.get('/api/admin/export',wrap(async(req,res)=>{const r=range(req.query.period);if(!r)err(400,'اختار اليوم أو الأسبوع.');const state=await read();const rows=[['الطالب','الموبايل','المادة','المجموعة','المدرّس','اليوم','الوقت','كود الحجز','الحجز','الحضور']];for(const b of state.bookings){const s=by(state.slots,b.slotId),g=s&&by(state.groups,s.groupId);if(!s||!g||s.date<r[0]||s.date>r[1])continue;rows.push([b.name,b.sample?'رقم تجريبي':"'"+b.phone,g.subject,g.name,g.teacher,num(s.date),num(s.time),b.code,b.status==='confirmed'?'مؤكد':'ملغي',({pending:'لسه',present:'حاضر',absent:'غايب'})[b.attendance]])}res.type('text/csv; charset=utf-8').attachment(`nokhba-${r[0]}-${r[1]}.csv`).send('\ufeff'+rows.map(r=>r.map(csv).join(',')).join('\r\n'));}));
app.use('/api',(req,res)=>res.status(404).json({message:'الصفحة دي مش موجودة.'}));
const staticAssets = {
"/404.html": [
"<!doctype html><html lang=\"ar-EG\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><link rel=\"stylesheet\" href=\"/style.css\"><title>الصفحة مش موج",
"ودة | النخبة</title></head><body><main class=\"wrap section\"><a href=\"/\" class=\"brand\"><span class=\"mark\">ن</span> مركز النخبة التعليمي</a><h1>الصفحة مش موجودة</h1><p><a href=\"/\" class=\"button primary\"",
">ارجع لصفحة الحجز</a></p></main></body></html>\n"
].join(''),
"/admin.html": [
"<!doctype html><html lang=\"ar-EG\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#0f4c46\"><title>لوحة الإدار",
"ة | مركز النخبة التعليمي</title><link rel=\"stylesheet\" href=\"style.css\"><script src=\"shared.js\" defer></script><script src=\"admin.js\" defer></script></head><body>\n<header><div class=\"wrap nav\"><a href",
"=\"/\" class=\"brand\"><span class=\"mark\">ن</span><span>مركز النخبة التعليمي<small>لوحة إدارة المركز</small></span></a><a class=\"button ghost\" href=\"/\">صفحة الحجز</a></div></header>\n<main class=\"wrap sect",
"ion\"><section id=\"login\" class=\"panel login\"><span class=\"pill\">لوحة الإدارة</span><h1>تسجيل الدخول</h1><p id=\"login-tip\" class=\"muted\">بنراجع تسجيل الدخول…</p><form id=\"login-form\" hidden><label id=\"",
"password-label\" hidden>كلمة المرور<input name=\"password\" type=\"password\" autocomplete=\"current-password\"></label><p id=\"login-error\" class=\"error\" role=\"alert\"></p><button type=\"submit\" id=\"login-go\" ",
"class=\"btn primary\">دخول</button></form></section>\n<section id=\"admin\" hidden><div class=\"spread top\"><div><p class=\"eyebrow\">مركز النخبة التعليمي</p><h1>لوحة الإدارة</h1><p id=\"today\" class=\"muted\"><",
"/p></div><button type=\"button\" id=\"logout\" class=\"btn ghost\">تسجيل خروج</button></div><p id=\"demo-note\" class=\"notice\" hidden>دي نسخة تجربة مشتركة. كل الطلبة والأرقام افتراضية. متدخلش بيانات شخصية أو ",
"حقيقية.</p><div id=\"counts\" class=\"stats\"></div><nav class=\"tabs\" aria-label=\"أقسام الإدارة\"><button type=\"button\" data-tab=\"bookings\" aria-pressed=\"true\">الحجوزات</button><button type=\"button\" data-t",
"ab=\"groups\" aria-pressed=\"false\">المجموعات</button><button type=\"button\" data-tab=\"slots\" aria-pressed=\"false\">المواعيد</button><button type=\"button\" data-tab=\"roster\" aria-pressed=\"false\">طلبة المجمو",
"عات</button></nav><p id=\"admin-status\" role=\"status\" class=\"status\"></p>\n<section id=\"tab-bookings\"><div class=\"spread\"><h2>الحجوزات</h2><div class=\"actions\"><a class=\"button ghost\" href=\"/api/admin/e",
"xport?period=day\" download>تصدير اليوم</a><a class=\"button ghost\" href=\"/api/admin/export?period=week\" download>تصدير الأسبوع</a></div></div><div class=\"filters panel\"><label>الفترة<select aria-label=",
"\"الفترة\" id=\"period\"><option value=\"day\">النهارده</option><option value=\"week\">الأسبوع ده</option><option value=\"all\">كل الحجوزات</option></select></label><label>ابحث بالاسم أو الكود<input id=\"search\"",
" type=\"search\" placeholder=\"مثال: ليلى\"></label></div><div id=\"bookings\" class=\"cards\" aria-live=\"polite\"></div></section>\n<section id=\"tab-groups\" hidden><div class=\"spread\"><h2>المجموعات</h2><button",
" class=\"btn primary\" id=\"add-group\">مجموعة جديدة</button></div><div id=\"groups\" class=\"cards\"></div></section>\n<section id=\"tab-slots\" hidden><div class=\"spread\"><h2>المواعيد</h2><button class=\"btn pr",
"imary\" id=\"add-slot\">معاد جديد</button></div><div class=\"filters panel\"><label>المجموعة<select aria-label=\"المجموعة\" id=\"slot-filter\"></select></label></div><div id=\"slots\" class=\"cards\"></div></secti",
"on>\n<section id=\"tab-roster\" hidden><h2>طلبة المجموعات</h2><p class=\"muted\">الطلبة اللي ليهم حجز مؤكد في المجموعة، من غير تكرار الحصص.</p><div class=\"filters panel\"><label>المجموعة<select aria-label=\"",
"المجموعة\" id=\"roster-filter\"></select></label></div><div id=\"roster\" class=\"cards\"></div></section>\n</section></main>\n<dialog id=\"editing\" aria-labelledby=\"edit-title\"><form id=\"edit-form\"><div class=",
"\"spread\"><h2 id=\"edit-title\"></h2><button type=\"button\" class=\"btn ghost\" id=\"close-edit\">إغلاق</button></div><div id=\"edit-fields\"></div><p class=\"error\" id=\"edit-error\" role=\"alert\"></p><button type",
"=\"submit\" class=\"btn primary\" id=\"edit-save\">حفظ</button></form></dialog>\n<footer><div class=\"wrap\">مركز النخبة التعليمي · المواعيد بتوقيت القاهرة</div></footer></body></html>\n"
].join(''),
"/admin.js": [
"'use strict';\nlet state,mode,tab='bookings',editor;const dlg=$('#editing'),edit=$('#edit-form');\nconst lookup=(arr,key)=>arr.find(x=>x.id===key), grp=k=>lookup(state.groups,k), sl=k=>lookup(state.slot",
"s,k), activeCount=k=>state.bookings.filter(b=>b.slotId===k&&b.status==='confirmed').length;\nconst attendance={pending:'الحضور لسه متسجلش',present:'حاضر',absent:'غايب'};\nconst available=s=>s.active&&gr",
"p(s.groupId)?.active&&(s.date>state.today||(s.date===state.today&&s.time>state.clock))&&activeCount(s.id)<s.capacity;\nconst plus=(d,k)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+k)",
";return x.toISOString().slice(0,10)};\nconst span=(v,cl='muted')=>E('p',{class:cl},v);\nconst codeEl=v=>E('bdi',{class:'code-inline'},arabic(v));\nconst groupValues=()=>state.groups.map(g=>[g.id,g.name])",
";\nconst sortedSlots=()=>[...state.slots].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));\nconst phoneText=b=>b.sample?'رقم تجريبي':arabic(b.phone);\nfunction setStatus(msg){$('#admin-status')",
".textContent=msg}\nfunction render(){const all=state.bookings.filter(b=>b.status==='confirmed');const wEnd=plus(state.week,6);$('#today').textContent=day(state.today)+' · بتوقيت القاهرة';$('#demo-note'",
").hidden=!state.demo;$('#counts').replaceChildren(stat(all.filter(b=>sl(b.slotId)?.date===state.today).length,'حجز النهارده'),stat(all.filter(b=>sl(b.slotId)?.date>=state.week&&sl(b.slotId)?.date<=wEn",
"d).length,'حجز الأسبوع'),stat(state.groups.filter(g=>g.active).length,'مجموعة مفتوحة'));\n if(tab==='bookings')renderBookings();else if(tab==='groups')renderGroups();else if(tab==='slots'){setOptions($",
"('#slot-filter'),groupValues(),'كل المجموعات');renderSlots()}else{setOptions($('#roster-filter'),groupValues(),null);renderRoster()}}\nfunction renderBookings(){const p=$('#period').value, q=$('#search",
"').value.trim().toLocaleLowerCase();const records=state.bookings.map(b=>({...b,s:sl(b.slotId)})).filter(b=>b.s&&(p==='all'||(p==='day'?b.s.date===state.today:b.s.date>=state.week&&b.s.date<=plus(state",
".week,6)))&&(!q||b.name.toLocaleLowerCase().includes(q)||b.code.toLowerCase().includes(q)||arabic(b.code).toLowerCase().includes(q))).sort((a,b)=>(a.s.date+a.s.time).localeCompare(b.s.date+b.s.time));",
"$('#bookings').replaceChildren(...(records.length?records.map(b=>{const is=b.status==='confirmed',g=grp(b.s.groupId);const changeAtt=E('select',{'aria-label':'حضور '+b.name},Object.entries(attendance)",
".map(([k,v])=>E('option',{value:k},v)));changeAtt.value=b.attendance;changeAtt.onchange=async()=>{changeAtt.disabled=true;try{await api('/api/admin/booking',{id:b.id,action:'attendance',value:changeAt",
"t.value});await load('الحضور اتسجّل.')}catch(e){changeAtt.value=b.attendance;changeAtt.disabled=false;setStatus(e.message)}};\n return E('article',{class:'card'},E('span',{class:'pill'},is?'حجز مؤكد':'",
"حجز ملغي'),E('h3',{},b.name),span(`${g.name} · ${day(b.s.date)} · ${tm(b.s.time)}`),span(phoneText(b),'compact'),E('p',{class:'compact'},'كود الحجز: ',codeEl(b.code)),is?E('label',{},'تسجيل الحضور',ch",
"angeAtt):null,is?E('div',{class:'actions'},btn('انقل الحجز',()=>openMove(b)),btn('إلغاء الحجز',()=>openCancel(b),'danger')):null)}):[empty('مفيش حجوزات مطابقة للفترة أو البحث ده.')]))}\nfunction render",
"Groups(){$('#groups').replaceChildren(...(state.groups.length?state.groups.map(g=>E('article',{class:'card'},E('span',{class:'pill'},g.active?'مفتوحة للحجز':'مقفولة للحجز'),E('h3',{},g.name),span(g.su",
"bject+' · '+g.teacher),span(`${g.grade} · ${g.room} · السعة ${num(g.capacity)}`,'compact'),btn('عدّل المجموعة',()=>openGroup(g)))):[empty('مفيش مجموعات. ابدأ بإضافة مجموعة جديدة.')]))}\nfunction render",
"Slots(){const f=$('#slot-filter').value;const ss=sortedSlots().filter(s=>(!f||f===s.groupId)&&s.date>=state.today).slice(0,100);$('#slots').replaceChildren(...(ss.length?ss.map(s=>{const g=grp(s.group",
"Id);return E('article',{class:'card'},E('span',{class:'pill'},s.active?'مفتوح':'مقفول'),E('h3',{},g.name),span(`${day(s.date)} · ${tm(s.time)}`),span(`${num(activeCount(s.id))} حجز من ${num(s.capacity",
")} · ${g.room} · ${num(s.duration||60)} دقيقة`,'compact'),s.series?E('span',{class:'pill'},'معاد ضمن سلسلة أسبوعية'):null,btn('عدّل المعاد',()=>openSlot(s)))}):[empty('مفيش مواعيد قادمة للمجموعة دي.')",
"]))}\nfunction renderRoster(){const gId=$('#roster-filter').value;const students=new Map();for(const b of state.bookings){if(b.status!=='confirmed'||sl(b.slotId)?.groupId!==gId)continue;const k=b.name+",
"'|'+b.phone;if(!students.has(k))students.set(k,{b,count:0});students.get(k).count++}$('#roster').replaceChildren(...(students.size?[...students.values()].sort((a,b)=>a.b.name.localeCompare(b.b.name,'a",
"r')).map(({b,count})=>E('article',{class:'card'},E('h3',{},b.name),span(phoneText(b)),E('span',{class:'pill'},`${num(count)} حجز مؤكد`))):[empty('مفيش طلبة ليهم حجز مؤكد في المجموعة دي.')]))}\nconst la",
"bel=(text,input)=>{input.setAttribute('aria-label',text);return E('label',{},text,input)};\nconst input=(k,value,props={})=>E('input',{name:k,value,required:true,maxlength:70,...props});\nconst select=(",
"k,items,selected)=>{const el=E('select',{name:k,required:true},items.map(([v,t])=>E('option',{value:v},t)));if(selected)el.value=selected;return el};\nconst check=(text,on)=>E('label',{class:'check'},E",
"('input',{type:'checkbox',name:'active',checked:on}),text);\nfunction start(title,fields,action,toPayload,success,save='حفظ'){editor={action,toPayload,success};$('#edit-title').textContent=title;$('#ed",
"it-fields').replaceChildren(...fields);$('#edit-save').textContent=save;$('#edit-save').disabled=false;$('#edit-save').className='btn '+(save==='أكد الإلغاء'?'danger':'primary');$('#edit-error').textC",
"ontent='';dlg.showModal()}\nfunction openGroup(g){g=g||{active:true,capacity:12};start(g.id?'تعديل المجموعة':'مجموعة جديدة',[...Object.entries({subject:'المادة',name:'اسم المجموعة',teacher:'المدرّس',gr",
"ade:'الصف الدراسي',room:'القاعة'}).map(([k,t])=>label(t,input(k,g[k]||''))),label('السعة',input('capacity',g.capacity,{inputmode:'numeric',maxlength:2})),check('مفتوحة للحجز',g.active)],'group',f=>({.",
"..Object.fromEntries(new FormData(f)),id:g.id,active:f.elements.active.checked}),'بيانات المجموعة اتحفظت.')}\nconst digits=x=>String(x??'').replace(/[٠-٩۰-۹]/g,d=>String(d.codePointAt(0)-(d.codePointAt",
"(0)>=1776?1776:1632)));\nconst showDate=value=>arabic(value.split('-').reverse().join('/'));\nfunction openSlot(s){if(!state.groups.length){setStatus('ضيف مجموعة الأول عشان تقدر تحدد معاد.');return}\n s=",
"s||{active:true,date:state.today,time:'17:00',capacity:state.groups[0].capacity,groupId:$('#slot-filter').value||state.groups[0].id};const g=grp(s.groupId);\n const gs=select('groupId',groupValues(),s.",
"groupId),cap=input('capacity',num(s.id?s.capacity:g.capacity),{inputmode:'numeric',maxlength:2});gs.onchange=()=>{if(!s.id)cap.value=num(grp(gs.value).capacity)};\n const [localTime,period]=tm(s.time).",
"split(/\\s+/u);\n const dateInput=input('date',showDate(s.date),{inputmode:'text',dir:'ltr',class:'locale-number',maxlength:10,'aria-describedby':'slot-date-hint'});\n const at=input('time',localTime,{in",
"putmode:'text',dir:'ltr',class:'locale-number',maxlength:5,'aria-describedby':'slot-time-hint'});\n const part=select('timePart',[['am','ص (صباحًا)'],['pm','م (مساءً)']],period==='ص'?'am':'pm');\n const",
" dur=input('duration',num(s.duration||60),{inputmode:'numeric',maxlength:3});\n for(const el of [dateInput,at,cap,dur])el.addEventListener('input',()=>{const start=el.selectionStart,end=el.selectionEnd",
";const normalized=arabic(digits(el.value));if(el.value!==normalized){el.value=normalized;el.setSelectionRange(start,end)}});\n start(s.id?'تعديل المعاد':'معاد جديد',[label('المجموعة',gs),label('التاريخ",
"',dateInput),E('small',{class:'muted',id:'slot-date-hint'},'يوم / شهر / سنة، مثال: ١٥/١٢/٢٠٢٦'),E('div',{class:'slot-clock'},label('الوقت بتوقيت القاهرة',at),label('الفترة',part)),E('small',{class:'mu",
"ted',id:'slot-time-hint'},'ساعة : دقيقة، مثال: ١٢:٣٠ م'),label('السعة',cap),label('المدة بالدقائق',dur),...(!s.id?[label('التكرار الأسبوعي',select('weeks',Array.from({length:12},(_,i)=>[String(i+1),i=",
"==0?'مرة واحدة':`${num(i+1)} مواعيد أسبوعية، شامل أول حصة`]),'1')),span('كل المواعيد هتتحفظ مع بعض. تقدر تعدّل كل حصة لوحدها بعد الحفظ.')]:[]),check('مفتوح للحجز',s.active)],'slot',f=>{\n  const payloa",
"d=Object.fromEntries(new FormData(f));const d=digits(payload.date).match(/^(\\d{1,2})\\s*[/.-]\\s*(\\d{1,2})\\s*[/.-]\\s*(\\d{4})$/u);const t=digits(payload.time).match(/^(\\d{1,2})\\s*[:：]\\s*([0-5]\\d)$/u);\n  ",
"if(!d)throw Error('اكتب التاريخ بالترتيب ده: يوم / شهر / سنة. مثال: ١٥/١٢/٢٠٢٦.');if(!t||Number(t[1])<1||Number(t[1])>12)throw Error('اكتب الساعة والدقيقة، مثال: ١٢:٣٠، واختار ص أو م.');\n  const to2=x",
"=>x.padStart(2,'0');return {...payload,date:`${d[3]}-${to2(d[2])}-${to2(d[1])}`,time:`${to2(String(Number(t[1])%12+(payload.timePart==='pm'?12:0)))}:${t[2]}`,id:s.id,active:f.elements.active.checked};",
"\n },r=>r.created>1?`المواعيد الأسبوعية اتحفظت: ${num(r.created)}.`:'بيانات المعاد اتحفظت.');\n}\nfunction openMove(b){const av=sortedSlots().filter(s=>s.id!==b.slotId&&available(s));if(!av.length){setSt",
"atus('مفيش معاد تاني عنده مقعد متاح.');return}start('نقل الحجز',[span('اختار معاد جديد للطالب: '+b.name),label('المعاد الجديد',select('slotId',av.map(s=>[s.id,`${grp(s.groupId).name} · ${day(s.date)} ",
"· ${tm(s.time)}`])))],'booking',f=>({id:b.id,action:'move',slotId:f.elements.slotId.value}),'الحجز اتنقل.','تأكيد النقل')}\nfunction openCancel(b){start('إلغاء الحجز',[span(`هتلغي حجز ${b.name} والمقعد",
" هيتاح من جديد.`,'notice')],'booking',()=>({id:b.id,action:'cancel'}),'الحجز اتلغى.','أكد الإلغاء')}\nedit.onsubmit=async e=>{e.preventDefault();const save=$('#edit-save');save.disabled=true;$('#edit-e",
"rror').textContent='';try{const result=await api('/api/admin/'+editor.action,editor.toPayload(edit));const msg=typeof editor.success==='function'?editor.success(result):editor.success;dlg.close();awai",
"t load(msg)}catch(e){$('#edit-error').textContent=e.message;$('#edit-save').scrollIntoView({block:'nearest'})}finally{save.disabled=false}};\n$('#close-edit').onclick=()=>dlg.close();$('#add-group').on",
"click=()=>openGroup();$('#add-slot').onclick=()=>openSlot();$('#search').oninput=renderBookings;$('#period').onchange=renderBookings;$('#slot-filter').onchange=renderSlots;$('#roster-filter').onchange",
"=renderRoster;\n$$('[data-tab]').forEach(button=>button.onclick=()=>{tab=button.dataset.tab;$$('[data-tab]').forEach(x=>{x.setAttribute('aria-pressed',x===button);$('#tab-'+x.dataset.tab).hidden=x!==bu",
"tton});setStatus('');render()});\nasync function load(message=''){try{state=await api('/api/admin');$('#login').hidden=true;$('#admin').hidden=false;render();setStatus(message)}catch(e){if(e.status===4",
"01){$('#login').hidden=false;$('#admin').hidden=true;}else if(state)setStatus(e.message);else $('#login-error').textContent=e.message;}}\n$('#login-form').onsubmit=async e=>{e.preventDefault();const b=",
"$('#login-go');b.disabled=true;$('#login-error').textContent='';try{await api('/api/login',mode.demo?{demo:true}:{password:e.target.elements.password.value});e.target.reset();await load()}catch(e){$('",
"#login-error').textContent=e.message}finally{b.disabled=false}};\n$('#logout').onclick=async()=>{try{await api('/api/logout',{});location.reload()}catch(e){setStatus(e.message)}};\n(async()=>{try{mode=a",
"wait api('/api/mode');$('#login-tip').textContent=mode.demo?'اضغط دخول تجريبي عشان تشوف لوحة البيانات الافتراضية. مش محتاج كلمة مرور.':'اكتب كلمة مرور إدارة المركز.';$('#login-go').textContent=mode.de",
"mo?'دخول تجريبي':'دخول';$('#password-label').hidden=mode.demo;const form=$('#login-form');form.elements.password.required=!mode.demo;form.hidden=false;await load()}catch(e){$('#login-tip').textContent",
"=e.message;$('#login').append(btn('حاول تاني',()=>location.reload()))}})();\n"
].join(''),
"/booking.js": [
"'use strict';\nlet catalog, selected, activeCode;const d=$('#book-dialog'),form=$('#book-form');\nconst subject=$('#subject'),group=$('#group'),teacher=$('#teacher');\nfunction render(){const gBy=new Map",
"(catalog.groups.map(g=>[g.id,g]));const options=items=>[...new Set(items)].sort((a,b)=>a.localeCompare(b,'ar')).map(x=>[x,x]);setOptions(subject,options(catalog.groups.map(g=>g.subject)),'كل المواد');",
"setOptions(teacher,options(catalog.groups.map(g=>g.teacher)),'كل المدرّسين');setOptions(group,catalog.groups.filter(g=>(!subject.value||subject.value===g.subject)&&(!teacher.value||teacher.value===g.t",
"eacher)).map(g=>[g.id,g.name]),'كل المجموعات');const slots=catalog.slots.filter(s=>{const g=gBy.get(s.groupId);return (!subject.value||g.subject===subject.value)&&(!teacher.value||g.teacher===teacher.",
"value)&&(!group.value||g.id===group.value)});\n $('#mode').textContent=catalog.demo?'نسخة تجريبية · بيانات افتراضية':'الحجز مفتوح';$('#stats').replaceChildren(stat(catalog.groups.length,'مجموعة'),stat(",
"catalog.slots.length,'معاد قادم'),stat(catalog.slots.reduce((a,s)=>a+s.left,0),'مقعد متاح'));$('#catalog-msg').textContent=slots.length?`${num(slots.length)} معاد`:'';\n $('#cards').replaceChildren(...",
"(slots.length?slots.map(s=>{const g=gBy.get(s.groupId);const b=btn(s.left?'احجز المعاد':'المعاد كامل',()=>openBooking(s,g),'primary');b.disabled=!s.left;return E('article',{class:'card'},E('span',{cla",
"ss:'pill'},g.subject),E('h3',{},g.name),E('p',{},day(s.date)+' · '+tm(s.time)),E('p',{class:'muted'},g.teacher+' · '+g.room),E('p',{class:'compact'},s.left?`${num(s.left)} مقعد متاح`:'مفيش مقاعد متاحة",
"'),b)}):[empty('مفيش مواعيد مطابقة دلوقتي. جرّب تغيّر الاختيارات.')]))}\nfunction openBooking(s,g){selected=s;form.reset();$('#book-error').textContent='';$('#copy-status').textContent='';$('#choice').",
"textContent=g.name+' · '+day(s.date)+' · '+tm(s.time)+' · '+g.teacher;$('#done').hidden=true;form.hidden=false;$('#fake-tip').hidden=$('#fake-name').hidden=!catalog.demo;$('#real-name').hidden=catalog",
".demo;form.elements.name.required=!catalog.demo;form.elements.phone.required=!catalog.demo;form.elements.phone.readOnly=catalog.demo;form.elements.phone.value=catalog.demo?'رقم افتراضي للتجربة':'';d.s",
"howModal()}\nasync function load(){try{catalog=await api('/api/catalog');render()}catch(e){$('#catalog-msg').replaceChildren(E('p',{class:'error'},e.message),btn('جرّب تاني',load));}}\n[subject,group,te",
"acher].forEach(el=>el.onchange=()=>render());$$('[data-close]').forEach(b=>b.onclick=()=>d.close());\nform.onsubmit=async e=>{e.preventDefault();const submit=$('button[type=submit]',form);submit.disabl",
"ed=true;$('#book-error').textContent='';try{const result=await api('/api/book',{slotId:selected.id,name:catalog.demo?form.elements.fake.value:form.elements.name.value,phone:catalog.demo?'':form.elemen",
"ts.phone.value});activeCode=result.code;$('#code').textContent=arabic(activeCode);$('#done-summary').textContent=result.group+' · '+day(result.date)+' · '+tm(result.time)+' · '+result.room;form.hidden",
"=true;$('#done').hidden=false;$('#copy').focus();await load()}catch(e){$('#book-error').textContent=e.message;if(e.status===409)await load()}finally{submit.disabled=false}};\n$('#copy').onclick=async()",
"=>{try{await navigator.clipboard.writeText(arabic(activeCode));$('#copy-status').textContent='الكود اتنسخ.'}catch{$('#copy-status').textContent='تقدر تحدد الكود وتنسخه بنفسك.'}};load();\n"
].join(''),
"/": [
"<!doctype html><html lang=\"ar-EG\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#0f4c46\"><title>مركز النخبة",
" التعليمي | احجز حصتك</title><link rel=\"stylesheet\" href=\"style.css\"><script src=\"shared.js\" defer></script><script src=\"booking.js\" defer></script></head><body>\n<header><div class=\"wrap nav\"><a href=",
"\"/\" class=\"brand\"><span class=\"mark\">ن</span><span>مركز النخبة التعليمي<small>نظام حجز وإدارة الحصص</small></span></a><a class=\"button ghost\" href=\"/admin.html\">لوحة الإدارة</a></div></header>\n<main><",
"section class=\"hero\"><div class=\"wrap\"><span id=\"mode\" class=\"pill\">مركز النخبة التعليمي</span><h1>احجز مقعدك في الحصة القادمة</h1><p>اختار المادة أو المدرّس، شوف المواعيد المتاحة، وأكّد حجزك في خطوات",
" بسيطة.</p><a class=\"button hero-cta\" href=\"#sessions\">شوف الحصص المتاحة</a><div class=\"stats\" id=\"stats\" aria-live=\"polite\"></div></div></section>\n<section class=\"wrap section\" id=\"sessions\"><p class",
"=\"eyebrow\">الحجز أونلاين</p><h2>الحصص المتاحة</h2><p class=\"muted\">اختار المادة أو المجموعة أو المدرّس عشان تشوف مواعيد الحصص خلال الـ٢١ يوم الجايين.</p>\n<div class=\"filters panel\"><label>المادة<selec",
"t aria-label=\"المادة\" id=\"subject\"><option value=\"\">كل المواد</option></select></label><label>المجموعة<select aria-label=\"المجموعة\" id=\"group\"><option value=\"\">كل المجموعات</option></select></label><l",
"abel>المدرّس<select aria-label=\"المدرّس\" id=\"teacher\"><option value=\"\">كل المدرّسين</option></select></label></div>\n<div id=\"catalog-msg\" class=\"muted\" role=\"status\">بنحمّل المواعيد…</div><div class=\"",
"cards\" id=\"cards\"></div></section></main>\n<footer><div class=\"wrap\">مركز النخبة التعليمي · المواعيد بتوقيت القاهرة</div></footer>\n<dialog id=\"book-dialog\" aria-labelledby=\"book-title\"><form id=\"book-f",
"orm\"><div class=\"spread\"><h2 id=\"book-title\">أكّد حجزك</h2><button type=\"button\" class=\"ghost btn\" data-close aria-label=\"اقفل\">إغلاق</button></div><p id=\"choice\" class=\"slot-copy\"></p><p id=\"fake-tip",
"\" class=\"notice\" hidden>دي نسخة تجربة. اختار اسم افتراضي، ورقم الموبايل التجريبي موجود تلقائيًا.</p><label id=\"real-name\">اسم الطالب<input name=\"name\" autocomplete=\"name\" minlength=\"3\" maxlength=\"80\">",
"</label><label id=\"fake-name\" hidden>اسم الطالب التجريبي<select aria-label=\"اسم الطالب التجريبي\" name=\"fake\"><option>مريم حسن (تجربة)</option><option>زياد محمود (تجربة)</option><option>جنى كريم (تجربة",
")</option></select></label><label>رقم الموبايل<input name=\"phone\" type=\"tel\" autocomplete=\"tel\" inputmode=\"tel\" placeholder=\"٠١٠…\" maxlength=\"20\"></label><p id=\"book-error\" role=\"alert\" class=\"error\">",
"</p><button type=\"submit\" class=\"btn primary\">تأكيد الحجز</button></form><div id=\"done\" hidden><span class=\"pill\">الحجز اتسجّل</span><h2>تم تأكيد الحجز!</h2><p id=\"done-summary\"></p><p>احتفظ بالكود ده",
" عشان تراجع الحجز مع المركز.</p><output class=\"code\" id=\"code\"></output><p id=\"copy-status\" role=\"status\"></p><div class=\"actions\"><button class=\"btn ghost\" type=\"button\" id=\"copy\">انسخ الكود</button>",
"<button class=\"btn primary\" type=\"button\" data-close>الرجوع للمواعيد</button></div></div></dialog></body></html>\n"
].join(''),
"/shared.js": [
"'use strict';\nconst $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));\nconst nf=new Intl.NumberFormat('ar-EG'), num=x=>nf.format(x), arabic=x=>Stri",
"ng(x??'').replace(/\\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);\nconst df=new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'Africa/Cairo'});\nconst tf=new Intl.DateTimeFormat('ar-EG',{ho",
"ur:'numeric',minute:'2-digit',timeZone:'UTC'});\nconst day=x=>df.format(new Date(x+'T12:00:00Z')), tm=x=>tf.format(new Date('2026-01-01T'+x+':00Z'));\nconst E=(tag,props={},...children)=>{const node=doc",
"ument.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='class')node.className=v;else if(k==='click')node.onclick=v;else if(v!==false&&v!=null)node.setAttribute(k,v===true?'':v)}for(",
"const x of children.flat())if(x!=null)node.append(x instanceof Node?x:document.createTextNode(x));return node};\nconst btn=(text,click,kind='ghost')=>E('button',{class:'btn '+kind,type:'button',click},",
"text);\nconst stat=(value,title)=>E('div',{class:'stat'},E('b',{},num(value)),E('span',{},title));\nconst empty=(text)=>E('p',{class:'empty panel muted'},text);\nconst api=async(path,data)=>{let res;try{",
"res=await fetch(path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})}catch{throw Error('الاتصال مش متاح. جرّب تاني.')}const result=await res.",
"json().catch(()=>({}));if(!res.ok)throw Object.assign(new Error(result.message||'حصلت مشكلة. جرّب بعد شوية.'),{status:res.status});return result};\nconst setOptions=(sel,values,all)=>{const prev=sel.va",
"lue;sel.replaceChildren(...(all==null?[]:[E('option',{value:''},all)]),...values.map(([v,t])=>E('option',{value:v},t)));if(values.some(([v])=>v===prev))sel.value=prev};\n"
].join(''),
"/style.css": [
":root{--bg:#f4f8f5;--surface:#fff;--ink:#112e2a;--muted:#4a6660;--line:#d4e2dc;--green:#0f4c46;--deep:#083831;--pale:#e5f4eb;--accent:#fbdfaa;--danger:#8d2630;--radius:16px;font-family:Tahoma,Arial,sa",
"ns-serif;color:var(--ink);background:var(--bg);line-height:1.65}*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;min-height:100vh;display:flex;flex-direction:column}main{flex:1}a{",
"color:inherit;text-decoration:none}h1,h2,h3,p{margin:0}h1{font-size:clamp(1.8rem,5vw,3.5rem);line-height:1.3;letter-spacing:-.025em}h2{font-size:clamp(1.35rem,3vw,1.8rem);line-height:1.4}h3{font-size:",
"1.13rem;line-height:1.4}p{margin-block:6px 12px}button,input,select{font:inherit}button,a,input,select{touch-action:manipulation}button{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.62}bu",
"tton:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #287c6c;outline-offset:2px}.wrap{width:min(calc(100% - 32px),1120px);margin-inline:auto}.nav{display:flex;",
"align-items:center;justify-content:space-between;gap:12px;padding:13px 0}.brand{display:inline-flex;align-items:center;gap:9px;font-weight:800;line-height:1.35;min-width:0}.brand small{display:block;c",
"olor:var(--muted);font-size:.72rem;font-weight:normal;margin-top:2px}.mark{inline-size:42px;block-size:42px;border-radius:13px;background:var(--green);color:#fff;display:grid;place-items:center;font-s",
"ize:1.5rem;flex:none}header{background:white;border-block-end:1px solid var(--line)}.hero{color:white;background:radial-gradient(ellipse at bottom left,#297162 2%,transparent 64%),linear-gradient(120d",
"eg,#0a3732,#0f4c46);padding:clamp(26px,5vw,60px) 0}.hero h1{margin:12px 0}.hero p{max-width:48ch;color:#dbf0e8;font-size:1.04rem}.pill{display:inline-block;border-radius:999px;padding:3px 12px;backgro",
"und:var(--pale);color:var(--green);font-size:.82rem;font-weight:bold}.hero .pill{background:var(--accent);color:#423116}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margi",
"n:16px 0 0}.stat{border:1px solid var(--line);border-radius:13px;padding:10px 12px;background:#fff;color:var(--green);min-width:0}.hero .stat{background:#ffffff13;color:white;border-color:#ffffff38}.s",
"tat b{font-size:1.4rem;display:block;line-height:1.25}.stat span{font-size:.78rem}.section{padding-block:25px 42px}.eyebrow{font-weight:bold;font-size:.83rem;color:#287164;margin:0 0 5px}.muted{color:",
"var(--muted)}.panel,.card{border:1px solid var(--line);background:#fff;border-radius:var(--radius);padding:15px;min-width:0}.cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(mi",
"n(100%,275px),1fr));margin-top:12px}.card{display:flex;flex-direction:column;gap:9px;align-items:flex-start;overflow-wrap:anywhere}.card p{margin:0}.card .primary:last-child{margin-block-start:auto}.c",
"ard .pill{font-size:.76rem}.filters{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0}.filters label{flex:1 1 180px;min-width:0}label{display:grid;gap:4px;font-weight:bold;font-size:.9rem;margin-bloc",
"k:3px;min-width:0}input,select{min-width:0;max-width:100%;width:100%;min-height:44px;padding:8px 11px;background:white;border:1px solid #b2c7bf;border-radius:10px;color:var(--ink)}input[type=tel],inpu",
"t[type=date],input[type=time]{direction:ltr;text-align:right}.btn,.button,.tabs button{display:inline-flex;align-items:center;justify-content:center;text-align:center;border:1px solid transparent;bord",
"er-radius:10px;padding:8px 12px;min-height:44px;max-width:100%;font-weight:bold;line-height:1.35;font-size:.87rem;white-space:normal;overflow-wrap:anywhere}.primary{color:white;background:var(--green)",
"}.primary:hover{background:var(--deep)}.ghost,.tabs button{color:var(--green);background:#fff;border-color:#b8ccc4}.ghost:hover,.tabs button:hover{background:var(--pale)}.danger{color:var(--danger);ba",
"ckground:#fff4f3;border-color:#f0c4c2}.actions,.spread,.tabs{display:flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:100%}.spread{justify-content:space-between}.actions>*{flex-shrink:1}.top{m",
"argin-bottom:10px}.tabs{margin-top:18px}.tabs button[aria-pressed=true]{color:white;background:var(--green);border-color:transparent}.notice,.slot-copy{background:var(--pale);color:var(--deep);border-",
"radius:10px;padding:10px;font-size:.88rem}.error{color:var(--danger);font-weight:bold}.status:not(:empty){background:var(--pale);padding:10px;border-radius:10px}.login{max-width:480px;margin:0 auto;pa",
"dding:20px}.login h1{margin-top:8px;font-size:2rem}dialog{color:var(--ink);border:1px solid var(--line);width:min(476px,calc(100% - 24px));max-height:calc(100dvh - 24px);border-radius:18px;padding:18p",
"x;overflow:auto;box-shadow:0 15px 70px #0a373250}dialog::backdrop{background:#051f1abb}dialog form>label,#edit-fields label{margin-block:10px}dialog .btn.primary{margin-block-start:7px}.code{font-size",
":1.55rem;font-weight:bold;display:block;background:var(--pale);padding:8px;border-radius:10px;direction:ltr;text-align:center;letter-spacing:.12em}.code-inline{direction:ltr;unicode-bidi:isolate;font-",
"weight:bold}.empty{grid-column:1/-1}.check{display:flex;align-items:center;gap:8px}.check input{width:20px;min-height:20px}.card .compact{font-size:.84rem;color:var(--muted)}footer{background:#e9f1eb;",
"color:var(--muted);padding:14px 0;font-size:.83rem}@media(max-width:450px){.wrap{width:calc(100% - 24px)}.brand{font-size:.85rem}.brand small{font-size:.65rem}.mark{width:36px;height:36px}.nav>.button",
"{padding-inline:8px;font-size:.78rem}.filters{gap:7px}.filters label{flex-basis:100%}.tabs{display:grid;grid-template-columns:1fr 1fr}.stats{gap:6px}.stat{padding:7px}.stat b{font-size:1.18rem}.stat s",
"pan{font-size:.71rem}.cards{grid-template-columns:1fr}}\n.hero-cta{background:#e9a13b;color:#252017;margin-block:2px 2px}.hero-cta:hover{background:#f0bd6a}\n.slot-clock{display:grid;gap:9px;grid-templa",
"te-columns:minmax(0,1.4fr) minmax(0,1fr)}.slot-clock label{margin-bottom:3px!important}.locale-number{text-align:right}.slot-clock input,.slot-clock select{max-width:100%}#edit-fields small{display:bl",
"ock;margin-top:-4px;font-size:.76rem}\n"
].join('')
};
staticAssets['/index.html']=staticAssets['/'];
app.get(/.*/, (req,res)=>{const uri=req.path;const item=Object.hasOwn(staticAssets,uri)?staticAssets[uri]:null;const type=uri.endsWith('.css')?'text/css':uri.endsWith('.js')?'application/javascript':'text/html';res.status(item?200:404).type(type+'; charset=utf-8').send(item||staticAssets['/404.html'])});
app.use((e,req,res,next)=>{if(e.status>=400&&e.status<500)res.status(e.status).json({message:e.type?'راجع البيانات اللي دخلتها.':e.message});else{console.error(e.code||e.name);res.status(500).json({message:'حصلت مشكلة. جرّب بعد شوية.'})}});
init().then(()=>app.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Nokhba ready'))).catch(e=>{console.error(e.code||e.name,e.message);process.exit(1)});
