import { Link } from '@jazlah/ui';
import { CitiesText } from '@/components/Cities';
import { CONTACT_EMAIL, url } from '@/site';

// Draft for legal review. shortcut: no company legal name or CR number yet, add them to section 1 once the client sends them.
const mail = <Link href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</Link>;

export const terms = {
  ar: {
    title: 'شروط الاستخدام',
    description: 'الشروط التي تنظم استخدامك لتطبيق جزلة وطلب الذبايح والمواشي من التجار الشركاء: الحساب والطلبات والأسعار والدفع والتوصيل والإلغاء.',
    intro: 'هذه الشروط تنظم علاقتك بجزلة عند استخدام التطبيق. اقرأها بتمعن قبل ما تطلب.',
    body: (
      <>
        <h2>1. القبول بالشروط</h2>
        <p>
          باستخدامك تطبيق جزلة أو موقع jazla-sa.com (ويُشار إليهما بـ«الخدمة») فأنت توافق على هذه الشروط وعلى{' '}
          <Link href={url('ar', 'privacy/')}>سياسة الخصوصية</Link>. إذا ما توافق عليها فلا تستخدم الخدمة.
        </p>

        <h2>2. طبيعة الخدمة</h2>
        <p>
          جزلة منصة إلكترونية تعرض ذبايح ومواشي ومنتجات لحوم من <strong>تجار وملاحم شريكة</strong>، وتمكّنك من طلبها وتحديد طريقة تقطيعها وتغليفها ودفع قيمتها ومتابعة توصيلها. كل تاجر مسؤول عن منتجاته وعن تجهيز الطلبات التي يستلمها، وقد تبيع جزلة بعض المنتجات بنفسها، ويظهر اسم البائع في صفحة كل منتج.
        </p>
        <p>تتوفر الخدمة حاليًا في <strong><CitiesText lang="ar" /></strong> فقط، ويتحقق التطبيق من أن عنوانك داخل نطاق التوصيل قبل إتمام الطلب.</p>

        <h2>3. الحساب</h2>
        <ul>
          <li>تحتاج رقم جوال سعودي فعّال لإنشاء حساب، ويتم الدخول برمز تحقق يصلك برسالة نصية.</li>
          <li>يجب أن يكون عمرك 18 سنة فأكثر، وأن تكون البيانات التي تقدمها صحيحة ومحدّثة.</li>
          <li>أنت مسؤول عن كل ما يتم من خلال حسابك، فلا تشارك رمز التحقق مع أحد.</li>
          <li>تقدر تحذف حسابك في أي وقت كما هو موضح في صفحة <Link href={url('ar', 'delete-account/')}>حذف الحساب</Link>.</li>
        </ul>

        <h2>4. المنتجات والأسعار</h2>
        <ul>
          <li>الأسعار بالريال السعودي و<strong>شاملة ضريبة القيمة المضافة</strong>، ويظهر لك قبل تأكيد الطلب إجمالي المبلغ بما فيه رسوم التقطيع أو التغليف أو التوصيل إن وجدت.</li>
          <li>الذبايح منتجات طبيعية، والأوزان والأحجام المعروضة تقريبية بحسب ما يحدده التاجر. إذا اختلف الوزن الفعلي اختلافًا يترتب عليه تغيير في السعر، نبلغك بالفرق قبل تسوية المبلغ.</li>
          <li>الصور توضيحية، وقد يختلف شكل المنتج الفعلي عنها اختلافًا بسيطًا.</li>
          <li>توفر المنتجات والخيارات يعتمد على التاجر والموسم، وقد يتغير دون إشعار مسبق.</li>
        </ul>

        <h2>5. الطلبات</h2>
        <ul>
          <li>تأكدك من الطلب في التطبيق يُعد طلب شراء منك. يصبح الطلب مؤكدًا بعد قبوله وإتمام الدفع إن اخترت الدفع بالبطاقة.</li>
          <li>يحق لنا أو للتاجر رفض طلب أو إلغاؤه في حالات مثل عدم توفر المنتج، أو خطأ واضح في السعر، أو عنوان خارج نطاق التوصيل، أو اشتباه في إساءة الاستخدام. وفي هذه الحالة نرد لك أي مبلغ دفعته.</li>
          <li>تأكد من صحة خيارات التقطيع والتغليف والعنوان والموعد قبل التأكيد، لأن الذبيحة تتجهز بحسب اختيارك.</li>
        </ul>

        <h2>6. الدفع</h2>
        <ul>
          <li><strong>بالبطاقة</strong> عبر بوابة الدفع جيديا (Geidea). لا نخزّن بيانات بطاقتك.</li>
          <li><strong>كاش عند الاستلام</strong> متى ما كان متاحًا لطلبك، وقد يخضع لحد أعلى للمبلغ أو لشروط يظهرها لك التطبيق.</li>
          <li>نصدر لك فاتورة بالطلب وفق الأنظمة المعمول بها.</li>
        </ul>

        <h2>7. التوصيل</h2>
        <ul>
          <li>يتم التوصيل للعنوان الذي تحدده وفي اليوم الذي تختاره من المواعيد المتاحة.</li>
          <li>احرص أن تكون متاحًا لاستلام الطلب، وأن يكون العنوان ورقم الجوال صحيحين. إذا تعذّر التسليم بسبب يرجع إليك، قد لا يكون الطلب قابلًا للاسترداد لأنه منتج طازج.</li>
          <li>قد يتأخر التوصيل لظروف خارجة عن إرادتنا، مثل الزحام الشديد في المواسم أو الأحوال الجوية، وسنبلغك بأي تأخير نعلم به.</li>
        </ul>

        <h2>8. الإلغاء والاسترداد</h2>
        <ul>
          <li>تقدر تلغي طلبك <strong>قبل أن يبدأ تجهيزه</strong> من التطبيق إذا ظهر لك خيار الإلغاء، أو بالتواصل معنا، ونرد لك المبلغ كاملًا.</li>
          <li>بعد بدء الذبح أو التجهيز لا يمكن إلغاء الطلب، لأنه منتج طازج سريع التلف يتجهز بحسب مواصفاتك.</li>
          <li>إذا وصلك طلب مختلف عما طلبت، أو فيه مشكلة في الجودة أو السلامة، بلّغنا <strong>عند الاستلام</strong> أو في أقرب وقت ممكن مع صور توضح المشكلة، وسنعالجها معك بالاستبدال أو الاسترداد الكامل أو الجزئي بحسب الحالة.</li>
          <li>يُرد المبلغ إلى وسيلة الدفع الأصلية. ومدة ظهوره في حسابك تعتمد على البنك أو مزود الدفع.</li>
        </ul>

        <h2>9. الذبح والاشتراطات الصحية</h2>
        <p>
          يلتزم التجار الشركاء بالذبح وفق الشريعة الإسلامية وبالاشتراطات الصحية والبلدية المعمول بها في المملكة، بما فيها الذبح في مسالخ مرخصة. وإذا كان طلبك لأضحية أو عقيقة أو نذر، فاحرص على اختيار ذبيحة تستوفي الشروط الشرعية المطلوبة، ويمكنك سؤال التاجر عن ذلك قبل الطلب.
        </p>

        <h2>10. الاستخدام المقبول</h2>
        <p>تتعهد بألا تستخدم الخدمة لأي غرض مخالف للأنظمة، وألا تحاول الوصول غير المصرح به إلى أنظمتنا أو حسابات الآخرين، وألا تقدم طلبات وهمية أو معلومات مضللة. يحق لنا إيقاف أي حساب يخالف ذلك.</p>

        <h2>11. الملكية الفكرية</h2>
        <p>اسم جزلة وشعارها وتصميم التطبيق والموقع ومحتواهما مملوكة لجزلة أو مرخصة لها، ولا يجوز نسخها أو استخدامها دون إذن كتابي.</p>

        <h2>12. حدود المسؤولية</h2>
        <p>
          نبذل جهدنا لتكون الخدمة متاحة ودقيقة، لكنها تُقدَّم «كما هي». في حدود ما يسمح به النظام، لا نتحمل المسؤولية عن الأضرار غير المباشرة، وتقتصر مسؤوليتنا عن أي طلب على قيمة ذلك الطلب. لا يحد هذا من أي حق لك لا يجوز التنازل عنه بموجب أنظمة حماية المستهلك في المملكة.
        </p>

        <h2>13. التعديلات</h2>
        <p>قد نعدّل هذه الشروط من وقت لآخر، وننشر النسخة المحدثة هنا مع تاريخ آخر تحديث. استمرارك في استخدام الخدمة بعد التعديل يعني موافقتك عليه.</p>

        <h2>14. النظام الواجب التطبيق</h2>
        <p>تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص الجهات القضائية المختصة في المملكة بالنظر في أي نزاع ينشأ عنها.</p>

        <h2>15. تواصل معنا</h2>
        <p>لأي سؤال عن هذه الشروط أو عن طلبك، راسلنا على {mail}.</p>
      </>
    ),
  },
  en: {
    title: 'Terms of use',
    description: 'The terms that govern your use of the Jazla app and ordering livestock and meat from partner vendors: account, orders, prices, payment, delivery and cancellation.',
    intro: 'These terms govern your relationship with Jazla when you use the app. Please read them carefully before ordering.',
    body: (
      <>
        <h2>1. Accepting these terms</h2>
        <p>
          By using the Jazla app or the jazla-sa.com website (the “Service”) you agree to these terms and to our{' '}
          <Link href={url('en', 'privacy/')}>Privacy policy</Link>. If you do not agree, do not use the Service.
        </p>

        <h2>2. What the Service is</h2>
        <p>
          Jazla is an online platform that lists livestock and meat products from <strong>partner vendors and butchers</strong>, and lets you order them, choose how they are cut and packed, pay for them and follow their delivery. Each vendor is responsible for their products and for preparing the orders they receive. Jazla may also sell some products itself; the seller is shown on each product page.
        </p>
        <p>The Service is currently available in <strong><CitiesText lang="en" /></strong> only, and the app checks that your address is inside the delivery area before you order.</p>

        <h2>3. Your account</h2>
        <ul>
          <li>You need an active Saudi mobile number to create an account, and you sign in with a verification code sent by SMS.</li>
          <li>You must be 18 or older, and the information you give must be accurate and up to date.</li>
          <li>You are responsible for everything done through your account, so never share your verification code.</li>
          <li>You can delete your account at any time as described on the <Link href={url('en', 'delete-account/')}>Delete account</Link> page.</li>
        </ul>

        <h2>4. Products and prices</h2>
        <ul>
          <li>Prices are in Saudi riyals and <strong>include VAT</strong>. Before you confirm, you see the total, including any cutting, packing or delivery fees.</li>
          <li>Animals are natural products, and listed weights and sizes are approximate, as set by the vendor. If the actual weight differs enough to change the price, we tell you the difference before the amount is settled.</li>
          <li>Photos are for illustration, and the actual product may look slightly different.</li>
          <li>Availability of products and options depends on the vendor and the season, and may change without notice.</li>
        </ul>

        <h2>5. Orders</h2>
        <ul>
          <li>Confirming an order in the app is an offer to buy. The order is confirmed once accepted and, if you pay by card, once payment succeeds.</li>
          <li>We or the vendor may refuse or cancel an order, for example when a product is unavailable, a price is clearly wrong, the address is outside the delivery area, or misuse is suspected. In that case we refund anything you paid.</li>
          <li>Check your cutting and packing options, address and delivery day before confirming, as the animal is prepared to your choices.</li>
        </ul>

        <h2>6. Payment</h2>
        <ul>
          <li><strong>By card</strong> through the Geidea payment gateway. We do not store your card details.</li>
          <li><strong>Cash on delivery</strong> where available for your order; it may be subject to a maximum amount or conditions shown in the app.</li>
          <li>We issue an invoice for your order in line with applicable regulations.</li>
        </ul>

        <h2>7. Delivery</h2>
        <ul>
          <li>We deliver to the address you set, on the day you choose from the available slots.</li>
          <li>Please be available to receive your order and make sure your address and mobile number are correct. If delivery fails for a reason on your side, the order may not be refundable because it is a fresh product.</li>
          <li>Delivery may be delayed by circumstances beyond our control, such as heavy seasonal traffic or weather, and we will tell you about any delay we know of.</li>
        </ul>

        <h2>8. Cancellations and refunds</h2>
        <ul>
          <li>You can cancel your order <strong>before preparation starts</strong>, in the app where the cancel option is shown, or by contacting us, for a full refund.</li>
          <li>Once slaughter or preparation has started the order cannot be cancelled, because it is a perishable product prepared to your specifications.</li>
          <li>If you receive something different from what you ordered, or with a quality or safety problem, tell us <strong>on delivery</strong> or as soon as possible, with photos of the problem, and we will resolve it with a replacement or a full or partial refund depending on the case.</li>
          <li>Refunds go back to the original payment method. How long they take to appear depends on your bank or payment provider.</li>
        </ul>

        <h2>9. Slaughter and health requirements</h2>
        <p>
          Partner vendors are committed to slaughter in accordance with Islamic law and to the health and municipal requirements in force in the Kingdom, including slaughter in licensed slaughterhouses. If your order is for an udhiyah, aqiqah or vow, make sure you choose an animal that meets the religious requirements; you can ask the vendor before ordering.
        </p>

        <h2>10. Acceptable use</h2>
        <p>You agree not to use the Service for any unlawful purpose, not to attempt unauthorised access to our systems or other people’s accounts, and not to place fake orders or give misleading information. We may suspend any account that does.</p>

        <h2>11. Intellectual property</h2>
        <p>The Jazla name and logo, and the design and content of the app and website, are owned by or licensed to Jazla, and may not be copied or used without written permission.</p>

        <h2>12. Limitation of liability</h2>
        <p>
          We work to keep the Service available and accurate, but it is provided “as is”. To the extent the law allows, we are not liable for indirect losses, and our liability for any order is limited to the value of that order. Nothing here limits any right you have under Saudi consumer protection law that cannot be waived.
        </p>

        <h2>13. Changes</h2>
        <p>We may change these terms from time to time and publish the new version here with its last-updated date. Continuing to use the Service after a change means you accept it.</p>

        <h2>14. Governing law</h2>
        <p>These terms are governed by the laws of the Kingdom of Saudi Arabia, and the competent courts in the Kingdom have jurisdiction over any dispute arising from them.</p>

        <h2>15. Contact us</h2>
        <p>For any question about these terms or your order, email {mail}.</p>
      </>
    ),
  },
};
