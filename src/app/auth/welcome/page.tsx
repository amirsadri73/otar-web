import Link from "next/link";
import { BackChevron, SubPage } from "@/components/SubHeader";

export const metadata = { title: "خوش آمدید | اتار" };

export default function WelcomePage() {
  return (
    <>
    <div className="lg:hidden">
    <SubPage>
      <div className="flex min-h-dvh flex-col">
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
    </div>

    <div className="hidden lg:block">
      <div className="mx-auto flex w-full max-w-[540px] flex-col items-center px-6 pb-24 pt-20 text-center">
        <h1 className="text-[30px] font-extrabold text-[#7c3aed]">خوش آمدید!</h1>
        <p className="mt-4 text-[16px]">برای ادامه وارد شوید یا ثبت‌نام کنید</p>
        <Link href="/auth/signup" className="btn-purple-d mt-12 block w-full text-center !py-4 text-base">ثبت‌نام</Link>
        <Link href="/auth/login" className="btn-outline-d mt-4 block w-full text-center !py-[15px] text-base">ورود</Link>
        <p className="mt-12 text-center text-[15px]">
          با ورود یا ثبت‌نام،{" "}
          <Link href="/profile/terms" className="font-semibold text-[#7c3aed] underline underline-offset-4">قوانین و شرایط</Link>{" "}
          را می‌پذیرید.
        </p>
      </div>
    </div>
    </>
  );
}
