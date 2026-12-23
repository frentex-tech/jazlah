import { formatNumber } from "@jazlah/ui/format";
import type { components } from "@jazlah/api-client";
import type { Locale } from "@/site";

type Animal = components["schemas"]["CharityAnimal"];
type SacrificeStatus = components["schemas"]["CharitySacrificeStatus"];
type ContributionStatus = components["schemas"]["CharityContributionStatus"];
type Intention = components["schemas"]["CharityIntention"];

function arShares(count: number): string {
  if (count === 1) return "سهم واحد";
  if (count === 2) return "سهمان";
  if (count >= 3 && count <= 10) return `${formatNumber(count)} أسهم`;
  return `${formatNumber(count)} سهمًا`;
}

function enShares(count: number): string {
  return count === 1 ? "1 share" : `${formatNumber(count)} shares`;
}

function arFamilies(count: number): string {
  if (count === 1) return "استفادت أسرة واحدة";
  if (count === 2) return "استفادت أسرتان";
  if (count >= 3 && count <= 10) return `استفادت ${formatNumber(count)} أسر`;
  return `استفادت ${formatNumber(count)} أسرة`;
}

function enFamilies(count: number): string {
  return count === 1
    ? "1 family served"
    : `${formatNumber(count)} families served`;
}

export const charityCopy = {
  ar: {
    meta: {
      hubTitle: "سهم الخير — جزلة",
      hubDescription:
        "ساهم بسهم في ذبيحة صدقة عن نفسك أو عمّن تحب، وتتولى جزلة الذبح والتوزيع وتوثيق التنفيذ.",
      detailTitle: "تفاصيل سهم الخير — جزلة",
      resultTitle: "نتيجة المساهمة — سهم الخير — جزلة",
      contributionsTitle: "مساهماتي في سهم الخير — جزلة",
    },
    title: "سهم الخير",
    subtitle: "ساهم بسهم في ذبيحة صدقة، وتتولى جزلة الذبح والتوزيع وتوثيق التنفيذ.",
    myContributionsLink: "صدقاتي والتوثيق",
    backToCharity: "العودة إلى سهم الخير",
    animals: {
      camel: "حاشي صدقة",
      cow: "عجل صدقة",
      sheep: "ذبيحة غنم",
    } satisfies Record<Animal, string>,
    batchLabel: (animal: string, number: number) =>
      `${animal} · الدفعة ${formatNumber(number)}`,
    sacrificeStatuses: {
      open: "مفتوحة للمساهمة",
      full: "اكتملت الأسهم",
      executed: "تم التنفيذ والتوثيق",
    } satisfies Record<SacrificeStatus, string>,
    contributionStatuses: {
      pending_payment: "بانتظار الدفع",
      paid: "مكتملة الدفع",
      failed: "لم يكتمل الدفع",
    } satisfies Record<ContributionStatus, string>,
    intentions: {
      self: "عن نفسي",
      on_behalf: "عن شخص آخر",
    } satisfies Record<Intention, string>,
    how: {
      title: "كيف يعمل سهم الخير؟",
      intro:
        "تتيح خدمة سهم الخير المساهمة بسهم أو أكثر في ذبيحة صدقة. عند اكتمال أسهم الدفعة تُذبح وتُوزّع، ويُرفع توثيق التنفيذ في حسابك.",
      steps: [
        {
          title: "اختر سهمك",
          body: "اختر الدفعة المفتوحة وعدد الأسهم المناسبة لك من حاشي أو عجل أو ذبيحة غنم.",
        },
        {
          title: "حدّد النيّة",
          body: "اجعل الصدقة عن نفسك أو عن والديك أو عمّن تحب بذكر الاسم.",
        },
        {
          title: "الذبح والتوزيع",
          body: "بعد اكتمال أسهم الدفعة، تتولى جزلة الذبح والتقطيع والتوزيع.",
        },
        {
          title: "توثيق التنفيذ",
          body: "تظهر صور ومقاطع توثيق الذبح وتفاصيل التنفيذ في صفحة «صدقاتي والتوثيق».",
        },
      ],
    },
    stats: {
      title: "أثر هذا الشهر",
      shares: "سهم مُساهَم به",
      sacrifices: "ذبيحة منفّذة",
      families: "أسرة مستفيدة",
    },
    hub: {
      openTitle: "الدفعات المفتوحة الآن",
      executedTitle: "دفعات تم تنفيذها وتوثيقها",
      pricePerShare: "سعر السهم",
      sharesLeftOf: (remaining: number, total: number) =>
        `المتبقي ${formatNumber(remaining)} من ${formatNumber(total)}`,
      sharesCount: arShares,
      contributeAction: "المساهمة في هذه الدفعة",
      viewProofAction: "عرض التفاصيل والتوثيق",
      openEmptyTitle: "لا توجد دفعات مفتوحة حاليًا",
      openEmptyBody:
        "تُفتح دفعات جديدة فور جاهزيتها. يمكنك الاطلاع أدناه على الدفعات التي تم تنفيذها وتوثيقها.",
      executedEmptyTitle: "لا توجد دفعات منفّذة بعد",
      executedEmptyBody:
        "سيظهر هنا توثيق الدفعات فور إتمام ذبحها وتوزيعها.",
      loadMore: "عرض المزيد",
      loadingMore: "جاري التحميل...",
    },
    detail: {
      sharesLabel: "الأسهم المتبقية",
      pricePerShareLabel: "سعر السهم الواحد",
      statusLabel: "الحالة",
      fullNoticeTitle: "اكتملت أسهم هذه الدفعة",
      fullNoticeBody:
        "تم حجز جميع أسهم هذه الدفعة، وبانتظار إتمام الذبح ورفع التوثيق.",
      executedTitle: "تفاصيل التنفيذ والتوثيق",
      formTitle: "تفاصيل المساهمة",
      sharesFieldLabel: "عدد الأسهم",
      sharesFewer: "إنقاص سهم واحد",
      sharesMore: "زيادة سهم واحد",
      sharesHint: (max: number) =>
        `يمكنك اختيار من 1 إلى ${formatNumber(max)} ${max === 1 ? "سهم" : "أسهم"} في هذه المساهمة.`,
      intentionLegend: "النيّة",
      intentionSelfDetail: "تُسجّل الصدقة عن نفسك.",
      intentionBehalfDetail: "تُسجّل الصدقة عن شخص آخر بالاسم الذي تدخله.",
      onBehalfLabel: "الاسم الذي تُذكر عنه الصدقة",
      onBehalfPlaceholder: "مثال: والدي رحمه الله",
      onBehalfHint: "من حرفين إلى 100 حرف.",
      onBehalfRequired: "أدخل الاسم الذي تُذكر عنه الصدقة (من حرفين إلى 100 حرف).",
      paymentLegend: "طريقة الدفع",
      walletLabel: "المحفظة",
      walletBalance: (formatted: string) => `الرصيد المتاح: ${formatted}`,
      walletBalanceLoading: "جاري قراءة رصيد المحفظة...",
      walletHint: "تُدفع المساهمة من المحفظة كاملة دفعة واحدة دون تجزئة.",
      walletInsufficientInline:
        "رصيد المحفظة الحالي لا يكفي لإجمالي هذه المساهمة.",
      cardHoldHint:
        "عند الدفع بالبطاقة تُحجز الأسهم لمدة 15 دقيقة حتى إتمام الدفع.",
      totalLabel: "الإجمالي",
      submitAction: "تأكيد والدفع",
      submittingAction: "جاري تجهيز المساهمة...",
      signInNotice:
        "لإتمام المساهمة يلزم تسجيل الدخول. سيتم حفظ اختيارك والعودة إلى هذه الصفحة بعد الدخول.",
      signInAction: "تسجيل الدخول للمتابعة",
      paymentSessionMissing:
        "تعذّر فتح صفحة الدفع حاليًا. يمكنك التحقق من حالة المساهمة أو المحاولة مرة أخرى.",
      checkContributionStatus: "التحقق من حالة المساهمة",
      notFoundTitle: "لم يتم العثور على هذه الدفعة",
      notFoundBody:
        "قد يكون الرابط غير صحيح أو لم تعد الدفعة متاحة.",
    },
    proof: {
      slaughteredOn: (date: string) => `تاريخ الذبح: ${date}`,
      distributedIn: (area: string) => `منطقة التوزيع: ${area}`,
      familiesServed: arFamilies,
      photosHeading: "صور التوثيق",
      videosHeading: "مقاطع التوثيق",
      photoAlt: (batch: string, index: number) =>
        `صورة توثيق تنفيذ ${batch} (${formatNumber(index)})`,
      photoUnavailable: "تعذّر عرض الصورة حاليًا.",
      videoLabel: (batch: string, index: number) =>
        `مقطع توثيق تنفيذ ${batch} (${formatNumber(index)})`,
      emptyProof: "لم تُرفع ملفات توثيق لهذه الدفعة بعد.",
    },
    result: {
      heading: "حالة المساهمة",
      pendingTitle: "جاري التحقق من الدفع",
      pendingBody:
        "نؤكّد حالة الدفع مع مزوّد الخدمة. يرجى الانتظار قليلًا.",
      stillPendingTitle: "لا يزال الدفع قيد المعالجة",
      stillPendingBody:
        "لم يصل تأكيد نهائي بعد. يمكنك تحديث الحالة يدويًا أو مراجعة «صدقاتي والتوثيق» لاحقًا.",
      refreshAction: "تحديث الحالة",
      paidTitle: "تقبّل الله منك",
      paidBody: "تم تأكيد مساهمتك في سهم الخير بنجاح.",
      failedTitle: "لم يكتمل الدفع",
      failedBody:
        "لم تُخصم المساهمة أو لم يكتمل الدفع. يمكنك العودة إلى الدفعة والمحاولة مرة أخرى.",
      retrySacrifice: "العودة إلى الدفعة",
      summaryBatch: "الدفعة",
      summaryShares: "عدد الأسهم",
      summaryAmount: "المبلغ",
      summaryIntention: "النيّة",
      summaryOnBehalf: "الاسم",
      notFoundTitle: "لم يتم العثور على المساهمة",
      notFoundBody:
        "تعذّر إيجاد هذه المساهمة في حسابك.",
    },
    contributions: {
      title: "صدقاتي والتوثيق",
      emptyTitle: "لا توجد مساهمات بعد",
      emptyBody:
        "عند مساهمتك في سهم الخير ستظهر تفاصيل مساهماتك وتوثيق الذبح والتوزيع هنا.",
      emptyAction: "تصفح سهم الخير",
      sharesAndAmount: (shares: number) => arShares(shares),
      forName: (name: string) => `عن: ${name}`,
      viewSacrifice: "عرض الدفعة",
      waitingShares: (remaining: number) =>
        `بانتظار اكتمال الأسهم · المتبقي ${formatNumber(remaining)}`,
      waitingExecution: "اكتملت الأسهم · بانتظار التنفيذ ورفع التوثيق",
    },
    banner: {
      title: "سهم الخير",
      body: "ساهم بسهم في ذبيحة صدقة، وتتولى جزلة الذبح والتوزيع وتوثيق التنفيذ.",
      openSummary: (batch: string, remaining: number, total: number) =>
        `${batch} · المتبقي ${formatNumber(remaining)} من ${formatNumber(total)}`,
      cta: "الاطلاع على سهم الخير",
    },
    errors: {
      loadTitle: "تعذّر تحميل البيانات",
      description: "حدث خطأ مؤقت أثناء تحميل البيانات. حاول مرة أخرى.",
      rateLimited: (seconds: string) =>
        `عدد الطلبات مرتفع حاليًا. حاول مرة أخرى بعد ${seconds} ثانية.`,
      retry: "إعادة المحاولة",
      sharesUnavailable: (remaining: number) =>
        remaining > 0
          ? `لم يتبقَّ سوى ${arShares(remaining)} في هذه الدفعة. يمكنك تعديل العدد والمحاولة مجددًا.`
          : "اكتملت جميع أسهم هذه الدفعة للتو. يمكنك اختيار دفعة أخرى مفتوحة.",
      walletInsufficient:
        "رصيد المحفظة غير كافٍ لإتمام هذه المساهمة. تم تحديث رصيدك، ويمكنك اختيار طريقة دفع أخرى.",
      methodUnavailable:
        "طريقة الدفع المختارة غير متاحة حاليًا. يرجى اختيار طريقة دفع أخرى.",
      paymentInProgress:
        "توجد عملية دفع جارية حاليًا. تحقق من حالة مساهماتك أو حاول مجددًا بعد قليل.",
      serviceUnavailable:
        "خدمة الدفع غير متاحة مؤقتًا. يرجى المحاولة مرة أخرى بعد قليل.",
      transactionConflict:
        "تزامن طلبك مع طلب آخر ولم يُحفظ شيء. يمكنك المحاولة مرة أخرى الآن.",
      validationFailed:
        "راجع البيانات المدخلة ثم حاول مرة أخرى.",
      generic: "تعذّر إتمام الطلب حاليًا. حاول مرة أخرى.",
    },
  },
  en: {
    meta: {
      hubTitle: "Sahm Al-Khair — Jazla",
      hubDescription:
        "Contribute shares in a charity sacrifice for yourself or on behalf of someone; Jazla carries out the slaughter, distribution and proof.",
      detailTitle: "Sahm Al-Khair Batch — Jazla",
      resultTitle: "Contribution Status — Sahm Al-Khair — Jazla",
      contributionsTitle: "My Charity Contributions — Jazla",
    },
    title: "Sahm Al-Khair",
    subtitle:
      "Contribute a share in a charity sacrifice; Jazla handles the slaughter, distribution, and proof.",
    myContributionsLink: "My charity and proof",
    backToCharity: "Back to Sahm Al-Khair",
    animals: {
      camel: "Charity camel",
      cow: "Charity calf",
      sheep: "Charity sheep",
    } satisfies Record<Animal, string>,
    batchLabel: (animal: string, number: number) =>
      `${animal} · Batch ${formatNumber(number)}`,
    sacrificeStatuses: {
      open: "Open for contributions",
      full: "All shares taken",
      executed: "Executed with proof",
    } satisfies Record<SacrificeStatus, string>,
    contributionStatuses: {
      pending_payment: "Awaiting payment",
      paid: "Paid",
      failed: "Payment not completed",
    } satisfies Record<ContributionStatus, string>,
    intentions: {
      self: "For myself",
      on_behalf: "On behalf of someone",
    } satisfies Record<Intention, string>,
    how: {
      title: "How Sahm Al-Khair works",
      intro:
        "Sahm Al-Khair lets you contribute one or more shares in a charity sacrifice. Once a batch is full, Jazla carries out the slaughter and distribution and uploads proof to your account.",
      steps: [
        {
          title: "Choose your share",
          body: "Pick an open batch and the number of shares in a camel, calf, or sheep.",
        },
        {
          title: "Set your intention",
          body: "Contribute for yourself or on behalf of someone by entering their name.",
        },
        {
          title: "Slaughter and distribution",
          body: "Once all shares are filled, Jazla completes the slaughter, cutting, and distribution.",
        },
        {
          title: "Proof uploaded",
          body: "Photos, videos, and execution details appear in My charity and proof.",
        },
      ],
    },
    stats: {
      title: "This month",
      shares: "Shares contributed",
      sacrifices: "Sacrifices executed",
      families: "Families served",
    },
    hub: {
      openTitle: "Open batches",
      executedTitle: "Executed batches and proof",
      pricePerShare: "Price per share",
      sharesLeftOf: (remaining: number, total: number) =>
        `${formatNumber(remaining)} of ${formatNumber(total)} left`,
      sharesCount: enShares,
      contributeAction: "Contribute to this batch",
      viewProofAction: "View details and proof",
      openEmptyTitle: "No open batches right now",
      openEmptyBody:
        "New batches open as they become ready. You can review recently executed batches and their proof below.",
      executedEmptyTitle: "No executed batches yet",
      executedEmptyBody:
        "Executed batches and their proof will appear here once completed.",
      loadMore: "Load more",
      loadingMore: "Loading...",
    },
    detail: {
      sharesLabel: "Shares remaining",
      pricePerShareLabel: "Price per share",
      statusLabel: "Status",
      fullNoticeTitle: "This batch is full",
      fullNoticeBody:
        "All shares in this batch have been taken. Proof will appear here once execution is complete.",
      executedTitle: "Execution details and proof",
      formTitle: "Contribution details",
      sharesFieldLabel: "Number of shares",
      sharesFewer: "Decrease shares by 1",
      sharesMore: "Increase shares by 1",
      sharesHint: (max: number) =>
        `Choose between 1 and ${formatNumber(max)} ${max === 1 ? "share" : "shares"} for this contribution.`,
      intentionLegend: "Intention",
      intentionSelfDetail: "Recorded for yourself.",
      intentionBehalfDetail: "Recorded on behalf of the person you name.",
      onBehalfLabel: "Name on whose behalf this is given",
      onBehalfPlaceholder: "e.g. My late father",
      onBehalfHint: "2 to 100 characters.",
      onBehalfRequired: "Enter a name between 2 and 100 characters.",
      paymentLegend: "Payment method",
      walletLabel: "Wallet",
      walletBalance: (formatted: string) => `Available balance: ${formatted}`,
      walletBalanceLoading: "Checking wallet balance...",
      walletHint: "Wallet pays the full contribution amount at once with no split.",
      walletInsufficientInline:
        "Your current wallet balance does not cover this contribution.",
      cardHoldHint:
        "Card payments hold your shares for 15 minutes while payment completes.",
      totalLabel: "Total",
      submitAction: "Confirm and pay",
      submittingAction: "Preparing contribution...",
      signInNotice:
        "Sign in to complete your contribution. Your selection will be kept when you return.",
      signInAction: "Sign in to continue",
      paymentSessionMissing:
        "We could not open the payment page right now. You can check the contribution status or try again.",
      checkContributionStatus: "Check contribution status",
      notFoundTitle: "Batch not found",
      notFoundBody:
        "This link may be incorrect or the batch is no longer available.",
    },
    proof: {
      slaughteredOn: (date: string) => `Slaughter date: ${date}`,
      distributedIn: (area: string) => `Distribution area: ${area}`,
      familiesServed: enFamilies,
      photosHeading: "Proof photos",
      videosHeading: "Proof videos",
      photoAlt: (batch: string, index: number) =>
        `Slaughter proof photo for ${batch} (${formatNumber(index)})`,
      photoUnavailable: "This photo could not be displayed right now.",
      videoLabel: (batch: string, index: number) =>
        `Slaughter proof video for ${batch} (${formatNumber(index)})`,
      emptyProof: "No proof files have been uploaded for this batch yet.",
    },
    result: {
      heading: "Contribution status",
      pendingTitle: "Confirming your payment",
      pendingBody:
        "We are verifying your payment with the provider. Please wait a moment.",
      stillPendingTitle: "Payment is still processing",
      stillPendingBody:
        "We have not received a final confirmation yet. Refresh to check again or review My charity and proof later.",
      refreshAction: "Refresh status",
      paidTitle: "May God accept it from you",
      paidBody: "Your Sahm Al-Khair contribution is confirmed.",
      failedTitle: "Payment was not completed",
      failedBody:
        "Your contribution was not completed. You can return to the batch and try again.",
      retrySacrifice: "Back to batch",
      summaryBatch: "Batch",
      summaryShares: "Shares",
      summaryAmount: "Amount",
      summaryIntention: "Intention",
      summaryOnBehalf: "On behalf of",
      notFoundTitle: "Contribution not found",
      notFoundBody:
        "We could not find this contribution in your account.",
    },
    contributions: {
      title: "My charity and proof",
      emptyTitle: "No contributions yet",
      emptyBody:
        "When you contribute to Sahm Al-Khair, your contributions and execution proof will appear here.",
      emptyAction: "Explore Sahm Al-Khair",
      sharesAndAmount: (shares: number) => enShares(shares),
      forName: (name: string) => `On behalf of: ${name}`,
      viewSacrifice: "View batch",
      waitingShares: (remaining: number) =>
        `Waiting for shares to fill · ${formatNumber(remaining)} left`,
      waitingExecution: "Batch full · awaiting slaughter and proof",
    },
    banner: {
      title: "Sahm Al-Khair",
      body: "Contribute a share in a charity sacrifice; Jazla handles the slaughter, distribution, and proof.",
      openSummary: (batch: string, remaining: number, total: number) =>
        `${batch} · ${formatNumber(remaining)} of ${formatNumber(total)} left`,
      cta: "Explore Sahm Al-Khair",
    },
    errors: {
      loadTitle: "Could not load data",
      description: "A temporary error occurred while loading. Please try again.",
      rateLimited: (seconds: string) =>
        `Too many requests right now. Please try again in ${seconds} seconds.`,
      retry: "Try again",
      sharesUnavailable: (remaining: number) =>
        remaining > 0
          ? `Only ${enShares(remaining)} left in this batch. Adjust the quantity and try again.`
          : "All shares in this batch were just taken. Please choose another open batch.",
      walletInsufficient:
        "Your wallet balance is not enough for this contribution. Your balance has been refreshed; you can choose another payment method.",
      methodUnavailable:
        "The selected payment method is not available right now. Please choose another payment method.",
      paymentInProgress:
        "A payment is already in progress. Check your contributions or try again shortly.",
      serviceUnavailable:
        "Payment service is temporarily unavailable. Please try again shortly.",
      transactionConflict:
        "Another request happened at the same time and nothing was saved. You can try again now.",
      validationFailed: "Please check the entered details and try again.",
      generic: "Could not complete your request right now. Please try again.",
    },
  },
} satisfies Record<Locale, unknown>;
