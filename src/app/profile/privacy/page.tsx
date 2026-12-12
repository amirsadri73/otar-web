import { SubHeader, SubPage } from "@/components/SubHeader";
import { StaticShell } from "@/components/desktop";

export const metadata = { title: "سیاست حفظ حریم خصوصی | اتار" };

const SECTIONS: [string, string][] = [
  ["اطلاعات حساب کاربری", "نام، نام کاربری، شماره موبایل، ایمیل، کد ملی و تاریخ تولد برای ساخت و مدیریت حساب کاربری شما استفاده می‌شود."],
  ["اطلاعات کسب‌وکار", "نام، آدرس، شماره‌های تماس، وب‌سایت و ساعات کاری کسب‌وکار برای نمایش آن در فهرست و نتایج جستجو استفاده می‌شود."],
  ["تصاویر", "تصاویر کسب‌وکار در پروفایل آن به مشتریان نمایش داده می‌شوند؛ مدارک بارگذاری‌شده صرفاً توسط مدیران برای بررسی و تأیید استفاده می‌شوند و به مشتریان نمایش داده نمی‌شوند."],
  ["موقعیت مکانی", "موقعیت کسب‌وکار برای نمایش روی نقشه و محاسبه‌ی فاصله در نتایج جستجو استفاده می‌شود. دسترسی به دوربین و تصاویر گوشی فقط برای انتخاب تصویر پروفایل و مدارک است."],
  ["اطلاعات فنی", "اطلاعات دستگاه و نشست برای امنیت حساب، مدیریت دستگاه‌های واردشده و بهبود خدمات جمع‌آوری می‌شود."],
  ["اطلاعات شما چگونه استفاده می‌شود؟", "برای ساخت و مدیریت حساب، ثبت و مدیریت کسب‌وکارها، نمایش کسب‌وکارها، نمایش روی نقشه و نتایج جستجو."],
  ["امنیت اطلاعات", "ما تلاش می‌کنیم اطلاعات کاربران را با دقت و مسئولیت نگهداری کنیم و در حد امکانات و الزامات سرویس، حریم خصوصی آنها را حفظ کنیم."],
  ["تغییرات این سیاست", "ممکن است با اضافه شدن امکانات جدید به اتار، این سیاست حفظ حریم خصوصی نیز تغییر کند. در صورت ایجاد تغییرات مهم، نسخه جدید این صفحه منتشر می‌شود و تاریخ آخرین به‌روزرسانی در بالای صفحه درج خواهد شد."],
];

// Flutter privacy page (verified in-app 2026-12-05): plain white text
// page — intro paragraph, then BOLD BLACK right-aligned section headings
// with regular paragraphs. No cards, no purple headings.
export default function PrivacyPage() {
  return (
    <>
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title="سیاست حفظ حریم خصوصی" />
      <div className="space-y-5 pb-10 pt-6 text-[15px] leading-9 text-gray-700 dark:text-gray-300">
        <p>نحوه جمع‌آوری، استفاده، نگهداری و حفاظت از اطلاعات کاربران در سیاست حریم خصوصی اتار توضیح داده شده است. استفاده از اتار به معنی پذیرش قوانین مربوط به حریم خصوصی نیز خواهد بود.</p>
        {SECTIONS.map(([t, b]) => (
          <div key={t}>
            <h2 className="font-extrabold text-gray-900 dark:text-gray-100">{t}</h2>
            <p className="mt-1">{b}</p>
          </div>
        ))}
      </div>
    </SubPage>
    </div>
    <div className="hidden lg:block">
      <StaticShell title="حریم خصوصی" illustration="/images/desktop/privacy.png">
        <div className="mx-auto mt-14 max-w-3xl space-y-7 text-[16px] leading-8 text-gray-700 dark:text-gray-300">
          <p>نحوه جمع‌آوری، استفاده، نگهداری و حفاظت از اطلاعات کاربران در سیاست حریم خصوصی اتار توضیح داده شده است. استفاده از اتار به معنی پذیرش قوانین مربوط به حریم خصوصی نیز خواهد بود.</p>
          {SECTIONS.map(([t, b]) => (
            <div key={t}>
              <h2 className="text-[18px] font-extrabold text-gray-900 dark:text-gray-100">{t}</h2>
              <p className="mt-1.5">{b}</p>
            </div>
          ))}
        </div>
      </StaticShell>
    </div>
    </>
  );
}
