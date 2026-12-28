"use client";
import { useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { AuthField, SubHeader, SubPage } from "@/components/SubHeader";
import { ProfileDesktop } from "@/components/desktop";

function DField({ label, required, value, onChange, type = "text", placeholder, maxLength, dir }: {
  label: string; required?: boolean; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; maxLength?: number; dir?: "ltr" | "rtl";
}) {
  return (
    <div>
      <label className="dlabel">{label}{required && <span className="text-red-500"> *</span>}</label>
      <input type={type} value={value} placeholder={placeholder ?? label} maxLength={maxLength} dir={dir}
        onChange={(e) => onChange(e.target.value)} className="dfield" />
    </div>
  );
}

export default function ChangePasswordPage() {
  const { profile } = useAuth();
  const [mobile, setMobile] = useState(profile?.mobileNumber ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function send() {
    setErr("");
    if (!mobile.trim()) { setErr("شماره موبایل را وارد کنید."); return; }
    setBusy(true);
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

  const doneBox = (
    <div className="space-y-4 pt-4">
      <p className="text-center font-bold">رمز عبور با موفقیت تغییر کرد</p>
      <p className="text-center text-sm leading-7 text-gray-500">حالا می‌توانید با رمز عبور جدید وارد شوید.</p>
      <Link href="/profile" className="btn-primary block text-center">بازگشت به پروفایل</Link>
    </div>
  );

  return (
    <>
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="تغییر رمز عبور" fallback="/profile" />
          <div className="mt-7 space-y-4 pb-10">
            {done ? doneBox : (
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
              </>
            )}
          </div>
        </SubPage>
      </div>

      <div className="hidden lg:block">
        <ProfileDesktop title="تغییر رمز عبور" active="تغییر رمز عبور">
          <div className="max-w-[540px]">
            {done ? doneBox : (
              <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (sent) verify(); else send(); }}>
                <DField label="شماره موبایل" required value={mobile} maxLength={11} dir="ltr"
                  onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} />
                {sent && (
                  <>
                    <DField label="کد تأیید" required value={code} onChange={setCode} dir="ltr" />
                    <DField label="رمز عبور جدید" required type="password" value={password} onChange={setPassword} />
                    <DField label="تکرار رمز عبور جدید" required type="password" value={passwordConfirmation} onChange={setPasswordConfirmation} />
                  </>
                )}
                <button type="submit" className="btn-purple-d w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
                  {busy ? <BtnSpinner /> : sent ? "تأیید" : "ارسال کد بازیابی"}
                </button>
                <TopToast message={err} onClose={() => setErr("")} />
              </form>
            )}
          </div>
        </ProfileDesktop>
      </div>
    </>
  );
}
