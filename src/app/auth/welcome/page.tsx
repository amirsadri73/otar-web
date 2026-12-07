import Link from "next/link";
import { BackChevron, SubPage } from "@/components/SubHeader";

export const metadata = { title: "خوش آمدید | اتار" };

// Flutter welcome/auth screen — the FIRST screen after tapping
// «ورود / ثبت‌نام» in the profile (user's screenshot, 2026-12-06): white
// page, PLAIN back chevron top-left (no circle), big centred bold
// «خوش آمدید!», dark centred subtext «برای ادامه وارد شوید یا ثبت‌نام
// کنید», tall purple «ثبت‌نام», tall white outlined «ورود», and the terms
// line pinned to the bottom: «با ورود یا ثبت‌نام، قوانین و شرایط را
// می‌پذیرید.» with «قوانین و شرایط» purple + underlined.
export default function WelcomePage() {
  return (
    <SubPage>
      <div className="flex min-h-dvh flex-col">
        {/* Back chevron at the top-LEFT (physical left — in this RTL row
            that is justify-end), as in the app. */}
        <div className="flex justify-end pt-3">
          <BackChevron fallback="/profile" />
        </div>
        <div className="flex flex-col items-center pt-9 text-center">
          <h1 className="text-[30px] font-extrabold">خوش آمدید!</h1>
          <p className="mt-4 text-[16px]">برای ادامه وارد شوید یا ثبت‌نام کنید</p>
          <Link href="/auth/signup" className="mt-14 block w-full rounded-2xl bg-[#7c3aed] py-[18px] text-center text-[17px] font-bold text-white">ثبت‌نام</Link>
          <Link href="/auth/login" className="mt-4 block w-full rounded-2xl border border-gray-300 bg-white py-[18px] text-center text-[17px] font-bold dark:border-[#3a3a42] dark:bg-transparent">ورود</Link>
        </div>
        <p className="mt-auto pb-10 pt-12 text-center text-[15px]">
          با ورود یا ثبت‌نام،{" "}
          <Link href="/profile/terms" className="font-semibold text-[#7c3aed] underline underline-offset-4">قوانین و شرایط</Link>{" "}
          را می‌پذیرید.
        </p>
      </div>
    </SubPage>
  );
}
