import Link from "next/link";

export const metadata = { title: "صفحه موردنظر پیدا نشد | اتار" };

// 404 from the client design file (404.png): lavender splash illustration,
// bold heading, grey subtext, purple «بازگشت به صفحه اصلی» over an outline
// «جستجوی مجدد». Mobile is a simple centred version of the same layout.
export default function NotFound() {
  return (
    <>
      <div className="flex flex-col items-center px-4 pb-16 pt-10 text-center lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/desktop/404.png" alt="404" className="w-64 max-w-full [clip-path:inset(0_0_3%_0)]" />
        <h1 className="mt-4 text-[22px] font-extrabold">صفحه موردنظر پیدا نشد!</h1>
        <p className="mt-3 text-[14px] leading-7 text-gray-500">
          متاسفانه صفحه ای که به دنبال آن هستید وجود ندارد
          <br />
          یا ممکن است حذف شده باشد.
        </p>
        <div className="mt-8 flex w-full max-w-[280px] flex-col gap-3">
          <Link href="/" className="btn-purple-d !py-3.5 text-center">بازگشت به صفحه اصلی</Link>
          <Link href="/search" className="btn-outline-d !py-3.5 text-center">جستجوی مجدد</Link>
        </div>
      </div>
      <div className="hidden flex-col items-center pb-24 pt-14 text-center lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/desktop/404.png" alt="404" className="w-[520px] max-w-full [clip-path:inset(0_0_3%_0)]" />
        <h1 className="mt-2 text-[34px] font-extrabold">صفحه موردنظر پیدا نشد!</h1>
        <p className="mt-4 text-[19px] leading-9 text-gray-500 dark:text-gray-400">
          متاسفانه صفحه ای که به دنبال آن هستید وجود ندارد
          <br />
          یا ممکن است حذف شده باشد.
        </p>
        <div className="mt-9 flex w-[232px] flex-col gap-3.5">
          <Link href="/" className="btn-purple-d !py-4 text-center">بازگشت به صفحه اصلی</Link>
          <Link href="/search" className="btn-outline-d !py-4 text-center">جستجوی مجدد</Link>
        </div>
      </div>
    </>
  );
}
