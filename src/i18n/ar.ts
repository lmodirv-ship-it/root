const ar = {
  // Direction
  dir: "rtl" as const,
  locale: "ar-MA",

  // Navbar
  nav: {
    home: "الرئيسية",
    categories: "الفئات",
    deals: "العروض",
    stores: "المتاجر",
    services: "الخدمات",
    businessTypes: "أنواع الأنشطة",
    allProducts: "جميع المنتجات",
    trackOrder: "تتبع طلبك",
    myOrders: "طلباتي",
    sellOnSouk: "بيع على Souk-HN",
    search: "بحث",
    searchPlaceholder: "ابحث عن منتجات، ماركات، فئات...",
    searchShort: "ابحث...",
    messages: "الرسائل",
    wishlist: "المفضلة",
    cart: "السلة",
    myAccount: "حسابي",
    login: "تسجيل",
    loginFull: "تسجيل الدخول",
    logout: "خروج",
    deliverTo: "التوصيل إلى",
    morocco: "المغرب",
    sellerPanel: "لوحة البائع",
    staffPanel: "لوحة الموظفين",
    supplierPanel: "لوحة الموزع",
    serviceProviderPanel: "لوحة مقدم الخدمة",
    supervisorPanel: "لوحة المُسَيِّر",
    adminPanel: "لوحة المدير",
  },

  // Footer
  footer: {
    description: "سوقك الإلكتروني المفضل. توصيل سريع، أفضل الأسعار، وتجربة تسوق آمنة.",
    shop: "تسوّق",
    allProducts: "جميع المنتجات",
    categories: "الفئات",
    deals: "العروض",
    stores: "المتاجر",
    services: "الخدمات",
    businessTypes: "أنواع الأنشطة",
    myAccount: "حسابي",
    login: "تسجيل الدخول",
    register: "إنشاء حساب",
    trackOrder: "تتبع الطلب",
    sellOnSouk: "بيع على Souk-HN",
    registerServiceProvider: "سجّل كمقدم خدمة",
    registerDriver: "سجّل كسائق توصيل",
    adminPortals: "بوابات الإدارة",
    superAdminLogin: "دخول المدير العام",
    adminLogin: "دخول المدير",
    supervisorLogin: "دخول المُسَيِّر",
    staffLogin: "دخول الموظفين",
    distributorLogin: "دخول الموزعين",
    warehouseLogin: "دخول المستودع",
    serviceProviderLogin: "دخول مقدمي الخدمات",
    driverLogin: "دخول السائقين",
    contactUs: "تواصل معنا",
    visitors: "عدد الزوار",
    copyright: "© 2026 Souk-HN. جميع الحقوق محفوظة.",
  },

  // Hero Banner
  hero: {
    slides: [
      {
        title: "تخفيضات نهاية الموسم",
        subtitle: "خصم يصل إلى 70%",
        description: "تسوق أحدث المنتجات بأسعار لا تُقاوم",
        cta: "تسوق الآن",
      },
      {
        title: "أحدث الإلكترونيات",
        subtitle: "iPhone 15 Pro Max",
        description: "اكتشف أحدث الأجهزة الذكية والإلكترونيات",
        cta: "اكتشف المزيد",
      },
      {
        title: "أزياء جديدة وصلت",
        subtitle: "مجموعة الربيع 2026",
        description: "أحدث صيحات الموضة بأفضل الأسعار",
        cta: "تصفح الأزياء",
      },
    ],
  },

  // Category Grid
  categoryGrid: {
    title: "تسوق حسب الفئة",
    viewAll: "عرض الكل",
    categories: [
      { label: "إلكترونيات" },
      { label: "أزياء رجالية" },
      { label: "أزياء نسائية" },
      { label: "المنزل والمطبخ" },
      { label: "الجمال والعناية" },
      { label: "الرياضة" },
      { label: "الألعاب" },
      { label: "أدوات المطبخ" },
    ],
  },

  // Flash Deals
  flashDeals: {
    title: "عروض فلاش",
    endsIn: "ينتهي خلال",
    viewAll: "عرض الكل",
  },

  // Product Card
  product: {
    addToCart: "أضف إلى السلة",
    currency: "د.م",
  },

  // Product Section
  productSection: {
    viewAll: "عرض الكل",
    bestSellers: "الأكثر مبيعاً",
    newArrivals: "وصل حديثاً",
    bestPrices: "أفضل الأسعار",
  },

  // Promo Banners
  promo: {
    features: [
      { title: "توصيل سريع", desc: "توصيل في نفس اليوم" },
      { title: "دفع آمن", desc: "حماية كاملة لبياناتك" },
      { title: "إرجاع مجاني", desc: "خلال 30 يوم" },
      { title: "دعم 24/7", desc: "خدمة عملاء متواصلة" },
    ],
    banners: [
      { title: "سجّل كبائع", desc: "ابدأ ببيع منتجاتك على Souk-HN اليوم" },
      { title: "تتبع طلبك", desc: "اعرف أين وصل طلبك في أي وقت" },
    ],
  },

  // Index page
  index: {
    shoppingCart: "سلة التسوق",
    cartEmpty: "السلة فارغة",
    total: "المجموع",
    checkout: "إتمام الشراء",
    specialOffer: "عرض خاص",
    limitedTime: "لفترة محدودة!",
    shopDeals: "تسوق العروض",
    featuredStores: "متاجر مميزة",
  },

  // Cart page
  cart: {
    title: "سلة التسوق",
    items: "عنصر",
    empty: "السلة فارغة",
    startShopping: "ابدأ التسوق",
    clearCart: "مسح السلة",
    orderSummary: "ملخص الطلب",
    subtotal: "المجموع الفرعي",
    shipping: "الشحن",
    free: "مجاني",
    total: "المجموع",
    proceedToCheckout: "إتمام الشراء",
    continueShopping: "متابعة التسوق",
  },

  // Checkout page
  checkout: {
    cartEmpty: "السلة فارغة",
    continueShopping: "متابعة التسوق",
    backToCart: "العودة للسلة",
    steps: ["الشحن", "الدفع", "المراجعة"],
    shippingAddress: "عنوان الشحن",
    firstName: "الاسم الأول",
    lastName: "الاسم الأخير",
    email: "البريد الإلكتروني",
    phone: "الهاتف",
    address: "العنوان",
    city: "المدينة",
    state: "الولاية/المنطقة",
    zip: "الرمز البريدي",
    country: "البلد",
    continueToPayment: "متابعة للدفع",
    paymentDetails: "تفاصيل الدفع",
    cardNumber: "رقم البطاقة",
    cardName: "الاسم على البطاقة",
    expiry: "تاريخ الانتهاء",
    cvv: "CVV",
    back: "رجوع",
    reviewOrder: "مراجعة الطلب",
    qty: "الكمية",
    placeOrder: "تأكيد الطلب",
    orderSummary: "ملخص الطلب",
    subtotal: "المجموع الفرعي",
    shipping: "الشحن",
    tax: "الضريبة",
    total: "المجموع",
    freeShipping: "مجاني",
    addMoreForFree: "أضف {amount} أخرى للشحن المجاني!",
  },

  // Catalog page
  catalog: {
    allProducts: "جميع المنتجات",
    products: "المنتجات",
    product: "منتج",
    searchPlaceholder: "ابحث عن منتجات...",
    all: "الجميع",
    noProducts: "لا توجد منتجات حالياً.",
  },

  // Categories page
  categoriesPage: {
    title: "جميع الفئات",
    browse: "تصفح {count} فئة من المنتجات",
    noCategories: "لا توجد فئات حالياً",
  },

  // Deals page
  deals: {
    title: "عروض اليوم",
    subtitle: "أسعار لا تُقاوم، لفترة محدودة!",
    dailyRenew: "العروض تتجدد يومياً",
    flashSales: "تخفيضات فلاش",
    lowestPrices: "أقل الأسعار",
    topRated: "⭐ الأعلى تقييماً",
    noDeals: "لا توجد عروض حالياً",
  },

  // Stores page
  stores: {
    title: "المتاجر",
    count: "{count} متجر على Souk-HN",
    searchPlaceholder: "ابحث عن متجر...",
    allActivities: "جميع الأنشطة",
    filterByActivity: "فلترة حسب النشاط",
    loading: "جاري التحميل...",
    noStores: "لا توجد متاجر مطابقة",
    uncategorized: "غير مصنف",
  },

  // Wishlist page
  wishlistPage: {
    title: "المفضلة",
    clearAll: "مسح الكل",
    empty: "قائمة المفضلة فارغة",
    emptyDesc: "تصفح المنتجات وأضف المفضلة لديك",
  },

  // Tracking page
  tracking: {
    title: "تتبع طلبك",
    subtitle: "أدخل رقم الطلب لمعرفة حالة التوصيل.",
    placeholder: "مثال: ORD-ABC123",
    track: "تتبع",
    order: "الطلب",
    steps: [
      { label: "قيد المعالجة" },
      { label: "تم الشحن" },
      { label: "قيد التوصيل" },
      { label: "تم التوصيل" },
    ],
    pending: "في الانتظار",
  },

  // Product Detail
  productDetail: {
    home: "الرئيسية",
    catalog: "الكتالوج",
    notFound: "المنتج غير موجود",
    backToCatalog: "العودة للكتالوج",
    color: "اللون",
    choose: "اختر",
    size: "المقاس",
    addToCart: "أضف إلى السلة",
    freeShipping: "شحن مجاني",
    warranty: "ضمان سنتين",
    returns: "إرجاع 30 يوم",
    relatedProducts: "منتجات مشابهة",
  },

  // Services page
  servicesPage: {
    title: "دليل الخدمات",
    subtitle: "ابحث عن مقدمي الخدمات المحترفين في منطقتك",
    searchPlaceholder: "ابحث عن خدمة...",
    allCategories: "جميع التصنيفات",
    category: "التصنيف",
    allCities: "جميع المدن",
    city: "المدينة",
    noServices: "لا توجد خدمات حالياً",
    registerAsProvider: "سجّل كمقدم خدمة",
    priceTypes: {
      fixed: "سعر ثابت",
      hourly: "بالساعة",
      negotiable: "قابل للتفاوض",
    },
  },

  // Business Types page
  businessTypesPage: {
    title: "أنواع الأنشطة",
    subtitle: "تصفح أكثر من {count} نوع نشاط تجاري على Souk-HN",
    searchPlaceholder: "ابحث عن نوع نشاط...",
    results: "نتيجة",
    backToAll: "العودة لجميع المجموعات",
    subdivision: "قسم",
    subCategories: "قسم فرعي",
    typeMode: {
      products: "منتجات",
      services: "خدمات",
      both: "منتجات وخدمات",
    },
  },

  // Order Confirmation
  orderConfirmation: {
    title: "تم تأكيد الطلب!",
    thankYou: "شكراً لشرائك. تم تسجيل طلبك",
    orderSummary: "ملخص الطلب",
    total: "المجموع",
    trackOrder: "تتبع الطلب",
    continueShopping: "متابعة التسوق",
  },

  // Not Found page
  notFound: {
    title: "404",
    message: "الصفحة غير موجودة",
    backHome: "العودة للرئيسية",
  },

  // Login page
  login: {
    title: "تسجيل الدخول",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    submit: "دخول",
    loading: "جاري الدخول...",
    forgotPassword: "نسيت كلمة المرور؟",
    noAccount: "ليس لديك حساب؟",
    register: "سجّل الآن",
    resendVerification: "إعادة إرسال رسالة التحقق",
  },

  // Register page
  register: {
    title: "إنشاء حساب جديد",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    city: "المدينة",
    address: "العنوان",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    submit: "إنشاء حساب",
    loading: "جاري التسجيل...",
    hasAccount: "لديك حساب؟",
    login: "سجّل دخول",
    sellOnSouk: "تريد البيع؟ سجّل كبائع",
  },

  // Common
  common: {
    loading: "جاري التحميل...",
    error: "حدث خطأ",
    save: "حفظ",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    close: "إغلاق",
    confirm: "تأكيد",
    yes: "نعم",
    no: "لا",
  },
};

export default ar;
