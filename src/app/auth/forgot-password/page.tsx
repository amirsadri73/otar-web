"use client";
import { useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { AuthField, SubHeader, SubPage } from "@/components/SubHeader";

// Desktop (lg) field per client design: bold label above a .dfield input.
function DField({ label, required, value, onChange, type = "text", placeholder, maxLength }: {
  label: string; required?: boolean; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; maxLength?: number;
}) {
  return (
    <div>
      <label className="dlabel">{label}{required && <span className="text-red-500"> *</span>}</label>
      <input type={type} value={value} placeholder={placeholder ?? label} maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)} className="dfield" />
    </div>
  );
}

// Flutter forgot-password screen (verified in-app 2026-12-05): white page,
// back chevron, centred title «بازیابی رمز عبور», one mobile field (phone
// icon, «0/11» counter), purple «ارسال کد بازیابی», centred purple link
// «بازگشت به صفحه ورود». The verify step then takes the code + new password
// (API: {mobileNumber, otp, password, passwordConfirmation}).
export default function ForgotPasswordPage() {
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function send() {
    setErr(""); setBusy(true);
    try { await apiClient("/auth/forgot-password", { method: "POST", body: JSON.stringify({ mobileNumber: mobile.trim() }) }); setSent(true); }
    catch { setErr("ارسال کد بازیابی انجام نشد."); }
    setBusy(false);
  }
  async function verify() {
    setErr("");
    if (password.length < 8) { setErr("رمز عبور جدید باید حداقل ۸ کاراکتر باشد"); return; }
    if (password !== passwordConfirmation) { setErr("تکرار رمز عبور با رمز جدید مطابقت ندارد"); return; }
    setBusy(true);
    try {
      await apiClient("/auth/forgot-password/verify", { method: "POST", body: JSON.stringify({ mobileNumber: mobile.trim(), otp: code.trim(), password, passwordConfirmation }) });
      setDone(true);
    } catch { setErr("کد تأیید نامعتبر"); }
    setBusy(false);
  }

  return (
    <>
    {/* Mobile — Flutter replica, unchanged. */}
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title="بازیابی رمز عبور" fallback="/auth/login" />
      <div className="mt-7 space-y-4 pb-10">
        {done ? (
          <>
            <p className="pt-4 text-center font-bold">رمز عبور با موفقیت تغییر کرد</p>
            <p className="text-center text-sm leading-7 text-gray-500">حالا می‌توانید با رمز عبور جدید وارد شوید.</p>
            <Link href="/auth/login" className="btn-primary block text-center">بازگشت به صفحه ورود</Link>
          </>
        ) : (
          <>
            <AuthField icon="phone" placeholder="شماره موبایل" value={mobile} onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} counter maxLength={11} dir="ltr" />
            {sent && (
              <>
                <AuthField icon="check-circle" placeholder="کد تأیید" value={code} onChange={setCode} dir="ltr" />
                <AuthField icon="eye-off" placeholder="رمز عبور جدید" value={password} onChange={setPassword} type="password" filled />
                <AuthField icon="lock" placeholder="تکرار رمز عبور جدید" value={passwordConfirmation} onChange={setPasswordConfirmation} type="password" />
              </>
            )}
            {!sent
              ? <button className="btn-primary" onClick={send} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "ارسال کد بازیابی"}</button>
              : <button className="btn-primary" onClick={verify} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "تأیید"}</button>}
            <TopToast message={err} onClose={() => setErr("")} />
            <Link href="/auth/login" className="block pt-3 text-center text-sm font-semibold text-[#7c3aed]">بازگشت به صفحه ورود</Link>
          </>
        )}
      </div>
    </SubPage>
    </div>

    {/* Desktop — same centred style as login/signup design. */}
    <div className="hidden lg:block">
      <div className="mx-auto w-full max-w-[540px] px-6 pb-24 pt-16">
        <h1 className="text-center text-[30px] font-extrabold text-[#7c3aed]">بازیابی رمز عبور</h1>
        {done ? (
          <div className="mt-10 space-y-5">
            <p className="text-center text-lg font-bold">رمز عبور با موفقیت تغییر کرد</p>
            <p className="text-center text-[15px] leading-7 text-gray-500 dark:text-gray-400">حالا می‌توانید با رمز عبور جدید وارد شوید.</p>
            <Link href="/auth/login" className="btn-purple-d block w-full text-center !py-4 text-base">بازگشت به صفحه ورود</Link>
          </div>
        ) : (
          <form className="mt-10 space-y-5" onSubmit={(e) => { e.preventDefault(); if (sent) verify(); else send(); }}>
            <div>
              <DField label="شماره موبایل" required value={mobile} maxLength={11}
                onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} />
              <p dir="ltr" className="mt-1.5 text-left text-xs text-gray-400">{mobile.length}/11</p>
            </div>
            {sent && (
              <>
                <DField label="کد تأیید" required value={code} onChange={setCode} />
                <DField label="رمز عبور جدید" required type="password" value={password} onChange={setPassword} />
                <DField label="تکرار رمز عبور جدید" required type="password" value={passwordConfirmation} onChange={setPasswordConfirmation} />
              </>
            )}
            <button type="submit" className="btn-purple-d w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
              {busy ? <BtnSpinner /> : sent ? "تأیید" : "ارسال کد بازیابی"}
            </button>
            <TopToast message={err} onClose={() => setErr("")} />
            <Link href="/auth/login" className="block pt-4 text-center text-[15px] font-semibold text-[#7c3aed]">بازگشت به صفحه ورود</Link>
          </form>
        )}
      </div>
    </div>
    </>
  );
}
