import "dotenv/config";

import { createHash } from "node:crypto";

import { assertSafeSeedTarget } from "../src/config/prisma/seed-safety.js";

type CategorySeed = {
  slug: string;
  name: string;
  description: string;
  parentSlug?: string;
};

type ProductSeed = {
  slug: string;
  name: string;
  description: string;
  price: string;
  stock: number;
  categorySlug: string;
  imageCount?: number;
  status?: "DRAFT" | "PUBLISHED";
  isActive?: boolean;
};

const categories: CategorySeed[] = [
  {
    slug: "kalaye-digital",
    name: "کالای دیجیتال",
    description: "ابزارهای دیجیتال برای کار، آموزش و سرگرمی روزمره.",
  },
  {
    slug: "mobile-tablet",
    name: "موبایل و تبلت",
    description: "گوشی‌های هوشمند و تبلت‌های مناسب استفادهٔ روزانه.",
    parentSlug: "kalaye-digital",
  },
  {
    slug: "laptop-computer",
    name: "لپ‌تاپ و کامپیوتر",
    description: "تجهیزات محاسباتی برای خانه، تحصیل و کار.",
    parentSlug: "kalaye-digital",
  },
  {
    slug: "digital-accessories",
    name: "لوازم جانبی دیجیتال",
    description: "لوازم کاربردی سازگار با دستگاه‌های دیجیتال.",
    parentSlug: "kalaye-digital",
  },
  {
    slug: "khane-va-ashpazkhane",
    name: "خانه و آشپزخانه",
    description: "وسایل کاربردی و بادوام برای فضای خانه.",
  },
  {
    slug: "lavazem-ashpazkhane",
    name: "لوازم آشپزخانه",
    description: "ابزارهای آماده‌سازی و پخت‌وپز در آشپزخانه.",
    parentSlug: "khane-va-ashpazkhane",
  },
  {
    slug: "khaneye-houshmand",
    name: "خانهٔ هوشمند",
    description: "تجهیزات متصل و قابل‌کنترل برای خانه.",
    parentSlug: "khane-va-ashpazkhane",
  },
  {
    slug: "sabke-zendegi",
    name: "سبک زندگی",
    description: "کالاهای روزمره برای استفاده در خانه و بیرون.",
  },
  {
    slug: "kif-safar-varzesh",
    name: "کیف، سفر و ورزش",
    description: "لوازم قابل‌حمل برای رفت‌وآمد، سفر و فعالیت بدنی.",
    parentSlug: "sabke-zendegi",
  },
  {
    slug: "ketab-va-neveshtar",
    name: "کتاب و نوشت‌افزار",
    description: "ابزارهای نوشتن، مطالعه و برنامه‌ریزی.",
    parentSlug: "sabke-zendegi",
  },
];

function product(
  slug: string,
  name: string,
  description: string,
  price: string,
  stock: number,
  categorySlug: string,
  imageCount = 0,
  extra: Pick<ProductSeed, "status" | "isActive"> = {},
): ProductSeed {
  return {
    slug,
    name,
    description,
    price,
    stock,
    categorySlug,
    ...(imageCount ? { imageCount } : {}),
    ...extra,
  };
}

const products: ProductSeed[] = [
  // General digital goods
  product(
    "digital-ereader-noor-7",
    "کتاب‌خوان دیجیتال نور ۷",
    "کتاب‌خوان سبک با نمایشگر هفت اینچی و نور قابل تنظیم؛ مناسب مطالعه در خانه و مسیر رفت‌وآمد.",
    "12990000.00",
    12,
    "kalaye-digital",
    2,
  ),
  product(
    "digital-compact-camera-24",
    "دوربین دیجیتال کامپکت ۲۴ مگاپیکسل",
    "دوربین جمع‌وجور برای ثبت عکس‌های روزمره و سفر. همراه با بند و کابل شارژ.",
    "18750000.00",
    5,
    "kalaye-digital",
    2,
  ),
  product(
    "digital-portable-projector",
    "ویدئوپروژکتور قابل‌حمل آفتاب",
    "پروژکتور خانگی با ورودی HDMI و USB، فوکوس دستی و پایهٔ رومیزی. برای استفاده در اتاقی با نور کنترل‌شده مناسب است.",
    "24600000.00",
    3,
    "kalaye-digital",
    3,
  ),
  product(
    "digital-voice-recorder-16",
    "ضبط‌کنندهٔ صدای همراه ۱۶ گیگابایت",
    "دستگاه کوچک ضبط صدا با حافظهٔ داخلی، میکروفون داخلی و درگاه هدفون؛ مناسب جلسه و یادداشت صوتی.",
    "3850000.00",
    0,
    "kalaye-digital",
  ),

  // Mobile and tablet
  product(
    "mobile-arya-a5",
    "گوشی هوشمند آریا A5",
    "گوشی دو سیم‌کارته با نمایشگر ۶٫۵ اینچی، حافظهٔ ۱۲۸ گیگابایت و باتری مناسب استفادهٔ روزانه.",
    "18490000.00",
    9,
    "mobile-tablet",
    2,
  ),
  product(
    "mobile-darya-m30",
    "گوشی هوشمند دریا M30",
    "مدل میان‌رده با نمایشگر AMOLED، حافظهٔ ۲۵۶ گیگابایت و حسگر اثر انگشت زیر نمایشگر.",
    "27900000.00",
    4,
    "mobile-tablet",
    3,
  ),
  product(
    "tablet-roshan-10",
    "تبلت روشن ۱۰ اینچ",
    "تبلت سبک برای مطالعه، کلاس آنلاین و تماشای ویدئو؛ دارای حافظهٔ ۶۴ گیگابایت و درگاه کارت حافظه.",
    "13950000.00",
    7,
    "mobile-tablet",
    2,
  ),
  product(
    "mobile-basic-nava",
    "گوشی سادهٔ ناوا",
    "گوشی دکمه‌ای با صفحه‌کلید خوانا، رادیوی FM و باتری قابل تعویض؛ مناسب تماس‌های روزمره.",
    "2190000.00",
    0,
    "mobile-tablet",
  ),

  // Computers
  product(
    "laptop-danesh-14",
    "لپ‌تاپ دانش ۱۴ اینچ",
    "لپ‌تاپ سبک برای کارهای اداری و دانشجویی با پردازندهٔ کم‌مصرف، حافظهٔ SSD و نمایشگر مات.",
    "42900000.00",
    6,
    "laptop-computer",
    2,
  ),
  product(
    "laptop-karavan-15",
    "لپ‌تاپ کاروان ۱۵ اینچ",
    "نمایشگر بزرگ‌تر و صفحه‌کلید عددی، مناسب کارهای روزانه و صفحه‌گسترده‌ها. دارای درگاه USB-C و HDMI.",
    "56800000.00",
    3,
    "laptop-computer",
  ),
  product(
    "monitor-rah-24",
    "مانیتور راه ۲۴ اینچ",
    "نمایشگر Full HD با پایهٔ قابل تنظیم زاویه و ورودی HDMI؛ مناسب میز کار خانگی.",
    "11890000.00",
    11,
    "laptop-computer",
    2,
  ),
  product(
    "keyboard-mechanical-paya",
    "صفحه‌کلید مکانیکی پایا",
    "صفحه‌کلید سیمی با چیدمان فارسی، نور پس‌زمینهٔ ساده و کلیدهای قابل تعویض.",
    "4250000.00",
    0,
    "laptop-computer",
    2,
  ),

  // Digital accessories
  product(
    "charger-type-c-45w",
    "شارژر دیواری USB-C توان ۴۵ وات",
    "شارژر جمع‌وجور با درگاه USB-C و پشتیبانی از شارژ سریع دستگاه‌های سازگار. کابل جداگانه عرضه می‌شود.",
    "1290000.00",
    28,
    "digital-accessories",
    2,
  ),
  product(
    "powerbank-rah-20000",
    "پاوربانک راه ۲۰۰۰۰ میلی‌آمپر",
    "باتری همراه با دو خروجی USB و ورودی USB-C، نشانگر میزان شارژ و بدنهٔ مقاوم.",
    "2390000.00",
    13,
    "digital-accessories",
    2,
  ),
  product(
    "headphones-seda-wireless",
    "هدفون بی‌سیم صدا",
    "هدفون دورگوشی با اتصال بلوتوث، میکروفون داخلی و دکمه‌های کنترل موسیقی روی بدنه.",
    "3150000.00",
    8,
    "digital-accessories",
    3,
  ),
  product(
    "usb-c-hub-6port",
    "هاب USB-C شش‌درگاه",
    "هاب قابل‌حمل با HDMI، کارت‌خوان و درگاه‌های USB؛ مناسب لپ‌تاپ‌های دارای USB-C.",
    "1980000.00",
    16,
    "digital-accessories",
  ),

  // General home goods
  product(
    "home-vacuum-saba",
    "جاروبرقی کیسه‌ای صبا",
    "جاروبرقی خانگی با سیم جمع‌شونده، لولهٔ تلسکوپی و فیلتر قابل شست‌وشو. کیسهٔ یدک در بسته‌بندی قرار دارد.",
    "11750000.00",
    4,
    "khane-va-ashpazkhane",
    2,
  ),
  product(
    "home-steam-iron-nasim",
    "اتو بخار نسیم",
    "اتو بخار با مخزن آب شفاف، تنظیم دما و قابلیت بخاردهی عمودی برای لباس‌های آویزان.",
    "2680000.00",
    15,
    "khane-va-ashpazkhane",
  ),
  product(
    "home-desk-lamp-mehr",
    "چراغ مطالعهٔ مهر",
    "چراغ رومیزی با بازوی قابل تنظیم و سه سطح روشنایی؛ مناسب مطالعه و کار در فضای کوچک.",
    "1390000.00",
    0,
    "khane-va-ashpazkhane",
    2,
  ),
  product(
    "home-air-circulator-baad",
    "پنکهٔ رومیزی باد",
    "پنکهٔ رومیزی کم‌جا با سه سرعت و زاویهٔ قابل تنظیم؛ مناسب میز کار و اتاق خواب.",
    "3490000.00",
    10,
    "khane-va-ashpazkhane",
  ),

  // Kitchen
  product(
    "kitchen-blender-sabz",
    "مخلوط‌کن سبزین",
    "پارچ شیشه‌ای یک‌ونیم لیتری، دو سرعت و تیغهٔ جداشونده برای شست‌وشوی آسان.",
    "4290000.00",
    7,
    "lavazem-ashpazkhane",
    2,
  ),
  product(
    "kitchen-kettle-damavand",
    "کتری برقی دماوند",
    "کتری برقی استیل با خاموشی خودکار، پایهٔ چرخان و نشانگر میزان آب.",
    "2490000.00",
    19,
    "lavazem-ashpazkhane",
  ),
  product(
    "kitchen-rice-cooker-daneh",
    "پلوپز دانه ۸ نفره",
    "پلوپز با دیگ نچسب، تایمر پخت و برنامه‌های ساده برای پخت برنج و بخارپز کردن.",
    "5890000.00",
    5,
    "lavazem-ashpazkhane",
    2,
  ),
  product(
    "kitchen-digital-scale-gram",
    "ترازوی آشپزخانهٔ دیجیتال گرم",
    "ترازوی کم‌حجم با نمایشگر خوانا، صفرکن خودکار و ظرفیت اندازه‌گیری تا پنج کیلوگرم.",
    "890000.00",
    0,
    "lavazem-ashpazkhane",
  ),

  // Smart home
  product(
    "smart-bulb-roshan-wifi",
    "لامپ هوشمند روشن Wi-Fi",
    "لامپ LED قابل کنترل با شبکهٔ بی‌سیم و تنظیم شدت نور؛ برای نصب به سرپیچ استاندارد نیاز دارد.",
    "790000.00",
    22,
    "khaneye-houshmand",
    2,
  ),
  product(
    "smart-plug-bargh",
    "پریز هوشمند برق",
    "پریز قابل‌کنترل از راه دور با زمان‌بندی روشن و خاموش شدن؛ ظرفیت مجاز مصرف را پیش از استفاده بررسی کنید.",
    "1190000.00",
    14,
    "khaneye-houshmand",
  ),
  product(
    "smart-door-sensor-amn",
    "حسگر بازشدن در و پنجره امن",
    "حسگر مغناطیسی کم‌مصرف برای اطلاع از باز شدن در یا پنجره؛ برای ارتباط به درگاه سازگار نیاز دارد.",
    "960000.00",
    0,
    "khaneye-houshmand",
  ),
  product(
    "smart-temperature-sensor-hava",
    "حسگر دما و رطوبت هوا",
    "نمایشگر کوچک دما و رطوبت محیط با امکان ثبت تغییرات؛ مناسب اتاق، انبار و گلخانهٔ خانگی.",
    "1480000.00",
    6,
    "khaneye-houshmand",
  ),

  // Lifestyle root
  product(
    "lifestyle-reusable-bottle-750",
    "بطری آب چندبارمصرف ۷۵۰ میلی‌لیتری",
    "بطری سبک با درِ پیچی و دهانهٔ مناسب شست‌وشو؛ برای استفادهٔ روزانه و حمل در کیف.",
    "485000.00",
    31,
    "sabke-zendegi",
    2,
  ),
  product(
    "lifestyle-thermal-mug-350",
    "ماگ دوجدارهٔ همراه ۳۵۰ میلی‌لیتری",
    "ماگ استیل دوجداره با درپوش قفل‌شونده؛ برای نوشیدنی گرم یا سرد در مسیر رفت‌وآمد.",
    "890000.00",
    17,
    "sabke-zendegi",
  ),
  product(
    "lifestyle-organizer-desk",
    "نظم‌دهندهٔ رومیزی چوبی",
    "جای قلم و لوازم کوچک با چند بخش جداگانه؛ ابعاد مناسب میز مطالعه یا میز کار.",
    "760000.00",
    8,
    "sabke-zendegi",
  ),
  product(
    "lifestyle-clock-sada",
    "ساعت رومیزی ساده",
    "ساعت رومیزی با صفحهٔ خوانا و زنگ هشدار؛ با یک باتری قلمی کار می‌کند.",
    "640000.00",
    0,
    "sabke-zendegi",
  ),

  // Travel and sport
  product(
    "travel-backpack-raah-28",
    "کوله‌پشتی راه ۲۸ لیتری",
    "کوله‌پشتی چندبخشی با جای لپ‌تاپ تا ۱۵ اینچ، بندهای قابل تنظیم و جیب بطری.",
    "2650000.00",
    9,
    "kif-safar-varzesh",
    3,
  ),
  product(
    "travel-duffel-safar-40",
    "ساک ورزشی سفر ۴۰ لیتری",
    "ساک سبک با محفظهٔ کفش، بند دوشی جداشونده و جیب بیرونی زیپ‌دار.",
    "1890000.00",
    12,
    "kif-safar-varzesh",
  ),
  product(
    "sport-yoga-mat-aramesh",
    "زیرانداز ورزشی آرامش",
    "زیرانداز تمرین با سطح ضدلغزش و بند حمل؛ مناسب حرکات کششی و تمرین در خانه.",
    "1120000.00",
    0,
    "kif-safar-varzesh",
    2,
  ),
  product(
    "travel-compact-umbrella-baroon",
    "چتر تاشوی باران",
    "چتر دستی کم‌جا با روکش پارچه‌ای و بند مچی؛ برای نگهداری در کیف روزانه.",
    "740000.00",
    20,
    "kif-safar-varzesh",
  ),

  // Books and stationery
  product(
    "stationery-notebook-rooz",
    "دفتر برنامه‌ریزی روز",
    "دفتر برنامه‌ریزی با جلد سخت، صفحه‌های تاریخ‌ندار و بخش یادداشت روزانه؛ قابل استفاده در هر زمان از سال.",
    "520000.00",
    25,
    "ketab-va-neveshtar",
    2,
  ),
  product(
    "stationery-fountain-pen-negar",
    "خودنویس نگار",
    "خودنویس بدنه‌سبک با نوک متوسط و درپوش پیچی؛ همراه با یک کارتریج جوهر.",
    "980000.00",
    7,
    "ketab-va-neveshtar",
  ),
  product(
    "stationery-pencil-set-12",
    "بستهٔ مداد رنگی ۱۲ رنگ",
    "بستهٔ دوازده‌رنگ برای طراحی و یادداشت‌های رنگی؛ مناسب استفادهٔ آموزشی و خانگی.",
    "395000.00",
    0,
    "ketab-va-neveshtar",
  ),
  product(
    "stationery-reading-light-ketab",
    "چراغ مطالعهٔ گیره‌ای کتاب",
    "چراغ LED سبک با گیرهٔ روکش‌دار و زاویهٔ قابل تنظیم؛ برای مطالعه در نور کم.",
    "455000.00",
    10,
    "ketab-va-neveshtar",
  ),

  // Non-public examples remain available to admin workflows but are hidden
  // by the existing public products endpoint.
  product(
    "digital-demo-prototype",
    "نمونهٔ آزمایشی دستگاه دیجیتال",
    "رکورد پیش‌نمایش برای مشاهدهٔ وضعیت پیش‌نویس در محیط توسعه.",
    "999000.00",
    1,
    "kalaye-digital",
    0,
    { status: "DRAFT" },
  ),
  product(
    "kitchen-demo-prototype",
    "نمونهٔ آزمایشی وسیلهٔ آشپزخانه",
    "رکورد پیش‌نمایش در وضعیت پیش‌نویس؛ در فهرست عمومی نمایش داده نمی‌شود.",
    "1190000.00",
    2,
    "lavazem-ashpazkhane",
    0,
    { status: "DRAFT" },
  ),
  product(
    "mobile-inactive-demo",
    "گوشی هوشمند نمونهٔ غیرفعال",
    "رکورد منتشرشده اما غیرفعال برای پوشش وضعیت‌های مدیریتی کاتالوگ.",
    "15900000.00",
    2,
    "mobile-tablet",
    0,
    { isActive: false },
  ),
  product(
    "lifestyle-inactive-demo",
    "کالای سبک زندگی نمونهٔ غیرفعال",
    "رکورد منتشرشده اما غیرفعال برای پوشش وضعیت‌های مدیریتی کاتالوگ.",
    "580000.00",
    0,
    "sabke-zendegi",
    0,
    { isActive: false },
  ),
];

const UUID_NAMESPACE = Buffer.from("6ba7b8109dad11d180b400c04fd430c8", "hex");

function stableUuid(name: string): string {
  const bytes = createHash("sha1")
    .update(UUID_NAMESPACE)
    .update(name)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x50;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString("hex");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Catalog seed verification failed: ${message}`);
  }
}

function validateSeedDefinitions(): void {
  assert(
    categories.length >= 8 && categories.length <= 12,
    "the dataset must define 8–12 categories",
  );
  assert(
    products.length >= 30 && products.length <= 50,
    "the dataset must define 30–50 products",
  );

  const categorySlugs = new Set<string>();
  for (const category of categories) {
    assert(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.slug),
      `invalid category slug ${category.slug}`,
    );
    assert(
      !categorySlugs.has(category.slug),
      `duplicate category slug ${category.slug}`,
    );
    categorySlugs.add(category.slug);
  }
  for (const category of categories) {
    assert(
      !category.parentSlug || categorySlugs.has(category.parentSlug),
      `unknown parent category ${category.parentSlug}`,
    );
  }

  const productSlugs = new Set<string>();
  for (const item of products) {
    assert(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug),
      `invalid product slug ${item.slug}`,
    );
    assert(!productSlugs.has(item.slug), `duplicate product slug ${item.slug}`);
    productSlugs.add(item.slug);
    assert(
      categorySlugs.has(item.categorySlug),
      `unknown category ${item.categorySlug} for ${item.slug}`,
    );
    assert(
      /^[0-9]{1,12}(?:[.][0-9]{1,2})?$/.test(item.price) &&
        Number(item.price) > 0,
      `invalid price for ${item.slug}`,
    );
    assert(
      Number.isSafeInteger(item.stock) && item.stock >= 0,
      `invalid stock for ${item.slug}`,
    );
    assert(
      (item.imageCount ?? 0) >= 0 && Number.isSafeInteger(item.imageCount ?? 0),
      `invalid image count for ${item.slug}`,
    );
  }

  for (const category of categories) {
    assert(
      products.some(
        (item) =>
          item.categorySlug === category.slug &&
          (item.status ?? "PUBLISHED") === "PUBLISHED" &&
          (item.isActive ?? true),
      ),
      `category ${category.slug} needs at least one public product`,
    );
  }
  assert(
    products.some((item) => item.stock === 0),
    "the dataset needs out-of-stock examples",
  );
  assert(
    products.some((item) => (item.imageCount ?? 0) >= 2),
    "the dataset needs a product with multiple images",
  );
  assert(
    products.some((item) => item.description.length >= 100) &&
      products.some((item) => item.description.length <= 80),
    "the dataset needs both long and short product descriptions",
  );
}

async function main(): Promise<void> {
  const target = assertSafeSeedTarget(process.env);
  validateSeedDefinitions();
  const publicProductCount = products.filter(
    (item) =>
      (item.status ?? "PUBLISHED") === "PUBLISHED" && (item.isActive ?? true),
  ).length;
  const expectedImageCount = products.reduce(
    (total, item) => total + (item.imageCount ?? 0),
    0,
  );
  console.info(
    `Validated seed definitions: ${categories.length} categories, ${products.length} products (${publicProductCount} published/active), ${expectedImageCount} image metadata records.`,
  );
  console.info(
    `Seeding catalog into ${target.environment} database "${target.database}" on local host "${target.host}". Existing unrelated data will not be deleted.`,
  );

  // Import Prisma and the Express app only after the target guard succeeds.
  const [{ prisma }, { default: app }, { default: request }] =
    await Promise.all([
      import("../src/config/prisma/prisma.js"),
      import("../src/app.js"),
      import("supertest"),
    ]);

  try {
    await prisma.$connect();

    const categoryIds = new Map(
      categories.map((category) => [
        category.slug,
        stableUuid(`category:${category.slug}`),
      ]),
    );

    for (const category of categories) {
      const id = categoryIds.get(category.slug)!;
      const existing = await prisma.category.findUnique({
        where: { id },
        select: { slug: true },
      });
      assert(
        !existing || existing.slug === category.slug,
        `stable category ID collision for ${category.slug}`,
      );

      const parentId = category.parentSlug
        ? categoryIds.get(category.parentSlug)
        : null;
      assert(
        !category.parentSlug || parentId,
        `unknown parent category ${category.parentSlug}`,
      );

      await prisma.category.upsert({
        where: { id },
        create: {
          id,
          name: category.name,
          slug: category.slug,
          description: category.description,
          parentId: parentId ?? null,
        },
        update: {
          name: category.name,
          slug: category.slug,
          description: category.description,
          parentId: parentId ?? null,
        },
      });
    }

    const productIds = new Map(
      products.map((item) => [item.slug, stableUuid(`product:${item.slug}`)]),
    );

    for (const item of products) {
      const id = productIds.get(item.slug)!;
      const categoryId = categoryIds.get(item.categorySlug);
      assert(
        categoryId,
        `unknown category ${item.categorySlug} for ${item.slug}`,
      );

      const existing = await prisma.product.findUnique({
        where: { id },
        select: { slug: true },
      });
      assert(
        !existing || existing.slug === item.slug,
        `stable product ID collision for ${item.slug}`,
      );

      await prisma.product.upsert({
        where: { id },
        create: {
          id,
          name: item.name,
          slug: item.slug,
          description: item.description,
          price: item.price,
          stock: item.stock,
          status: item.status ?? "PUBLISHED",
          isActive: item.isActive ?? true,
          categoryId,
        },
        update: {
          name: item.name,
          slug: item.slug,
          description: item.description,
          price: item.price,
          stock: item.stock,
          status: item.status ?? "PUBLISHED",
          isActive: item.isActive ?? true,
          categoryId,
        },
      });

      for (let index = 0; index < (item.imageCount ?? 0); index += 1) {
        const imageNumber = index + 1;
        const imageId = stableUuid(`image:${item.slug}:${imageNumber}`);
        const storageKey = `seed-catalog/${item.slug}/image-${imageNumber}.webp`;
        const existingImage = await prisma.productImage.findUnique({
          where: { id: imageId },
          select: { productId: true, storageKey: true },
        });
        assert(
          !existingImage ||
            (existingImage.productId === id &&
              existingImage.storageKey === storageKey),
          `stable image ID collision for ${item.slug} image ${imageNumber}`,
        );

        await prisma.productImage.upsert({
          where: { id: imageId },
          create: {
            id: imageId,
            productId: id,
            storageKey,
            altText: `${item.name} - نمای ${imageNumber}`,
            sortOrder: index,
            isPrimary: index === 0,
          },
          update: {
            productId: id,
            storageKey,
            altText: `${item.name} - نمای ${imageNumber}`,
            sortOrder: index,
            isPrimary: index === 0,
          },
        });
      }
    }

    const seededCategoryIds = [...categoryIds.values()];
    const seededProductIds = [...productIds.values()];
    const [categoryCount, productCount, imageCount] = await Promise.all([
      prisma.category.count({ where: { id: { in: seededCategoryIds } } }),
      prisma.product.count({ where: { id: { in: seededProductIds } } }),
      prisma.productImage.count({
        where: { productId: { in: seededProductIds } },
      }),
    ]);
    assert(
      categoryCount === categories.length,
      `expected ${categories.length} categories, found ${categoryCount}`,
    );
    assert(
      productCount === products.length,
      `expected ${products.length} products, found ${productCount}`,
    );

    const seededPublicSlugs = products
      .filter(
        (item) =>
          (item.status ?? "PUBLISHED") === "PUBLISHED" &&
          (item.isActive ?? true),
      )
      .map((item) => item.slug);
    const categoryResponse = await request(app).get(
      "/categories?page=1&limit=100&sort=name_asc",
    );
    assert(
      categoryResponse.status === 200,
      `GET /categories returned ${categoryResponse.status}`,
    );
    const returnedCategorySlugs = new Set(
      (categoryResponse.body.data as Array<{ slug: string }>).map(
        (item) => item.slug,
      ),
    );
    for (const category of categories) {
      assert(
        returnedCategorySlugs.has(category.slug),
        `GET /categories omitted ${category.slug}`,
      );
    }

    const productsResponse = await request(app).get(
      "/products?page=1&limit=100&sort=newest",
    );
    assert(
      productsResponse.status === 200,
      `GET /products returned ${productsResponse.status}`,
    );
    const returnedProducts = productsResponse.body.data as Array<{
      id: string;
      slug: string;
      categoryId: string;
    }>;
    const returnedProductSlugs = new Set(
      returnedProducts.map((item) => item.slug),
    );
    for (const slug of seededPublicSlugs) {
      assert(
        returnedProductSlugs.has(slug),
        `GET /products omitted public product ${slug}`,
      );
    }
    assert(
      !returnedProductSlugs.has("digital-demo-prototype") &&
        !returnedProductSlugs.has("mobile-inactive-demo"),
      "GET /products exposed a draft or inactive example",
    );

    for (const category of categories) {
      const filteredCategoryId = categoryIds.get(category.slug)!;
      const expectedSlugs = products
        .filter(
          (item) =>
            item.categorySlug === category.slug &&
            (item.status ?? "PUBLISHED") === "PUBLISHED" &&
            (item.isActive ?? true),
        )
        .map((item) => item.slug);
      const filteredResponse = await request(app).get(
        `/products?page=1&limit=100&categoryId=${filteredCategoryId}`,
      );
      assert(
        filteredResponse.status === 200,
        `category-filtered GET /products returned ${filteredResponse.status} for ${category.slug}`,
      );
      const filteredProducts = filteredResponse.body.data as Array<{
        categoryId: string;
        slug: string;
      }>;
      assert(
        filteredProducts.every(
          (item) => item.categoryId === filteredCategoryId,
        ),
        `category filtering returned products from another category for ${category.slug}`,
      );
      const filteredSlugs = new Set(filteredProducts.map((item) => item.slug));
      for (const slug of expectedSlugs) {
        assert(
          filteredSlugs.has(slug),
          `category filtering omitted ${slug} from ${category.slug}`,
        );
      }
    }

    const firstPage = await request(app).get(
      "/products?page=1&limit=5&sort=price_asc",
    );
    const secondPage = await request(app).get(
      "/products?page=2&limit=5&sort=price_asc",
    );
    assert(
      firstPage.status === 200,
      `GET /products page 1 returned ${firstPage.status}`,
    );
    assert(
      secondPage.status === 200,
      `GET /products page 2 returned ${secondPage.status}`,
    );
    assert(
      firstPage.body.meta.page === 1 && secondPage.body.meta.page === 2,
      "pagination metadata is incorrect",
    );
    assert(
      firstPage.body.meta.limit === 5 && secondPage.body.meta.limit === 5,
      "pagination limit is incorrect",
    );
    assert(
      firstPage.body.data.length === 5 && secondPage.body.data.length === 5,
      "pagination did not return five records per page",
    );

    const detailProductId = productIds.get("mobile-arya-a5")!;
    const detailResponse = await request(app).get(
      `/products/${detailProductId}`,
    );
    assert(
      detailResponse.status === 200,
      `GET /products/:id returned ${detailResponse.status}`,
    );
    assert(
      detailResponse.body.data.id === detailProductId &&
        detailResponse.body.data.slug === "mobile-arya-a5",
      "GET /products/:id returned the wrong product",
    );

    const galleryProductId = productIds.get("digital-portable-projector")!;
    const galleryResponse = await request(app).get(
      `/products/${galleryProductId}/images`,
    );
    assert(
      galleryResponse.status === 200,
      `GET /products/:id/images returned ${galleryResponse.status}`,
    );
    const galleryImages = galleryResponse.body.data as Array<{
      sortOrder: number;
      isPrimary: boolean;
    }>;
    assert(
      galleryImages.length === 3 &&
        galleryImages.filter((image) => image.isPrimary).length === 1 &&
        galleryImages.every((image, index) => image.sortOrder === index),
      "the ordered three-image product gallery was not returned by the public images endpoint",
    );

    console.info(
      `Seed complete and public API verified: ${categoryCount} categories, ${productCount} products (${seededPublicSlugs.length} published/active), ${imageCount} image metadata records.`,
    );
    console.info(
      "Verified GET /categories, GET /products, GET /products/:id, GET /products/:id/images, categoryId filtering, and two pages of five products.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown seed error";
  console.error(message);
  process.exitCode = 1;
});
