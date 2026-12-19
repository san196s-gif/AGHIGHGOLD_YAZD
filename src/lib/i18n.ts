import type { LocaleCode } from '../types/jewelry';

export interface Dictionary {
  dir: 'ltr' | 'rtl';
  langName: string;
  nav: {
    collections: string;
    atelier3d: string;
    tryOn: string;
    aiStudio: string;
    admin: string;
    bag: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    semanticBtn: string;
    all: string;
    bangles: string;
    rings: string;
    necklaces: string;
    earrings: string;
    collars: string;
    inspect3d: string;
    addToBag: string;
    inStock: string;
    outOfStock: string;
  };
  atelier: {
    title: string;
    subtitle: string;
    purity: string;
    metalColor: string;
    finish: string;
    gemstone: string;
    lighting: string;
    engraving: string;
    saveConfig: string;
    addToBag: string;
    exportPng: string;
    hideControls: string;
    showControls: string;
    disclaimer: string;
  };
  craft: {
    title: string;
    body: string;
    detail1Label: string;
    detail1Val: string;
    detail2Label: string;
    detail2Val: string;
    detail3Label: string;
    detail3Val: string;
  };
  bag: {
    title: string;
    empty: string;
    subtotal: string;
    checkout: string;
    checkoutNotice: string;
    remove: string;
  };
  assistant: {
    open: string;
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
  };
}

export const DICTIONARIES: Record<LocaleCode, Dictionary> = {
  en: {
    dir: 'ltr',
    langName: 'EN',
    nav: {
      collections: 'Collections',
      atelier3d: '3D Atelier',
      tryOn: 'Try-On',
      aiStudio: 'AI Studio',
      admin: 'Admin',
      bag: 'Bag',
    },
    hero: {
      kicker: 'Contemporary Persian Fine Jewelry',
      title: 'Sculpted Gold. Living Light.',
      subtitle:
        'Explore handcrafted 18K–22K gold and carnelian agate pieces in real-time 3D, refine every surface finish, and commission bespoke briefs with our studio assistant.',
      primaryCta: 'Enter 3D Atelier',
      secondaryCta: 'Explore Collections',
    },
    catalog: {
      title: 'Signature Collections',
      subtitle: 'Select any piece to inspect its real-time 3D form, metallurgical breakdown, and finish options.',
      searchPlaceholder: 'Search SKU, metal, gemstone, or describe what you seek...',
      semanticBtn: 'AI Search',
      all: 'All',
      bangles: 'Bangles',
      rings: 'Rings',
      necklaces: 'Necklaces',
      earrings: 'Earrings',
      collars: 'Collars',
      inspect3d: 'Inspect in 3D',
      addToBag: 'Add to Bag',
      inStock: 'Available',
      outOfStock: 'Out of Stock',
    },
    atelier: {
      title: 'Interactive 3D Atelier',
      subtitle: 'Physically based metal & stone inspection with live pricing.',
      purity: 'Alloy Purity',
      metalColor: 'Gold Tone',
      finish: 'Surface Finish',
      gemstone: 'Center Stone',
      lighting: 'Studio Light',
      engraving: 'Interior Engraving',
      saveConfig: 'Save Configuration',
      addToBag: 'Add Configured Piece',
      exportPng: 'Snapshot',
      hideControls: 'Hide Controls',
      showControls: 'Show Controls',
      disclaimer:
        'PBR visualization provides visual guidance only; exact alloy luster varies with lighting and display calibration.',
    },
    craft: {
      title: 'Forged in Obsidian, Finished by Hand',
      body: 'Every AGHIGH silhouette bridges geometric Persian proportion with modern precision casting. Satin channels, chamfered mirror rails, and hand-set carnelian agate stones are calibrated gram-by-gram against transparent reference gold rates.',
      detail1Label: 'Gold Standards',
      detail1Val: '18K · 21K · 22K · PT950',
      detail2Label: 'Surface Finishes',
      detail2Val: 'Mirror · Satin · Engraved',
      detail3Label: 'Center Stones',
      detail3Val: 'Aghigh · Diamond · Sapphire',
    },
    bag: {
      title: 'Your Bag',
      empty: 'Your bag is currently empty.',
      subtotal: 'Estimated Total',
      checkout: 'Reserve Order',
      checkoutNotice: 'Payment gateway credentials are not yet connected. Submitting creates a verified pending_payment order in Firestore without charging any card.',
      remove: 'Remove',
    },
    assistant: {
      open: 'Concierge',
      title: 'AGHIGH Concierge',
      subtitle: 'Live catalog-aware jewelry advisor',
      placeholder: 'Ask about purity, sizing, pricing, or pieces...',
      send: 'Send',
    },
  },
  fa: {
    dir: 'rtl',
    langName: 'فا',
    nav: {
      collections: 'مجموعه‌ها',
      atelier3d: 'آتلیه سه‌بعدی',
      tryOn: 'پرو مجازی',
      aiStudio: 'استودیو هوش مصنوعی',
      admin: 'مدیریت',
      bag: 'سبد خرید',
    },
    hero: {
      kicker: 'جواهرات مدرن ایرانی',
      title: 'طلای مجسمه‌وار. نور زنده.',
      subtitle:
        'آثار دست‌ساز طلای ۱۸ تا ۲۲ عیار و عقیق را به‌صورت سه‌بعدی و لحظه‌ای بررسی کنید، پرداخت سطح را تغییر دهید و طرح اختصاصی خود را بسازید.',
      primaryCta: 'ورود به آتلیه سه‌بعدی',
      secondaryCta: 'مشاهده مجموعه‌ها',
    },
    catalog: {
      title: 'مجموعه‌های شاخص',
      subtitle: 'برای مشاهده مدل سه‌بعدی، مشخصات عیار و قیمت شفاف، هر قطعه را انتخاب کنید.',
      searchPlaceholder: 'جستجو با کد محصول، عیار، نگین یا توصیف طبیعی...',
      semanticBtn: 'جستجوی هوشمند',
      all: 'همه',
      bangles: 'النگو و دستبند',
      rings: 'انگشتر',
      necklaces: 'گردنبند',
      earrings: 'گوشواره',
      collars: 'طوق',
      inspect3d: 'بررسی سه‌بعدی',
      addToBag: 'افزودن به سبد',
      inStock: 'موجود',
      outOfStock: 'ناموجود',
    },
    atelier: {
      title: 'آتلیه تعاملی سه‌بعدی',
      subtitle: 'نمایش PBR فلزات و سنگ‌ها همراه با محاسبه لحظه‌ای قیمت.',
      purity: 'عیار فلز',
      metalColor: 'رنگ طلا',
      finish: 'پرداخت سطح',
      gemstone: 'سنگ مرکزی',
      lighting: 'نورپردازی استودیو',
      engraving: 'حکاکی داخلی',
      saveConfig: 'ذخیره تنظیمات',
      addToBag: 'افزودن قطعه سفارشی',
      exportPng: 'تصویر خروجی',
      hideControls: 'مخفی کردن پنل',
      showControls: 'نمایش پنل',
      disclaimer:
        'نمایش سه‌بعدی صرفاً برای بررسی بصری است؛ رنگ دقیق طلا بسته به نور محیط و نمایشگر تفاوت دارد.',
    },
    craft: {
      title: 'ساخته‌شده بر بستر ابسیدین، پرداخت دست‌ساز',
      body: 'هر اثر عقیق ترکیبی از تناسبات هندسی ایرانی و ریخته‌گری دقیق معاصر است. قیمت نهایی بر اساس وزن، عیار و نرخ مرجع ثبت‌شده توسط مدیر محاسبه می‌شود.',
      detail1Label: 'استاندارد عیار',
      detail1Val: '18K · 21K · 22K · PT950',
      detail2Label: 'پرداخت سطح',
      detail2Val: 'آینه‌ای · ساتن · حکاکی',
      detail3Label: 'سنگ‌های شاخص',
      detail3Val: 'عقیق · الماس · یاقوت کبود',
    },
    bag: {
      title: 'سبد خرید',
      empty: 'سبد خرید شما خالی است.',
      subtotal: 'جمع کل تخمینی',
      checkout: 'ثبت رزرو سفارش',
      checkoutNotice: 'درگاه پرداخت هنوز متصل نشده است. با ثبت این فرم یک سفارش واقعی در وضعیت در انتظار پرداخت ذخیره می‌شود.',
      remove: 'حذف',
    },
    assistant: {
      open: 'مشاور هوشمند',
      title: 'مشاور عقیق',
      subtitle: 'پاسخ‌گویی زنده متصل به کاتالوگ واقعی',
      placeholder: 'درباره عیار، سایز، قیمت یا محصولات بپرسید...',
      send: 'ارسال',
    },
  },
  de: {
    dir: 'ltr',
    langName: 'DE',
    nav: {
      collections: 'Kollektionen',
      atelier3d: '3D-Atelier',
      tryOn: 'Anprobe',
      aiStudio: 'KI-Studio',
      admin: 'Verwaltung',
      bag: 'Tasche',
    },
    hero: {
      kicker: 'Zeitgenössischer Persischer Feinschmuck',
      title: 'Geformtes Gold. Lebendiges Licht.',
      subtitle:
        'Entdecken Sie handgefertigte 18K–22K Gold- und Karneol-Achat-Kreationen in Echtzeit-3D, verfeinern Sie jede Oberfläche und entwerfen Sie individuelle Briefs.',
      primaryCta: '3D-Atelier öffnen',
      secondaryCta: 'Kollektionen ansehen',
    },
    catalog: {
      title: 'Signatur-Kollektionen',
      subtitle: 'Wählen Sie ein Stück für die interaktive 3D-Ansicht und transparente Preiskalkulation.',
      searchPlaceholder: 'Suche nach SKU, Goldton, Edelstein oder Beschreibung...',
      semanticBtn: 'KI-Suche',
      all: 'Alle',
      bangles: 'Armreife',
      rings: 'Ringe',
      necklaces: 'Halsketten',
      earrings: 'Ohrringe',
      collars: 'Colliers',
      inspect3d: 'In 3D ansehen',
      addToBag: 'In die Tasche',
      inStock: 'Verfügbar',
      outOfStock: 'Nicht verfügbar',
    },
    atelier: {
      title: 'Interaktives 3D-Atelier',
      subtitle: 'PBR-Materialinspektion mit dynamischer Preisberechnung.',
      purity: 'Feingehalt',
      metalColor: 'Goldton',
      finish: 'Oberfläche',
      gemstone: 'Edelstein',
      lighting: 'Studiolicht',
      engraving: 'Innengravur',
      saveConfig: 'Konfiguration speichern',
      addToBag: 'Konfiguration hinzufügen',
      exportPng: 'Schnappschuss',
      hideControls: 'Steuerung ausblenden',
      showControls: 'Steuerung zeigen',
      disclaimer:
        'PBR-Darstellung dient nur als visuelle Orientierung; der exakte Goldton hängt von Monitor und Licht ab.',
    },
    craft: {
      title: 'Aus Obsidian geformt, von Hand vollendet',
      body: 'Jede Silhouette verbindet geometrische persische Proportionen mit moderner Gusspräzision und transparenter Kalkulation auf Basis hinterlegter Goldreferenzkurse.',
      detail1Label: 'Goldstandards',
      detail1Val: '18K · 21K · 22K · PT950',
      detail2Label: 'Oberflächen',
      detail2Val: 'Spiegel · Satin · Graviert',
      detail3Label: 'Edelsteine',
      detail3Val: 'Aghigh · Diamant · Saphir',
    },
    bag: {
      title: 'Ihre Tasche',
      empty: 'Ihre Einkaufstasche ist leer.',
      subtotal: 'Geschätzte Summe',
      checkout: 'Bestellung reservieren',
      checkoutNotice: 'Es ist noch kein Zahlungsdienst verbunden. Die Bestellung wird ohne Kartenbelastung als pending_payment gespeichert.',
      remove: 'Entfernen',
    },
    assistant: {
      open: 'Concierge',
      title: 'AGHIGH Concierge',
      subtitle: 'Live-Katalog-Beratung',
      placeholder: 'Fragen zu Reinheit, Größe, Preisen oder Stücken...',
      send: 'Senden',
    },
  },
  ar: {
    dir: 'rtl',
    langName: 'عر',
    nav: {
      collections: 'المجموعات',
      atelier3d: 'استوديو ثلاثي الأبعاد',
      tryOn: 'التجربة الافتراضية',
      aiStudio: 'استوديو الذكاء',
      admin: 'الإدارة',
      bag: 'الحقيبة',
    },
    hero: {
      kicker: 'مجوهرات فاخرة معاصرة',
      title: 'ذهب منحوت. ضوء حي.',
      subtitle:
        'استكشف قطع الذهب عيار 18–22 والعقيق الفارسي بتقنية ثلاثية الأبعاد فورية، وخصص تشطيبات السطح مع مساعد التصميم.',
      primaryCta: 'دخول الاستوديو ثلاثي الأبعاد',
      secondaryCta: 'استكشاف المجموعات',
    },
    catalog: {
      title: 'المجموعات المميزة',
      subtitle: 'اختر أي قطعة لفحصها بتقنية ثلاثية الأبعاد ومراجعة تفاصيل السعر الشفاف.',
      searchPlaceholder: 'ابحث بالرمز أو العيار أو الحجر أو وصف طبيعي...',
      semanticBtn: 'بحث ذكي',
      all: 'الكل',
      bangles: 'أساور',
      rings: 'خواتم',
      necklaces: 'قلادات',
      earrings: 'أقراط',
      collars: 'أطواق',
      inspect3d: 'عرض ثلاثي الأبعاد',
      addToBag: 'إضافة للحقيبة',
      inStock: 'متوفر',
      outOfStock: 'غير متوفر',
    },
    atelier: {
      title: 'الاستوديو التفاعلي ثلاثي الأبعاد',
      subtitle: 'معاينة فيزيائية للمعادن والأحجار مع تسعير فوري.',
      purity: 'عيار الذهب',
      metalColor: 'لون الذهب',
      finish: 'تشطيب السطح',
      gemstone: 'الحجر الرئيسي',
      lighting: 'إضاءة الاستوديو',
      engraving: 'نقش داخلي',
      saveConfig: 'حفظ التخصيص',
      addToBag: 'إضافة القطعة المخصصة',
      exportPng: 'لقطة شاشة',
      hideControls: 'إخفاء الأدوات',
      showControls: 'إظهار الأدوات',
      disclaimer:
        'المعاينة ثلاثية الأبعاد إرشادية بصرياً؛ تختلف درجة لمعان الذهب حسب الإضاءة ومعايرة الشاشة.',
    },
    craft: {
      title: 'مصاغ في الأوبسيديان، مشطّب يدوياً',
      body: 'تجمع كل قطعة بين النسب الهندسية الفارسية ودقة الصياغة المعاصرة، مع تسعير شفاف يعتمد على الوزن والعيار وسعر الذهب المرجعي.',
      detail1Label: 'معايير الذهب',
      detail1Val: '18K · 21K · 22K · PT950',
      detail2Label: 'تشطيبات السطح',
      detail2Val: 'مرآة · ساتان · منقوش',
      detail3Label: 'الأحجار الكريمة',
      detail3Val: 'عقيق · ألماس · ياقوت أزرق',
    },
    bag: {
      title: 'حقيبة التسوق',
      empty: 'حقيبتك فارغة حالياً.',
      subtotal: 'الإجمالي التقديري',
      checkout: 'حجز الطلب',
      checkoutNotice: 'لم يتم ربط بوابة الدفع بعد. ينشئ الإرسال طلباً فعلياً بحالة pending_payment دون خصم أي مبلغ.',
      remove: 'إزالة',
    },
    assistant: {
      open: 'المستشار',
      title: 'مستشار عقيق',
      subtitle: 'استشارة مباشرة مرتبطة بالكتالوج',
      placeholder: 'اسأل عن العيار أو المقاسات أو الأسعار...',
      send: 'إرسال',
    },
  },
};
