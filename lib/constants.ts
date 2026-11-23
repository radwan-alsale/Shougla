export const CATEGORIES_DATA = [
  { slug: 'plumbing', name_ar: 'سباكة وصحية', icon: 'Wrench', sort: 1,
    image: '/images/cat-plumbing.jpg' },
  { slug: 'electricity', name_ar: 'كهرباء', icon: 'Zap', sort: 2,
    image: '/images/cat-electricity.jpg' },
  { slug: 'painting', name_ar: 'دهان وديكور', icon: 'PaintRoller', sort: 3,
    image: '/images/cat-painting.jpg' },
  { slug: 'carpentry', name_ar: 'نجارة', icon: 'Hammer', sort: 4,
    image: '/images/cat-carpentry-damascus.jpg' },
  { slug: 'aluminum-blacksmith', name_ar: 'ألمنيوم وحدادة', icon: 'Anvil', sort: 5,
    image: '/images/cat-metalwork-idlib.jpg' },
  { slug: 'construction', name_ar: 'عمار وبناء', icon: 'Building2', sort: 6,
    image: '/images/cat-construction-latakia.jpg' },
  { slug: 'hvac', name_ar: 'تكييف وتدفئة', icon: 'Wind', sort: 7,
    image: '/images/cat-hvac-damascus.jpg' },
  { slug: 'cleaning', name_ar: 'تنظيف', icon: 'Sparkles', sort: 8,
    image: '/images/cat-cleaning.jpg' },
  { slug: 'moving', name_ar: 'نقل أثاث', icon: 'Truck', sort: 9,
    image: '/images/cat-moving.jpg' },
  { slug: 'appliance-repair', name_ar: 'صيانة أجهزة منزلية', icon: 'Microwave', sort: 10,
    image: '/images/cat-appliance.jpg' },
  { slug: 'glass', name_ar: 'زجاج', icon: 'SquareDashedBottom', sort: 11,
    image: '/images/cat-glass.jpg' },
  { slug: 'other', name_ar: 'خدمات أخرى', icon: 'LayoutGrid', sort: 12,
    image: '/images/cat-other-damascus.jpg' },
] as const;

export const POPULAR_SERVICES = [
  { slug: 'plumbing', name_ar: 'سباكة وصحية', icon: 'Wrench' },
  { slug: 'electricity', name_ar: 'كهرباء', icon: 'Zap' },
  { slug: 'painting', name_ar: 'دهان وديكور', icon: 'PaintRoller' },
  { slug: 'carpentry', name_ar: 'نجارة', icon: 'Hammer' },
  { slug: 'hvac', name_ar: 'تكييف وتدفئة', icon: 'Wind' },
  { slug: 'cleaning', name_ar: 'تنظيف', icon: 'Sparkles' },
] as const;

export const FAQS = [
  {
    q: 'كيف أطلب خدمة على شغلة؟',
    a: 'سجّل كزبون، اختر نوع الخدمة، صف شغلتك وأضف صور، ثم انشر طلبك. ستبدأ عروض المعلمين تصلك خلال وقت قصير.',
  },
  {
    q: 'هل التسجيل مجاني؟',
    a: 'نعم، التسجيل والبحث عن معلمين مجاني تماماً. أنت من يختار العرض المناسب ويحدد السعر مع المعلم مباشرة.',
  },
  {
    q: 'كيف أختار المعلم المناسب؟',
    a: 'قارن بين عروض المعلمين: السعر، مدة الإنجاز، التقييمات، وأعمال سابقة. يمكنك التواصل مع المعلم المختار عبر واتساب أو اتصال.',
  },
  {
    q: 'كيف أصبح معلم على المنصة؟',
    a: 'سجّل كمعلم، أكمل ملفك المهني، أضف مهنك ومناطق خدمتك، ثم تصفّح الطلبات المتاحة وقدّم عروضك عليها.',
  },
  {
    q: 'هل أستطيع تقييم المعلم بعد إنهاء العمل؟',
    a: 'نعم، بعد إتمام الشغلة يمكنك تقييم المعلم وكتابة مراجعة صادقة. التقييمات تساعد الزبائن الآخرين في اختيار المعلم المناسب.',
  },
  {
    q: 'هل بياناتي الشخصية محمية؟',
    a: 'نعم. لا يتم نشر رقم هاتفك علناً. يصبح رقمك متاحاً للمعلم المختار فقط بعد قبول عرضه، حسب سياسة الخصوصية.',
  },
] as const;

export const DAMASCUS_NEIGHBORHOODS = [
  'المزرعة',
  'أبو رمانة',
  'الشعلان',
  'العمارة',
  'المالكي',
  'كفرسوسة',
  'الميدان',
  'دمر',
  'برزة',
  'ركن الدين',
  'جورة القلعة',
  'باب توما',
];

export const HERO_TILES = [
  { src: '/images/hero/hero-plumbing.jpg', alt: 'أدوات السباكة' },
  { src: '/images/hero/hero-electrical.jpg', alt: 'لوحة كهرباء' },
  { src: '/images/hero/hero-painting.jpg', alt: 'أدوات الدهان' },
  { src: '/images/hero/hero-carpentry-damascus.jpg', alt: 'نجارة يدوية' },
  { src: '/images/hero/hero-construction.jpg', alt: 'أعمال البناء' },
  { src: '/images/hero/hero-metalwork.jpg', alt: 'عمل الألمنيوم والحدادة' },
  { src: '/images/hero/hero-hvac.jpg', alt: 'وحدات التكييف' },
  { src: '/images/hero/hero-cleaning.jpg', alt: 'أدوات التنظيف' },
] as const;

export const CTA_IMAGE = '/images/cta-old-damascus.jpg';
