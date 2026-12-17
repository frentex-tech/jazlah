import { Link } from '@/shared/ui';
import { CONTACT_EMAIL, url } from '@/site';

// Draft for legal review. shortcut: no company legal name or CR number yet, add them to the intro once the client sends them.
const mail = <Link href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</Link>;

export const privacy = {
  ar: {
    title: 'سياسة الخصوصية',
    description: 'كيف يجمع تطبيق جزلة بياناتك الشخصية ويستخدمها ويحميها، وحقوقك وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية.',
    intro: 'خصوصيتك تهمنا. هذه السياسة توضح وش البيانات اللي نجمعها، وليش نجمعها، ومع مين نشاركها، وكيف تتحكم فيها.',
    body: (
      <>
        <p>
          تنطبق هذه السياسة على تطبيق جزلة للعملاء وعلى موقع jazla-sa.com (ويُشار إليهما معًا بـ«الخدمة»). نعالج بياناتك الشخصية وفق{' '}
          <strong>نظام حماية البيانات الشخصية</strong> في المملكة العربية السعودية ولوائحه التنفيذية. باستخدامك للخدمة فأنت تقرّ بأنك اطلعت على هذه السياسة.
        </p>

        <h2>1. البيانات التي نجمعها</h2>
        <h3>بيانات تقدمها أنت</h3>
        <ul>
          <li><strong>رقم الجوال:</strong> لإنشاء حسابك وتسجيل الدخول برمز تحقق يصلك برسالة نصية.</li>
          <li><strong>الاسم:</strong> لنخاطبك به ويظهر للتاجر والمندوب عند تجهيز طلبك وتوصيله.</li>
          <li><strong>البريد الإلكتروني (اختياري):</strong> إذا أضفته في ملفك الشخصي، نستخدمه للتواصل معك بخصوص حسابك وطلباتك.</li>
          <li><strong>العناوين:</strong> عناوين التوصيل التي تحفظها، مع موقعها على الخريطة وأي تفاصيل تضيفها (مثل رقم المبنى أو علامة مميزة).</li>
          <li><strong>محتوى الطلبات:</strong> المنتجات التي تختارها، وخيارات التقطيع والتغليف، وملاحظاتك، وموعد التوصيل.</li>
          <li><strong>رسائلك لنا:</strong> ما ترسله لفريق الدعم عبر البريد أو داخل التطبيق.</li>
        </ul>
        <h3>بيانات تنشأ أثناء استخدامك للخدمة</h3>
        <ul>
          <li><strong>سجل الطلبات:</strong> أرقام الطلبات ومبالغها وطريقة الدفع وحالة كل طلب وتاريخه.</li>
          <li><strong>الموقع:</strong> نطلب إذن الوصول إلى موقع جهازك <strong>فقط عندما تختار عنوانًا على الخريطة</strong>، لنقترح موقعك الحالي ونتحقق أن العنوان داخل نطاق التوصيل. لا نتتبع موقعك في الخلفية.</li>
          <li><strong>معرّفات الجهاز ورمز الإشعارات:</strong> معرّف لجهازك ورمز يصدره نظام جهازك لنرسل لك إشعارات عن طلباتك، وعن العروض إن وافقت على ذلك.</li>
          <li><strong>بيانات تقنية:</strong> مثل نوع الجهاز ونظام التشغيل وإصدار التطبيق واللغة وعنوان IP وسجلات الأخطاء، وهي ما نحتاجه لتشغيل الخدمة وحمايتها وإصلاح مشاكلها.</li>
        </ul>
        <h3>بيانات الدفع</h3>
        <p>
          الدفع بالبطاقة يتم عبر بوابة الدفع <strong>جيديا (Geidea)</strong>. تُدخل بيانات بطاقتك في صفحة الدفع الخاصة بالبوابة، و<strong>لا نستلم رقم بطاقتك كاملًا ولا نخزّنه</strong> على خوادمنا. ما يصلنا هو نتيجة العملية ومرجعها وما يلزم لإتمام الطلب أو استرداد المبلغ.
        </p>

        <h2>2. كيف نستخدم بياناتك</h2>
        <ul>
          <li>إنشاء حسابك والتحقق من رقم جوالك وتأمين تسجيل الدخول.</li>
          <li>استلام طلبك وإرساله للتاجر لتجهيزه، وتوصيله للعنوان الذي اخترته في الموعد المحدد.</li>
          <li>إتمام الدفع والاسترداد، وإصدار الفواتير.</li>
          <li>إرسال إشعارات عن حالة طلبك، وإرسال العروض والأخبار إن وافقت عليها (تقدر توقفها في أي وقت من إعدادات التطبيق).</li>
          <li>الرد على استفساراتك وشكاواك.</li>
          <li>حماية الخدمة ومستخدميها من الاحتيال وسوء الاستخدام، وتحسين أداء التطبيق.</li>
          <li>الالتزام بالأنظمة المعمول بها في المملكة، مثل متطلبات الفوترة والضريبة.</li>
        </ul>

        <h2>3. الأساس النظامي للمعالجة</h2>
        <p>
          نعالج بياناتك لتنفيذ طلباتك والخدمة التي طلبتها، وللوفاء بالتزاماتنا النظامية، ولمصلحتنا المشروعة في تشغيل الخدمة وحمايتها. ونعتمد على <strong>موافقتك</strong> في الرسائل التسويقية وإذن الموقع والإشعارات، ولك سحبها متى شئت دون أن يؤثر ذلك على ما تم قبل السحب.
        </p>

        <h2>4. مع من نشارك بياناتك</h2>
        <p>لا نبيع بياناتك الشخصية. نشاركها فقط بالقدر اللازم مع:</p>
        <ul>
          <li><strong>التاجر الذي طلبت منه:</strong> اسمك ورقم جوالك وعنوان التوصيل وتفاصيل الطلب، ليجهّزه ويتواصل معك عند الحاجة.</li>
          <li><strong>المندوب أو جهة التوصيل:</strong> ما يلزم لإيصال الطلب لك.</li>
          <li><strong>مزودو الخدمات</strong> الذين نستعين بهم لتشغيل الخدمة، ويعالجون البيانات نيابة عنا وبحسب تعليماتنا:
            <ul>
              <li>جيديا (Geidea) لمعالجة المدفوعات.</li>
              <li>تويليو (Twilio) لإرسال رسائل رمز التحقق النصية.</li>
              <li>Firebase من Google لإيصال الإشعارات إلى جهازك.</li>
              <li>خرائط Google لعرض الخريطة واختيار موقع عنوان التوصيل.</li>
              <li>مزودو الاستضافة والتخزين السحابي التي تعمل عليها الخدمة.</li>
            </ul>
          </li>
          <li><strong>الجهات الحكومية المختصة</strong> عندما يلزمنا النظام بذلك، أو لحماية حقوقنا وحقوق المستخدمين.</li>
        </ul>

        <h2>5. نقل البيانات خارج المملكة</h2>
        <p>
          قد يعالج بعض مزودي الخدمات بياناتك على خوادم خارج المملكة العربية السعودية. في هذه الحالة نلتزم بالضوابط التي يحددها نظام حماية البيانات الشخصية ولوائحه لنقل البيانات، ونقصر النقل على ما يلزم لتقديم الخدمة.
        </p>

        <h2>6. مدة الاحتفاظ بالبيانات</h2>
        <p>
          نحتفظ ببياناتك طوال فترة وجود حسابك. عند حذف حسابك نحذف ملفك الشخصي وعناوينك ونفصل رقم جوالك عن الحساب، ونحتفظ فقط بسجلات المعاملات التي يلزمنا النظام بالاحتفاظ بها (مثل الفواتير) للمدة النظامية، ثم نحذفها أو نجعلها مجهولة الهوية.
          تفاصيل الحذف في صفحة <Link href={url('ar', 'delete-account/')}>حذف الحساب</Link>.
        </p>

        <h2>7. حماية البيانات</h2>
        <p>
          نستخدم إجراءات تقنية وتنظيمية مناسبة لحماية بياناتك، منها تشفير الاتصال بين التطبيق وخوادمنا، وتقييد الوصول إلى البيانات على من يحتاجها من فريقنا، وتشفير بعض البيانات الحساسة عند تخزينها. ومع ذلك لا توجد وسيلة نقل أو تخزين آمنة تمامًا، لذلك نوصيك بعدم مشاركة رمز التحقق مع أي أحد.
        </p>

        <h2>8. حقوقك</h2>
        <p>وفق نظام حماية البيانات الشخصية، لك الحق في:</p>
        <ul>
          <li>العلم بكيفية جمع بياناتك ومعالجتها والغرض منها.</li>
          <li>الوصول إلى بياناتك والحصول على نسخة منها.</li>
          <li>تصحيح بياناتك أو تحديثها، ومعظمها تقدر تعدله مباشرة من التطبيق.</li>
          <li>طلب حذف بياناتك عندما لا تعود هناك حاجة لها، ومنها حذف حسابك بالكامل.</li>
          <li>سحب موافقتك على المعالجة التي تعتمد على الموافقة.</li>
          <li>تقديم شكوى إلى الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا) إن رأيت أن معالجة بياناتك تخالف النظام.</li>
        </ul>
        <p>لممارسة أي من هذه الحقوق راسلنا على {mail}، وقد نطلب منك ما يثبت ملكيتك للحساب قبل تنفيذ الطلب.</p>

        <h2>9. الأطفال</h2>
        <p>الخدمة موجهة لمن أعمارهم 18 سنة فأكثر، ولا نجمع عن قصد بيانات من هم أصغر من ذلك.</p>

        <h2>10. التعديلات على هذه السياسة</h2>
        <p>قد نحدّث هذه السياسة من وقت لآخر. ننشر النسخة المحدثة هنا مع تاريخ آخر تحديث، ونبلغك داخل التطبيق إذا كان التغيير جوهريًا.</p>

        <h2>11. تواصل معنا</h2>
        <p>لأي سؤال عن خصوصيتك أو بياناتك، راسلنا على {mail}.</p>
      </>
    ),
  },
  en: {
    title: 'Privacy policy',
    description: 'How the Jazla app collects, uses and protects your personal data, and your rights under the Saudi Personal Data Protection Law.',
    intro: 'Your privacy matters to us. This policy explains what data we collect, why, who we share it with, and how you control it.',
    body: (
      <>
        <p>
          This policy applies to the Jazla customer app and to the jazla-sa.com website (together, the “Service”). We process your personal data in line with the Saudi{' '}
          <strong>Personal Data Protection Law</strong> (PDPL) and its implementing regulations. By using the Service you confirm that you have read this policy.
        </p>

        <h2>1. Data we collect</h2>
        <h3>Data you give us</h3>
        <ul>
          <li><strong>Mobile number:</strong> to create your account and sign you in with a verification code sent by SMS.</li>
          <li><strong>Name:</strong> to address you, and shown to the vendor and courier who prepare and deliver your order.</li>
          <li><strong>Email (optional):</strong> if you add it to your profile, we use it to contact you about your account and orders.</li>
          <li><strong>Addresses:</strong> the delivery addresses you save, with their map location and any details you add (such as a building number or landmark).</li>
          <li><strong>Order contents:</strong> the products you choose, cutting and packing options, your notes and the delivery day.</li>
          <li><strong>Your messages to us:</strong> what you send our support team by email or in the app.</li>
        </ul>
        <h3>Data created as you use the Service</h3>
        <ul>
          <li><strong>Order history:</strong> order numbers, amounts, payment method, status and dates.</li>
          <li><strong>Location:</strong> we ask for access to your device location <strong>only when you choose an address on the map</strong>, to suggest where you are and check that the address is inside our delivery area. We do not track your location in the background.</li>
          <li><strong>Device identifiers and push token:</strong> an identifier for your device and a token issued by its operating system so we can send notifications about your orders, and about offers if you agree.</li>
          <li><strong>Technical data:</strong> such as device type, operating system, app version, language, IP address and error logs, which we need to run, protect and fix the Service.</li>
        </ul>
        <h3>Payment data</h3>
        <p>
          Card payments are handled by the <strong>Geidea</strong> payment gateway. You enter your card details on Geidea’s payment page, and <strong>we never receive or store your full card number</strong>. We receive the result and reference of the transaction and what we need to complete the order or issue a refund.
        </p>

        <h2>2. How we use your data</h2>
        <ul>
          <li>To create your account, verify your mobile number and secure sign-in.</li>
          <li>To receive your order, pass it to the vendor for preparation, and deliver it to your chosen address on the chosen day.</li>
          <li>To process payments and refunds, and issue invoices.</li>
          <li>To notify you about your order status, and send offers and news if you agreed (you can turn these off at any time in the app settings).</li>
          <li>To answer your questions and complaints.</li>
          <li>To protect the Service and its users from fraud and abuse, and to improve the app.</li>
          <li>To comply with the laws of the Kingdom, such as invoicing and tax requirements.</li>
        </ul>

        <h2>3. Legal basis</h2>
        <p>
          We process your data to fulfil your orders and the service you asked for, to meet our legal obligations, and for our legitimate interest in running and protecting the Service. We rely on your <strong>consent</strong> for marketing messages, location access and notifications, and you can withdraw it at any time without affecting processing that took place before.
        </p>

        <h2>4. Who we share your data with</h2>
        <p>We do not sell your personal data. We share it only as far as needed with:</p>
        <ul>
          <li><strong>The vendor you order from:</strong> your name, mobile number, delivery address and order details, so they can prepare it and contact you if needed.</li>
          <li><strong>The courier or delivery partner:</strong> what is needed to deliver your order.</li>
          <li><strong>Service providers</strong> that help us run the Service and process data on our behalf and on our instructions:
            <ul>
              <li>Geidea, for payment processing.</li>
              <li>Twilio, for sending verification codes by SMS.</li>
              <li>Google Firebase, for delivering notifications to your device.</li>
              <li>Google Maps, for showing the map and picking your delivery location.</li>
              <li>The hosting and cloud storage providers the Service runs on.</li>
            </ul>
          </li>
          <li><strong>Competent government authorities</strong> where the law requires it, or to protect our rights and those of our users.</li>
        </ul>

        <h2>5. Transfers outside the Kingdom</h2>
        <p>
          Some service providers may process your data on servers outside Saudi Arabia. When that happens we follow the PDPL and its regulations on cross-border transfers, and limit the transfer to what is needed to provide the Service.
        </p>

        <h2>6. How long we keep data</h2>
        <p>
          We keep your data for as long as your account exists. When you delete your account we delete your profile and addresses and detach your mobile number from the account, keeping only the transaction records the law requires (such as invoices) for the required period, after which we delete or anonymise them.
          See <Link href={url('en', 'delete-account/')}>Delete account</Link> for details.
        </p>

        <h2>7. Security</h2>
        <p>
          We use appropriate technical and organisational measures to protect your data, including encrypted connections between the app and our servers, access limited to the team members who need it, and encryption of some sensitive data at rest. No method of transmission or storage is completely secure, so never share your verification code with anyone.
        </p>

        <h2>8. Your rights</h2>
        <p>Under the PDPL you have the right to:</p>
        <ul>
          <li>Be informed how and why your data is collected and processed.</li>
          <li>Access your data and get a copy of it.</li>
          <li>Correct or update your data; you can edit most of it directly in the app.</li>
          <li>Ask us to delete data we no longer need, including deleting your whole account.</li>
          <li>Withdraw consent for processing that relies on consent.</li>
          <li>Complain to the Saudi Data and AI Authority (SDAIA) if you believe your data is processed against the law.</li>
        </ul>
        <p>To exercise any of these rights, email {mail}. We may ask you to prove you own the account before acting on the request.</p>

        <h2>9. Children</h2>
        <p>The Service is meant for people aged 18 and over, and we do not knowingly collect data from anyone younger.</p>

        <h2>10. Changes to this policy</h2>
        <p>We may update this policy from time to time. We publish the new version here with its last-updated date, and tell you in the app when a change is significant.</p>

        <h2>11. Contact us</h2>
        <p>For any question about your privacy or your data, email {mail}.</p>
      </>
    ),
  },
};
