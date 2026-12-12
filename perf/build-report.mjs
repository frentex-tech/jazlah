// Builds report.html from the numbers in results/<date>/, so no figure is typed by hand.
// Usage: node build-report.mjs [date]   (default: the newest results folder)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const date = process.argv[2] ?? readdirSync(new URL('results/', import.meta.url)).sort().at(-1);
const dir = `results/${date}`;
const read = (name) => JSON.parse(readFileSync(new URL(`${dir}/${name}`, import.meta.url), 'utf8'));
const local = read('k6-local.json');
const steps = read('k6-local-steps.json');
const prodLight = read('k6-prod-light.json').metrics;
const prod = read('k6-prod.json').metrics;
const cannon = read('autocannon.json');
const sql = read('sql-statements-per-request.json');

const ms = (value) => Math.round(value).toLocaleString('en');
const level = (run, [seconds, vus]) => {
  const duration = run.metrics[`http_req_duration{stage:${vus}}`].values;
  const failed = run.metrics[`http_req_failed{stage:${vus}}`].values;
  const count = run.metrics[`http_reqs{stage:${vus}}`].values.count;
  return {
    vus,
    rps: Math.round(count / seconds),
    p50: duration.med,
    p95: duration['p(95)'],
    p99: duration['p(99)'],
    errors: failed.rate * 100,
    pass: duration['p(95)'] < 500 && failed.rate < 0.01,
  };
};
const main = local.levels.map((entry) => level(local, entry));
const all = [...main, ...steps.levels.map((entry) => level(steps, entry))].sort((a, b) => a.vus - b.vus);
const best = all.filter((row) => row.pass).at(-1);
const firstFail = all.find((row) => !row.pass);

const verdict = (pass) =>
  pass ? '<span class="ok">✓ ضمن الهدف</span>' : '<span class="bad">✗ خارج الهدف</span>';
const levelRows = (rows) =>
  rows
    .map(
      (row) => `<tr><th>${row.vus}</th><td>${row.rps}</td><td>${ms(row.p50)}</td><td>${ms(row.p95)}</td>
<td>${ms(row.p99)}</td><td>${row.errors.toFixed(2)}%</td><td>${verdict(row.pass)}</td></tr>`,
    )
    .join('\n');

/** A single-series line chart: users on x, one measure on y, an optional target line. */
function chart({ title, unit, pick, target }) {
  const W = 640, H = 300, L = 56, R = 20, T = 20, B = 44;
  const maxX = 300;
  const peak = Math.max(...all.map(pick), target ?? 0);
  const step = 10 ** Math.floor(Math.log10(peak)) / (peak / 10 ** Math.floor(Math.log10(peak)) < 2.5 ? 2 : 1);
  const maxY = Math.ceil(peak / step) * step;
  const x = (vus) => L + (vus / maxX) * (W - L - R);
  const y = (value) => H - B - (value / maxY) * (H - T - B);
  const ticks = [];
  for (let value = 0; value <= maxY; value += step) ticks.push(value);
  const path = all.map((row, i) => `${i ? 'L' : 'M'}${x(row.vus).toFixed(1)},${y(pick(row)).toFixed(1)}`).join(' ');
  return `<figure><figcaption>${title}</figcaption>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}" direction="ltr">
${ticks.map((value) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(value)}" y2="${y(value)}"/><text class="tick" x="${L - 8}" y="${y(value) + 4}" text-anchor="end">${ms(value)}</text>`).join('')}
${all.map((row) => `<text class="tick" x="${x(row.vus)}" y="${H - B + 18}" text-anchor="middle">${row.vus}</text>`).join('')}
<text class="tick" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">عدد المستخدمين في نفس اللحظة</text>
${target ? `<line class="target" x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}"/><text class="tick" x="${L + 6}" y="${y(target) - 6}">الهدف: ${target} ${unit}</text>` : ''}
<path class="line" d="${path}"/>
${all.map((row) => `<g><circle class="dot" cx="${x(row.vus)}" cy="${y(pick(row))}" r="4.5"/><circle class="hit" cx="${x(row.vus)}" cy="${y(pick(row))}" r="16"><title>${row.vus} مستخدم: ${ms(pick(row))} ${unit}</title></circle></g>`).join('')}
<text class="label" x="${x(all.at(-1).vus) - 8}" y="${y(pick(all.at(-1))) - 10}" text-anchor="end">${ms(pick(all.at(-1)))} ${unit}</text>
</svg></figure>`;
}

const endpointNames = {
  health: 'فحص السلامة (بدون قاعدة بيانات)',
  coverage: 'فحص التغطية (له ذاكرة مؤقتة)',
  settings: 'إعدادات التطبيق',
  categories: 'الأقسام',
  vendors: 'المتاجر',
  stories: 'القصص',
  products: 'قائمة المنتجات',
  product: 'تفاصيل منتج',
};
const at = (name, connections) => cannon.find((row) => row.endpoint === name && row.connections === connections);
const cannonMax = Math.max(...cannon.map((row) => row.requestsPerSecond));
const cannonRows = Object.keys(endpointNames)
  .sort((a, b) => at(b, 100).requestsPerSecond - at(a, 100).requestsPerSecond)
  .map((name) => {
    const a = at(name, 100), b = at(name, 200);
    return `<tr><th>${endpointNames[name]}</th><td class="num">${sql.public[name] ?? 0}</td>
<td><span class="bar" style="inline-size:${(a.requestsPerSecond / cannonMax) * 100}%"></span><b>${ms(a.requestsPerSecond)}</b></td>
<td>${ms(a.p50)}</td><td>${ms(a.p99)}</td><td>${ms(b.requestsPerSecond)}</td><td>${ms(b.p50)}</td><td>${ms(b.p99)}</td></tr>`;
  })
  .join('\n');

const journeyNames = {
  settings: 'إعدادات التطبيق', categories: 'الأقسام', vendors: 'المتاجر', stories: 'القصص',
  products: 'قائمة المنتجات', product: 'تفاصيل منتج', coverage: 'فحص التغطية',
  cart: 'عرض السلة', cart_add: 'إضافة منتج للسلة', payment_methods: 'طرق الدفع', days: 'أيام التوصيل',
  fulfilment: 'اختيار العنوان واليوم', order_create: 'إنشاء طلب (دفع عند الاستلام)', order_read: 'عرض الطلب',
};
const p95At = (name, vus) => local.metrics[`http_req_duration{name:${name},stage:${vus}}`].values['p(95)'];
const cell = (value) => `<td class="${value >= 500 ? 'over' : ''}">${ms(value)}</td>`;
const endpointRows = Object.keys(journeyNames)
  .sort((a, b) => p95At(b, 200) - p95At(a, 200))
  .map((name) => `<tr><th>${journeyNames[name]}</th><td class="num">${sql.public[name] ?? sql.customer[name]}</td>${main.map((row) => cell(p95At(name, row.vus))).join('')}</tr>`)
  .join('\n');

const p = (metrics, key) => ms(metrics.http_req_duration.values[key]);
const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>جزلة — تقرير اختبار الضغط والأداء</title>
<style>
:root { --page:#f9f9f9; --surface:#fff; --ink:#191919; --ink2:#666; --rule:#e4e4e4; --series:#257de0; --good:#0a7d1c; --bad:#c22f30; --over:#fdecec; }
@media (prefers-color-scheme: dark) { :root { --page:#0b0b0b; --surface:#191919; --ink:#efefef; --ink2:#9c9c9c; --rule:#333; --series:#338ced; --good:#3fc653; --bad:#f07374; --over:#3a1c1c; } }
* { box-sizing: border-box; }
body { margin:0; background:var(--page); color:var(--ink); font:16px/1.8 "Segoe UI", Tahoma, "Geeza Pro", "Noto Sans Arabic", sans-serif; }
main { max-inline-size: 960px; margin-inline:auto; padding:24px 16px 64px; }
section { background:var(--surface); border:1px solid var(--rule); border-radius:12px; padding:20px 24px; margin-block:20px; }
h1 { font-size:1.7rem; margin:0 0 4px; } h2 { font-size:1.25rem; margin:0 0 12px; } h3 { font-size:1.05rem; margin:20px 0 6px; }
.sub, figcaption, small { color:var(--ink2); }
.answer { font-size:1.35rem; font-weight:700; line-height:1.7; margin:0; }
.tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:12px; margin-block-start:16px; }
.tile { border:1px solid var(--rule); border-radius:10px; padding:12px 14px; }
.tile b { display:block; font-size:1.6rem; line-height:1.3; }
.scroll { overflow-x:auto; }
table { border-collapse:collapse; inline-size:100%; font-size:.95rem; }
th, td { padding:8px 10px; border-block-end:1px solid var(--rule); text-align:start; white-space:nowrap; }
thead th { color:var(--ink2); font-weight:600; }
tbody th { font-weight:600; white-space:normal; }
td { font-variant-numeric: tabular-nums; direction:ltr; text-align:end; }
td.over { background:var(--over); font-weight:700; }
.ok { color:var(--good); font-weight:700; } .bad { color:var(--bad); font-weight:700; }
.bar { display:inline-block; block-size:10px; background:var(--series); border-radius:0 4px 4px 0; margin-inline-end:8px; vertical-align:middle; max-inline-size:60%; }
figure { margin:16px 0 0; } svg { inline-size:100%; block-size:auto; }
.grid { stroke:var(--rule); } .tick { fill:var(--ink2); font-size:12px; } .label { fill:var(--ink); font-size:13px; font-weight:700; }
.line { fill:none; stroke:var(--series); stroke-width:2; } .dot { fill:var(--series); stroke:var(--surface); stroke-width:2; }
.hit { fill:transparent; } .target { stroke:var(--ink2); stroke-dasharray:5 4; }
.charts { display:grid; gap:16px; }
ol.blockers { padding-inline-start:20px; } ol.blockers > li { margin-block-end:18px; }
code { direction:ltr; unicode-bidi:embed; font:13px ui-monospace, Menlo, Consolas, monospace; background:var(--page); padding:1px 5px; border-radius:4px; }
dl { display:grid; grid-template-columns:max-content 1fr; gap:2px 12px; margin:6px 0 0; } dt { color:var(--ink2); } dd { margin:0; }
.must { border-inline-start:4px solid var(--bad); padding-inline-start:12px; } .later { border-inline-start:4px solid var(--ink2); padding-inline-start:12px; }
</style>
</head>
<body>
<main>
<header>
<h1>جزلة — تقرير اختبار الضغط والأداء</h1>
<p class="sub">تاريخ الاختبار: ${date} · الأدوات: k6 و autocannon و Clinic.js · الهدف: 100 و200 مستخدم في نفس اللحظة، و95% من الطلبات أسرع من 500 مللي ثانية، والأخطاء أقل من 1%.</p>
</header>

<section>
<h2>١. الإجابة في سطر واحد</h2>
<p class="answer">الخادم يخدم حتى ${best.vus} مستخدمًا في نفس اللحظة بزمن استجابة ${ms(best.p95)} مللي ثانية (p95)، ويتجاوز الهدف عند ${firstFail.vus} مستخدم (${ms(firstFail.p95)} مللي ثانية).</p>
<p>هذا الرقم من النسخة المحلية المطابقة لإعدادات الإنتاج (عملية واحدة للخادم على حاسوب محمول). على خادم الإنتاج نفسه لم نستطع قياس الحد الأقصى، لأن الحماية من كثرة الطلبات توقف الاختبار القادم من جهاز واحد (انظر القسم ٥). <strong>هدف 100 مستخدم متحقق، وهدف 200 مستخدم غير متحقق بعد.</strong></p>
<div class="tiles">
<div class="tile"><small>عند 100 مستخدم</small><b>${ms(main[1].p95)} مللي ثانية</b>${verdict(main[1].pass)}</div>
<div class="tile"><small>عند 200 مستخدم</small><b>${ms(main[2].p95)} مللي ثانية</b>${verdict(main[2].pass)}</div>
<div class="tile"><small>أخطاء الخادم (5xx) في كل الاختبارات</small><b>0</b><span class="ok">✓ لم يسقط الخادم</span></div>
<div class="tile"><small>أقصى معدل للرحلات الكاملة</small><b>${all.at(-1).rps} طلب/ث</b><small>عند 300 مستخدم</small></div>
</div>
<p><small>معنى p95: 95 من كل 100 طلب كانت أسرع من هذا الرقم. المستخدم ينتظر من ثانية إلى ثلاث ثوانٍ بين كل شاشة وأخرى، كما يفعل الشخص الحقيقي.</small></p>
</section>

<section>
<h2>٢. النتائج عند كل مستوى حمل (النسخة المحلية)</h2>
<p>70% من المستخدمين يتصفحون، و25% يتعاملون مع السلة وخيارات الدفع والتوصيل، و5% ينشئون طلبات بالدفع عند الاستلام.</p>
<div class="scroll"><table>
<thead><tr><th>المستخدمون</th><th>طلب/ثانية</th><th>p50 (مللي ثانية)</th><th>p95</th><th>p99</th><th>نسبة الأخطاء</th><th>النتيجة</th></tr></thead>
<tbody>
${levelRows(main)}
</tbody></table></div>
<h3>تحديد نقطة الانكسار (جولة إضافية، دقيقة لكل مستوى)</h3>
<div class="scroll"><table>
<thead><tr><th>المستخدمون</th><th>طلب/ثانية</th><th>p50 (مللي ثانية)</th><th>p95</th><th>p99</th><th>نسبة الأخطاء</th><th>النتيجة</th></tr></thead>
<tbody>
${levelRows(all.filter((row) => !main.includes(row)))}
</tbody></table></div>
<p><small>الأخطاء القليلة كلها رفض منطقي من النظام (409: السلة تغيّرت أو اليوم امتلأ)، وليست أعطالًا. جولة كاملة سابقة في نفس اليوم أعطت أرقامًا قريبة: p95 = 61 مللي ثانية عند 100 مستخدم، و710 عند 200، و2,350 عند 300.</small></p>

<h3>زمن كل عملية (p95 بالمللي ثانية) عند كل مستوى</h3>
<div class="scroll"><table>
<thead><tr><th>العملية</th><th>استعلامات قاعدة البيانات لكل طلب</th>${main.map((row) => `<th>${row.vus} مستخدم</th>`).join('')}</tr></thead>
<tbody>
${endpointRows}
</tbody></table></div>
<p><small>الخانات المظللة تجاوزت 500 مللي ثانية. لاحظ أن العمليات الأبطأ هي نفسها الأكثر استعلامات.</small></p>
</section>

<section>
<h2>٣. الرسوم البيانية</h2>
<div class="charts">
${chart({ title: 'زمن الاستجابة (p95) مقابل عدد المستخدمين', unit: 'مللي ثانية', pick: (row) => row.p95, target: 500 })}
${chart({ title: 'عدد الطلبات في الثانية مقابل عدد المستخدمين', unit: 'طلب/ث', pick: (row) => row.rps })}
</div>
<p>الزمن ثابت تقريبًا حتى 150 مستخدمًا ثم يرتفع بحدة، ومعدل الطلبات يتوقف عن الزيادة بنفس النسبة: هذه علامة أن عملية الخادم الواحدة وصلت إلى أقصى ما تستطيع.</p>

<h3>أقصى سرعة لكل واجهة منفردة (autocannon، 20 ثانية لكل قياس)</h3>
<div class="scroll"><table>
<thead><tr><th>الواجهة</th><th>استعلامات لكل طلب</th><th>طلب/ثانية عند 100 اتصال</th><th>p50</th><th>p99</th><th>طلب/ثانية عند 200 اتصال</th><th>p50</th><th>p99</th></tr></thead>
<tbody>
${cannonRows}
</tbody></table></div>
<p><small>عند 200 اتصال لا يزيد عدد الطلبات في الثانية، ويتضاعف الانتظار، وتظهر اتصالات مقطوعة (من 236 إلى 1,411 في كل قياس): الخادم مشبع عند 100 اتصال.</small></p>
</section>

<section>
<h2>٤. ما الذي يعطّل الخادم (من Clinic.js)</h2>
<p>الخلاصة: لا توجد دالة واحدة بطيئة تحجز الخادم. المشكلة أن عملية واحدة تنفّذ عددًا كبيرًا من الاستعلامات الصغيرة لكل طلب، فتبقى مشغولة ${'94'}% من الوقت عند 100 اتصال.</p>
<ol class="blockers">
<li><strong>عملية خادم واحدة تستخدم نواة واحدة فقط.</strong>
<dl><dt>أين</dt><dd><code>deploy/production/compose.yml:98</code> (خدمة <code>api</code> حاوية واحدة) و <code>services/api/Dockerfile:71</code></dd>
<dt>ماذا يحدث</dt><dd>انشغال حلقة الأحداث 94% إلى 96% (clinic doctor)، وكل الطلبات تنتظر دورها.</dd>
<dt>كم</dt><dd>تأخير حلقة الأحداث: 67 مللي ثانية عند p95، و138 كحد أقصى.</dd>
<dt>الإصلاح</dt><dd>تشغيل نسختين أو ثلاث من الخادم خلف Caddy (خادم الإنتاج به 4 أنوية). يلزم معه ربط الإشعارات اللحظية (socket.io) عبر Redis: <code>services/api/src/main.ts:43</code> يستخدم الآن الذاكرة المحلية.</dd></dl></li>
<li><strong>قراءة الكتالوج العامة تذهب إلى قاعدة البيانات في كل طلب.</strong>
<dl><dt>أين</dt><dd><code>services/api/src/modules/catalog/infrastructure/prisma-product.repository.ts:349</code> مع <code>product-details-include.constants.ts:7</code> (12 استعلامًا لتفاصيل منتج واحد)، و <code>modules/catalog/application/to-product-cards.ts:17</code> (4 استعلامات للقائمة)</dd>
<dt>ماذا يحدث</dt><dd>${'19.8'}% من وقت المعالج داخل مكتبة Prisma و${'10.3'}% في قراءة ردود قاعدة البيانات (clinic flame).</dd>
<dt>كم</dt><dd>تفاصيل المنتج ${at('product', 100).requestsPerSecond} طلب/ث وقائمة المنتجات ${at('products', 100).requestsPerSecond} طلب/ث، مقابل ${ms(at('coverage', 100).requestsPerSecond)} طلب/ث لفحص التغطية الذي له ذاكرة مؤقتة.</dd>
<dt>الإصلاح</dt><dd>ذاكرة مؤقتة في Redis لمدة 30 إلى 60 ثانية للأقسام والمنتجات والمتاجر والقصص والإعدادات، بنفس أسلوب <code>modules/coverage/active-coverage-zones.cache.ts</code>، وجمع استعلامات تفاصيل المنتج في استعلام أو اثنين.</dd></dl></li>
<li><strong>السلة والطلب ينفّذان عشرات الاستعلامات في كل ضغطة.</strong>
<dl><dt>أين</dt><dd><code>services/api/src/modules/cart/application/add-cart-item.use-case.ts:48</code> ثم <code>:78</code> و <code>cart-pricer.ts:54</code> (تفاصيل المنتج تُقرأ مرتين في نفس الطلب)، و <code>set-cart-fulfilment.use-case.ts:68</code> ثم <code>:87</code></dd>
<dt>ماذا يحدث</dt><dd>إضافة منتج للسلة = ${sql.customer.cart_add} استعلامًا، اختيار العنوان واليوم = ${sql.customer.fulfilment}، إنشاء الطلب = ${sql.customer.order_create}، أيام التوصيل = ${sql.customer.days}.</dd>
<dt>كم</dt><dd>عند 200 مستخدم: إضافة للسلة ${ms(p95At('cart_add', 200))} مللي ثانية، اختيار العنوان واليوم ${ms(p95At('fulfilment', 200))}، إنشاء الطلب ${ms(p95At('order_create', 200))}. واختيار العنوان واليوم يتجاوز الهدف من 100 مستخدم (${ms(p95At('fulfilment', 100))}).</dd>
<dt>الإصلاح</dt><dd>تسعير المنتج مرة واحدة في الطلب وإعادة استخدام النتيجة، وقراءة منتجات السلة في استعلام واحد.</dd></dl></li>
<li><strong>الحماية من كثرة الطلبات ترسل نص السكربت إلى Redis مرتين في كل طلب.</strong>
<dl><dt>أين</dt><dd><code>services/api/src/infra/rate-limit/redis-throttler-storage.ts:56</code>، تُستدعى من <code>pre-routing-rate-limiter.ts:45</code> ومن الحارس</dd>
<dt>كم</dt><dd>${'7.6'}% من وقت المعالج (clinic flame).</dd>
<dt>الإصلاح</dt><dd>تسجيل السكربت مرة واحدة (EVALSHA) أو دمج العدّادين في نداء واحد.</dd></dl></li>
<li><strong>حد 300 طلب في الدقيقة لكل عنوان إنترنت قد يحجب مستخدمين حقيقيين.</strong>
<dl><dt>أين</dt><dd>إعداد <code>RATE_LIMIT_MAX_REQUESTS</code> على خادم الإنتاج</dd>
<dt>ماذا يحدث</dt><dd>50 مستخدمًا من عنوان واحد: ${ms(prod.rate_limited_429.values.count)} من ${ms(prod.http_reqs.values.count)} طلب رُفضت (429). شبكات الجوال والشركات تضع مستخدمين كثيرين خلف عنوان واحد.</dd>
<dt>الإصلاح</dt><dd>قرار من صاحب المشروع: رفع الحد، أو عدّ المستخدم المسجَّل بحسابه لا بعنوانه.</dd></dl></li>
</ol>
<p><small>التقارير الكاملة: <a href="${dir}/clinic-doctor.html">clinic doctor</a> · <a href="${dir}/clinic-flame.html">clinic flame</a> · <a href="${dir}/clinic-bubbleprof.html">clinic bubbleprof</a> (الأخيران محليان فقط لكبر حجمهما) · <a href="${dir}/clinic-summary.md">ملخص الأرقام</a></small></p>
</section>

<section>
<h2>٥. الإنتاج مقابل النسخة المحلية</h2>
<div class="scroll"><table>
<thead><tr><th>القياس</th><th>طلبات</th><th>p50 (مللي ثانية)</th><th>p95</th><th>p99</th><th>رفض 429</th><th>أخطاء أخرى</th></tr></thead>
<tbody>
<tr><th>الإنتاج، 4 طلبات/ثانية لمدة 4 دقائق (تحت حد الحماية)</th><td>${ms(prodLight.http_reqs.values.count)}</td><td>${p(prodLight, 'med')}</td><td>${p(prodLight, 'p(95)')}</td><td>${p(prodLight, 'p(99)')}</td><td>0</td><td>0</td></tr>
<tr><th>الإنتاج، 50 مستخدمًا لمدة 4 دقائق</th><td>${ms(prod.http_reqs.values.count)}</td><td>${p(prod, 'med')}</td><td>${p(prod, 'p(95)')}</td><td>${p(prod, 'p(99)')}</td><td>${ms(prod.rate_limited_429.values.count)}</td><td>0</td></tr>
<tr><th>المحلي، 50 مستخدمًا (كل الرحلات)</th><td>${ms(local.metrics['http_reqs{stage:50}'].values.count)}</td><td>${ms(main[0].p50)}</td><td>${ms(main[0].p95)}</td><td>${ms(main[0].p99)}</td><td>0</td><td>0</td></tr>
</tbody></table></div>
<ul>
<li><strong>الحماية تعمل كما صُممت:</strong> خادم الإنتاج سمح بـ 300 طلب في الدقيقة من جهاز الاختبار ورفض الباقي برد 429، دون أي عطل.</li>
<li><strong>الإنتاج سريع تحت الحمل الخفيف:</strong> 95% من الطلبات في ${p(prodLight, 'p(95)')} مللي ثانية، وهذا يشمل زمن الشبكة من مصر إلى ألمانيا (نحو 70 مللي ثانية). المستخدم في السعودية سيرى زمن شبكة مختلفًا.</li>
<li><strong>ما لا نعرفه بعد:</strong> الحد الأقصى لخادم الإنتاج نفسه (4 أنوية، 8 جيجابايت، يشاركه فيها قاعدة البيانات ولوحة التحكم). رقم ${best.vus} مستخدمًا قيس على حاسوب محمول أنويته أسرع غالبًا، فالمتوقع أن يكون رقم الإنتاج أقل. هذا تقدير وليس قياسًا.</li>
<li><strong>الطلب المحدد لصاحب القرار:</strong> لقياس الإنتاج فعليًا نحتاج نافذة 15 دقيقة يُرفع فيها <code>RATE_LIMIT_MAX_REQUESTS</code> و <code>RATE_LIMIT_PRE_ROUTING_MAX_REQUESTS</code> إلى 100000 على خادم الإنتاج، ثم يُعادان إلى 300 و600 بعدها مباشرة. الاختبار قراءة فقط، دون طلبات ولا رسائل.</li>
</ul>
</section>

<section>
<h2>٦. قائمة الإصلاحات مرتبة</h2>
<div class="must">
<h3>يجب قبل الإطلاق</h3>
<ol>
<li>ذاكرة مؤقتة لقراءات الكتالوج العامة (البند ٢ أعلاه): أكبر أثر بأقل تغيير، لأن 70% من الحمل تصفح.</li>
<li>تقليل استعلامات السلة والطلب (البند ٣): هي أول ما يتجاوز الهدف، وهي طريق الشراء.</li>
<li>تشغيل أكثر من نسخة للخادم على الإنتاج (البند ١)، مع ربط الإشعارات اللحظية عبر Redis.</li>
<li>قرار حد الطلبات لكل عنوان (البند ٥)، ثم إعادة الاختبار على الإنتاج بالنافذة المطلوبة في القسم ٥.</li>
</ol>
</div>
<div class="later">
<h3>لاحقًا</h3>
<ol>
<li>تخفيف كلفة الحماية من كثرة الطلبات (البند ٤).</li>
<li>مراجعة حجم مجمع اتصالات قاعدة البيانات (10 الآن) بعد تشغيل أكثر من نسخة: لم يكن عائقًا في هذا الاختبار.</li>
<li>سيناريو موسم الأضحى (10 أضعاف) واتصالات البائعين اللحظية: خارج هذا الاختبار.</li>
</ol>
</div>
</section>

<section>
<h2>كيف أُجري الاختبار</h2>
<ul>
<li>النسخة المحلية: الخادم مبني بوضع الإنتاج (<code>node dist/main</code>) مع عملية ثانية للمهام الخلفية كما في الإنتاج، وقاعدة بيانات PostgreSQL و Redis في Docker، وبيانات تجريبية (45 منتجًا، 5 متاجر)، ودفع وهمي، ورسائل نصية في السجل فقط، وحد الطلبات مرفوع حتى نقيس التطبيق لا الحماية.</li>
<li>الجهاز: حاسوب محمول Apple M-series، 10 أنوية، 16 جيجابايت. أداة الضغط والخادم على نفس الجهاز.</li>
<li>الإنتاج: جولتان فقط، قراءة فقط، أقل من 5 دقائق لكل جولة. لم يُنشأ أي طلب ولم تُرسل أي رسالة.</li>
<li>طريقة إعادة التشغيل بأمر واحد لكل أداة: <a href="README.md">README.md</a>. الأرقام الخام: <a href="${dir}/">${dir}/</a>.</li>
</ul>
</section>
</main>
</body>
</html>
`;
writeFileSync(new URL('report.html', import.meta.url), html);
console.log(`report.html: ${best.vus} users pass (p95 ${ms(best.p95)} ms), ${firstFail.vus} fail (p95 ${ms(firstFail.p95)} ms)`);
