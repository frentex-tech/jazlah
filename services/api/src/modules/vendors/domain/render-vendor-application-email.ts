import { formatCommissionPercent } from './format-commission-percent';
import type { VendorApplicationEmail } from './vendor-application-email.type';

/** A body line: text, or a link (`label: url` in the text body, a button in HTML). */
type Line = string | readonly [label: string, url: string];

const BUTTON_STYLE =
  'display:inline-block;margin-top:8px;padding:10px 20px;background:#1f2937;color:#ffffff;text-decoration:none;border-radius:6px';

/**
 * An applicant email (vendor-emails.md §5): Arabic first, then English, in one message.
 * The subject is `<ar> · <en>`; the text body is the contract's text exactly; the HTML
 * body has the same words (`dir="rtl"` Arabic block, `dir="ltr"` English block), each
 * link as a button, and every value escaped. Arabic links have no locale prefix,
 * English ones `/en`.
 */
export function renderVendorApplicationEmail(
  email: VendorApplicationEmail,
): Readonly<{ subject: string; text: string; html: string }> {
  const { subject, ar, en } = content(email);
  const text = [ar, en].map(toText).join('\n\n—\n\n');
  const html = [
    '<!DOCTYPE html>',
    '<html><head><meta charset="utf-8"></head>',
    '<body style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937">',
    `<div dir="rtl" lang="ar">${toHtml(ar)}</div>`,
    '<hr>',
    `<div dir="ltr" lang="en">${toHtml(en)}</div>`,
    '</body></html>',
  ].join('\n');
  return { subject, text, html };
}

function content(email: VendorApplicationEmail): {
  subject: string;
  ar: Line[][];
  en: Line[][];
} {
  const { number, businessName, dashboardBaseUrl: base } = email;
  const greetings = {
    ar: [`أهلًا ${businessName.ar}،`],
    en: [`Hello ${businessName.en},`],
  };
  const signatures = { ar: ['فريق جزلة'], en: ['The Jazlah team'] };
  const wrap = (subject: string, ar: Line[], en: Line[]) => ({
    subject,
    ar: [greetings.ar, ar, signatures.ar],
    en: [greetings.en, en, signatures.en],
  });
  switch (email.kind) {
    case 'received':
      return wrap(
        `استلمنا طلب انضمامك إلى جزلة (${number}) · We received your Jazlah application (${number})`,
        [
          `استلمنا طلب انضمامك إلى جزلة، ورقم طلبك ${number}.`,
          'يراجع فريقنا الطلب والمستندات، وسنبلغك بالنتيجة على هذا البريد.',
        ],
        [
          `We received your application to join Jazlah. Your application number is ${number}.`,
          "Our team will review it and your documents, and we'll email you the result.",
        ],
      );
    case 'approved': {
      const commission = formatCommissionPercent(email.commissionBasisPoints);
      return wrap(
        'تم قبول طلب انضمامك إلى جزلة · Your Jazlah application is approved',
        [
          `يسعدنا إبلاغك بقبول طلب انضمامك ${number}، ومتجرك جاهز الآن على جزلة.`,
          `نسبة العمولة: ${commission} من كل طلب.`,
          ['ادخل إلى لوحة التحكم برقم جوالك المسجّل', `${base}/login`],
        ],
        [
          `Your application ${number} is approved, and your store is ready on Jazlah.`,
          `Commission: ${commission} of each order.`,
          [
            'Sign in to the dashboard with your registered phone number',
            `${base}/en/login`,
          ],
        ],
      );
    }
    case 'rejected':
      return wrap(
        `بخصوص طلب انضمامك إلى جزلة (${number}) · About your Jazlah application (${number})`,
        [
          `راجعنا طلب انضمامك ${number}، ونعتذر عن عدم قبوله حاليًا.`,
          `السبب: ${email.note}`,
          [
            'يمكنك تعديل البيانات والتقديم من جديد',
            `${base}/vendor/apply?reapply=1`,
          ],
        ],
        [
          `We reviewed your application ${number} and can't approve it right now.`,
          `Reason: ${email.note}`,
          [
            'You can update your details and apply again',
            `${base}/en/vendor/apply?reapply=1`,
          ],
        ],
      );
  }
}

function toText(paragraphs: Line[][]): string {
  return paragraphs
    .map((lines) =>
      lines
        .map((line) =>
          typeof line === 'string' ? line : `${line[0]}: ${line[1]}`,
        )
        .join('\n'),
    )
    .join('\n\n');
}

function toHtml(paragraphs: Line[][]): string {
  return paragraphs
    .map(
      (lines) =>
        `<p>${lines
          .map((line) =>
            typeof line === 'string'
              ? escapeHtml(line).replaceAll('\n', '<br>')
              : `<a href="${escapeHtml(line[1])}" style="${BUTTON_STYLE}">${escapeHtml(line[0])}</a>`,
          )
          .join('<br>')}</p>`,
    )
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
