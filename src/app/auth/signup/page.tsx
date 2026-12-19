"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, saveTokens } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { Icon } from "@/components/icons";
import { useAuth } from "@/components/providers";
import { AuthField, SubHeader, SubPage } from "@/components/SubHeader";

// Desktop (lg) field per client design: bold label above a .dfield input.
function DField({ label, required, value, onChange, type = "text", placeholder, maxLength, className }: {
  label: string; required?: boolean; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; maxLength?: number; className?: string;
}) {
  return (
    <div className={className}>
      <label className="dlabel">{label}{required && <span className="text-red-500"> *</span>}</label>
      <input type={type} value={value} placeholder={placeholder ?? label} maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)} className="dfield" />
    </div>
  );
}

// Flutter signup screen (verified in-app 2026-12-05): white page, back
// chevron, centred title «ثبت‌نام» + grey subtitle «اطلاعات خود را وارد
// کنید», centred grey avatar with a small purple camera badge and
// «افزودن تصویر پروفایل (اختیاری)», then placeholder-only fields with a
// grey icon at the right edge: نام کاربری (envelope), نام, نام خانوادگی,
// شماره موبایل (0/11 counter), کد ملی, تاریخ تولد (bold label above +
// grey-filled field), رمز عبور (grey filled), تأیید رمز عبور. Purple
// «ثبت‌نام», then «قبلاً حساب دارید؟» + underlined purple «ورود».
export default function SignupPage() {
  const [username, setUsername] = useState("");
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [mobile, setMobile] = useState("");
  const [nationalCode, setNationalCode] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const router = useRouter(); const { refreshProfile } = useAuth();

  async function signup() {
    setErr("");
    if (!/^09\d{9}$/.test(mobile.trim())) { setErr("شماره موبایل معتبر نیست (مثال: 09123456789)"); return; }
    if (password.length < 8) { setErr("رمز عبور باید حداقل ۸ کاراکتر باشد"); return; }
    if (password !== passwordConfirmation) { setErr("تأیید رمز عبور با رمز عبور مطابقت ندارد"); return; }
    setBusy(true);
    try {
      await apiClient("/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          mobileNumber: mobile.trim(), username: username.trim(), firstName: firstname.trim(), lastName: lastname.trim(),
          nationalCode: nationalCode.trim(), birthday: birthDate || undefined, password, passwordConfirmation,
        }),
      });
      setSent(true);
    } catch { setErr("ثبت‌نام انجام نشد. دوباره تلاش کنید."); }
    setBusy(false);
  }
  async function verify() {
    setErr(""); setBusy(true);
    try {
      // Flutter bundle: POST /auth/signup/verify takes {mobileNumber, otp}
      const j = await apiClient<Record<string, unknown>>("/auth/signup/verify", { method: "POST", body: JSON.stringify({ mobileNumber: mobile.trim(), otp: code.trim() }) });
      const d = (j.data ?? j) as Record<string, string>;
      if (d.accessToken) { saveTokens({ accessToken: d.accessToken, refreshToken: d.refreshToken ?? "" }); await refreshProfile(); }
      router.push("/profile");
    } catch { setErr("کد تأیید نامعتبر"); }
    setBusy(false);
  }

  return (
    <>
    {/* Mobile — Flutter replica, unchanged. */}
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title="ثبت‌نام" fallback="/auth/welcome" />
      <p className="mt-4 text-center text-sm text-gray-500">اطلاعات خود را وارد کنید</p>

      <div className="mt-6 flex flex-col items-center">
        <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gray-200 dark:bg-[#2a2a32]">
          <Icon name="user-fill" className="h-12 w-12 text-gray-400" />
          <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#7c3aed] text-white ring-4 ring-white dark:ring-[#101014]">
            <Icon name="camera" className="h-4 w-4" />
          </span>
        </span>
        <p className="mt-3 text-sm font-medium text-gray-600">افزودن تصویر پروفایل (اختیاری)</p>
      </div>

      <div className="mt-7 space-y-4 pb-10">
        <AuthField icon="mail" placeholder="نام کاربری" value={username} onChange={setUsername} />
        <AuthField icon="user" placeholder="نام" value={firstname} onChange={setFirstname} />
        <AuthField icon="user" placeholder="نام خانوادگی" value={lastname} onChange={setLastname} />
        <AuthField icon="phone" placeholder="شماره موبایل" value={mobile} onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} counter maxLength={11} dir="ltr" />
        <AuthField icon="user" placeholder="کد ملی" value={nationalCode} onChange={(v) => setNationalCode(v.replace(/[^\d]/g, ""))} maxLength={10} dir="ltr" />
        <div>
          <h3 className="mb-2 text-right text-[15px] font-bold">تاریخ تولد</h3>
          <div className="relative">
            <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-gray-100 py-3.5 pl-4 pr-11 text-[15px] outline-none focus:border-[#7c3aed] dark:border-[#3a3a42] dark:bg-[#1c1c22]" />
            <Icon name="calendar" className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          </div>
        </div>
        <AuthField icon="eye-off" placeholder="رمز عبور" value={password} onChange={setPassword} type="password" filled />
        <AuthField icon="lock" placeholder="تأیید رمز عبور" value={passwordConfirmation} onChange={setPasswordConfirmation} type="password" />
        {sent && <AuthField icon="check-circle" placeholder="کد تأیید" value={code} onChange={setCode} dir="ltr" />}
        {!sent
          ? <button className="btn-primary !mt-6" onClick={signup} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "ثبت‌نام"}</button>
          : <button className="btn-primary !mt-6" onClick={verify} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "تأیید"}</button>}
        <TopToast message={err} onClose={() => setErr("")} />
        <p className="!mt-8 text-center text-sm">
          قبلاً حساب دارید؟{" "}
          <Link href="/auth/login" className="font-semibold text-[#7c3aed] underline underline-offset-4">ورود</Link>
        </p>
      </div>
    </SubPage>
    </div>

    {/* Desktop — client design (signup.png): centred column, purple title,
        bold labels with red * above fields, full-width purple button. The
        design shows 3 fields but the API needs all of them (+ OTP step),
        so every existing field is kept, paired in a 2-col grid. */}
    <div className="hidden lg:block">
      <div className="mx-auto w-full max-w-[540px] px-6 pb-24 pt-16">
        <h1 className="text-center text-[30px] font-extrabold text-[#7c3aed]">ثبت نام</h1>
        <form className="mt-10" onSubmit={(e) => { e.preventDefault(); if (sent) verify(); else signup(); }}>
          <div className="grid grid-cols-2 gap-5">
            <DField label="نام" required value={firstname} onChange={setFirstname} />
            <DField label="نام خانوادگی" required value={lastname} onChange={setLastname} />
            <DField label="نام کاربری" required value={username} onChange={setUsername} className="col-span-2" />
            <div>
              <DField label="شماره موبایل" required value={mobile} maxLength={11}
                onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} />
              <p dir="ltr" className="mt-1.5 text-left text-xs text-gray-400">{mobile.length}/11</p>
            </div>
            <DField label="کد ملی" required value={nationalCode} maxLength={10}
              onChange={(v) => setNationalCode(v.replace(/[^\d]/g, ""))} />
            <DField label="تاریخ تولد" type="date" placeholder="" value={birthDate} onChange={setBirthDate} className="col-span-2" />
            <DField label="رمز عبور" required type="password" value={password} onChange={setPassword} />
            <DField label="تأیید رمز عبور" required type="password" value={passwordConfirmation} onChange={setPasswordConfirmation} />
            {sent && (
              <div className="col-span-2">
                <DField label="کد تأیید" required value={code} onChange={setCode} />
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">کد تأیید به شماره موبایل شما ارسال شد.</p>
              </div>
            )}
          </div>
          <button type="submit" className="btn-purple-d mt-8 w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
            {busy ? <BtnSpinner /> : sent ? "تأیید" : "ثبت نام"}
          </button>
          <TopToast message={err} onClose={() => setErr("")} />
        </form>
        <p className="mt-8 text-center text-[15px] font-semibold text-[#7c3aed]">
          قبلا حساب دارید؟{" "}
          <Link href="/auth/login" className="underline underline-offset-4">ورود</Link>
        </p>
      </div>
    </div>
    </>
  );
}
