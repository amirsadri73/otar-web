import { SubHeader, SubPage } from "@/components/SubHeader";
import { StaticShell } from "@/components/desktop";

export const metadata = { title: "درباره ما | اتار" };

// Flutter about page (verified in-app 2026-12-05): plain text page — a
// centred bold heading, then right-aligned dark-grey paragraphs with
// generous line height. No card, no logo, no purple.
const PARAS = [
  "داستان اُتار از فروردین ۱۴۰۵ در شهر ساوه شروع شد؛ جایی که چند دوستِ پرانرژی و علاقه‌مند به فناوری دور هم جمع شدند تا با همکاری یکدیگر، ایده‌های خلاقانه را به واقعیت تبدیل کنند.",
  "اتار برای ما فقط یک تیم کاری نیست؛ فضایی دوستانه برای یادگیری، یاد دادن، تجربه کردن و ساختن چیزهای جدید است.",
  "از طراحی و توسعه محصولات دیجیتال گرفته تا ساخت سیستم‌های نرم‌افزاری و هوشمند برای کارخانه‌ها، شرکت‌ها و کسب‌وکارها، هدف ما ساده‌تر کردن کارها، بهبود فرآیندها و کمک به رشد و پیشرفت است.",
  "ایده‌ی اپلیکیشن معرفی کسب‌وکار در تیرماه ۱۴۰۵ شکل گرفت؛ بستری برای دیده‌شدن بهتر کسب‌وکارها و پیدا کردن ساده‌تر خدمات و محصولات موردنیاز مردم شهر.",
  "پس از شکل‌گیری ایده، توسعه اپلیکیشن آغاز شد و در آبان ۱۴۰۵ نسخه اولیه آن منتشر شد؛ نخستین قدم در مسیر ایجاد یک بستر دیجیتال برای معرفی و ارتباط بهتر میان مردم و کسب‌وکارهای شهر.",
  "ما این مسیر را آغاز راهی بزرگ‌تر می‌دانیم؛ مسیری برای توسعه خدمات دیجیتال، حمایت از کسب‌وکارهای محلی، بهبود ارتباطات شهری و حرکت به سوی شهری هوشمندتر، پویا‌تر و در دسترس‌تر.",
];

// Desktop copy from the client design file (about.png).
const DESKTOP_PARAS = [
  "ما این پلتفرم را با هدف ساده‌تر کردن جستجو و پیدا کردن کسب‌وکارهای موردنیاز شما ایجاد کرده‌ایم. در اینجا می‌توانید کسب‌وکارهای مختلف را بر اساس دسته‌بندی، موقعیت مکانی و امتیاز کاربران پیدا کنید، اطلاعات آن‌ها را بررسی کنید و با اطمینان بیشتری انتخاب کنید.",
  "تلاش ما این است که ارتباط میان کاربران و کسب‌وکارهای محلی را ساده‌تر و سریع‌تر کنیم و بستری فراهم کنیم تا کسب‌وکارها نیز بتوانند خدمات و فعالیت‌های خود را بهتر معرفی کنند.",
  "هدف ما ایجاد یک تجربه ساده، قابل اعتماد و کاربردی برای پیدا کردن کسب‌وکارهای مناسب و حمایت از کسب‌وکارهای محلی است. از اینکه ما را برای پیدا کردن کسب‌وکار موردنظرتان انتخاب کرده‌اید، سپاسگزاریم.",
];

export default function AboutPage() {
  return (
    <>
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title="درباره ما" />
      <div className="pb-10 pt-6">
        <h2 className="text-center text-lg font-extrabold">اتار؛ از یک ایده تا شهری هوشمندتر</h2>
        <div className="mt-5 space-y-4 text-[15px] leading-9 text-gray-700 dark:text-gray-300">
          {PARAS.map((p, i) => <p key={i}>{p}</p>)}
          <p className="font-bold text-gray-900 dark:text-gray-100">اتار؛ جایی که ایده‌ها به واقعیت تبدیل می‌شوند و فناوری، راهی برای ساختن آینده‌ای بهتر است.</p>
        </div>
      </div>
    </SubPage>
    </div>
    <div className="hidden lg:block">
      <StaticShell title="درباره ما" illustration="/images/desktop/about.png">
        <p className="mt-8 text-center text-[24px] font-semibold">بهترین کسب‌وکارها، نزدیک شما</p>
        <div className="mx-auto mt-12 max-w-[1060px] space-y-2 text-center text-[21px] font-semibold leading-[2] dark:text-gray-100">
          {DESKTOP_PARAS.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </StaticShell>
    </div>
    </>
  );
}
