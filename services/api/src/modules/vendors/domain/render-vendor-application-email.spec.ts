import { renderVendorApplicationEmail } from './render-vendor-application-email';

const BASE = 'https://dashboard.jazla-sa.com';
const COMMON = {
  number: 'V-1042',
  businessName: { ar: 'ملحمة الواحة', en: 'Al Waha Butchery' },
  dashboardBaseUrl: BASE,
} as const;

describe('renderVendorApplicationEmail', () => {
  it('renders the received email exactly (§5.1)', () => {
    const email = renderVendorApplicationEmail({ ...COMMON, kind: 'received' });
    expect(email.subject).toBe(
      'استلمنا طلب انضمامك إلى جزلة (V-1042) · We received your Jazlah application (V-1042)',
    );
    expect(email.text).toBe(
      [
        'أهلًا ملحمة الواحة،',
        '',
        'استلمنا طلب انضمامك إلى جزلة، ورقم طلبك V-1042.',
        'يراجع فريقنا الطلب والمستندات، وسنبلغك بالنتيجة على هذا البريد.',
        '',
        'فريق جزلة',
        '',
        '—',
        '',
        'Hello Al Waha Butchery,',
        '',
        'We received your application to join Jazlah. Your application number is V-1042.',
        "Our team will review it and your documents, and we'll email you the result.",
        '',
        'The Jazlah team',
      ].join('\n'),
    );
  });

  it('renders the approved email exactly, with the commission and the sign-in links (§5.2)', () => {
    const email = renderVendorApplicationEmail({
      ...COMMON,
      kind: 'approved',
      commissionBasisPoints: 1250,
    });
    expect(email.subject).toBe(
      'تم قبول طلب انضمامك إلى جزلة · Your Jazlah application is approved',
    );
    expect(email.text).toBe(
      [
        'أهلًا ملحمة الواحة،',
        '',
        'يسعدنا إبلاغك بقبول طلب انضمامك V-1042، ومتجرك جاهز الآن على جزلة.',
        'نسبة العمولة: 12.5% من كل طلب.',
        'ادخل إلى لوحة التحكم برقم جوالك المسجّل: https://dashboard.jazla-sa.com/login',
        '',
        'فريق جزلة',
        '',
        '—',
        '',
        'Hello Al Waha Butchery,',
        '',
        'Your application V-1042 is approved, and your store is ready on Jazlah.',
        'Commission: 12.5% of each order.',
        'Sign in to the dashboard with your registered phone number: https://dashboard.jazla-sa.com/en/login',
        '',
        'The Jazlah team',
      ].join('\n'),
    );
    expect(email.html).toContain('href="https://dashboard.jazla-sa.com/login"');
    expect(email.html).toContain(
      'href="https://dashboard.jazla-sa.com/en/login"',
    );
  });

  it('renders the rejected email exactly, with the note and the reapply links (§5.3)', () => {
    const email = renderVendorApplicationEmail({
      ...COMMON,
      kind: 'rejected',
      note: 'السجل التجاري منتهي',
    });
    expect(email.subject).toBe(
      'بخصوص طلب انضمامك إلى جزلة (V-1042) · About your Jazlah application (V-1042)',
    );
    expect(email.text).toBe(
      [
        'أهلًا ملحمة الواحة،',
        '',
        'راجعنا طلب انضمامك V-1042، ونعتذر عن عدم قبوله حاليًا.',
        'السبب: السجل التجاري منتهي',
        'يمكنك تعديل البيانات والتقديم من جديد: https://dashboard.jazla-sa.com/vendor/apply?reapply=1',
        '',
        'فريق جزلة',
        '',
        '—',
        '',
        'Hello Al Waha Butchery,',
        '',
        "We reviewed your application V-1042 and can't approve it right now.",
        'Reason: السجل التجاري منتهي',
        'You can update your details and apply again: https://dashboard.jazla-sa.com/en/vendor/apply?reapply=1',
        '',
        'The Jazlah team',
      ].join('\n'),
    );
    expect(email.html).toContain(
      'href="https://dashboard.jazla-sa.com/vendor/apply?reapply=1"',
    );
    expect(email.html).toContain(
      'href="https://dashboard.jazla-sa.com/en/vendor/apply?reapply=1"',
    );
  });

  it('puts the Arabic block first, right to left, then the English block, left to right', () => {
    const { html } = renderVendorApplicationEmail({
      ...COMMON,
      kind: 'received',
    });
    const ar = html.indexOf('<div dir="rtl" lang="ar">');
    const en = html.indexOf('<div dir="ltr" lang="en">');
    expect(ar).toBeGreaterThan(-1);
    expect(en).toBeGreaterThan(ar);
    expect(html.slice(ar, en)).toContain('استلمنا طلب انضمامك إلى جزلة');
    expect(html.slice(en)).toContain('We received your application');
  });

  it('escapes every value in the HTML body, never in the text body', () => {
    const email = renderVendorApplicationEmail({
      ...COMMON,
      businessName: { ar: '<b>ملحمة</b>', en: 'Tom & "Jerry\'s"' },
      kind: 'rejected',
      note: '<script>alert(1)</script>',
    });
    expect(email.html).not.toContain('<script>');
    expect(email.html).not.toContain('<b>');
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(email.html).toContain('&lt;b&gt;ملحمة&lt;/b&gt;');
    expect(email.html).toContain('Tom &amp; &quot;Jerry&#39;s&quot;');
    expect(email.text).toContain('السبب: <script>alert(1)</script>');
  });

  it('keeps the line breaks of a note in the HTML body', () => {
    const { html } = renderVendorApplicationEmail({
      ...COMMON,
      kind: 'rejected',
      note: 'السجل منتهي\nالشهادة غير واضحة',
    });
    expect(html).toContain('السبب: السجل منتهي<br>الشهادة غير واضحة');
  });

  it('builds the links on the configured origin', () => {
    const email = renderVendorApplicationEmail({
      ...COMMON,
      dashboardBaseUrl: 'https://staging.example',
      kind: 'approved',
      commissionBasisPoints: 1000,
    });
    expect(email.text).toContain(': https://staging.example/login\n');
    expect(email.text).toContain(': https://staging.example/en/login\n');
    expect(email.text).toContain('نسبة العمولة: 10% من كل طلب.');
  });
});
