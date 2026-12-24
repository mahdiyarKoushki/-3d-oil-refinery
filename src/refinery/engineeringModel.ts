import type {
  CameraFocusId,
  DocEntry,
  ProcessStreamSpec,
  RefineryUnitId,
  RefineryUnitSpec,
  TourStopSpec,
} from './types';

export const OVERVIEW_CAMERA = {
  position: [-202, 134, 232] as [number, number, number],
  target: [-8, 10, 6] as [number, number, number],
};

export const REFINERY_UNITS: Record<RefineryUnitId, RefineryUnitSpec> = {
  'cdu-vdu': {
    id: 'cdu-vdu',
    code: 'UNIT-100',
    name: 'تقطیر اتمسفر و خلأ (دو ردیفه)',
    shortName: 'تقطیر اتمسفر و خلأ',
    category: 'process',
    summary:
      'قلب تصفیه اولیه نفت خام با دو ردیف موازی (Train A/B)؛ نفت خام نمک‌زدایی‌شده پس از پیش‌گرمایش در ۱۶ مبدل حرارتی و ۴ کوره جعبه‌ای وارد برج‌های تقطیر اتمسفریک و خلأ می‌شود.',
    throughputBpd: 305000,
    accuracyTier: 'engineering-standard',
    accuracySummary:
      'نسبت ارتفاع به قطر برج‌ها، کلاهک‌های بیضوی، پلکان مارپیچ و زون‌بندی کوره مطابق استانداردهای ASME و API طراحی شده و چیدمان دو ردیفه به‌صورت مهندسی بازسازی شده است.',
    cameraPosition: [-156, 46, 36],
    cameraTarget: [-131, 14, -58],
    anchorPosition: [-131, 40, -58],
    padBounds: { minX: -168, maxX: -94, minZ: -102, maxZ: -16 },
    metrics: [
      { label: 'خوراک نفت خام', baseValue: 305000, decimals: 0, jitterPct: 0.003, unit: 'بشکه/روز', nominalRange: '۲۹۰k–۳۱۰k' },
      { label: 'دمای ناحیه فلش', baseValue: 371.4, decimals: 1, jitterPct: 0.004, unit: '°C', nominalRange: '۳۶۵–۳۷۸ °C' },
      { label: 'فشار برج خلأ', baseValue: 42.5, decimals: 1, jitterPct: 0.012, unit: 'mmHg', nominalRange: '۳۵–۵۰ mmHg' },
      { label: 'بار حرارتی کوره‌ها', baseValue: 228.6, decimals: 1, jitterPct: 0.005, unit: 'MW', nominalRange: '۲۱۰–۲۴۰ MW' },
    ],
    subAssemblies: [
      {
        name: 'برج‌های تقطیر اتمسفریک (T-101A/B)',
        tag: 'T-101A/B',
        modelingMethod: 'پروفیل چرخشی + پلکان مارپیچ + ۵ سکو',
        dimensions: '۲ × Ø ۳.۸m × ۳۶m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: 'برج‌های تقطیر در خلأ (T-102A/B)',
        tag: 'T-102A/B',
        modelingMethod: 'پوسته پله‌ای + داکت بخار خلأ + کندانسور',
        dimensions: '۲ × Ø ۵.۰m / ۳.۲m × ۳۰m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'چهار کوره جعبه‌ای پیش‌گرمایش (H-101..104)',
        tag: 'H-101..104',
        modelingMethod: 'باکس تابشی + دودکش نسوز + هدر سوخت',
        dimensions: '۴ × ۱۲m × ۶.۵m × ۲۱m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'ردیف مبدل‌های پوسته و لوله (E-101..116)',
        tag: 'E-101..116',
        modelingMethod: '۱۶ مبدل دوطبقه روی ساپورت بتنی',
        dimensions: '۴ بانک × ۴ مبدل',
        accuracy: 'engineering-standard',
      },
    ],
    downstreamUnitIds: ['fcc', 'hydro-reformer', 'tank-farm'],
  },
  fcc: {
    id: 'fcc',
    code: 'UNIT-200',
    name: 'مجتمع کراکینگ کاتالیستی سیال (FCCU)',
    shortName: 'کراکینگ کاتالیستی',
    category: 'process',
    summary:
      'تبدیل نفت‌گاز سنگین خلأ (VGO) به بنزین با اکتان بالا و الفین‌های سبک از طریق گردش مداوم کاتالیست زئولیت سیال بین راکتور بالارونده و احیاگر هوا.',
    throughputBpd: 96000,
    accuracyTier: 'engineering-standard',
    accuracySummary:
      'سازه‌های فولادی مهاربندی‌شده مبدل، اختلاف ارتفاع راکتور و احیاگر، لوله‌های U-شکل انتقال کاتالیست و برج تفکیک اصلی مطابق هندسه استاندارد UOP/Kellogg مدل‌سازی شده‌اند.',
    cameraPosition: [-36, 42, 34],
    cameraTarget: [-54, 15, -56],
    anchorPosition: [-54, 36, -56],
    padBounds: { minX: -82, maxX: -26, minZ: -98, maxZ: -16 },
    metrics: [
      { label: 'نرخ خوراک VGO', baseValue: 96000, decimals: 0, jitterPct: 0.004, unit: 'بشکه/روز', nominalRange: '۸۸k–۱۰۲k' },
      { label: 'بستر احیاگر کاتالیست', baseValue: 706.2, decimals: 1, jitterPct: 0.003, unit: '°C', nominalRange: '۶۹۵–۷۲۰ °C' },
      { label: 'خروجی رایزِر راکتور', baseValue: 531.0, decimals: 1, jitterPct: 0.004, unit: '°C', nominalRange: '۵۲۰–۵۴۰ °C' },
      { label: 'بازده تبدیل حجمی', baseValue: 79.4, decimals: 1, jitterPct: 0.003, unit: 'vol%', nominalRange: '۷۵–۸۳ vol%' },
    ],
    subAssemblies: [
      {
        name: 'احیاگر کاتالیست (R-202)',
        tag: 'R-202',
        modelingMethod: 'مخزن تحت فشار + پلنوم گاز دودکش + سیکلون',
        dimensions: 'Ø ۷.۶m × ۲۸m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: 'راکتور و جداکننده سیکلونی (R-201)',
        tag: 'R-201',
        modelingMethod: 'لوله رایزِر عمودی + استندپایپ U-شکل',
        dimensions: 'Ø ۴.۲m × ۲۷m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: 'اسکلت فولادی مهاربندی‌شده مبدل',
        tag: 'STR-200',
        modelingMethod: 'قاب خرپایی چندطبقه با X-Bracing و گریتینگ',
        dimensions: '۱۸m × ۱۶m × ۲۲m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'برج تفکیک اصلی FCC (T-201)',
        tag: 'T-201',
        modelingMethod: 'برج ۳۰ متری + پلکان مارپیچ + کندانسور گاز تر',
        dimensions: 'Ø ۳.۶m × ۳۲m ارتفاع',
        accuracy: 'engineering-standard',
      },
    ],
    downstreamUnitIds: ['alkylation', 'hydro-reformer', 'utilities-flare'],
  },
  'hydro-reformer': {
    id: 'hydro-reformer',
    code: 'UNIT-300',
    name: 'هیدروتریتر و رفرمینگ کاتالیستی (CCR)',
    shortName: 'هیدروتریتر و رفرمر',
    category: 'process',
    summary:
      'گوگردزدایی و نیتروژن‌زدایی هیدروژنی از نفتا و گازوئیل و سپس ارتقای عدد اکتان نفتای سنگین به رفورمیت آروماتیک و تولید هیدروژن خالص برای سایر واحدها.',
    throughputBpd: 78000,
    accuracyTier: 'engineering-standard',
    accuracySummary:
      'قطار ۶ راکتور کاتالیستی بستر ثابت، کوره‌های بین‌مرحله‌ای، سالن سرپوشیده کمپرسورهای گریز از مرکز و برج تثبیت‌کننده بر اساس آرایش استاندارد واحدهای CCR ساخته شده است.',
    cameraPosition: [34, 38, 36],
    cameraTarget: [16, 12, -56],
    anchorPosition: [16, 30, -56],
    padBounds: { minX: -14, maxX: 46, minZ: -98, maxZ: -16 },
    metrics: [
      { label: 'خوراک نفتا', baseValue: 78000, decimals: 0, jitterPct: 0.004, unit: 'بشکه/روز', nominalRange: '۷۲k–۸۴k' },
      { label: 'دمای بستر راکتور', baseValue: 498.5, decimals: 1, jitterPct: 0.003, unit: '°C', nominalRange: '۴۸۸–۵۱۵ °C' },
      { label: 'فشار حلقه هیدروژن', baseValue: 24.8, decimals: 1, jitterPct: 0.008, unit: 'bar', nominalRange: '۲۲–۲۸ bar' },
      { label: 'خلوص هیدروژن تولیدی', baseValue: 93.6, decimals: 1, jitterPct: 0.002, unit: 'mol%', nominalRange: '۹۱–۹۵ mol%' },
    ],
    subAssemblies: [
      {
        name: 'قطار ۶ راکتور کاتالیستی (R-301..306)',
        tag: 'R-301..306',
        modelingMethod: '۶ راکتور فلنج‌دار خطی + گنتری بالاسری',
        dimensions: '۶ × Ø ۲.۴m × ۱۴m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'کوره‌های دوگانه شارژ راکتور (H-301/302)',
        tag: 'H-301/302',
        modelingMethod: 'باکس نسوز + دودکش چندسلولی',
        dimensions: '۲ × ۱۵m × ۶m × ۲۰m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'سالن کمپرسور بازیافت هیدروژن (K-301/302)',
        tag: 'K-301/302',
        modelingMethod: 'سوله فولادی ورق موج‌دار + جرثقیل سقفی زرد',
        dimensions: '۱۶m × ۹m × ۷m',
        accuracy: 'conceptual-layout',
      },
      {
        name: 'برج تثبیت و تفکیک رفورمیت (T-301/302)',
        tag: 'T-301/302',
        modelingMethod: 'دو برج تقطیر با پلکان و سکوهای بازرسی',
        dimensions: 'Ø ۲.۴m × ۲۴m ارتفاع',
        accuracy: 'engineering-standard',
      },
    ],
    downstreamUnitIds: ['tank-farm', 'loading-terminal'],
  },
  alkylation: {
    id: 'alkylation',
    code: 'UNIT-700',
    name: 'واحد آلکیلاسیون و ایزومریزاسیون',
    shortName: 'آلکیلاسیون و ایزومر',
    category: 'process',
    summary:
      'تبدیل ایزوبوتان و الفین‌های سبک خروجی از FCC به آلکیلات پاک با عدد اکتان فوق‌العاده بالا و فشار بخار پایین جهت فرمولاسیون بنزین یورو ۵.',
    throughputBpd: 34500,
    accuracyTier: 'engineering-standard',
    accuracySummary:
      'برج ایزواستریپر ۳۶ متری، درام‌های ته‌نشینی افقی، رآکتورهای کنتاکتور اسیدی و بانک کندانسورهای هوایی (Fin-Fan) با پروانه‌های دوار بر اساس استانداردهای پالایشگاهی طراحی شده‌اند.',
    cameraPosition: [98, 40, 32],
    cameraTarget: [85, 13, -56],
    anchorPosition: [85, 38, -56],
    padBounds: { minX: 58, maxX: 112, minZ: -98, maxZ: -16 },
    metrics: [
      { label: 'تولید آلکیلات', baseValue: 34500, decimals: 0, jitterPct: 0.005, unit: 'بشکه/روز', nominalRange: '۳۰k–۳۸k' },
      { label: 'دمای واکنش اسیدی', baseValue: 8.4, decimals: 1, jitterPct: 0.015, unit: '°C', nominalRange: '۵–۱۱ °C' },
      { label: 'عدد اکتان تحقیقی (RON)', baseValue: 96.8, decimals: 1, jitterPct: 0.002, unit: 'RON', nominalRange: '۹۵–۹۸' },
      { label: 'فشار دی‌ایزوبوتانایزر', baseValue: 7.2, decimals: 1, jitterPct: 0.008, unit: 'bar', nominalRange: '۶.۵–۸.۵ bar' },
    ],
    subAssemblies: [
      {
        name: 'برج ایزواستریپر مرتفع (T-701)',
        tag: 'T-701',
        modelingMethod: 'برج چرخشی ۳۶ متری + سکوهای ۵ طبقه + پلکان',
        dimensions: 'Ø ۳.۰m × ۳۶m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: 'برج دی‌ایزوبوتانایزر (T-702)',
        tag: 'T-702',
        modelingMethod: 'برج ۲۶ متری + سکوهای سرویس',
        dimensions: 'Ø ۲.۳m × ۲۶m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: 'مخازن ته‌نشینی و کنتاکتور افقی (V-701..703)',
        tag: 'V-701..703',
        modelingMethod: 'مخازن تحت فشار افقی روی پایه بتنی',
        dimensions: '۳ × Ø ۲.۴m × ۱۲m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'بانک کندانسورهای هوایی (AC-701)',
        tag: 'AC-701',
        modelingMethod: 'سازه فن-هوایی مرتفع با ۶ پروانه دوار فعال',
        dimensions: '۱۸m × ۸m × ۶m',
        accuracy: 'engineering-standard',
      },
    ],
    downstreamUnitIds: ['tank-farm', 'loading-terminal'],
  },
  'sulfur-recovery': {
    id: 'sulfur-recovery',
    code: 'UNIT-600',
    name: 'واحد بازیابی گوگرد و تصفیه گاز اسیدی (SRU)',
    shortName: 'بازیابی گوگرد',
    category: 'process',
    summary:
      'بازیافت بیش از ۹۹٫۸٪ گوگرد از گازهای ترش H₂S با فرآیند کلاوس سه‌مرحله‌ای، بویلر بازیافت حرارت، واحد تصفیه گاز دم (TGTU) و دودکش زباله‌سوز حرارتی.',
    throughputBpd: 460,
    accuracyTier: 'engineering-standard',
    accuracySummary:
      'کوره احتراق حرارتی کلاوس، بویلر لوله‌آتشین، سه مبدل کاتالیستی افقی و دودکش ۴۲ متری زباله‌سوز مطابق پیکربندی استاندارد واحدهای SRU مدل‌سازی شده است.',
    cameraPosition: [168, 38, 30],
    cameraTarget: [148, 12, -56],
    anchorPosition: [148, 42, -56],
    padBounds: { minX: 124, maxX: 172, minZ: -98, maxZ: -16 },
    metrics: [
      { label: 'تولید گوگرد عنصری', baseValue: 462, decimals: 0, jitterPct: 0.006, unit: 'تن/روز', nominalRange: '۴۲۰–۵۰۰ تن/روز' },
      { label: 'بازده بازیابی گوگرد', baseValue: 99.84, decimals: 2, jitterPct: 0.001, unit: '%', nominalRange: '≥ ۹۹.۸%' },
      { label: 'کوره حرارتی کلاوس', baseValue: 1185, decimals: 0, jitterPct: 0.004, unit: '°C', nominalRange: '۱۱۰۰–۱۲۵۰ °C' },
      { label: 'تولید بخار فشار بالا', baseValue: 48.2, decimals: 1, jitterPct: 0.007, unit: 'تن/ساعت', nominalRange: '۴۲–۵۴ t/h' },
    ],
    subAssemblies: [
      {
        name: 'راکتور حرارتی کلاوس و بویلر بازیافت (F-601)',
        tag: 'F-601',
        modelingMethod: 'بدنه نسوز استوانه‌ای + بویلر افقی متصل',
        dimensions: 'Ø ۳.۲m × ۱۸m طول',
        accuracy: 'engineering-standard',
      },
      {
        name: 'سه مبدل کاتالیستی کلاوس (R-601..603)',
        tag: 'R-601..603',
        modelingMethod: 'مخازن افقی ایزوله‌شده روی اسکلت فولادی',
        dimensions: '۳ × Ø ۲.۶m × ۱۰m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'دودکش زباله‌سوز حرارتی (INC-601)',
        tag: 'INC-601',
        modelingMethod: 'برج دودکش ۴۲ متری + سکو + چراغ دکل',
        dimensions: 'Ø ۲.۸m × ۴۲m ارتفاع',
        accuracy: 'engineering-standard',
      },
    ],
    downstreamUnitIds: ['utilities-flare'],
  },
  'tank-farm': {
    id: 'tank-farm',
    code: 'UNIT-400',
    name: 'مزرعه مخازن ذخیره نفت خام و فرآورده‌ها',
    shortName: 'مزرعه مخازن',
    category: 'storage',
    summary:
      'پایانه بزرگ ذخیره‌سازی با ظرفیت اسمی ۲٫۴ میلیون بشکه شامل ۶ مخزن سقف شناور نفت خام، ۶ مخزن سقف مخروطی فرآورده، ۴ مخزن کروی LPG و ۴ بولت تحت فشار داخل دایک ایمنی.',
    throughputBpd: 305000,
    accuracyTier: 'engineering-standard',
    accuracySummary:
      'تناسبات مخازن API 650، رینگ‌های بادگیر، سقف‌های شناور با پونتون و پلکان مارپیچ به‌همراه دیواره‌های حوضچه مهار ثانویه (NFPA 30 با ظرفیت ۱۱۰٪) با دقت مهندسی ساخته شده‌اند.',
    cameraPosition: [-158, 52, 156],
    cameraTarget: [-102, 6, 65],
    anchorPosition: [-102, 22, 65],
    padBounds: { minX: -172, maxX: -32, minZ: 18, maxZ: 112 },
    metrics: [
      { label: 'موجودی کل مخازن', baseValue: 2420000, decimals: 0, jitterPct: 0.001, unit: 'بشکه', nominalRange: 'ظرفیت ۲.۸M' },
      { label: 'ذخیره نفت خام', baseValue: 1380000, decimals: 0, jitterPct: 0.002, unit: 'بشکه', nominalRange: '۶ مخزن EFR' },
      { label: 'فشار کروی‌های LPG', baseValue: 18.4, decimals: 1, jitterPct: 0.007, unit: 'bar', nominalRange: '۱۶–۲۰ bar' },
      { label: 'ظرفیت مهار دایک', baseValue: 115, decimals: 0, jitterPct: 0, unit: '%', nominalRange: 'NFPA 30 ≥ ۱۱۰%' },
    ],
    subAssemblies: [
      {
        name: '۶ مخزن سقف شناور نفت خام (TK-401..406)',
        tag: 'TK-401..406',
        modelingMethod: 'پوسته جوشی + سقف پونتون + نردبان غلطان + فوم',
        dimensions: '۶ × Ø ۲۰m × ۱۲m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: '۶ مخزن سقف مخروطی فرآورده (TK-407..412)',
        tag: 'TK-407..412',
        modelingMethod: 'سقف مخروطی + رینگ بادگیر + پلکان پیرامونی',
        dimensions: '۶ × Ø ۱۵m × ۱۱m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: '۴ مخزن کروی گاز مایع LPG (SP-401..404)',
        tag: 'SP-401..404',
        modelingMethod: 'کره تحت فشار روی ۸ پایه لوله‌ای مهارشده',
        dimensions: '۴ × Ø ۱۰m × ۱۴m ارتفاع',
        accuracy: 'engineering-standard',
      },
      {
        name: '۴ بولت افقی پروپان و دایک بتنی (V-401..404)',
        tag: 'V-401..404',
        modelingMethod: 'بولت کپسولی + حوضچه مهار ثانویه تقسیم‌بندی‌شده',
        dimensions: '۴ × Ø ۳.۲m × ۱۴m طول',
        accuracy: 'engineering-standard',
      },
    ],
    downstreamUnitIds: ['cdu-vdu', 'loading-terminal'],
  },
  'loading-terminal': {
    id: 'loading-terminal',
    code: 'UNIT-800',
    name: 'پایانه بارگیری جاده‌ای و خط ریلی ارسال فرآورده',
    shortName: 'پایانه بارگیری و ریلی',
    category: 'storage',
    summary:
      'ایستگاه بارگیری پرسرعت تانکرهای جاده‌ای با ۶ جزیره بارگیری مسقف و خط ریلی مجهز به واگن‌های مخزن‌دار برای ارسال بنزین، گازوئیل و LPG به شبکه توزیع.',
    throughputBpd: 195000,
    accuracyTier: 'conceptual-layout',
    accuracySummary:
      'سازه سایبان بارگیری بازوهای مفصلی، تانکرهای عبوری فعال در جاده، باسکول کنترل و ریل قطار مخزن‌دار به‌صورت بازسازی مفهومی جهت نمایش کامل زنجیره ارسال طراحی شده است.',
    cameraPosition: [10, 34, 146],
    cameraTarget: [11, 6, 65],
    anchorPosition: [11, 18, 65],
    padBounds: { minX: -20, maxX: 42, minZ: 18, maxZ: 112 },
    metrics: [
      { label: 'ظرفیت بارگیری روزانه', baseValue: 195000, decimals: 0, jitterPct: 0.005, unit: 'بشکه/روز', nominalRange: '۱۸۰k–۲۱۰k' },
      { label: 'سکوهای فعال تانکر', baseValue: 6, decimals: 0, jitterPct: 0, unit: 'سکوی فعال', nominalRange: '۶ جزیره' },
      { label: 'واگن‌های خط ریلی', baseValue: 12, decimals: 0, jitterPct: 0, unit: 'واگن مخزن‌دار', nominalRange: 'قطار ۱۲ واگنی' },
      { label: 'فشار پمپ ارسال', baseValue: 9.8, decimals: 1, jitterPct: 0.009, unit: 'bar', nominalRange: '۸.۵–۱۱ bar' },
    ],
    subAssemblies: [
      {
        name: 'سازه سقفی و ۶ جزیره بارگیری تانکر (LD-801)',
        tag: 'LD-801',
        modelingMethod: 'سایبان ورق موج‌دار + بازوهای بارگیری + تانکرها',
        dimensions: '۳۶m × ۱۸m × ۷.۵m',
        accuracy: 'conceptual-layout',
      },
      {
        name: 'خط ریلی و قطار ۱۲ واگنی مخزن‌دار (RL-801)',
        tag: 'RL-801',
        modelingMethod: 'ریل فولادی + تراورس بتنی + واگن‌های استوانه‌ای',
        dimensions: 'طول ۹۰m × ۲ خط',
        accuracy: 'conceptual-layout',
      },
      {
        name: 'باسکول و ساختمان کنترل ارسال (WB-801)',
        tag: 'WB-801',
        modelingMethod: 'ساختمان دیسپچ + گیت ورودی/خروجی',
        dimensions: '۱۴m × ۹m × ۴.۵m',
        accuracy: 'conceptual-layout',
      },
    ],
    downstreamUnitIds: [],
  },
  'utilities-flare': {
    id: 'utilities-flare',
    code: 'UNIT-500',
    name: 'یوتیلیتی، برج‌های خنک‌کننده و سیستم فلر دوگانه',
    shortName: 'یوتیلیتی و فلر',
    category: 'site',
    summary:
      'تأمین آب خنک‌کننده مداربسته با ۲ برج خنک‌کننده ۸ سلولی و توده‌های بخار فعال، پست برق ۶۹ کیلوولت، اتاق کنترل مرکزی ضد انفجار و سیستم مشعل ایمنی با دو فلر ۶۰ و ۴۸ متری.',
    throughputBpd: 0,
    accuracyTier: 'conceptual-layout',
    accuracySummary:
      'برج‌های خنک‌کننده با پروانه دوار و توده بخار آب، دکل مشبک سه‌ضلعی فلر (API 521) و درام تفکیک مایعات مطابق استاندارد صنعتی بوده و ساختمان کنترل به‌صورت جانمایی متمرکز مدل شده است.',
    cameraPosition: [162, 56, 154],
    cameraTarget: [112, 16, 65],
    anchorPosition: [86, 22, 42],
    padBounds: { minX: 54, maxX: 172, minZ: 18, maxZ: 112 },
    metrics: [
      { label: 'گردش آب خنک‌کننده', baseValue: 68500, decimals: 0, jitterPct: 0.004, unit: 'm³/h', nominalRange: '۶۴k–۷۲k m³/h' },
      { label: 'ارتفاع فلر اصلی', baseValue: 60.0, decimals: 1, jitterPct: 0, unit: 'متر', nominalRange: 'دکل API 521' },
      { label: 'بار مصرف برق مجتمع', baseValue: 86.4, decimals: 1, jitterPct: 0.006, unit: 'MW', nominalRange: '۸۰–۹۵ MW' },
      { label: 'دمای آب برگشتی', baseValue: 29.2, decimals: 1, jitterPct: 0.005, unit: '°C', nominalRange: '۲۷–۳۲ °C' },
    ],
    subAssemblies: [
      {
        name: 'دو برج خنک‌کننده ۸ سلولی فعال (CT-501/502)',
        tag: 'CT-501/502',
        modelingMethod: 'بدنه لوورداری + ۸ شراد + پروانه دوار + بخار متحرک',
        dimensions: '۲ × ۲۴m × ۱۱m × ۹.۵m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'دکل فلر اصلی ۶۰ متری و فلر گاز اسیدی ۴۸ متری',
        tag: 'FL-501/502',
        modelingMethod: 'دکل خرپایی سه‌ضلعی + سیل مولکولی + شعله زنده',
        dimensions: 'ارتفاع ۶۰m و ۴۸m',
        accuracy: 'engineering-standard',
      },
      {
        name: 'پست برق ۶۹ کیلوولت و اتاق کنترل مرکزی',
        tag: 'SUB/CCB-501',
        modelingMethod: '۴ ترانس قدرت پره‌دار + ساختمان کنترل ضد انفجار',
        dimensions: '۳۴m × ۲۵m منطقه یوتیلیتی',
        accuracy: 'conceptual-layout',
      },
    ],
    downstreamUnitIds: [],
  },
};

export const REFINERY_UNIT_LIST: RefineryUnitSpec[] = [
  REFINERY_UNITS['cdu-vdu'],
  REFINERY_UNITS.fcc,
  REFINERY_UNITS['hydro-reformer'],
  REFINERY_UNITS.alkylation,
  REFINERY_UNITS['sulfur-recovery'],
  REFINERY_UNITS['tank-farm'],
  REFINERY_UNITS['loading-terminal'],
  REFINERY_UNITS['utilities-flare'],
];

export const PROCESS_STREAMS: ProcessStreamSpec[] = [
  {
    id: 'crude-charge',
    name: 'شارژ نفت خام نمک‌زدایی‌شده',
    fromUnit: 'tank-farm',
    toUnit: 'cdu-vdu',
    colorHex: 0xf59e0b,
    cssColor: '#f59e0b',
    flowRateBpd: 305000,
    temperatureC: 52,
    waypoints: [
      [-115, 2.2, 42],
      [-90, 2.4, 20],
      [-86, 5.2, 2.0],
      [-132, 5.2, 2.0],
      [-132, 3.6, -24],
    ],
  },
  {
    id: 'vgo-feed',
    name: 'خوراک نفت‌گاز سنگین خلأ (VGO)',
    fromUnit: 'cdu-vdu',
    toUnit: 'fcc',
    colorHex: 0xea580c,
    cssColor: '#ea580c',
    flowRateBpd: 96000,
    temperatureC: 318,
    waypoints: [
      [-112, 6.8, -42],
      [-104, 6.8, -1.5],
      [-56, 6.8, -1.5],
      [-56, 6.8, -32],
    ],
  },
  {
    id: 'naphtha-feed',
    name: 'نفتای سبک و سنگین به رفرمر',
    fromUnit: 'cdu-vdu',
    toUnit: 'hydro-reformer',
    colorHex: 0x38bdf8,
    cssColor: '#38bdf8',
    flowRateBpd: 78000,
    temperatureC: 146,
    waypoints: [
      [-136, 8.6, -50],
      [-118, 8.6, 0.2],
      [14, 8.6, 0.2],
      [14, 5.8, -30],
    ],
  },
  {
    id: 'alkylate-stream',
    name: 'جریان الفین به واحد آلکیلاسیون',
    fromUnit: 'fcc',
    toUnit: 'alkylation',
    colorHex: 0xa855f7,
    cssColor: '#a855f7',
    flowRateBpd: 34500,
    temperatureC: 46,
    waypoints: [
      [-42, 6.8, -34],
      [-42, 6.8, 1.4],
      [82, 6.8, 1.4],
      [82, 5.5, -28],
    ],
  },
  {
    id: 'product-rundown',
    name: 'ارسال فرآورده نهایی به مخازن و پایانه',
    fromUnit: 'hydro-reformer',
    toUnit: 'loading-terminal',
    colorHex: 0x10b981,
    cssColor: '#10b981',
    flowRateBpd: 195000,
    temperatureC: 38,
    waypoints: [
      [86, 5.2, -26],
      [86, 5.2, -0.5],
      [12, 5.2, -0.5],
      [12, 4.2, 34],
      [-55, 2.5, 68],
    ],
  },
  {
    id: 'sour-gas-sru',
    name: 'گاز ترش به واحد گوگردزدایی',
    fromUnit: 'hydro-reformer',
    toUnit: 'sulfur-recovery',
    colorHex: 0xfacc15,
    cssColor: '#facc15',
    flowRateBpd: 14200,
    temperatureC: 68,
    waypoints: [
      [26, 8.6, -42],
      [26, 8.6, -2.0],
      [144, 8.6, -2.0],
      [144, 5.0, -34],
    ],
  },
  {
    id: 'flare-relief',
    name: 'هدر جمع‌آوری گاز مشعل و ایمنی',
    fromUnit: 'fcc',
    toUnit: 'utilities-flare',
    colorHex: 0xf43f5e,
    cssColor: '#f43f5e',
    flowRateBpd: 6800,
    temperatureC: 94,
    waypoints: [
      [-48, 8.6, -48],
      [-48, 8.6, 2.2],
      [68, 8.6, 2.2],
      [68, 7.2, 88],
      [148, 4.6, 94],
    ],
  },
];

export const ENTRANCE_CAMERA = {
  position: [-36, 9.5, 152] as [number, number, number],
  target: [-26, 5.2, 127.5] as [number, number, number],
};

export const AERIAL_CAMERA = {
  position: [-14, 245, 198] as [number, number, number],
  target: [0, 0, 8] as [number, number, number],
};

export const GROUND_CAMERA = {
  position: [-156, 3.2, 10.5] as [number, number, number],
  target: [-45, 8.0, -28] as [number, number, number],
};

export const TOUR_STOPS: TourStopSpec[] = [
  {
    id: 'tour-entrance',
    focusId: 'entrance',
    unitId: null,
    title: 'دروازه ورودی پالایشگاه نفت آفتاب',
    narration:
      'نقطه آغاز بازدید از پالایشگاه نفت آفتاب با ظرفیت ۳۰۵٬۰۰۰ بشکه در روز؛ کنترل تردد ناوگان تانکرها و نیروهای عملیاتی در گیت مرکزی.',
    cameraPosition: [-35, 9.2, 151],
    cameraTarget: [-26, 5.0, 127.5],
  },
  {
    id: 'tour-cdu',
    focusId: 'cdu-vdu',
    unitId: 'cdu-vdu',
    title: 'واحد تقطیر اتمسفر و خلأ دو ردیفه (UNIT-100)',
    narration:
      'نفت خام پس از نمک‌زدایی و پیش‌گرمایش در ۱۶ مبدل و ۴ کوره جعبه‌ای، در برج‌های ۳۶ متری به برش‌های سبک و سنگین تفکیک می‌شود.',
    cameraPosition: [-156, 46, 36],
    cameraTarget: [-131, 14, -58],
  },
  {
    id: 'tour-fcc',
    focusId: 'fcc',
    unitId: 'fcc',
    title: 'مجتمع کراکینگ کاتالیستی سیال (UNIT-200)',
    narration:
      'تبدیل نفت‌گاز سنگین خلأ (VGO) به بنزین با اکتان بالا در راکتور و احیاگر کاتالیستی مستقر در اسکلت مهاربندی‌شده ۲۲ متری.',
    cameraPosition: [-36, 42, 34],
    cameraTarget: [-54, 15, -56],
  },
  {
    id: 'tour-reformer',
    focusId: 'hydro-reformer',
    unitId: 'hydro-reformer',
    title: 'هیدروتریتر و رفرمینگ کاتالیستی (UNIT-300)',
    narration:
      'گوگردزدایی هیدروژنی از نفتا در قطار ۶ راکتور خطی، تولید رفورمیت بااکتان و تامین هیدروژن خالص برای واحدهای پایین‌دستی.',
    cameraPosition: [34, 38, 36],
    cameraTarget: [16, 12, -56],
  },
  {
    id: 'tour-alkylation',
    focusId: 'alkylation',
    unitId: 'alkylation',
    title: 'واحد آلکیلاسیون و ایزومریزاسیون (UNIT-700)',
    narration:
      'تولید سوخت پاک یورو ۵ با برج ایزواستریپر ۳۶ متری و بانک کندانسورهای هوایی مجهز به ۶ پروانه خنک‌کننده فعال.',
    cameraPosition: [98, 40, 32],
    cameraTarget: [85, 13, -56],
  },
  {
    id: 'tour-sru',
    focusId: 'sulfur-recovery',
    unitId: 'sulfur-recovery',
    title: 'واحد بازیابی گوگرد و زباله‌سوز (UNIT-600)',
    narration:
      'بازیافت ۹۹٫۸٪ گوگرد از گازهای ترش در کوره کلاوس و سه مبدل کاتالیستی پیش از هدایت ایمن به دودکش ۴۲ متری.',
    cameraPosition: [168, 38, 30],
    cameraTarget: [148, 12, -56],
  },
  {
    id: 'tour-tank-farm',
    focusId: 'tank-farm',
    unitId: 'tank-farm',
    title: 'مزرعه مخازن و کروی‌های LPG (UNIT-400)',
    narration:
      'ظرفیت ذخیره ۲٫۴ میلیون بشکه شامل ۶ مخزن سقف شناور، ۶ مخزن فرآورده، ۴ مخزن کروی گاز مایع و ۴ بولت افقی درون دایک ایمنی.',
    cameraPosition: [-158, 52, 156],
    cameraTarget: [-102, 6, 65],
  },
  {
    id: 'tour-loading',
    focusId: 'loading-terminal',
    unitId: 'loading-terminal',
    title: 'پایانه بارگیری جاده‌ای و خط ریلی (UNIT-800)',
    narration:
      '۶ جزیره بارگیری مسقف تانکرهای جاده‌ای، باسکول کنترل و خط ریلی دوگانه با ۱۲ واگن مخزن‌دار در حال بارگیری.',
    cameraPosition: [10, 34, 146],
    cameraTarget: [11, 6, 65],
  },
  {
    id: 'tour-utilities',
    focusId: 'utilities-flare',
    unitId: 'utilities-flare',
    title: 'یوتیلیتی، برج‌های خنک‌کننده و سیستم فلر (UNIT-500)',
    narration:
      'دو برج خنک‌کننده ۸ سلولی با توده بخار فعال، پست برق ۶۹ کیلوولت، اتاق کنترل ضد انفجار و دو دکل مشعل ۶۰ و ۴۸ متری.',
    cameraPosition: [162, 56, 154],
    cameraTarget: [112, 16, 65],
  },
];

export function getCameraPreset(focusId: CameraFocusId): {
  position: [number, number, number];
  target: [number, number, number];
} {
  if (focusId === 'overview') {
    return OVERVIEW_CAMERA;
  }
  if (focusId === 'entrance') {
    return ENTRANCE_CAMERA;
  }
  if (focusId === 'aerial') {
    return AERIAL_CAMERA;
  }
  if (focusId === 'ground') {
    return GROUND_CAMERA;
  }
  const unit = REFINERY_UNITS[focusId];
  return {
    position: unit.cameraPosition,
    target: unit.cameraTarget,
  };
}

export function computeFacilityBalance(units: Record<RefineryUnitId, RefineryUnitSpec>): {
  totalCrudeCapacityBpd: number;
  conversionRatioPct: number;
  totalStorageBarrels: number;
  verifiedUnitCount: number;
  conceptualUnitCount: number;
} {
  const crude = units['cdu-vdu'].throughputBpd;
  const fcc = units.fcc.throughputBpd;
  const reformer = units['hydro-reformer'].throughputBpd;
  const alkylation = units.alkylation.throughputBpd;
  const conversionRatioPct =
    crude > 0 ? Number((((fcc + reformer + alkylation) / crude) * 100).toFixed(1)) : 0;

  let verifiedUnitCount = 0;
  let conceptualUnitCount = 0;
  for (const unit of Object.values(units)) {
    if (unit.accuracyTier === 'engineering-standard') {
      verifiedUnitCount += 1;
    } else {
      conceptualUnitCount += 1;
    }
  }

  return {
    totalCrudeCapacityBpd: crude,
    conversionRatioPct,
    totalStorageBarrels: 2420000,
    verifiedUnitCount,
    conceptualUnitCount,
  };
}

export const ENGINEERING_DOCS: DocEntry[] = [
  {
    id: 'accuracy',
    title: 'یادداشت‌های دقت مهندسی و بازسازی مفهومی',
    subtitle: 'تفکیک استانداردهای معتبر مهندسی پالایشگاه از بخش‌های بازسازی مفهومی',
    sections: [
      {
        heading: 'بخش‌های منطبق بر استانداردهای مهندسی',
        bullets: [
          'نسبت ارتفاع به قطر برج‌های تقطیر، کلاهک‌های بیضوی ۲:۱، رینگ‌های تقویتی و پلکان‌های مارپیچ بر پایه استانداردهای ASME Section VIII و API طراحی شده‌اند.',
          'ساختار عمودی راکتور و احیاگر واحد FCCU، لوله‌های U-شکل انتقال کاتالیست و سازه خرپایی X-Braced متناسب با آیرودینامیک واقعی واحدهای کراکینگ است.',
          'مخازن نفت خام سقف شناور (API 650)، کروی‌های تحت فشار LPG با ۸ پایه مهاربندی‌شده و دیواره‌های مهار ثانویه (NFPA 30 با ظرفیت ۱۱۰٪) مطابق کدهای ایمنی پایانه مدل‌سازی شده‌اند.',
          'پایپ‌رک سه طبقه سراسری، دکل مشعل‌های ۶۰ و ۴۸ متری (API 521) و درام تفکیک مایعات با فاصله ایمن از واحدهای فرآیندی جانمایی شده‌اند.',
        ],
      },
      {
        heading: 'بازسازی مفهومی سایت و مقیاس پالایشگاه نفت آفتاب',
        bullets: [
          'پالایشگاه نفت آفتاب (۳۰۵٬۰۰۰ بشکه در روز) یک پالایشگاه یکپارچه مفهومی در گستره ۳۸۰ × ۲۶۰ متر است و اسکن فتوگرامتریک یک سایت خاص نیست.',
          'فواصل آتش‌نشانی بین پَدهای فرآیندی (۱۲ متر) و محور مرکزی پایپ‌رک (۳۴ متر) به‌گونه‌ای فشرده‌سازی شده تا تمام ۸ مجتمع و دروازه ورودی در یک نمای سه‌بعدی روان قابل رصد باشند.',
          'پرسنل عملیاتی، تانکرهای جاده‌ای و خط ریلی با تمرکز بر خوانایی و تحرک زنده در سطح سایت مدل‌سازی شده‌اند.',
        ],
      },
    ],
  },
  {
    id: 'catalog',
    title: 'کاتالوگ دارایی‌های سه‌بعدی صنعتی',
    subtitle: 'فهرست ماژول‌های رویه‌ای Three.js و کتابخانه متریال‌های PBR',
    sections: [
      {
        heading: 'مجموعه واحدهای فرآیندی، زیرساخت و پرسنل',
        bullets: [
          'واحد تقطیر اتمسفر و خلأ دو ردیفه (buildCduVduUnit.ts) — چهار برج تقطیر تا ارتفاع ۳۶ متر، ۴ کوره جعبه‌ای، ۱۶ مبدل پوسته و لوله، درام نمک‌زدا و کندانسور خلأ.',
          'مجتمع FCCU (buildFccUnit.ts) — سازه ۲۲ متری با مهاربندی قطری، احیاگر، راکتور رایزِر، برج تفکیک اصلی ۳۲ متری، سیلوهای کاتالیست و کمپرسور گاز تر.',
          'هیدروتریتر و رفرمر (buildHydroReformerUnit.ts) — قطار ۶ راکتور خطی، ۲ کوره چندسلولی، سالن کمپرسور هیدروژن با جرثقیل سقفی و برج‌های تثبیت.',
          'واحد آلکیلاسیون و گوگردزدایی (buildAlkylationUnit.ts / buildSulfurUnit.ts) — برج ایزواستریپر ۳۶ متری، کندانسورهای هوایی با فن فعال، کوره کلاوس و دودکش زباله‌سوز ۴۲ متری.',
          'مزرعه مخازن، پایانه بارگیری، دروازه ورودی و یوتیلیتی — ۱۲ مخزن بزرگ، ۴ کروی LPG، خط ریلی ۱۲ واگنی، گیت و تابلو نورانی «پالایشگاه نفت آفتاب»، ۲ برج خنک‌کننده با بخار متحرک و ۲ دکل فلر شعله‌ور.',
          'تیم پرسنل و مهندسان فعال (buildPersonnel.ts) — ۱۸ نیروی ایمنی و بهره‌برداری با لباس شب‌نما و کلاه ایمنی در حال گشت‌زنی و بازرسی تجهیزات.',
        ],
      },
      {
        heading: 'بهینه‌سازی گرافیکی و متریال‌های رویه‌ای',
        bullets: [
          'بافت‌های CanvasTexture در حافظه (بدون فایل خارجی) شامل تابلو فارسی «پالایشگاه نفت آفتاب»، روکش آلومینیوم پرچ‌دار، بتن درزدار، آسفالت خط‌کشی‌شده و ورق موج‌دار.',
          'بهره‌گیری از InstancedMesh برای پله‌های مارپیچ، گاردریل‌ها، فنس پیرامونی، توده بخار و پالس‌های جریان فرآیندی.',
        ],
      },
    ],
  },
  {
    id: 'status',
    title: 'وضعیت فنی و معماری پروژه',
    subtitle: 'فاز توسعه، قابلیت‌های فعال و معیارهای کارایی',
    sections: [
      {
        heading: 'قابلیت‌های پیاده‌سازی‌شده و فعال',
        bullets: [
          'موتور رندر Three.js با تشخیص خودکار Software WebGL، نورپردازی محیطی PMREM، حالت پیش‌فرض شیفت شب و چرخه رندر هوشمند.',
          'حالت عملیاتی زنده: جریان پالس فرآیندی در ۷ خط لوله، چرخش ۱۴ پروانه فن، توده بخار صعودی برج‌های خنک‌کننده، شعله دو فلر، تردد ۳ تانکر و ۱۸ پرسنل فعال در محوطه.',
          'تور گردشگری هوشمند ۹ ایستگاهی با پرواز نرم دوربین از دروازه ورودی پالایشگاه نفت آفتاب تا تمامی واحدهای فرآیندی.',
        ],
      },
      {
        heading: 'کنترل کیفیت و آزمون‌های خودکار',
        bullets: [
          'آزمون‌های واحد node:test جهت تایید بالانس جرم، حریم ۱۲ متری بین پَدها، محاسبات پله مارپیچ و ارتفاع سطح زمین.',
          'ممیزی بصری در مرورگر کرومیوم برای نمای شیفت شب خلوت، تور گردشگری، منوی تنظیمات و نمای موبایل.',
        ],
      },
    ],
  },
];
