import { Link } from '@jazlah/ui';
import { CitiesText } from '@/components/Cities';
import { SupportContacts } from '@/features/settings/SupportContacts';
import { CONTACT_EMAIL, VENDOR_APPLY_URL, url } from '@/site';

const mail = <Link href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</Link>;

export const contact = {
  ar: {
    title: 'تواصل معنا',
    description: 'تواصل مع فريق جزلة للدعم والاستفسارات عن الطلبات، وطلبات المطاعم والكميات، وانضمام التجار.',
    intro: 'حيّاك الله. عندك سؤال عن طلبك أو اقتراح أو تبي تنضم كتاجر؟ حنا بخدمتك.',
    body: (
      <>
        <h2>الدعم والاستفسارات</h2>
        <p>راسلنا على {mail}. وعشان نخدمك أسرع، اكتب في رسالتك:</p>
        <SupportContacts lang="ar" variant="list" />
        <ul>
          <li>رقم الجوال المسجل في حسابك.</li>
          <li>رقم الطلب إذا كان سؤالك عن طلب (تلقاه في صفحة الطلب داخل التطبيق).</li>
          <li>وصف مختصر للمشكلة، مع صور إذا كانت عن جودة الطلب أو اختلافه.</li>
        </ul>

        <h2>المطاعم والكميات الكبيرة</h2>
        <p>لو عندك مطعم أو مطبخ أو مناسبة تحتاج كميات منتظمة أو كبيرة، راسلنا على {mail} واذكر المدينة والكميات التقريبية والمواعيد، ونرجع لك.</p>

        <h2>التجار والملاحم</h2>
        <p>
          تبي تعرض ذبايحك في جزلة؟ <Link href={VENDOR_APPLY_URL}>قدّم طلب انضمام كتاجر</Link> من لوحة التجار، وبنراجع طلبك ونرد عليك بالبريد.
        </p>

        <h2>حذف الحساب والخصوصية</h2>
        <p>
          تقدر تحذف حسابك من التطبيق مباشرة، والخطوات في صفحة <Link href={url('ar', 'delete-account/')}>حذف الحساب</Link>. ولأي سؤال عن بياناتك اطلع على{' '}
          <Link href={url('ar', 'privacy/')}>سياسة الخصوصية</Link>.
        </p>

        <h2>مناطق الخدمة</h2>
        <p>نخدم حاليًا <strong><CitiesText lang="ar" /></strong>.</p>
      </>
    ),
  },
  en: {
    title: 'Contact us',
    description: 'Contact the Jazla team for support and order questions, restaurant and bulk orders, and vendor applications.',
    intro: 'Have a question about your order, a suggestion, or want to join as a vendor? We are here to help.',
    body: (
      <>
        <h2>Support and questions</h2>
        <p>Email us at {mail}. To help us reply faster, include:</p>
        <SupportContacts lang="en" variant="list" />
        <ul>
          <li>The mobile number registered on your account.</li>
          <li>The order number if your question is about an order (you find it on the order page in the app).</li>
          <li>A short description of the problem, with photos if it is about the quality of the order or a mix-up.</li>
        </ul>

        <h2>Restaurants and large quantities</h2>
        <p>If you run a restaurant or kitchen, or have an occasion that needs regular or large quantities, email {mail} with your city, the rough quantities and dates, and we will get back to you.</p>

        <h2>Vendors and butchers</h2>
        <p>
          Want to sell your animals on Jazla? <Link href={VENDOR_APPLY_URL}>Apply to join as a vendor</Link> on the vendor dashboard, and we will review your application and reply by email.
        </p>

        <h2>Account deletion and privacy</h2>
        <p>
          You can delete your account directly in the app; the steps are on the <Link href={url('en', 'delete-account/')}>Delete account</Link> page. For questions about your data, see the{' '}
          <Link href={url('en', 'privacy/')}>Privacy policy</Link>.
        </p>

        <h2>Where we operate</h2>
        <p>We currently serve <strong><CitiesText lang="en" /></strong>.</p>
      </>
    ),
  },
};
