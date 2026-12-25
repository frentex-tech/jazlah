import type { Locale } from '@/site';

// The account-deletion page Google Play links to. Matches the app flow (Account → Settings → Delete account), the
// website's (Profile → Delete account) and the API's DeleteCustomerAccountUseCase: blocked while an order is active, may
// ask to sign in again, profile and addresses go.
export const deleteAccount = {
  ar: {
    title: 'حذف حسابك في جزلة',
    description: 'كيف تحذف حسابك في جزلة من التطبيق أو الموقع أو عبر البريد الإلكتروني، ووش البيانات اللي تنحذف ووش اللي نحتفظ فيه.',
    intro: 'تقدر تحذف حسابك متى ما حبيت، من التطبيق أو الموقع أو بمراسلتنا.',
    before: {
      title: 'قبل ما تحذف',
      items: ['إذا عندك طلب ما اكتمل بعد، ما ينحذف الحساب لين يتم توصيل الطلب أو إلغاؤه.', 'الحذف نهائي ولا يمكن التراجع عنه. إذا رجعت بنفس الرقم، يبدأ لك حساب جديد بدون بيانات القديم.'],
    },
    app: {
      title: 'من التطبيق',
      steps: ['افتح تطبيق جزلة وسجّل دخولك.', 'اضغط «حسابي» في الشريط السفلي، ثم «الإعدادات».', 'اختر «حذف الحساب»، واكتب السبب إن حبيت.', 'اضغط «حذف الحساب نهائيًا» للتأكيد.'],
      note: 'قد يطلب منك التطبيق رمز التحقق مرة ثانية، للتأكد إنك صاحب الحساب.',
    },
    web: { title: 'من الموقع', text: 'سجّل دخولك، وتلقى «حذف الحساب» في صفحة ملفك الشخصي.', action: 'افتح ملفي الشخصي' },
    mail: {
      title: 'بالبريد الإلكتروني',
      text: 'إذا ما تقدر تدخل حسابك، أرسل لنا رقم الجوال المسجّل فيه. بنتحقق إنك صاحب الرقم، ونحذف الحساب ونأكد لك بالرد.',
      subject: 'طلب حذف حساب',
    },
    gone: { title: 'وش اللي ينحذف', items: ['ملفك الشخصي واسمك.', 'عناوينك المحفوظة ومواقعها.', 'ربط رقم جوالك بالحساب، وكل جلسات الدخول على أجهزتك.'] },
    kept: {
      title: 'وش اللي نحتفظ فيه',
      items: ['سجلات المعاملات اللي يلزمنا النظام بها، مثل الفواتير وبيانات الدفع بدون بيانات بطاقتك، للمدة النظامية ثم نحذفها.', 'طلباتك السابقة ما تعود تظهر ولا ترتبط بك.'],
      more: 'التفاصيل في سياسة الخصوصية',
    },
  },
  en: {
    title: 'Delete your Jazla account',
    description: 'How to delete your Jazla account in the app, on the website or by email, what is deleted and what we keep.',
    intro: 'You can delete your account whenever you like: in the app, on the website or by email.',
    before: {
      title: 'Before you delete',
      items: ['If you have an order that is not finished yet, the account cannot be deleted until that order is delivered or cancelled.', 'Deletion is permanent and cannot be undone. If you come back with the same number, a new account starts with nothing from the old one.'],
    },
    app: {
      title: 'In the app',
      steps: ['Open the Jazla app and sign in.', 'Tap Account in the bottom bar, then Settings.', 'Choose Delete account, and add a reason if you like.', 'Tap Delete my account for good to confirm.'],
      note: 'The app may ask for a verification code again, to make sure the account is yours.',
    },
    web: { title: 'On the website', text: 'Sign in, and you will find Delete account on your profile page.', action: 'Open my profile' },
    mail: {
      title: 'By email',
      text: 'If you cannot get into your account, send us the mobile number registered on it. We will check that the number is yours, delete the account and confirm by reply.',
      subject: 'Account deletion request',
    },
    gone: { title: 'What is deleted', items: ['Your profile and name.', 'Your saved addresses and their locations.', 'The link between your mobile number and the account, and every sign-in session on your devices.'] },
    kept: {
      title: 'What we keep',
      items: ['The transaction records the law requires, such as invoices and payment records without your card details, for the required period, then we delete them.', 'Your past orders no longer appear and are no longer linked to you.'],
      more: 'Details in the privacy policy',
    },
  },
} satisfies Record<Locale, unknown>;
