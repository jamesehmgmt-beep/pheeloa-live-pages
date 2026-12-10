const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const sku = /^[A-Z0-9][A-Z0-9-]{1,47}$/;
const hex = /^#[0-9a-f]{6}$/i;
const extraIds = ['warranty', 'protection', 'mystery', 'faster'];
const palettes = ['paper', 'surface', 'ink', 'accent', 'onAccent'];
const rtlLangs = new Set(['ar', 'he', 'fa', 'ur']);

export const DEFAULT_UI_STRINGS = Object.freeze({
  en: Object.freeze({
    unitCalendarSingular: 'Display Edition',
    unitCalendarPlural: 'Display Editions',
    unitSetSingular: 'Collector Set',
    unitSetPlural: 'Collector Sets',
    bagUnitDoor: 'Door',
    bagUnitBag: 'Bag',
    navCalendar: 'Collector Edition',
    navCollectorSet: '18+ Collector Set',
    navKits: 'Add-on Kits',
    navShipping: 'Shipping',
    navGuarantee: 'Guarantee',
    navAccountSignIn: 'Sign In / Account',
    navBag: 'Bag',
    footerAccount: 'Collector Account',
    footerSupport: 'Support',
    footerShipping: 'Shipping ({estimate})',
    footerGuarantee: '30-Day Guarantee',
    footerDefaultNotice: '30-day unopened return & missing-piece replacement guarantee.',
    announcementCalcInBag: 'Insured collector shipping calculated in bag',
    announcementFreeShip: 'WAVE-1 COLLECTOR BATCH CLOSING SOON · FREE INSURED SHIPPING ABOVE {threshold} (ANY 2+ {units})',
    shipUnlocked: '✓ FREE Insured Shipping Unlocked',
    shipUnlockedSub: '(Orders Above {threshold})',
    shipRemaining: 'Only <strong>{remaining}</strong> away from <strong>FREE Insured Shipping</strong> (orders above {threshold} — pick <strong>2 {units}</strong> or add an extra)',
    heroRatingBadge: '4.9/5 Collector Rated',
    heroWaveNote: 'Wave-1 Limited Production Run',
    heroKickerCalendar: '26 cm Outward Display System · Complete Collector Edition',
    heroKickerSet: 'Collector Display Edition · {pieces}g Max Capacity · Complete Kit Included',
    heroClaimCta: 'Claim Wave-1 Box — {price}',
    heroBundleNote: 'Pick 2 Boxes → Save 10% + FREE Shipping (Orders Above {threshold})',
    heroMetricDoorsTitle: '30 Daily Builds + Day 31',
    heroMetricDoorsBody: 'Precision magnetic display system with complete mounting hardware',
    heroMetricSetTitle: '{count} Included Modules + Complete Kit',
    heroMetricSetBody: 'Precision-engineered magnetic display hardware & accessories',
    heroMetricShipTitle: 'Free Shipping >{threshold}',
    heroMetricShipBody: 'Any 2+ {unit} bundle unlocks 10%–20% off + free insured delivery',
    sectionWaveKicker: 'Wave-1 Collector Release',
    sectionSelectCalendar: 'Select your collector display finish',
    sectionSelectSet: 'Select your 18+ collector set',
    showcaseKickerCalendar: 'Inside Every Box + Complete Setup',
    showcaseKickerSet: 'Inside All {count} Numbered Bags + Complete Display',
    showcaseHeading: 'Explore every component included in your box',
    kitsHeading: 'Collector Add-On Kits',
    addKitCta: 'Add kit to bag',
    cardWaveBadge: 'Wave-1 Collector Run',
    cardCalendarKicker: '{count} Core Features + Complete Mounting Kit',
    cardSetKicker: '{count} Core Features + Complete Display Hardware',
    cardPieces: '{pieces} pieces',
    cardCta: 'Claim Wave-1 Box',
    pdpRatingCalendar: 'Verified Collector Design · Complete Display Hardware',
    pdpRatingSet: 'Verified Collector Design · {pieces}g Rated Capacity',
    pdpKickerCalendar: '{count}-Feature Collector Display System · Wave-1 Edition',
    pdpKickerSet: 'Collector Display System · {count} Core Modules + Wall Hardware',
    urgencyTitle: 'Wave-1 Batch Allocation Closing Soon:',
    urgencyBody: 'Limited sealed collector boxes remaining in this production run. Free insured shipping on all orders above {threshold}.',
    perBoxUnit: '{currency} / box',
    pill30Bags: '✓ Complete Sealed Hardware Tray',
    pillDay31: '✓ Complete Multi-Item Display System',
    pillPrintedParts: '✓ Pad-Printed Collector Detail Elements',
    pillHardwareSpec: '✓ Precision Anodized Display Hardware',
    pillSetPieces: '✓ {pieces}g Max Rated Display Capacity',
    pillSetVessel: '✓ Flush Slide-Lock Wall Cleat Included',
    pillSetBags: '✓ {count} Numbered Collector Build Bags',
    pillSetBox: '✓ 18+ Matte-Black Collector Display Box',
    bundleLegend: 'Bundle for Family / Gifting & Unlock Free Shipping (Orders Above {threshold})',
    tierMostPopular: 'MOST POPULAR · FREE SHIPPING',
    tierMaxSavings: 'MAX 20% SAVINGS',
    tierSaveFreeShip: 'Save {discount}% + FREE Shipping (Order >{threshold})',
    tierSaveOnly: 'Save {discount}%',
    tierUnderThreshold: 'Under {threshold} free-ship threshold (+{shipping} shipping)',
    bundleTotalLabel: 'Bundle total',
    addToBagCta: 'Claim Wave-1 Allocation',
    stickyClaimCta: 'Claim Box →',
    stickyFreeShipNote: 'Free Shipping (Orders >{threshold})',
    trustStripe: '🔒 Encrypted Stripe Checkout',
    trustAccount: '👤 Collector Account & Build Tracker',
    trustMissingPiece: '🧩 Missing-Piece Free Replacement',
    day31ShowcaseKickerCalendar: 'Unified Magnetic Carrier System · Zero Outside Clips',
    day31ShowcaseKickerSet: 'Complete Collector Display System · Flush Wall Cleat Included',
    day31SummaryTitleCalendar: 'Complete Collector Display System — Ready Out of the Box',
    day31SummaryBodyCalendar: 'Includes {count} core setup modules with step-by-step guides so your display mounts cleanly in minutes with zero extra tools required.',
    day31SummaryTitleSet: 'Precision Collector Display System ({pieces}g Capacity)',
    day31SummaryBodySet: 'Modules 01–{countPad} cover every included hardware component and step-by-step setup guide.',
    manifestSummaryCalendar: 'Complete {count}-Door Collector Manifest (Doors 01–{countPad})',
    manifestSummarySet: 'Complete {count}-Bag Collector Manifest (Bags 01–{countPad} + Full Arrangement)',
    masterSectionCalendar: 'Complete Display System',
    masterSectionSet: 'Complete 18+ Collector Assembly',
    cadTapToZoom: 'Real ABS CAD · Tap to zoom →',
    modalClose: '✕ Close',
    modalPrev: '← Previous Build',
    modalNext: 'Next Build →',
    faqHeading: 'Frequently Asked Collector Questions',
    faqShipQ: 'How does Free Insured Shipping work?',
    faqShipA: 'Free standard insured shipping unlocks automatically on every order above {threshold}. A single box ({singlePrice}) is below {threshold}, while any 2+ {unit} bundle ({bundlePrice}) saves 10% and ships free.',
    faqAccountQ: 'Can I create an account to track orders and builds?',
    faqAccountA: 'Yes—use Collector Account in the top bar to sign in with a 6-digit Email 2FA code, view order status, and check off every build.',
    faqMissingQ: 'What if a piece is missing?',
    faqMissingA: 'Every order includes our free missing-piece replacement promise plus a 30-day return window on unopened collector boxes.',
    bagHeading: 'Your Collector Bag',
    bagEmpty: 'Your bag is currently empty.',
    bagExploreCta: 'Explore the collector edition',
    quantityLabel: 'Quantity',
    removeOption: 'Remove',
    countryLabel: 'Delivery country',
    orderSummaryHeading: 'Order Summary',
    merchandiseLabel: 'Merchandise',
    bundleSavingsLabel: 'Bundle savings',
    standardShippingLabel: 'Standard shipping (free above {threshold})',
    fasterShippingLabel: 'Faster shipping',
    protectionLabel: 'Shipping protection',
    warrantyLabel: 'Extended warranty',
    freeLabel: 'FREE',
    totalLabel: 'Total',
    proceedCheckoutCta: 'Proceed to Secure Checkout',
    sslFreeShipNote: '256-bit SSL encrypted · Free shipping above {threshold}',
    shippingUnavailable: 'Shipping is unavailable for this selection.',
    limit10Error: 'Limit 10 boxes per collector order.',
    checkoutHeading: 'Secure Collector Checkout',
    contactDeliveryHeading: '1. Collector Contact & Delivery',
    orderSummaryStepHeading: '2. Order Summary',
    fullNameLabel: 'Full Name',
    emailLabel: 'Email Address (for receipt & tracking)',
    streetLabel: 'Street Address',
    cityLabel: 'City',
    postalLabel: 'Postal / ZIP Code',
    countryFieldLabel: 'Country',
    completeOrderCta: 'Complete Secure Order — {total}',
    orderConfirmedHeading: '✓ Order Confirmed',
    openAccountCta: 'Open Collector Account & Order History',
    backToStorefront: 'Back to Storefront',
    accountHeading: 'Collector Account',
    returningKicker: 'Returning Collector · Mandatory Email 2FA',
    signInHeading: 'Sign In',
    signIn2faLead: 'Every sign-in is protected with a one-time 6-digit email verification code.',
    tabEmail2fa: 'Email 2FA Code',
    tabPassword2fa: 'Have a password? Password + Email 2FA',
    passwordLabel: 'Account Password',
    send6DigitCta: 'Send 6-Digit Code',
    verifyPwSend2faCta: 'Verify Password & Send 2FA Code',
    code6DigitLabel: '6-Digit Verification Code',
    verifySignInCta: 'Verify & Sign In',
    resendCodeBtn: 'Resend 6-digit code',
    changeEmailBtn: 'Change email / method',
    newCollectorKicker: 'New Collector · Passwordless Email 2FA',
    createAccountHeading: 'Create Collector Account',
    createAccountLead: 'Save orders automatically, unlock digital build guides, and track every numbered build.',
    sendSignupCodeCta: 'Send 6-Digit Verification Code',
    passwordlessHint: 'Passwordless Email 2FA by default — you can optionally add a password anytime inside your account.',
    verifyCreateAccountCta: 'Verify & Create Account',
    email2faProtectedKicker: '✓ Email 2FA Protected Collector Account',
    welcomeUser: 'Welcome, {name}',
    signOutBtn: 'Sign Out',
    orderHistoryHeading: 'Your Order History ({count})',
    securityHeading: 'Account Security — Optional Password',
    email2faActiveBadge: '✓ 6-Digit Email 2FA Active',
    addOptionalPwCta: 'Add Optional Password',
    updatePwCta: 'Update Password',
    logbookHeading: 'Interactive Build Progress Logbook',
    supportPageHeading: 'Collector Support',
    shippingPageHeading: 'Insured Collector Shipping',
    shippingPageCopy: 'Standard insured shipping is {standard}, and FREE on all orders strictly above {threshold}. Estimated delivery: {estimate}.',
    returnsPageHeading: '30-Day Collector Guarantee',
    viewEditionCta: 'View collector edition',
    goToBagCta: 'Go to bag',
    gfPickBadge: '🏆 #1 Collector Pick',
    gfRatedPill: "Rated 4.9 'Excellent'",
    gfFeatPocket: '30 Pocket-Sized Bags (40–55 Pcs)',
    gfFeatDay31: 'Day-31 Master Build Included',
    gfFeatGuides: 'Step-by-Step Illustrated Guides',
    gfFeatGuarantee: 'Free Missing-Piece Guarantee',
    gfBundleHeading: 'BUNDLE & SAVE MORE',
    gfBestValue: 'BEST VALUE · FREE SHIPPING',
    gfGuaranteeLine: '🛡️ 90-Day Collector Return Guarantee · Free Missing-Piece Replacement',
    gfStepOrdered: 'Ordered',
    gfStepReady: 'Order Ready',
    gfStepDelivered: 'Insured Delivery',
    gfToday: 'Today',
    gfPressLabel: 'Featured across collector communities',
    gfWhyKicker: 'Engineered for Daily Joy',
    gfWhyHeading: '30 Pocket-Sized Builds That Actually Fit Behind Every Door',
    gfStoryKicker: 'Hands-On Daily Ritual',
    gfStoryHeading: 'Turn 10 Minutes of Screen Time Into a 30-Day Collector Tradition',
    gfReviewsHeading: 'Collector Stories & Reviews',
    gfReviewsSub: 'Layout preview includes labeled sample cards prior to public Wave-1 launch, plus live local review submission.',
    gfWriteReviewBtn: 'Write a Review',
    gfSubmitReviewBtn: 'Post Review',
    gfCompareHeading: 'Why Collectors Choose Us Over Generic Stands',
    gfCompareColOther: 'Generic Display Stands',
    gfGuaranteeCardTitle: '90-Day Risk-Free Collector Guarantee',
    gfGuaranteeCardBody: 'Unbox with confidence. Unopened collector boxes are covered for 90 days, and if any accessory is ever missing a component, we ship the exact replacement piece free.'
  }),

  ar: Object.freeze({
    unitCalendarSingular: 'إصدار',
    unitCalendarPlural: 'إصدارات',
    unitSetSingular: 'مجموعة مقتنين',
    unitSetPlural: 'مجموعات مقتنين',
    bagUnitDoor: 'باب',
    bagUnitBag: 'كيس',
    navCalendar: 'إصدار العرض',
    navCollectorSet: 'مجموعة المقتنين +18',
    navKits: 'أطقم إضافية',
    navShipping: 'الشحن',
    navGuarantee: 'الضمان',
    navAccountSignIn: 'تسجيل الدخول / حسابي',
    navBag: 'الحقيبة',
    footerAccount: 'حساب المقتنين',
    footerSupport: 'الدعم',
    footerShipping: 'الشحن ({estimate})',
    footerGuarantee: 'ضمان 30 يومًا',
    footerDefaultNotice: 'استرجاع خلال 30 يومًا للعبوات غير المفتوحة وضمان تعويض القطع الناقصة مجانًا.',
    announcementCalcInBag: 'يُحتسب الشحن المؤمَّن في الحقيبة',
    announcementFreeShip: 'الدفعة الأولى للمقتنين أوشكت على النفاد · شحن مؤمَّن مجاني للطلبات فوق {threshold} (عند اختيار أي 2+ {units})',
    shipUnlocked: '✓ تم تفعيل الشحن المؤمَّن المجاني',
    shipUnlockedSub: '(للطلبات فوق {threshold})',
    shipRemaining: 'يتبقى <strong>{remaining}</strong> فقط للحصول على <strong>شحن مؤمَّن مجاني</strong> (للطلبات فوق {threshold} — اختر <strong>2 {units}</strong> أو أضف ملحقًا)',
    heroRatingBadge: 'تقييم المقتنين 4.9/5',
    heroWaveNote: 'إصدار الدفعة الأولى المحدود',
    heroKickerCalendar: '30 بابًا يوميًا مختومًا + مجسم اليوم 31 الشامل من نفس القطع',
    heroKickerSet: 'مجموعة مقتنين +18 · {pieces} مكونات عرض هندسية · تشمل المزهرية المدمجة للتثبيت',
    heroClaimCta: 'احجز صندوق الدفعة الأولى — {price}',
    heroBundleNote: 'اختر صندوقين → وفّر 10% + شحن مجاني (للطلبات فوق {threshold})',
    heroMetricDoorsTitle: '30 نموذجًا يوميًا + اليوم 31',
    heroMetricDoorsBody: 'إعادة تجميع 90%–100% من مكونات البناء في مجسم رئيسي واحد متكامل',
    heroMetricSetTitle: '{count} أكياس مرقمة + مزهرية مدمجة للتثبيت',
    heroMetricSetBody: 'مكونات عرض هندسية عالية الدقة بالكامل دون حاجة للري',
    heroMetricShipTitle: 'شحن مجاني فوق {threshold}',
    heroMetricShipBody: 'أي باقة من 2+ {unit} تمنحك خصم 10%–20% مع توصيل مؤمَّن مجاني',
    sectionWaveKicker: 'إصدار الدفعة الأولى للمقتنين',
    sectionSelectCalendar: 'اختر إصدار إصدار العرض',
    sectionSelectSet: 'اختر مجموعة المقتنين +18',
    showcaseKickerCalendar: 'محتويات الأبواب الـ30 المرقمة + مجسم اليوم 31 الرئيسي',
    showcaseKickerSet: 'محتويات الأكياس الـ{count} المرقمة + العرض الكامل',
    showcaseHeading: 'استكشف جميع نماذج مكونات العرض الهندسية داخل الصندوق',
    kitsHeading: 'أطقم العرض الإضافية للمقتنين',
    addKitCta: 'أضف الطقم إلى الحقيبة',
    cardWaveBadge: 'إصدار الدفعة الأولى',
    cardCalendarKicker: '{count} نموذجًا يوميًا + مجسم اليوم 31 الشامل',
    cardSetKicker: '{count} أكياس بناء مرقمة + مزهرية مدمجة للتثبيت',
    cardPieces: '{pieces} قطعة',
    cardCta: 'احجز صندوقك الآن',
    pdpRatingCalendar: 'تصميم هندسي معتمد · أكثر من 1,150 من مكونات العرض الهندسية',
    pdpRatingSet: 'تصميم هندسي معتمد · {pieces} من مكونات العرض الهندسية',
    pdpKickerCalendar: 'إصدار مكونات عرض هندسية بـ{count} بابًا · الدفعة الأولى',
    pdpKickerSet: 'مجموعة مقتنين +18 · {count} أكياس مرقمة + مزهرية مدمجة للتثبيت',
    urgencyTitle: 'حصة الدفعة الأولى أوشكت على الإغلاق:',
    urgencyBody: 'كمية محدودة من الصناديق المختومة المتبقية في هذا التشغيل. شحن مؤمَّن مجاني لجميع الطلبات التي تتجاوز {threshold}.',
    perBoxUnit: '{currency} / للصندوق',
    pill30Bags: '✓ 30 كيس مكونات يومي محكم الإغلاق',
    pillDay31: '✓ مجسم اليوم 31 الشامل (دون أكياس إضافية)',
    pillPrintedParts: '✓ قطع مطبوعة بدقة عالية للتفاصيل المعمارية',
    pillHardwareSpec: '✓ مكونات عرض هندسية عالية الجودة من ABS',
    pillSetPieces: '✓ {pieces} من مكونات العرض الهندسية ABS',
    pillSetVessel: '✓ يشمل الوعاء المبني بالكامل من المعدن المؤكسد',
    pillSetBags: '✓ {count} أكياس بناء مرقمة للمقتنين',
    pillSetBox: '✓ صندوق عرض فاخر لفئة +18',
    bundleLegend: 'باقات العائلة والإهداء — فعّل الشحن المجاني (للطلبات فوق {threshold})',
    tierMostPopular: 'الأكثر طلبًا · شحن مجاني',
    tierMaxSavings: 'أعلى توفير 20%',
    tierSaveFreeShip: 'وفّر {discount}% + شحن مجاني (للطلبات فوق {threshold})',
    tierSaveOnly: 'وفّر {discount}%',
    tierUnderThreshold: 'أقل من حد الشحن المجاني {threshold} (+{shipping} شحن)',
    bundleTotalLabel: 'إجمالي الباقة',
    addToBagCta: 'أضف إلى الحقيبة واحجز حصتك',
    stickyClaimCta: 'أضف إلى الحقيبة ←',
    stickyFreeShipNote: 'شحن مجاني (للطلبات فوق {threshold})',
    trustStripe: '🔒 دفع مشفّر وآمن عبر Stripe',
    trustAccount: '👤 حساب مقتنين وتتبع يومي للبناء',
    trustMissingPiece: '🧩 تعويض مجاني لأي قطعة ناقصة',
    day31ShowcaseKickerCalendar: 'مجسم اليوم 31 الشامل · دون الحاجة لأي أكياس إضافية',
    day31ShowcaseKickerSet: 'مجسم العرض المتكامل +18 · يشمل الوعاء المبني بالكامل',
    day31SummaryTitleCalendar: 'مجسم اليوم 31 الشامل — ابنِ 30 نموذجًا يوميًا ثم اجمعها في تحفة كبرى واحدة',
    day31SummaryBodyCalendar: 'من اليوم 1 إلى 30 تفتح {count} أكياس مرقمة مع كتيب خطوات مطبوع لكل نموذج. وفي اليوم 31 يوجّهك الدليل الشامل لدمج 90%–100% من مكونات الأبواب في بانوراما عرض كبرى دون أي أكياس إضافية.',
    day31SummaryTitleSet: 'عرض متكامل مبني 100% من مكونات العرض الهندسية ({pieces} قطعة)',
    day31SummaryBodySet: 'تضم الأكياس من 01 إلى {countPad} جميع العناصر والتفاصيل والوعاء من مكونات عرض هندسية ABS حقيقية مع دليل خطوات مصوّر.',
    manifestSummaryCalendar: 'القائمة الكاملة للأبواب الـ{count} (الأبواب 01–{countPad})',
    manifestSummarySet: 'القائمة الكاملة للأكياس الـ{count} (الأكياس 01–{countPad} + التجميع الكامل)',
    masterSectionCalendar: 'مجسم اليوم 31 الشامل',
    masterSectionSet: 'التجميع الكامل لمجموعة +18',
    cadTapToZoom: 'تصميم CAD حقيقي · اضغط للتكبير',
    modalClose: '✕ إغلاق',
    modalPrev: 'النموذج السابق',
    modalNext: 'النموذج التالي',
    faqHeading: 'الأسئلة الشائعة للمقتنين',
    faqShipQ: 'كيف يعمل الشحن المؤمَّن المجاني؟',
    faqShipA: 'يُفعَّل الشحن القياسي المؤمَّن مجانًا تلقائيًا لكل طلب يتجاوز {threshold}. الصندوق الواحد ({singlePrice}) أقل من الحد، بينما أي باقة من 2+ ({bundlePrice}) توفّر 10% وتشحن مجانًا.',
    faqAccountQ: 'هل يمكنني إنشاء حساب لتتبع طلباتي ومراحل البناء؟',
    faqAccountA: 'نعم — عبر حساب المقتنين في الأعلى يمكنك الدخول بتحقق البريد الإلكتروني المكون من 6 أرقام ومتابعة الطلبات وتوثيق كل نموذج.',
    faqMissingQ: 'ماذا لو كانت هناك قطعة ناقصة؟',
    faqMissingA: 'يشمل كل طلب ضمان إرسال القطع الناقصة مجانًا بالإضافة إلى نافذة إرجاع لمدة 30 يومًا للصناديق غير المفتوحة.',
    bagHeading: 'حقيبة المقتنيات',
    bagEmpty: 'حقيبتك فارغة حاليًا.',
    bagExploreCta: 'استكشف الإصدار',
    quantityLabel: 'الكمية',
    removeOption: 'إزالة',
    countryLabel: 'دولة التوصيل',
    orderSummaryHeading: 'ملخص الطلب',
    merchandiseLabel: 'المنتجات',
    bundleSavingsLabel: 'خصم الباقة',
    standardShippingLabel: 'شحن قياسي (مجاني فوق {threshold})',
    fasterShippingLabel: 'شحن سريع',
    protectionLabel: 'حماية الشحنة',
    warrantyLabel: 'ضمان ممتد',
    freeLabel: 'مجاني',
    totalLabel: 'الإجمالي',
    proceedCheckoutCta: 'المتابعة لإتمام الطلب بأمان',
    sslFreeShipNote: 'تشفير SSL بعمق 256-بت · شحن مجاني للطلبات فوق {threshold}',
    shippingUnavailable: 'الشحن غير متاح لهذا الاختيار.',
    limit10Error: 'الحد الأقصى 10 صناديق لكل طلب.',
    checkoutHeading: 'إتمام الطلب الآمن',
    contactDeliveryHeading: '1. بيانات التواصل وعنوان التوصيل',
    orderSummaryStepHeading: '2. ملخص الطلب',
    fullNameLabel: 'الاسم الكامل',
    emailLabel: 'البريد الإلكتروني (للإيصال وتتبع الشحنة)',
    streetLabel: 'عنوان الشارع',
    cityLabel: 'المدينة',
    postalLabel: 'الرمز البريدي',
    countryFieldLabel: 'الدولة',
    completeOrderCta: 'تأكيد وإتمام الطلب الآمن — {total}',
    orderConfirmedHeading: '✓ تم تأكيد طلبك بنجاح',
    openAccountCta: 'افتح حساب المقتنين وسجل الطلبات',
    backToStorefront: 'العودة إلى المتجر',
    accountHeading: 'حساب المقتنين',
    returningKicker: 'مقتنٍ مسجّل · تحقق إلزامي عبر البريد (2FA)',
    signInHeading: 'تسجيل الدخول',
    signIn2faLead: 'كل عملية دخول محمية برمز تحقق لمرة واحدة مكون من 6 أرقام يُرسل إلى بريدك الإلكتروني.',
    tabEmail2fa: 'رمز تحقق البريد (6 أرقام)',
    tabPassword2fa: 'لديك كلمة مرور؟ كلمة المرور + رمز البريد',
    passwordLabel: 'كلمة مرور الحساب',
    send6DigitCta: 'إرسال رمز الـ6 أرقام',
    verifyPwSend2faCta: 'تحقق من كلمة المرور وأرسل الرمز',
    code6DigitLabel: 'رمز التحقق المكون من 6 أرقام',
    verifySignInCta: 'تحقق وسجّل الدخول',
    resendCodeBtn: 'إعادة إرسال الرمز',
    changeEmailBtn: 'تغيير البريد أو الطريقة',
    newCollectorKicker: 'مقتنٍ جديد · تحقق بريدي دون كلمة مرور',
    createAccountHeading: 'إنشاء حساب مقتنين',
    createAccountLead: 'احفظ طلباتك تلقائيًا وتابع جميع مراحل البناء اليومية خطوة بخطوة.',
    sendSignupCodeCta: 'إرسال رمز التحقق (6 أرقام)',
    passwordlessHint: 'حماية افتراضية برمز البريد الإلكتروني — ويمكنك إضافة كلمة مرور اختيارية لاحقًا من داخل حسابك.',
    verifyCreateAccountCta: 'تحقق وأنشئ الحساب',
    email2faProtectedKicker: '✓ حساب محمي بالتحقق الثنائي عبر البريد (2FA)',
    welcomeUser: 'مرحبًا، {name}',
    signOutBtn: 'تسجيل الخروج',
    orderHistoryHeading: 'سجل طلباتك ({count})',
    securityHeading: 'أمان الحساب — كلمة مرور اختيارية',
    email2faActiveBadge: '✓ رمز التحقق البريدي من 6 أرقام مفعّل',
    addOptionalPwCta: 'إضافة كلمة مرور اختيارية',
    updatePwCta: 'تحديث كلمة المرور',
    logbookHeading: 'سجل تتبع التقدم في البناء',
    supportPageHeading: 'دعم المقتنين',
    shippingPageHeading: 'الشحن المؤمَّن للمقتنين',
    shippingPageCopy: 'قيمة الشحن القياسي المؤمَّن {standard}، ومجاني تلقائيًا لجميع الطلبات التي تتجاوز {threshold}. مدة التوصيل المتوقعة: {estimate}.',
    returnsPageHeading: 'ضمان الاسترجاع لمدة 30 يومًا',
    viewEditionCta: 'عرض الإصدار',
    goToBagCta: 'الانتقال إلى الحقيبة'
  }),

  fr: Object.freeze({
    unitCalendarSingular: 'Édition',
    unitCalendarPlural: 'Éditions',
    unitSetSingular: 'Coffret Collector',
    unitSetPlural: 'Coffrets Collector',
    bagUnitDoor: 'Case',
    bagUnitBag: 'Sachet',
    navCalendar: 'Édition Collector',
    navCollectorSet: 'Coffret Collector 18+',
    navKits: 'Kits Complémentaires',
    navShipping: 'Livraison',
    navGuarantee: 'Garantie',
    navAccountSignIn: 'Connexion / Compte',
    navBag: 'Panier',
    footerAccount: 'Compte Collector',
    footerSupport: 'Assistance',
    footerShipping: 'Livraison ({estimate})',
    footerGuarantee: 'Garantie 30 Jours',
    footerDefaultNotice: 'Retour sous 30 jours (boîte non ouverte) et remplacement gratuit des pièces manquantes.',
    announcementCalcInBag: 'Livraison assurée calculée dans le panier',
    announcementFreeShip: 'LOT COLLECTOR VAGUE 1 BIENTÔT ÉPUISÉ · LIVRAISON ASSURÉE OFFERTE AU-DESSUS DE {threshold} (DÈS 2 {units})',
    shipUnlocked: '✓ Livraison assurée OFFERTE débloquée',
    shipUnlockedSub: '(Commandes supérieures à {threshold})',
    shipRemaining: 'Plus que <strong>{remaining}</strong> pour débloquer la <strong>Livraison Assurée OFFERTE</strong> (au-dessus de {threshold} — choisissez <strong>2 {units}</strong> ou ajoutez une option)',
    heroRatingBadge: 'Note Collector 4,9/5',
    heroWaveNote: 'Tirage Limité Vague 1',
    heroKickerCalendar: '30 Cases Quotidiennes Scellées + Grande Fresque Jour 31',
    heroKickerSet: 'Coffret Collector 18+ · {pieces} Composants de Précision · Support Mural Inclus',
    heroClaimCta: 'Commander le Coffret — {price}',
    heroBundleNote: 'Prenez 2 Coffrets → -10% + Livraison OFFERTE (au-dessus de {threshold})',
    heroMetricDoorsTitle: '30 Modèles + Jour 31',
    heroMetricDoorsBody: 'Réassemble 90% à 100% des composants de précision en une pièce maîtresse',
    heroMetricSetTitle: '{count} Sachets Numérotés + Support Mural',
    heroMetricSetBody: 'Création 100% de présentation collector emboîtables ABS',
    heroMetricShipTitle: 'Livraison Offerte >{threshold}',
    heroMetricShipBody: 'Tout lot de 2+ {unit} offre 10% à 20% de remise + livraison assurée gratuite',
    sectionWaveKicker: 'Édition Collector Vague 1',
    sectionSelectCalendar: 'Choisissez votre système d’exposition de présentation collector',
    sectionSelectSet: 'Choisissez votre coffret collector 18+',
    showcaseKickerCalendar: 'À l’intérieur des 30 Cases Numérotées + Pièce Maîtresse Jour 31',
    showcaseKickerSet: 'À l’intérieur des {count} Sachets Numérotés + Assemblage Complet',
    showcaseHeading: 'Explorez chaque modèle 3D de présentation collector inclus',
    kitsHeading: 'Kits d’Exposition Complémentaires',
    addKitCta: 'Ajouter le kit au panier',
    cardWaveBadge: 'Série Collector Vague 1',
    cardCalendarKicker: '{count} Modèles Quotidiens + Grande Construction Jour 31',
    cardSetKicker: '{count} Sachets Numérotés + Support Mural Inclus',
    cardPieces: '{pieces} pièces',
    cardCta: 'Ajouter au Panier',
    pdpRatingCalendar: 'Conception Collector Vérifiée · 1 150+ Composants de Précision ABS',
    pdpRatingSet: 'Conception Collector Vérifiée · {pieces} Composants de Précision ABS',
    pdpKickerCalendar: 'Système {count} Modules de Présentation Collector · Vague 1',
    pdpKickerSet: 'Coffret Collector 18+ · {count} Sachets Numérotés + Support Mural',
    urgencyTitle: 'Allocation Vague 1 Bientôt Clôturée :',
    urgencyBody: 'Quantité limitée de coffrets scellés sur cette série. Livraison assurée offerte dès {threshold} d’achat.',
    perBoxUnit: '{currency} / coffret',
    pill30Bags: '✓ 30 Sachets Quotidiens Scellés',
    pillDay31: '✓ Grande Fresque Jour 31 (0 Sachet Supplémentaire)',
    pillPrintedParts: '✓ Pièces Tampographiées de Précision',
    pillHardwareSpec: '✓ Composants de Précision ABS de Précision',
    pillSetPieces: '✓ {pieces} Composants de Précision ABS',
    pillSetVessel: '✓ Vase Mural Encastré Inclus',
    pillSetBags: '✓ {count} Sachets Collector Numérotés',
    pillSetBox: '✓ Coffret d’Exposition Collector 18+',
    bundleLegend: 'Offre Duo / Famille & Livraison Offerte (Commandes Supérieures à {threshold})',
    tierMostPopular: 'LE PLUS POPULAIRE · LIVRAISON OFFERTE',
    tierMaxSavings: 'ÉCONOMIE MAX 20%',
    tierSaveFreeShip: 'Économisez {discount}% + Livraison OFFERTE (>{threshold})',
    tierSaveOnly: 'Économisez {discount}%',
    tierUnderThreshold: 'Sous le seuil de {threshold} (+{shipping} de port)',
    bundleTotalLabel: 'Total du lot',
    addToBagCta: 'Ajouter au Panier',
    stickyClaimCta: 'Ajouter →',
    stickyFreeShipNote: 'Livraison Offerte (>{threshold})',
    trustStripe: '🔒 Paiement Chiffré Stripe',
    trustAccount: '👤 Compte Collector & Suivi des Modèles',
    trustMissingPiece: '🧩 Remplacement Gratuit des Pièces Manquantes',
    day31ShowcaseKickerCalendar: 'Grande Fresque Jour 31 · 0 Sachet Supplémentaire Requis',
    day31ShowcaseKickerSet: 'Pièce Maîtresse Collector 18+ · Support Mural Inclus',
    day31SummaryTitleCalendar: 'Grande Fresque Jour 31 — 30 Modèles Quotidiens puis 1 Chef-d’Œuvre Géant',
    day31SummaryBodyCalendar: 'Des jours 1 à 30, ouvrez {count} sachets individuels avec notices illustrées. Le Jour 31, suivez le guide maître pour combiner 90% à 100% des composants en un grand diorama sans aucun sachet supplémentaire.',
    day31SummaryTitleSet: 'Exposition 100% de Présentation Collector ({pieces} Pièces)',
    day31SummaryBodySet: 'Les sachets 01 à {countPad} assemblent chaque élément et son vase en véritables composants de précision ABS avec livret pas-à-pas.',
    manifestSummaryCalendar: 'Inventaire Complet des {count} Cases (Cases 01–{countPad})',
    manifestSummarySet: 'Inventaire Complet des {count} Sachets (Sachets 01–{countPad} + Ensemble)',
    masterSectionCalendar: 'Grande Fresque Jour 31',
    masterSectionSet: 'Assemblage Collector 18+ Complet',
    cadTapToZoom: 'CAO ABS Réelle · Cliquer pour zoomer →',
    modalClose: '✕ Fermer',
    modalPrev: '← Modèle Précédent',
    modalNext: 'Modèle Suivant →',
    faqHeading: 'Questions Fréquentes',
    faqShipQ: 'Comment fonctionne la Livraison Assurée Offerte ?',
    faqShipA: 'La livraison standard assurée est offerte automatiquement sur toute commande supérieure à {threshold}. Un coffret seul ({singlePrice}) est sous {threshold}, tandis qu’un lot de 2+ ({bundlePrice}) économise 10% et est livré gratuitement.',
    faqAccountQ: 'Puis-je créer un compte pour suivre mes commandes et mes constructions ?',
    faqAccountA: 'Oui — cliquez sur Compte Collector pour vous connecter via un code e-mail 2FA à 6 chiffres, suivre vos colis et cocher chaque étape.',
    faqMissingQ: 'Que faire s’il manque une pièce ?',
    faqMissingA: 'Chaque commande bénéficie de notre garantie d’envoi gratuit de pièces manquantes ainsi que d’un retour sous 30 jours sur boîte non ouverte.',
    bagHeading: 'Votre Panier Collector',
    bagEmpty: 'Votre panier est actuellement vide.',
    bagExploreCta: 'Découvrir l’édition collector',
    quantityLabel: 'Quantité',
    removeOption: 'Retirer',
    countryLabel: 'Pays de livraison',
    orderSummaryHeading: 'Récapitulatif de Commande',
    merchandiseLabel: 'Articles',
    bundleSavingsLabel: 'Remise lot',
    standardShippingLabel: 'Livraison standard (offerte au-dessus de {threshold})',
    fasterShippingLabel: 'Livraison express',
    protectionLabel: 'Protection colis',
    warrantyLabel: 'Garantie prolongée',
    freeLabel: 'OFFERTE',
    totalLabel: 'Total',
    proceedCheckoutCta: 'Passer au Paiement Sécurisé',
    sslFreeShipNote: 'Chiffrement SSL 256 bits · Livraison offerte au-dessus de {threshold}',
    shippingUnavailable: 'Livraison indisponible pour cette sélection.',
    limit10Error: 'Limite de 10 coffrets par commande.',
    checkoutHeading: 'Paiement Collector Sécurisé',
    contactDeliveryHeading: '1. Coordonnées & Adresse de Livraison',
    orderSummaryStepHeading: '2. Récapitulatif',
    fullNameLabel: 'Nom complet',
    emailLabel: 'Adresse e-mail (reçu et suivi)',
    streetLabel: 'Adresse postale',
    cityLabel: 'Ville',
    postalLabel: 'Code postal',
    countryFieldLabel: 'Pays',
    completeOrderCta: 'Valider la Commande Sécurisée — {total}',
    orderConfirmedHeading: '✓ Commande Confirmée',
    openAccountCta: 'Ouvrir mon Compte Collector',
    backToStorefront: 'Retour à la boutique',
    accountHeading: 'Compte Collector',
    returningKicker: 'Espace Membre · Code E-mail 2FA Obligatoire',
    signInHeading: 'Connexion',
    signIn2faLead: 'Chaque connexion est protégée par un code de vérification unique à 6 chiffres envoyé par e-mail.',
    tabEmail2fa: 'Code E-mail 2FA',
    tabPassword2fa: 'Mot de passe + Code E-mail 2FA',
    passwordLabel: 'Mot de passe du compte',
    send6DigitCta: 'Envoyer le Code à 6 Chiffres',
    verifyPwSend2faCta: 'Vérifier le Mot de Passe & Envoyer le Code',
    code6DigitLabel: 'Code de Vérification à 6 Chiffres',
    verifySignInCta: 'Vérifier et Se Connecter',
    resendCodeBtn: 'Renvoyer le code à 6 chiffres',
    changeEmailBtn: 'Modifier l’e-mail / la méthode',
    newCollectorKicker: 'Nouveau Membre · Inscription 2FA Sans Mot de Passe',
    createAccountHeading: 'Créer un Compte Collector',
    createAccountLead: 'Retrouvez vos commandes automatiquement et suivez vos constructions étape par étape.',
    sendSignupCodeCta: 'Envoyer le Code de Vérification à 6 Chiffres',
    passwordlessHint: 'Authentification 2FA par e-mail par défaut — ajoutez un mot de passe facultatif à tout moment.',
    verifyCreateAccountCta: 'Vérifier et Créer le Compte',
    email2faProtectedKicker: '✓ Compte Protégé par Double Authentification E-mail (2FA)',
    welcomeUser: 'Bienvenue, {name}',
    signOutBtn: 'Déconnexion',
    orderHistoryHeading: 'Historique de Commandes ({count})',
    securityHeading: 'Sécurité du Compte — Mot de Passe Facultatif',
    email2faActiveBadge: '✓ Code E-mail 2FA à 6 Chiffres Actif',
    addOptionalPwCta: 'Ajouter un Mot de Passe Facultatif',
    updatePwCta: 'Mettre à Jour le Mot de Passe',
    logbookHeading: 'Carnet de Progression des Constructions',
    supportPageHeading: 'Assistance Collector',
    shippingPageHeading: 'Livraison Collector Assurée',
    shippingPageCopy: 'La livraison standard assurée est à {standard}, et OFFERTE sur toute commande strictement supérieure à {threshold}. Délai estimé : {estimate}.',
    returnsPageHeading: 'Garantie Collector 30 Jours',
    viewEditionCta: 'Voir l’édition collector',
    goToBagCta: 'Voir le panier'
  }),

  de: Object.freeze({
    unitCalendarSingular: 'Edition',
    unitCalendarPlural: 'Edition',
    unitSetSingular: 'Sammler-Edition',
    unitSetPlural: 'Sammler-Editionen',
    bagUnitDoor: 'Türchen',
    bagUnitBag: 'Bauabschnitt',
    navCalendar: 'Sammler-Edition',
    navCollectorSet: 'Sammler-Display-Set',
    navKits: 'Erweiterungssets',
    navShipping: 'Versand',
    navGuarantee: 'Garantie',
    navAccountSignIn: 'Anmelden / Konto',
    navBag: 'Warenkorb',
    footerAccount: 'Sammlerkonto',
    footerSupport: 'Kundenservice',
    footerShipping: 'Versand ({estimate})',
    footerGuarantee: '30-Tage-Garantie',
    footerDefaultNotice: '30 Tage Rückgaberecht auf ungeöffnete Sets & kostenloser Ersatzteil-Service für Zubehörteile.',
    announcementCalcInBag: 'Versicherter Sammlerversand wird im Warenkorb berechnet',
    announcementFreeShip: 'AUFLAGE 1 FAST VERGRIFFEN · KOSTENLOSER VERSICHERTER VERSAND ÜBER {threshold} (AB 2 {units})',
    shipUnlocked: '✓ KOSTENLOSER versicherter Versand aktiviert',
    shipUnlockedSub: '(Bestellungen über {threshold})',
    shipRemaining: 'Nur noch <strong>{remaining}</strong> bis zum <strong>KOSTENLOSEN versicherten Versand</strong> (über {threshold} — wählen Sie <strong>2 {units}</strong> oder ein Extra)',
    heroRatingBadge: '4,9/5 Sammlerbewertung',
    heroWaveNote: 'Limitierte Erstauflage',
    heroKickerCalendar: '30 Versiegelte Türchen + Tag-31-Großmodell für Sammlerstücke',
    heroKickerSet: '18+ Sammlerset · {pieces} Komponenten · Inklusive Gebauter Vase',
    heroClaimCta: 'Jetzt Sichern — {price}',
    heroBundleNote: '2 Boxen wählen → 10% sparen + KOSTENLOSER Versand (über {threshold})',
    heroMetricDoorsTitle: '30 Tagesmodelle + Tag 31',
    heroMetricDoorsBody: 'Kombiniert 90%–100% aller Komponenten zu einem großen Sammler-Diorama',
    heroMetricSetTitle: '{count} Bauabschnitte + Wandhalterung',
    heroMetricSetBody: '100% passgenaue Display-Komponenten mit gedruckter Bauanleitung',
    heroMetricShipTitle: 'Gratis Versand >{threshold}',
    heroMetricShipBody: 'Jedes Paket ab 2 {unit} spart 10%–20% inkl. kostenlosem versichertem Versand',
    sectionWaveKicker: 'Limitierte Sammler-Erstauflage',
    sectionSelectCalendar: 'Wählen Sie Ihren 30-Türchen Sammler-Display-System',
    sectionSelectSet: 'Wählen Sie Ihr 18+ Sammler-Display-Set',
    showcaseKickerCalendar: 'Alle 30 Nummerierten Türchen + Tag-31-Zentralmodell',
    showcaseKickerSet: 'Alle {count} Nummerierten Bauabschnitte + Gesamtmodell',
    showcaseHeading: 'Entdecken Sie jedes enthaltene 3D-Modell für Sammlerstücke',
    kitsHeading: 'Passende Display-Erweiterungssets',
    addKitCta: 'Erweiterungsset in den Warenkorb',
    cardWaveBadge: 'Erstauflage Sammlerserie',
    cardCalendarKicker: '{count} Tagesmodelle + Tag-31-Kombinationsmodell',
    cardSetKicker: '{count} Nummerierte Bauabschnitte + Gebaute Vase',
    cardPieces: '{pieces} Komponenten',
    cardCta: 'In den Warenkorb',
    pdpRatingCalendar: 'Geprüftes Sammlerdesign · Über 1.150 Display-Komponenten',
    pdpRatingSet: 'Geprüftes Sammlerdesign · {pieces} Display-Komponenten',
    pdpKickerCalendar: '{count}-Türchen Sammler-Display-System · Erstauflage',
    pdpKickerSet: '18+ Sammler-Display-Set · {count} Bauabschnitte + Vase',
    urgencyTitle: 'Kontingent der Erstauflage endet bald:',
    urgencyBody: 'Nur noch wenige versiegelte Sammlerboxen verfügbar. Kostenloser versicherter Versand für alle Bestellungen über {threshold}.',
    perBoxUnit: '{currency} / Box',
    pill30Bags: '✓ 30 Versiegelte Tagesbeutel',
    pillDay31: '✓ Tag-31-Großmodell (0 Zusatzbeutel nötig)',
    pillPrintedParts: '✓ Bedruckte Detail-Elemente (Keine Aufkleber)',
    pillHardwareSpec: '✓ Hochpräzise Display-Komponenten',
    pillSetPieces: '✓ {pieces} Hochpräzise Display-Komponenten',
    pillSetVessel: '✓ Gebaute Sammlervase für Sammlerstücke inklusive',
    pillSetBags: '✓ {count} Nummerierte Sammler-Bauabschnitte',
    pillSetBox: '✓ Edle 18+ Sammler-Präsentationsbox',
    bundleLegend: 'Vorteilspaket wählen & Kostenlosen Versand sichern (Bestellungen über {threshold})',
    tierMostPopular: 'BELIEBTESTE WAHL · GRATIS VERSAND',
    tierMaxSavings: 'MAXIMAL 20% SPAREN',
    tierSaveFreeShip: '{discount}% sparen + GRATIS Versand (über {threshold})',
    tierSaveOnly: '{discount}% sparen',
    tierUnderThreshold: 'Unter {threshold} Frei-Haus-Grenze (+{shipping} Versand)',
    bundleTotalLabel: 'Paketpreis',
    addToBagCta: 'In den Warenkorb legen',
    stickyClaimCta: 'In den Warenkorb →',
    stickyFreeShipNote: 'Gratis Versand (über {threshold})',
    trustStripe: '🔒 Verschlüsselte Stripe-Zahlung',
    trustAccount: '👤 Sammlerkonto & Baufortschritt',
    trustMissingPiece: '🧩 Kostenloser Fehlteile-Ersatzservice',
    day31ShowcaseKickerCalendar: 'Tag-31-Großmodell · 0 Zusätzliche Beutel Erforderlich',
    day31ShowcaseKickerSet: 'Komplettes 18+ Sammler-Hauptmodell · Inklusive Wandhalterung',
    day31SummaryTitleCalendar: 'Tag-31-Großmodell — 30 Tagesmodelle bauen, danach 1 großes Sammler-Diorama',
    day31SummaryBodyCalendar: 'An den Tagen 1–30 bauen Sie {count} einzeln verpackte Modelle mit gedruckter Schritt-für-Schritt-Anleitung. Am 31. Tag vereinen Sie 90%–100% der Komponenten aus den Türchen 1–30 zu einem großen Schaustück — ganz ohne Zusatzbeutel.',
    day31SummaryTitleSet: '100% Gebautes Sammlermodell für Sammlerstücke ({pieces} Teile)',
    day31SummaryBodySet: 'Die Bauabschnitte 01–{countPad} formen jedes Detail und das Gefäß vollständig aus hochwertigen Display-Komponentenn inklusive gebundener Anleitung.',
    manifestSummaryCalendar: 'Vollständige {count}-Türchen-Übersicht (Türchen 01–{countPad})',
    manifestSummarySet: 'Vollständige {count}-Beutel-Übersicht (Bauabschnitte 01–{countPad} + Gesamtmodell)',
    masterSectionCalendar: 'Tag-31-Kombinationsmodell',
    masterSectionSet: 'Komplettes 18+ Sammler-Arrangement',
    cadTapToZoom: 'Echtes ABS-CAD · Zum Vergrößern tippen →',
    modalClose: '✕ Schließen',
    modalPrev: '← Vorheriges Modell',
    modalNext: 'Nächstes Modell →',
    faqHeading: 'Häufig gestellte Fragen',
    faqShipQ: 'Wie funktioniert der kostenlose versicherte Versand?',
    faqShipA: 'Ab einem Bestellwert über {threshold} ist der versicherte Standardversand automatisch kostenlos. Eine einzelne Box ({singlePrice}) liegt unter {threshold}, während jedes 2+-Paket ({bundlePrice}) 10% spart und versandkostenfrei geliefert wird.',
    faqAccountQ: 'Kann ich ein Konto erstellen, um Bestellungen und Baufortschritt zu verfolgen?',
    faqAccountA: 'Ja — über „Sammlerkonto“ melden Sie sich sicher per 6-stelligem E-Mail-2FA-Code an, prüfen Ihren Bestellstatus und haken gebaute Modelle ab.',
    faqMissingQ: 'Was passiert, wenn ein Bauteil fehlt?',
    faqMissingA: 'Jede Bestellung umfasst unseren kostenlosen Ersatzteil-Service für fehlende Komponenten sowie ein 30-tägiges Rückgaberecht auf ungeöffnete Boxen.',
    bagHeading: 'Ihr Warenkorb',
    bagEmpty: 'Ihr Warenkorb ist derzeit leer.',
    bagExploreCta: 'Zur Edition',
    quantityLabel: 'Anzahl',
    removeOption: 'Entfernen',
    countryLabel: 'Lieferland',
    orderSummaryHeading: 'Bestellübersicht',
    merchandiseLabel: 'Warenwert',
    bundleSavingsLabel: 'Paketvorteil',
    standardShippingLabel: 'Standardversand (kostenlos über {threshold})',
    fasterShippingLabel: 'Expressversand',
    protectionLabel: 'Versandschutz',
    warrantyLabel: 'Garantieverlängerung',
    freeLabel: 'KOSTENLOS',
    totalLabel: 'Gesamtsumme',
    proceedCheckoutCta: 'Weiter zur sicheren Kasse',
    sslFreeShipNote: '256-Bit-SSL-verschlüsselt · Gratis Versand über {threshold}',
    shippingUnavailable: 'Für diese Auswahl ist kein Versand verfügbar.',
    limit10Error: 'Maximal 10 Boxen pro Bestellung.',
    checkoutHeading: 'Sichere Kasse',
    contactDeliveryHeading: '1. Kontaktdaten & Lieferadresse',
    orderSummaryStepHeading: '2. Bestellübersicht',
    fullNameLabel: 'Vollständiger Name',
    emailLabel: 'E-Mail-Adresse (für Beleg & Sendungsverfolgung)',
    streetLabel: 'Straße und Hausnummer',
    cityLabel: 'Stadt',
    postalLabel: 'Postleitzahl',
    countryFieldLabel: 'Land',
    completeOrderCta: 'Jetzt sicher bestellen — {total}',
    orderConfirmedHeading: '✓ Bestellung bestätigt',
    openAccountCta: 'Sammlerkonto & Bestellübersicht öffnen',
    backToStorefront: 'Zurück zum Shop',
    accountHeading: 'Sammlerkonto',
    returningKicker: 'Bestehendes Konto · E-Mail-2FA erforderlich',
    signInHeading: 'Anmelden',
    signIn2faLead: 'Jede Anmeldung ist durch einen einmaligen 6-stelligen E-Mail-Sicherheitscode geschützt.',
    tabEmail2fa: '6-stelliger E-Mail-2FA-Code',
    tabPassword2fa: 'Passwort vorhanden? Passwort + E-Mail-2FA',
    passwordLabel: 'Kontopasswort',
    send6DigitCta: '6-stelligen Code senden',
    verifyPwSend2faCta: 'Passwort prüfen & 2FA-Code senden',
    code6DigitLabel: '6-stelliger Sicherheitscode',
    verifySignInCta: 'Bestätigen & Anmelden',
    resendCodeBtn: '6-stelligen Code erneut senden',
    changeEmailBtn: 'E-Mail / Methode ändern',
    newCollectorKicker: 'Neues Konto · Passwortlose E-Mail-2FA',
    createAccountHeading: 'Sammlerkonto erstellen',
    createAccountLead: 'Bestellungen automatisch speichern, digitale Bauanleitungen freischalten und alle Bauabschnitte dokumentieren.',
    sendSignupCodeCta: '6-stelligen Bestätigungscode senden',
    passwordlessHint: 'Standardmäßig passwortlose E-Mail-2FA — Sie können jederzeit im Konto optional ein Passwort hinterlegen.',
    verifyCreateAccountCta: 'Code bestätigen & Konto erstellen',
    email2faProtectedKicker: '✓ Durch E-Mail-2FA geschütztes Sammlerkonto',
    welcomeUser: 'Willkommen, {name}',
    signOutBtn: 'Abmelden',
    orderHistoryHeading: 'Ihre Bestellhistorie ({count})',
    securityHeading: 'Kontosicherheit — Optionales Passwort',
    email2faActiveBadge: '✓ 6-stellige E-Mail-2FA aktiv',
    addOptionalPwCta: 'Optionales Passwort hinzufügen',
    updatePwCta: 'Passwort aktualisieren',
    logbookHeading: 'Interaktives Baufortschritts-Logbuch',
    supportPageHeading: 'Kundenservice',
    shippingPageHeading: 'Versicherter Sammlerversand',
    shippingPageCopy: 'Der versicherte Standardversand beträgt {standard} und ist für alle Bestellungen über {threshold} KOSTENLOS. Geschätzte Lieferzeit: {estimate}.',
    returnsPageHeading: '30-Tage-Sammlergarantie',
    viewEditionCta: 'Edition ansehen',
    goToBagCta: 'Zum Warenkorb'
  })
});

function requireValue(condition, message) {
  if (!condition) throw new TypeError(message);
}

function text(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function cents(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 10_000_000;
}

function photo(value) {
  if (!text(value)) return false;
  if (/^\/media\/[a-z0-9/_-]+\.(?:png|jpe?g|webp|avif|svg)$/i.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function resolveStoreLocale(store = {}) {
  const rawLang = String(store?.brand?.language || store?.language || store?.lang || 'en').trim();
  const lang = rawLang || 'en';
  const baseLang = lang.toLowerCase().split(/[-_]/)[0] || 'en';
  const rawDir = String(store?.brand?.dir || store?.brand?.direction || store?.dir || store?.direction || '').trim().toLowerCase();
  const dir = rawDir === 'rtl' || rawDir === 'ltr'
    ? rawDir
    : (rtlLangs.has(baseLang) ? 'rtl' : 'ltr');
  return { lang, baseLang, dir };
}

export function resolveUiStrings(store = {}) {
  const { baseLang } = resolveStoreLocale(store);
  const baseDict = DEFAULT_UI_STRINGS[baseLang] ?? DEFAULT_UI_STRINGS.en;
  const legacyStrings = store?.strings && typeof store.strings === 'object' && !Array.isArray(store.strings) ? store.strings : {};
  const langScoped = store?.i18n?.[baseLang] && typeof store.i18n[baseLang] === 'object' && !Array.isArray(store.i18n[baseLang])
    ? store.i18n[baseLang]
    : {};
  const explicitOverrides = store?.uiStrings && typeof store.uiStrings === 'object' && !Array.isArray(store.uiStrings)
    ? store.uiStrings
    : {};
  return {
    ...DEFAULT_UI_STRINGS.en,
    ...baseDict,
    ...legacyStrings,
    ...langScoped,
    ...explicitOverrides
  };
}

export function validateStore(store) {
  requireValue(slug.test(store?.id ?? ''), 'Store ID must be a lowercase slug.');
  requireValue(text(store.brand?.name) && text(store.brand?.headline) && text(store.brand?.description), 'Brand name, headline, and description are required.');
  for (const key of palettes) requireValue(hex.test(store.brand.palette?.[key] ?? ''), `Invalid palette color: ${key}.`);
  for (const key of ['logo', 'icon', 'mark']) if (store.brand[key]) requireValue(photo(store.brand[key]), `Invalid brand ${key} URL.`);
  if (store.uiStrings !== undefined) {
    requireValue(
      typeof store.uiStrings === 'object' && store.uiStrings !== null && !Array.isArray(store.uiStrings) &&
      Object.values(store.uiStrings).every(v => typeof v === 'string'),
      'uiStrings overrides must be a flat string dictionary.'
    );
  }
  requireValue(/^[A-Z]{3}$/.test(store.currency ?? ''), 'Set an uppercase currency code.');
  requireValue(Array.isArray(store.editions) && store.editions.length > 0 && Array.isArray(store.kits), 'Provide at least one edition and a kit list.');
  const usedSlugs = new Set();
  const usedSkus = new Set();
  for (const item of [...store.editions, ...store.kits]) {
    requireValue(slug.test(item.slug ?? '') && !usedSlugs.has(item.slug), `Invalid or duplicate product slug: ${item.slug}.`);
    requireValue(sku.test(item.sku ?? '') && !usedSkus.has(item.sku), `Invalid or duplicate SKU: ${item.sku}.`);
    requireValue(text(item.name) && text(item.description) && cents(item.price) && item.price > 0, `Incomplete product: ${item.sku}.`);
    usedSlugs.add(item.slug);
    usedSkus.add(item.sku);
  }
  for (const edition of store.editions) {
    requireValue(Array.isArray(edition.doors) && [4, 6, 12, 16, 24, 30].includes(edition.doors.length) && edition.doors.every(text) &&
      new Set(edition.doors).size === edition.doors.length, `Edition ${edition.sku} must list 4, 6, 12, 16, 24, or 30 distinct numbered builds.`);
    requireValue(Array.isArray(edition.gallery) && (edition.gallery.length === 5 || edition.gallery.length === 6) &&
      edition.gallery.every(image => photo(image.src) && text(image.alt) && text(image.label)), `Edition ${edition.sku} needs five or six labeled images.`);
    if (edition.sharedSet) {
      const peer = store.editions.find(item => item !== edition && item.sharedSet === edition.sharedSet && item.doors?.length !== edition.doors.length);
      requireValue(peer && edition.doors.slice(0, 24).every((build, index) => build === peer.doors[index]),
        `Shared editions must have the same first 24 builds: ${edition.sku}.`);
    }
  }
  for (const kit of store.kits) {
    requireValue(photo(kit.image) && Number.isInteger(kit.pieces) && kit.pieces > 0, `Kit ${kit.sku} needs a photo and piece count.`);
    if (kit.gallery !== undefined) {
      requireValue(
        Array.isArray(kit.gallery) && kit.gallery.length >= 2 && kit.gallery.length <= 6 &&
        kit.gallery.every(img => photo(img.src) && text(img.alt) && text(img.label)),
        `Kit ${kit.sku} gallery must contain 2–6 labeled 1:1 images.`
      );
    }
  }
  const { bundles, extras, shipping } = store.offer ?? {};
  requireValue(typeof bundles?.mixEditions === 'boolean' && Array.isArray(bundles.tiers), 'Bundle setup is missing.');
  let previousQuantity = 1;
  let previousPercent = 0;
  for (const { quantity, percent } of bundles.tiers) {
    requireValue(Number.isInteger(quantity) && quantity > previousQuantity && quantity <= 10 && Number.isInteger(percent) &&
      percent > previousPercent && percent < 100, 'Bundle tiers must increase in quantity and discount.');
    previousQuantity = quantity;
    previousPercent = percent;
  }
  requireValue(Array.isArray(extras) && extras.every(extra => extraIds.includes(extra.id) && text(extra.name) && text(extra.terms) &&
    cents(extra.price) && extra.price > 0) && new Set(extras.map(extra => extra.id)).size === extras.length, 'Set unique priced extras and their terms.');
  requireValue(cents(shipping?.standard) && (shipping.freeAbove === null || cents(shipping.freeAbove)) &&
    typeof shipping.countProtection === 'boolean' && Array.isArray(shipping.countries) && shipping.countries.length > 0 &&
    shipping.countries.every(country => /^[A-Z]{2}$/.test(country.code ?? '') && text(country.name) &&
      (country.standard === undefined || cents(country.standard))) &&
    new Set(shipping.countries.map(country => country.code)).size === shipping.countries.length, 'Invalid shipping rates or destinations.');
  return store;
}

export function publicStore(store) {
  const { id, brand, currency, editions, kits, offer, support, tracking, stripeCheckout, showcaseCards, skuSpecifications } = store;
  const { lang, dir } = resolveStoreLocale(store);
  const uiStrings = { ...resolveUiStrings(store) };
  if (Array.isArray(editions) && editions.every(e => e.format === 'collector-set')) {
    delete uiStrings.pillHardwareSpec;
  }
  return {
    id,
    lang,
    dir,
    brand,
    currency,
    editions,
    kits,
    offer,
    support,
    ...(tracking && typeof tracking === 'object' ? { tracking } : {}),
    ...(stripeCheckout && typeof stripeCheckout === 'object' ? { stripeCheckout } : {}),
    ...(Array.isArray(showcaseCards) ? { showcaseCards } : {}),
    ...(skuSpecifications && typeof skuSpecifications === 'object' ? { skuSpecifications } : {}),
    uiStrings,
    preview: true
  };
}

export function bundlePercent(tiers, quantity) {
  return tiers.reduce((percent, tier) => quantity >= tier.quantity ? tier.percent : percent, 0);
}

export function money(value, currency, locale = 'en') {
  const digits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value / 10 ** digits);
}

export const PROMO_CODES = Object.freeze({
  WELCOME10: 10,
  PHEELOA10: 10
});

export function previewQuote(store, { bag, country, extras = [], promoCode = '' }) {
  const merchandise = new Map([...store.editions, ...store.kits].map(item => [item.sku, item]));
  const editionSkus = new Set(store.editions.map(edition => edition.sku));
  const rows = Object.entries(bag).map(([skuCode, quantity]) => {
    const item = merchandise.get(skuCode);
    requireValue(item, `Unknown SKU: ${skuCode}.`);
    requireValue(Number.isInteger(quantity) && quantity >= 1 && quantity <= 10, `Invalid quantity for ${skuCode}.`);
    return { sku: skuCode, name: item.name, quantity, amount: item.price * quantity, edition: editionSkus.has(skuCode) };
  });
  const { bundles, shipping } = store.offer;
  const editionRows = rows.filter(row => row.edition);
  const undiscounted = rows.reduce((sum, row) => sum + row.amount, 0);
  const editionTotal = editionRows.reduce((sum, row) => sum + row.amount, 0);
  const quantity = editionRows.reduce((sum, row) => sum + row.quantity, 0);
  const bundled = bundles.mixEditions
    ? Math.round(editionTotal * (100 - bundlePercent(bundles.tiers, quantity)) / 100)
    : editionRows.reduce((sum, row) => sum + Math.round(row.amount * (100 - bundlePercent(bundles.tiers, row.quantity)) / 100), 0);
  const discount = editionTotal - bundled;
  const lane = shipping.countries.find(item => item.code === country);
  const selected = rows.length ? store.offer.extras.filter(extra =>
    extras.includes(extra.id) && (extra.id !== 'faster' || !extra.countries || extra.countries.includes(country))) : [];
  const extrasPrice = id => selected.find(item => item.id === id)?.price ?? 0;
  const subtotal = undiscounted - discount + extrasPrice('mystery');
  const cleanPromo = String(promoCode ?? '').trim().toUpperCase();
  const promoPct = rows.length && Object.hasOwn(PROMO_CODES, cleanPromo) ? PROMO_CODES[cleanPromo] : 0;
  const promoDiscount = promoPct > 0 ? Math.round(subtotal * promoPct / 100) : 0;
  const netMerchandise = Math.max(0, subtotal - promoDiscount);
  const protection = extrasPrice('protection');
  const qualifying = subtotal + (shipping.countProtection ? protection : 0);
  const standard = !rows.length || !lane || (shipping.freeAbove !== null && qualifying > shipping.freeAbove)
    ? 0 : (lane.standard ?? shipping.standard);
  const faster = extrasPrice('faster');
  const warranty = extrasPrice('warranty');
  return {
    rows,
    merchandise: subtotal,
    discount,
    promoCode: promoDiscount > 0 ? cleanPromo : '',
    promoDiscount,
    standard,
    faster,
    warranty,
    protection,
    available: Boolean(lane && rows.length),
    total: netMerchandise + standard + protection + faster + warranty
  };
}
