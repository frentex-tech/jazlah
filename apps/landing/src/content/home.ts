// Home page copy. Facts only: coverage is Makkah and Taif, ordering happens in the app, no invented numbers.
const ar = {
  meta: {
    title: 'جزلة | ذبايح ومواشي طازجة في مكة المكرمة والطائف',
    description:
      'اطلب ذبيحتك من تجار المواشي والملاحم الشريكة عبر تطبيق جزلة: اختر النوع والحجم، حدد التقطيع والتغليف، ادفع بالبطاقة أو عند الاستلام، وتابع طلبك لين باب بيتك. متوفر في مكة المكرمة والطائف.',
  },
  hero: {
    title: 'ذبيحتك الجزلة، من الحلال لين سفرتك',
    lead: 'في جزلة تختار ذبيحتك من تجار وملاحم شريكة، وتقول لنا كيف تبيها تتقطع وتتغلف، وتتابعها خطوة بخطوة لين توصلك. كل هذا من جوالك، بدون مشوار للسوق ولا زحمة المسالخ.',
    coverage: 'متوفر الآن في مكة المكرمة والطائف',
    imageAlt: 'لحم ضأن طازج مقطّع على لوح التقطيع',
  },
  about: {
    title: 'عن جزلة',
    lead: 'بدأنا جزلة بفكرة بسيطة: نريّحك من عناء أسواق المواشي، ونجيب لك الذبيحة اللي تبيها لين بيتك وأنت مطمّن.',
    body: [
      'جزلة منصة سعودية تربطك مباشرة بتجار مواشي وملاحم شريكة في مدينتك. كل تاجر يعرض ذبايحه بأسعارها وأحجامها، وأنت تقارن وتختار براحتك.',
      'نهتم بالتفاصيل اللي تفرق معك: وضوح السعر قبل ما تطلب، خيارات تقطيع وتغليف تناسب مطبخك، ومتابعة للطلب من لحظة تأكيده لين يوصلك.',
      'وإذا عندك ملحمة أو حلال، جزلة تفتح لك باب توصل منه لعملاء جدد في مدينتك، بلوحة تحكم تدير منها منتجاتك وطلباتك.',
    ],
    quote: 'الذبيحة الجزلة مو مجرد طلب، هي أمانة نوصلها لكل بيت.',
    imageAlt: 'جزّاران يجهّزان اللحم في ملحمة',
  },
  livestock: {
    title: 'الذبايح والمواشي',
    lead: 'أنواع يعرفها أهل الديرة ويحبونها. اللي يتوفر منها يختلف حسب التاجر والموسم، وتشوفه كله في التطبيق مع السعر والحجم.',
    groups: [
      {
        name: 'الضأن',
        items: [
          { name: 'نعيمي', text: 'الخيار المعروف للعزايم والولائم، لحمه متوازن ونكهته غنية.' },
          { name: 'حري', text: 'لحم طري ومحبوب في الحجاز، يناسب الطبخ اليومي والمندي.' },
          { name: 'نجدي', text: 'ذبيحة أصيلة كبيرة، تناسب المفطّح والمناسبات.' },
          { name: 'سواكني', text: 'خيار اقتصادي مناسب للكميات والطبخ اليومي.' },
        ],
      },
      {
        name: 'الماعز',
        items: [{ name: 'تيس بلدي', text: 'لحم قليل الدهن، مناسب للمندي والكبسة والمرق.' }],
      },
      {
        name: 'الإبل والأبقار',
        items: [
          { name: 'حاشي', text: 'لحم حاشي طري، يتوفر حسب التاجر بالكيلو أو بالحصص.' },
          { name: 'عجل', text: 'قطعيات للستيك والمفروم والمرق.' },
        ],
      },
    ],
    note: 'الأحجام والأوزان والأسعار يحددها كل تاجر وتظهر لك في التطبيق قبل ما تأكد طلبك.',
    imageAlt: 'قطع لحم طازجة مرتبة',
  },
  how: {
    title: 'كيف تطلب من جزلة',
    lead: 'طلبك كله من التطبيق، وهذي الخطوات بالترتيب:',
    slip: 'طلبك في جزلة',
    steps: [
      { title: 'اختر ذبيحتك', text: 'تصفّح ذبايح التجار والملاحم في مدينتك، وقارن الأنواع والأحجام والأسعار.' },
      { title: 'حدد التقطيع والتغليف', text: 'اختر طريقة التقطيع والتغليف اللي تناسبك من الخيارات المتاحة للذبيحة.' },
      { title: 'اختر العنوان والموعد', text: 'حدد موقع التوصيل على الخريطة، واختر اليوم المناسب من المواعيد المتاحة.' },
      { title: 'ادفع بالطريقة اللي تريحك', text: 'بالبطاقة عبر بوابة الدفع جيديا، أو كاش عند الاستلام.' },
      { title: 'تابع طلبك لين يوصلك', text: 'تشوف حالة طلبك أول بأول، وتوصلك إشعارات في كل مرحلة.' },
    ],
  },
  cutting: {
    title: 'التقطيع والتغليف على كيفك',
    lead: 'قل لنا وش تحب، ويتجهز طلبك بالطريقة اللي تناسب بيتك: لطبخ يومي أو لعزيمة تبيض الوجه.',
    cutsTitle: 'طرق التقطيع',
    cuts: [
      'تقطيع ثلاجة: قطع صغيرة جاهزة للطبخ اليومي',
      'أرباع وأنصاف: للولائم والعزايم العائلية',
      'كامل أو مفطّح: للمناسبات الكبيرة',
      'مفروم وشرائح وقطع للشوي',
    ],
    packTitle: 'طرق التغليف',
    packs: [
      'أكياس غذائية مناسبة للحفظ والتفريز',
      'أطباق مرتبة جاهزة للثلاجة',
      'تغليف مفرّغ من الهواء عند التجار اللي يوفرونه',
    ],
    extrasTitle: 'ملاحظاتك على الذبيحة',
    extras: [
      'الرأس والكوارع والكرشة: تبيها أو لا',
      'تشفية الشحم الزايد حسب رغبتك',
      'ملاحظة للتاجر تكتبها مع الطلب',
    ],
    note: 'الخيارات المتاحة تختلف من ذبيحة لذبيحة ومن تاجر لتاجر، والتطبيق يعرض لك اللي يتوفر فعلًا مع أي فرق في السعر.',
    imageAlt: 'شريحة لحم على ورق الجزار',
  },
  occasions: {
    title: 'للأضاحي والعقائق والمناسبات',
    lead: 'شايل هم الذبح والمواعيد؟ رتّب طلبك بدري واختر يوم التوصيل اللي يناسبك.',
    items: [
      { title: 'الأضاحي', text: 'اطلب أضحيتك من التطبيق مع التقطيع والتغليف اللي تبيه، وحدد يوم التوصيل من المواعيد المتاحة.' },
      { title: 'العقائق والنذور', text: 'اختر الذبيحة المناسبة من التاجر، وتوصلك مجهزة على حسب طلبك.' },
      { title: 'الولائم والعزايم', text: 'للمفطّح والذبايح الكاملة والكميات الكبيرة لمناسباتك العائلية.' },
      { title: 'المطاعم والمطابخ', text: 'تحتاج كميات منتظمة؟ راسلنا على البريد ونرتب معك.', email: true },
    ],
    imageAlt: 'قطع ستيك على سطح داكن',
  },
  why: {
    title: 'ليش جزلة؟',
    items: [
      { title: 'كل التجار في مكان واحد', text: 'بدال ما تلف على الأسواق والملاحم، تشوف عروض أكثر من تاجر في تطبيق واحد.' },
      { title: 'السعر واضح قبل الطلب', text: 'سعر الذبيحة والتقطيع والتوصيل قدامك قبل ما تأكد، والأسعار شاملة ضريبة القيمة المضافة.' },
      { title: 'تتابع طلبك أول بأول', text: 'حالة الطلب تتحدث مباشرة في التطبيق، والإشعارات تبلغك بكل جديد.' },
      { title: 'دفع مرن وآمن', text: 'ادفع بالبطاقة عبر جيديا أو كاش عند الاستلام. ما نحفظ بيانات بطاقتك عندنا.' },
    ],
  },
  coverage: {
    title: 'وين نوصّل؟',
    lead: 'نبدأ من مكة المكرمة والطائف. التطبيق يتحقق من عنوانك قبل الطلب، وإذا توسعنا لمدن جديدة بتعرف من التطبيق.',
    cities: ['مكة المكرمة', 'الطائف'],
  },
  vendor: {
    title: 'عندك ملحمة أو حلال؟',
    text: 'انضم لجزلة كتاجر شريك، واعرض ذبايحك لعملاء في مدينتك. تدير منتجاتك وأسعارك وطلباتك من لوحة التحكم.',
    cta: 'قدّم طلب انضمام',
  },
  download: {
    title: 'حمّل جزلة واطلب ذبيحتك',
    text: 'التطبيق متوفر لأجهزة أندرويد وآيفون.',
  },
};

export type HomeContent = typeof ar;

const en: HomeContent = {
  meta: {
    title: 'Jazla | Fresh livestock and meat in Makkah and Taif',
    description:
      'Order your animal from partner livestock traders and butchers in the Jazla app: pick the type and size, choose how it is cut and packed, pay by card or cash on delivery, and follow your order to your door. Available in Makkah and Taif.',
  },
  hero: {
    title: 'Your whole animal, from the farm to your table',
    lead: 'With Jazla you choose your animal from partner traders and butchers, tell them how to cut and pack it, and follow every step until it arrives. All from your phone, without a trip to the livestock market.',
    coverage: 'Now available in Makkah and Taif',
    imageAlt: 'Fresh raw lamb on a cutting board',
  },
  about: {
    title: 'About Jazla',
    lead: 'We started Jazla with a simple idea: spare you the trip to the livestock market, and bring the animal you want to your door with peace of mind.',
    body: [
      'Jazla is a Saudi platform that connects you directly with partner livestock traders and butchers in your city. Each one lists their animals with prices and sizes, and you compare and choose at your own pace.',
      'We care about the details that matter to you: a clear price before you order, cutting and packing options that suit your kitchen, and order tracking from confirmation to delivery.',
      'If you run a butcher shop or sell livestock, Jazla opens a door to new customers in your city, with a dashboard to manage your products and orders.',
    ],
    quote: 'A Jazla order is more than a delivery. It is a trust we carry to every home.',
    imageAlt: 'Two butchers preparing meat in a butcher shop',
  },
  livestock: {
    title: 'Livestock',
    lead: 'The breeds families here know and love. What is on offer depends on the trader and the season, and you see all of it in the app with price and size.',
    groups: [
      {
        name: 'Sheep',
        items: [
          { name: 'Naimi', text: 'The classic choice for gatherings and feasts, balanced meat with a rich flavour.' },
          { name: 'Harri', text: 'Tender and popular in the Hijaz, good for everyday cooking and mandi.' },
          { name: 'Najdi', text: 'A large, well-loved breed, suited to whole roasts and occasions.' },
          { name: 'Sawakni', text: 'An economical choice for larger quantities and everyday meals.' },
        ],
      },
      {
        name: 'Goat',
        items: [{ name: 'Local goat', text: 'Lean meat, good for mandi, kabsa and broth.' }],
      },
      {
        name: 'Camel and veal',
        items: [
          { name: 'Hashi (young camel)', text: 'Tender camel meat, sold by the kilo or in portions depending on the trader.' },
          { name: 'Veal', text: 'Cuts for steaks, mince and stews.' },
        ],
      },
    ],
    note: 'Each trader sets their own sizes, weights and prices, and you see them in the app before you confirm.',
    imageAlt: 'Fresh cuts of meat laid out',
  },
  how: {
    title: 'How to order',
    lead: 'Everything happens in the app, in this order:',
    slip: 'Your Jazla order',
    steps: [
      { title: 'Pick your animal', text: 'Browse the animals traders and butchers in your city offer, and compare breeds, sizes and prices.' },
      { title: 'Choose cutting and packing', text: 'Pick the cut and packing that suit you from the options available for that animal.' },
      { title: 'Set the address and day', text: 'Drop your delivery location on the map and pick a day from the available slots.' },
      { title: 'Pay your way', text: 'By card through the Geidea payment gateway, or cash on delivery.' },
      { title: 'Follow it to your door', text: 'See your order status as it changes, with a notification at every stage.' },
    ],
  },
  cutting: {
    title: 'Cut and packed the way you like',
    lead: 'Tell us what you prefer, and your order is prepared to suit your home, for everyday cooking or a feast for guests.',
    cutsTitle: 'Cutting',
    cuts: [
      'Fridge cut: small pieces ready for everyday cooking',
      'Quarters and halves: for family gatherings',
      'Whole: for large occasions',
      'Mince, slices and pieces for grilling',
    ],
    packTitle: 'Packing',
    packs: [
      'Food-grade bags for storing and freezing',
      'Tidy trays ready for the fridge',
      'Vacuum packing, where the trader offers it',
    ],
    extrasTitle: 'Your notes on the animal',
    extras: [
      'Head, trotters and tripe: keep them or leave them out',
      'Trim the extra fat if you like',
      'A note to the trader with your order',
    ],
    note: 'Options vary by animal and by trader. The app shows only what is actually available, and any price difference.',
    imageAlt: 'A ribeye steak on butcher paper',
  },
  occasions: {
    title: 'For Eid, aqiqah and occasions',
    lead: 'Worried about slaughter dates and timing? Order early and choose the delivery day that suits you.',
    items: [
      { title: 'Udhiyah (Eid sacrifice)', text: 'Order your udhiyah in the app with the cutting and packing you want, and pick the delivery day from the available slots.' },
      { title: 'Aqiqah and vows', text: 'Choose a suitable animal from the trader, delivered prepared the way you asked.' },
      { title: 'Feasts and gatherings', text: 'Whole animals and larger quantities for family occasions.' },
      { title: 'Restaurants and kitchens', text: 'Need regular quantities? Email us and we will arrange it with you.', email: true },
    ],
    imageAlt: 'Steaks on a dark surface',
  },
  why: {
    title: 'Why Jazla?',
    items: [
      { title: 'Every trader in one place', text: 'Instead of driving from market to market, see offers from several traders in one app.' },
      { title: 'A clear price before you order', text: 'The price of the animal, cutting and delivery is in front of you before you confirm. Prices include VAT.' },
      { title: 'Follow your order live', text: 'Your order status updates in the app, and notifications tell you what is new.' },
      { title: 'Flexible, secure payment', text: 'Pay by card through Geidea or cash on delivery. We do not store your card details.' },
    ],
  },
  coverage: {
    title: 'Where we deliver',
    lead: 'We start with Makkah and Taif. The app checks your address before you order, and you will hear about new cities in the app.',
    cities: ['Makkah', 'Taif'],
  },
  vendor: {
    title: 'Run a butcher shop or sell livestock?',
    text: 'Join Jazla as a partner vendor and offer your animals to customers in your city. Manage your products, prices and orders from the dashboard.',
    cta: 'Apply to join',
  },
  download: {
    title: 'Get Jazla and order your animal',
    text: 'The app is available for Android and iPhone.',
  },
};

export const home = { ar, en };
