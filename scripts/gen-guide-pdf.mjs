// Builds docs/khotati-guide.pdf — the Arabic user guide for Asmaa.
// Usage: node scripts/guide-shots.mjs (preview on :4173) && node scripts/gen-guide-pdf.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const URL = 'https://khotati-gamma.vercel.app';
const font = (w) => readFileSync(resolve(`src/assets/fonts/thmanyahsans-${w}.woff2`)).toString('base64');
const img = (n) => `data:image/png;base64,${readFileSync(resolve(`docs/guide-assets/${n}.png`)).toString('base64')}`;
const phone = (n, cap) => `<figure class="phone"><img src="${img(n)}" alt=""><figcaption>${cap}</figcaption></figure>`;
const step = (i, t, b) => `<li><span class="n">${i}</span><div><b>${t}</b>${b ? `<p>${b}</p>` : ''}</div></li>`;

const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:T;src:url(data:font/woff2;base64,${font('Regular')}) format('woff2');font-weight:400}
@font-face{font-family:T;src:url(data:font/woff2;base64,${font('Medium')}) format('woff2');font-weight:500}
@font-face{font-family:T;src:url(data:font/woff2;base64,${font('Bold')}) format('woff2');font-weight:700}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:T,sans-serif;color:#2E3A59;font-size:13.5pt;line-height:1.65}
.page{width:210mm;height:297mm;padding:16mm 16mm 14mm;position:relative;overflow:hidden;page-break-after:always;
 background:radial-gradient(70% 35% at 100% 0%,#FDE3EB 0%,transparent 70%),radial-gradient(60% 30% at 0% 100%,#E3F0FB 0%,transparent 70%),#FFF7FA}
.page:last-child{page-break-after:auto}
h1{font-size:40pt;line-height:1.2;color:#A8395C}
h2{font-size:22pt;color:#A8395C;margin-bottom:4mm;display:flex;gap:3mm;align-items:center}
h3{font-size:14pt;margin:3mm 0 1mm}
p.lead{font-size:14pt;color:#56627C}
.row{display:flex;gap:7mm;align-items:flex-start}
.col{flex:1;min-width:0}
.phone{width:58mm;flex:none;text-align:center}
.phone img{width:100%;border-radius:7mm;border:2.2mm solid #2E3A59;box-shadow:0 4mm 10mm rgba(168,57,92,.22);display:block}
.phone figcaption{font-size:10.5pt;color:#56627C;margin-top:2mm}
.phones{display:flex;gap:6mm;justify-content:center}
.phones .phone{width:52mm}
ol.steps{list-style:none;display:grid;gap:3mm}
ol.steps li{display:flex;gap:3mm;background:#fff;border-radius:5mm;padding:3mm 4mm;box-shadow:0 1mm 4mm rgba(168,57,92,.08)}
.n{flex:none;width:8mm;height:8mm;border-radius:50%;background:linear-gradient(135deg,#B8436D,#A8395C);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:11pt}
ol.steps p{color:#56627C;font-size:12pt}
.card{background:#fff;border-radius:6mm;padding:4mm 5mm;box-shadow:0 1mm 5mm rgba(168,57,92,.08);margin-top:4mm}
.pink{background:#FDE3EB}
.blue{background:#E3F0FB}
.danger{background:#FDE8E6;border:0.5mm solid #F3B6B0}
.chips{display:flex;flex-wrap:wrap;gap:2mm;margin-top:2mm}
.chip{background:#fff;border-radius:99px;padding:1mm 3.5mm;font-weight:500;font-size:11.5pt;box-shadow:0 .5mm 2mm rgba(168,57,92,.1)}
.cover{display:flex;flex-direction:column;justify-content:space-between}
.btn{display:inline-block;background:linear-gradient(135deg,#B8436D,#A8395C);color:#fff;border-radius:99px;padding:2.5mm 7mm;font-weight:700}
.ltr{direction:ltr;unicode-bidi:isolate}
.foot{position:absolute;bottom:8mm;left:16mm;right:16mm;display:flex;justify-content:space-between;font-size:10pt;color:#56627C}
.spark{color:#EE8FAA}
</style></head><body>

<section class="page cover">
  <div>
    <p class="lead">دليلك الصغير 💗</p>
    <h1>خطتي<br>رفيقتك في النادي</h1>
    <p class="lead" style="margin-top:4mm">هلا اسما! هذا التطبيق يقولك كل يوم وش تسوين، على أي جهاز، وبأي وزن — وكيف تسوينه صح. ويحتفل معك بكل خطوة ✨</p>
    <div class="chips" style="margin-top:6mm">
      <span class="chip">🏋️‍♀️ 12 أسبوع</span><span class="chip">💪 أجهزة بس</span><span class="chip">🌸 خاص فيك</span><span class="chip">📴 يشتغل بدون نت</span>
    </div>
  </div>
  <div class="row" style="align-items:center">
    <div class="col">
      <h3>افتحيه من هنا</h3>
      <p class="ltr" style="font-size:15pt;font-weight:700;color:#2A649A;text-align:right">${URL.replace('https://', '')}</p>
      <p style="color:#56627C;margin-top:2mm">افتحي الرابط في <b>سفاري</b> على الآيفون.</p>
      <div class="card pink" style="margin-top:6mm"><b>بياناتك لك بس 🔒</b><p style="color:#56627C">كل اللي تسجلينه يبقى في جوالك — بدون حسابات وبدون تتبع.</p></div>
    </div>
    ${phone('1-welcome', 'كل ما تفتحينه يرحب فيك باسمك')}
  </div>
  <div class="foot"><span>خطتي 💗</span><span>1</span></div>
</section>

<section class="page">
  <h2>📲 أول مرة</h2>
  <div class="row">
    <div class="col">
      <ol class="steps">
        ${step(1, 'افتحي الرابط في سفاري', URL.replace('https://', ''))}
        ${step(2, 'اضغطي زر المشاركة', 'المربع اللي فيه سهم لفوق، تحت الشاشة.')}
        ${step(3, 'اختاري «إضافة إلى الشاشة الرئيسية»', 'وبعدها «إضافة».')}
        ${step(4, 'افتحيه من أيقونة «خطتي»', 'يشتغل مثل أي تطبيق، وحتى بدون نت في النادي.')}
        ${step(5, 'اختاري تاريخ البداية', 'الأفضل يوم أحد، عشان أول يوم يكون يوم الأرداف والظهر.')}
      </ol>
      <div class="card blue"><b>صفحة «اليوم» 🏠</b><p style="color:#56627C">تعرف يومك لحالها: تمرين، كارديو، أو راحة. وتشوفين أسبوعك ورحلتك في الـ 12 أسبوع.</p></div>
      <div class="card"><b>كيف طاقتك اليوم؟</b><p style="color:#56627C">اختاري 😴 تعبانة / 🙂 عادي / 💪 نشيطة. لو تعبانة، التطبيق يقترح «يوم خفيف» — ولا يهمك أبدًا.</p></div>
    </div>
    ${phone('2-today', 'صفحة اليوم')}
  </div>
  <div class="foot"><span>خطتي 💗</span><span>2</span></div>
</section>

<section class="page">
  <h2>🏋️‍♀️ في النادي</h2>
  <div class="row">
    <div class="col">
      <ol class="steps">
        ${step(1, 'اضغطي «ابدئي التمرين 💪»', 'أو «يلا نبدأ!» من شاشة الترحيب — ضغطة وحدة.')}
        ${step(2, 'أول مرة على جهاز؟', 'اضبطي المقعد واحفظي «إعدادات الجهاز» (وتقدرين تصورينه)، وبعدها جولة خفيفة جدًا × 15.')}
        ${step(3, 'الوزن والتكرار جاهزة لك', 'غيّريها بـ + و − لو تبين.')}
        ${step(4, 'سويتي الجولة؟ اضغطي «تم ✓»', 'بس كذا! تنحفظ لحالها.')}
        ${step(5, 'خذي راحتك', 'المؤقت يبدأ لحاله. وجاوبي «كم تقدرين زيادة؟» لو حبيتي (اختياري).')}
      </ol>
      <div class="card pink"><b>التطبيق يقترح متى تزيدين الوزن</b><p style="color:#56627C">اقتراح بس — والقرار لك دايم.</p></div>
    </div>
  </div>
  <div class="phones" style="margin-top:6mm">
    ${phone('4-workout', 'سجلي الجولة بضغطة')}
    ${phone('5-rest', 'وقت الراحة')}
  </div>
  <div class="foot"><span>خطتي 💗</span><span>3</span></div>
</section>

<section class="page">
  <h2>👇 الأزرار تحت الشاشة</h2>
  <div class="row">
    <div class="col">
      <ol class="steps">
        ${step('▶', 'فيديو', 'شرح التمرين على يوتيوب.')}
        ${step('⇄', 'مشغول؟', 'الجهاز مشغول؟ استخدمي البديل، أو سوّي اللي بعده وارجعي له.')}
        ${step('♡', 'أحس بألم', 'يوقف التمرين، ويوريك متى لازم توقفين، وتقدرين تتخطينه أو تجربين البديل.')}
        ${step('…', 'المزيد', 'يوم خفيف، طريقة الأداء، تخطي تمرين، أو إنهاء التمرين.')}
      </ol>
      <div class="card blue"><b>غلطتي؟</b><p style="color:#56627C">تحت يطلع «تراجعي» — اضغطيه وترجع الجولة. وطلعتي بالغلط؟ افتحيه وبيقولك «نكمل من وين وقفتي؟»</p></div>
      <h3 style="margin-top:6mm">🎉 بعد التمرين</h3>
      <p style="color:#56627C">ملخص حلو: كم جولة، كم رفعتي (مع مقارنة طريفة 🐪)، وإنجازاتك الجديدة. بعدها الكارديو 10–15 د، والتمدد 5 د.</p>
    </div>
    ${phone('6-summary', 'أحسنتي!')}
  </div>
  <div class="foot"><span>خطتي 💗</span><span>4</span></div>
</section>

<section class="page">
  <h2>🌸 صحتي ودورتي</h2>
  <p class="lead">كل يوم: طاقتك، أكواب الموية (8 أكواب = 2 لتر)، البروتين، الخطوات، والنوم.</p>
  <div class="card pink">
    <b>دورتي (اختياري وخاص 🔒)</b>
    <p style="color:#56627C">سجلي «بدأت الدورة اليوم» و«خلصت الدورة اليوم». التطبيق:</p>
    <div class="chips"><span class="chip">يقترح يوم خفيف أيامها</span><span class="chip">ما يزيد الوزن فيها</span><span class="chip">يذكرك تأجلين فحص InBody</span><span class="chip">نصايح لكل مرحلة</span></div>
    <p style="color:#56627C;margin-top:2mm;font-size:11pt">التوقعات تقريبية، وكل شي يبقى في جوالك بس.</p>
  </div>
  <div class="phones" style="margin-top:6mm">
    ${phone('7-health', 'صحتي')}
    ${phone('8-cycle', 'دورتي')}
  </div>
  <div class="foot"><span>خطتي 💗</span><span>5</span></div>
</section>

<section class="page">
  <h2>🏆 تقدمك وإنجازاتك</h2>
  <div class="row">
    <div class="col">
      <p class="lead">في «التقدم» تشوفين قوتك تزيد أسبوع بعد أسبوع، وقياس الخصر كل أحد، وفحوصات InBody — والإنجازات اللي تحتفل بجهدك.</p>
      <div class="card"><b>👜 المزيد ← لك 💗</b><p style="color:#56627C">هذا الدليل، وقائمة شنطة النادي، ونصايح للبنات في النادي.</p></div>
      <div class="card blue"><b>💾 نسخة احتياطية</b><p style="color:#56627C">كل شهر: المزيد ← الإعدادات ← «نسخة احتياطية»، واحفظي الملف في «الملفات».</p></div>
      <div class="card danger"><b>مهم ❗</b><p>لو حسيتي بألم حاد بالمفاصل، أو دوخة، أو ضيق تنفس غير طبيعي — وقفي فورًا.</p></div>
      <p style="margin-top:6mm;font-size:16pt;font-weight:700;color:#A8395C">كسري الحديد يا اسما 💪💗</p>
    </div>
    ${phone('9-badges', 'إنجازاتك')}
  </div>
  <div class="foot"><span>خطتي 💗</span><span>6</span></div>
</section>
</body></html>`;

const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
writeFileSync('docs/khotati-guide.pdf', await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }));
await b.close();
console.log('docs/khotati-guide.pdf');
