"use client";
import { useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api";
import { Banner } from "@/components/ui";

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
    // Flutter bundle: POST /auth/forgot-password/verify takes
    // {mobileNumber, otp, password, passwordConfirmation}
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
    <div className="mx-auto max-w-[430px]">
      <h1 className="mb-1 text-xl font-extrabold">بازیابی رمز عبور</h1>
      <div className="card mt-4 space-y-3 rounded-2xl p-5 shadow-sm">
        {done ? (
          <><p className="font-bold">رمز عبور با موفقیت تغییر کرد</p>
          <p className="text-sm leading-7 text-gray-600">حالا می‌توانید با رمز عبور جدید وارد شوید.</p>
          <Link href="/auth/login" className="btn-primary block text-center">بازگشت به صفحه ورود</Link></>
        ) : (
          <>
            <label className="block text-sm font-bold">شماره موبایل<input className="field mt-1" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" value={mobile} onChange={(e) => setMobile(e.target.value)} /></label>
            {sent && (
              <>
                <label className="block text-sm font-bold">کد تأیید<input className="field mt-1" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} /></label>
                <label className="block text-sm font-bold">رمز عبور جدید<input className="field mt-1" type="password" placeholder="حداقل ۸ کاراکتر" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
                <label className="block text-sm font-bold">تکرار رمز عبور جدید<input className="field mt-1" type="password" value={passwordConfirmation} onChange={(e) => setPasswordConfirmation(e.target.value)} /></label>
              </>
            )}
            {!sent
              ? <button className="btn-primary" onClick={send} disabled={busy}>{busy ? "در حال ارسال..." : "ارسال کد بازیابی"}</button>
              : <button className="btn-primary" onClick={verify} disabled={busy}>{busy ? "در حال بررسی..." : "تأیید"}</button>}
            {err && <Banner>{err}</Banner>}
          </>
        )}
      </div>
    </div>
  );
}
