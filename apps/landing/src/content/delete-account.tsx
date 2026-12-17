import { Link } from '@/shared/ui';
import { CONTACT_EMAIL, url } from '@/site';

// The account-deletion page Google Play links to. Matches the app flow (Account → Settings → Delete account) and the API's
// DeleteCustomerAccountUseCase: blocked while an order is active, may ask to sign in again, profile and addresses go.
const mailAr = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('طلب حذف حساب')}`;
const mailEn = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Account deletion request')}`;

export const deleteAccount = {
  ar: {
    title: 'حذف حسابك في جزلة',
    description: 'كيف تحذف حسابك في تطبيق جزلة من داخل التطبيق أو عبر البريد الإلكتروني، ووش البيانات اللي تنحذف ووش اللي نحتفظ فيه.',
    intro: 'تقدر تحذف حسابك متى ما حبيت، من داخل التطبيق مباشرة أو بمراسلتنا.',
    body: (
      <>
        <h2>من داخل التطبيق</h2>
        <ol>
          <li>افتح تطبيق جزلة وسجّل دخولك.</li>
          <li>اضغط على تبويب <strong>«حسابي»</strong> في الشريط السفلي.</li>
          <li>افتح <strong>«الإعدادات»</strong>.</li>
          <li>اختر <strong>«حذف الحساب»</strong>.</li>
          <li>اختر سبب الحذف إن حبيت (اختياري، ويساعدنا نتحسن).</li>
          <li>اضغط <strong>«حذف الحساب نهائيًا»</strong> للتأكيد.</li>
        </ol>
        <p>قد يطلب منك التطبيق تسجيل الدخول مرة ثانية برمز التحقق قبل الحذف، للتأكد إنك صاحب الحساب.</p>

        <h2>عبر البريد الإلكتروني</h2>
        <p>
          إذا ما تقدر تدخل التطبيق، أرسل لنا على <Link href={mailAr} dir="ltr">{CONTACT_EMAIL}</Link> بعنوان «طلب حذف حساب»، واكتب رقم الجوال المسجل في حسابك. بنتحقق إنك صاحب الرقم، ثم نحذف الحساب ونبلغك بالرد.
        </p>

        <h2>قبل الحذف</h2>
        <ul>
          <li>إذا عندك <strong>طلب ما اكتمل بعد</strong>، ما يمكن حذف الحساب لين يتم توصيل الطلب أو إلغاؤه.</li>
          <li>الحذف <strong>نهائي ولا يمكن التراجع عنه</strong>. إذا رجعت وسجلت بنفس الرقم، بيتم إنشاء حساب جديد بدون أي بيانات من حسابك القديم.</li>
        </ul>

        <h2>وش اللي ينحذف</h2>
        <ul>
          <li>ملفك الشخصي واسمك.</li>
          <li>عناوينك المحفوظة ومواقعها.</li>
          <li>ربط رقم جوالك بالحساب، وكل جلسات الدخول على أجهزتك.</li>
        </ul>

        <h2>وش اللي نحتفظ فيه</h2>
        <p>
          طلباتك السابقة ما تعود تظهر ولا ترتبط بك. نحتفظ فقط بسجلات المعاملات التي يلزمنا النظام بالاحتفاظ بها، مثل الفواتير وبيانات الدفع (بدون بيانات بطاقتك)، للمدة النظامية ثم نحذفها. التفاصيل في{' '}
          <Link href={url('ar', 'privacy/')}>سياسة الخصوصية</Link>.
        </p>
      </>
    ),
  },
  en: {
    title: 'Delete your Jazla account',
    description: 'How to delete your Jazla account from inside the app or by email, what is deleted and what we keep.',
    intro: 'You can delete your account whenever you like, directly in the app or by emailing us.',
    body: (
      <>
        <h2>In the app</h2>
        <ol>
          <li>Open the Jazla app and sign in.</li>
          <li>Tap the <strong>Account</strong> tab in the bottom bar.</li>
          <li>Open <strong>Settings</strong>.</li>
          <li>Choose <strong>Delete account</strong>.</li>
          <li>Pick a reason if you like (optional, it helps us improve).</li>
          <li>Tap <strong>Delete my account for good</strong> to confirm.</li>
        </ol>
        <p>The app may ask you to sign in again with a verification code before deleting, to make sure the account is yours.</p>

        <h2>By email</h2>
        <p>
          If you cannot open the app, email <Link href={mailEn} dir="ltr">{CONTACT_EMAIL}</Link> with the subject “Account deletion request” and the mobile number registered on your account. We will check that the number is yours, delete the account and confirm by reply.
        </p>

        <h2>Before you delete</h2>
        <ul>
          <li>If you have an <strong>order that is not finished yet</strong>, the account cannot be deleted until that order is delivered or cancelled.</li>
          <li>Deletion is <strong>permanent and cannot be undone</strong>. If you sign up again with the same number, a new account is created with nothing from the old one.</li>
        </ul>

        <h2>What is deleted</h2>
        <ul>
          <li>Your profile and name.</li>
          <li>Your saved addresses and their locations.</li>
          <li>The link between your mobile number and the account, and every sign-in session on your devices.</li>
        </ul>

        <h2>What we keep</h2>
        <p>
          Your past orders no longer appear and are no longer linked to you. We keep only the transaction records the law requires, such as invoices and payment records (without your card details), for the required period, then delete them. See the{' '}
          <Link href={url('en', 'privacy/')}>Privacy policy</Link> for details.
        </p>
      </>
    ),
  },
};
