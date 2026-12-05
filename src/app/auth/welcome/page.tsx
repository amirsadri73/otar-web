import Link from "next/link";

export const metadata = { title: "خوش آمدید | اتار" };

// Flutter: guests tapping an account-only profile row (کسب‌وکارهای من،
// ثبت کسب‌وکار جدید) land on this welcome screen — «خوش آمدید!» +
// «برای ادامه وارد شوید یا ثبت‌نام کنید», purple «ثبت‌نام», outlined
// «ورود», and the terms line at the bottom (verified in-app 2026-12-05).
export default function WelcomePage() {
  return (
    <div className="mx-auto flex max-w-[430px] flex-col items-center pt-12 text-center">
      <h1 className="text-2xl font-extrabold">خوش آمدید!</h1>
      <p className="mt-2 text-sm text-gray-500">برای ادامه وارد شوید یا ثبت‌نام کنید</p>
      <Link href="/auth/signup" className="btn-primary mt-9 block w-full">ثبت‌نام</Link>
      <Link href="/auth/login" className="btn-outline mt-3 block w-full text-center">ورود</Link>
      <p className="mt-12 text-xs leading-6 text-gray-500">
        با ورود یا ثبت‌نام،{" "}
        <Link href="/profile/terms" className="font-semibold text-[#7c3aed]">قوانین و شرایط</Link>{" "}
        را می‌پذیرید.
      </p>
    </div>
  );
}
