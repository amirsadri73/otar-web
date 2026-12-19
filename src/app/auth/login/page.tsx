"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, saveTokens } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { useAuth } from "@/components/providers";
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

// Flutter login screen (verified in-app 2026-12-05): white page, plain back
// chevron, centred title «ورود», two text tabs — «ورود با رمز عبور» (right,
// DEFAULT) and «ورود با پیامک» (left); active tab = purple text + purple
// underline. Password mode: username field (white) + password field
// (light-grey filled, eye-off at the right edge), «مرا به خاطر بسپار»
// checkbox at the far right, purple «ورود», centred purple forgot link,
// then «حساب ندارید؟» + underlined purple «ثبت‌نام». SMS mode: mobile field
// with a «0/11» counter, purple «دریافت کد تأیید», same signup line.
export default function LoginPage() {
  const [mode, setMode] = useState<"password" | "sms">("password");
  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [sent, setSent] = useState(false);
  // POST /auth/login/mobile answers {status:"verification_required",
  // data:{sessionId, target, expiresAt}} — verify needs {sessionId, otp}.
  const [sessionId, setSessionId] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { refreshProfile } = useAuth();

  const storeTokens = (j: Record<string, unknown>) => {
    const d = (j.data ?? j) as Record<string, string>;
    if (!d.accessToken) throw new Error("توکن دریافت نشد");
    saveTokens({ accessToken: d.accessToken, refreshToken: d.refreshToken ?? "" });
  };

  async function sendCode() {
    setErr("");
    if (!/^09\d{9}$/.test(mobile.trim())) { setErr("شماره موبایل باید با ۰۹ شروع شده و ۱۱ رقم باشد"); return; }
    setBusy(true);
    try {
      const j = await apiClient<Record<string, unknown>>("/auth/login/mobile", { method: "POST", body: JSON.stringify({ mobileNumber: mobile.trim() }) });
      const d = (j.data ?? j) as Record<string, string>;
      if (d.accessToken) { storeTokens(j); await refreshProfile(); router.push("/profile"); return; }
      if (!d.sessionId) throw new Error("sessionId دریافت نشد");
      setSessionId(d.sessionId); setSent(true);
    } catch { setErr("ارسال کد انجام نشد. دوباره تلاش کنید."); }
    setBusy(false);
  }
  async function verifyCode() {
    setErr(""); setBusy(true);
    try {
      const j = await apiClient<Record<string, unknown>>("/auth/login/verify", { method: "POST", body: JSON.stringify({ sessionId, otp: code.trim() }) });
      storeTokens(j); await refreshProfile(); router.push("/profile");
    } catch { setErr("کد تأیید نامعتبر"); }
    setBusy(false);
  }
  async function loginPassword() {
    setErr(""); setBusy(true);
    try {
      const j = await apiClient<Record<string, unknown>>("/auth/login", { method: "POST", body: JSON.stringify({ mobileNumber: username.trim(), password }) });
      storeTokens(j); await refreshProfile(); router.push("/profile");
    } catch { setErr("نام کاربری یا رمز عبور نادرست است"); }
    setBusy(false);
  }

  const tabCls = (active: boolean) =>
    `flex-1 border-b-2 pb-3 pt-1 text-center text-[15px] font-bold ${active ? "border-[#7c3aed] text-[#7c3aed]" : "border-transparent text-gray-400"}`;

  const dTabCls = (active: boolean) =>
    `flex-1 border-b-2 pb-2.5 pt-1 text-center text-sm font-bold transition-colors ${active ? "border-[#7c3aed] text-[#7c3aed]" : "border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"}`;

  return (
    <>
    {/* Mobile — Flutter replica, unchanged. */}
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title="ورود" fallback="/auth/welcome" />
      <div className="mt-5 flex">
        <button className={tabCls(mode === "password")} onClick={() => setMode("password")}>ورود با رمز عبور</button>
        <button className={tabCls(mode === "sms")} onClick={() => setMode("sms")}>ورود با پیامک</button>
      </div>

      <div className="mt-6 space-y-4 pb-10">
        {mode === "password" ? (
          <>
            <AuthField icon="user" placeholder="نام کاربری" value={username} onChange={setUsername} />
            <AuthField icon="eye-off" placeholder="رمز عبور" value={password} onChange={setPassword} type="password" filled />
            <label className="flex cursor-pointer items-center gap-2.5 pt-1">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-5 w-5 shrink-0 rounded accent-[#7c3aed]" />
              <span className="text-sm font-medium">مرا به خاطر بسپار</span>
            </label>
            <button className="btn-primary !mt-6" onClick={loginPassword} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "ورود"}</button>
            <TopToast message={err} onClose={() => setErr("")} />
            <Link href="/auth/forgot-password" className="block pt-3 text-center text-sm font-semibold text-[#7c3aed]">رمز عبور را فراموش کرده‌اید؟</Link>
          </>
        ) : (
          <>
            <AuthField icon="phone" placeholder="شماره موبایل" value={mobile} onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} counter maxLength={11} dir="ltr" />
            {sent && <AuthField icon="check-circle" placeholder="کد تأیید" value={code} onChange={setCode} dir="ltr" />}
            {!sent
              ? <button className="btn-primary" onClick={sendCode} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "دریافت کد تأیید"}</button>
              : <><button className="btn-primary" onClick={verifyCode} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "تأیید"}</button>
                <button className="w-full text-sm font-semibold text-[#7c3aed]" onClick={sendCode}>ارسال مجدد کد</button></>}
            <TopToast message={err} onClose={() => setErr("")} />
          </>
        )}
        <p className="!mt-8 text-center text-sm">
          حساب ندارید؟{" "}
          <Link href="/auth/signup" className="font-semibold text-[#7c3aed] underline underline-offset-4">ثبت‌نام</Link>
        </p>
      </div>
    </SubPage>
    </div>

    {/* Desktop — client design (login.png): centred column, purple title,
        bold labels above fields, full-width purple button. Both existing
        flows (username+password / SMS OTP) stay functional via small tabs. */}
    <div className="hidden lg:block">
      <div className="mx-auto w-full max-w-[540px] px-6 pb-24 pt-16">
        <h1 className="text-center text-[30px] font-extrabold text-[#7c3aed]">ورود</h1>
        <div className="mt-8 flex">
          <button type="button" className={dTabCls(mode === "password")} onClick={() => setMode("password")}>ورود با رمز عبور</button>
          <button type="button" className={dTabCls(mode === "sms")} onClick={() => setMode("sms")}>ورود با پیامک</button>
        </div>

        {mode === "password" ? (
          <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); loginPassword(); }}>
            <DField label="نام کاربری" required value={username} onChange={setUsername} />
            <DField label="رمز عبور" required type="password" value={password} onChange={setPassword} />
            <label className="flex cursor-pointer items-center gap-2.5 pt-1">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-5 w-5 shrink-0 rounded accent-[#7c3aed]" />
              <span className="text-[15px] font-medium">مرا به خاطر بسپار</span>
            </label>
            <button type="submit" className="btn-purple-d w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
              {busy ? <BtnSpinner /> : "ورود"}
            </button>
            <TopToast message={err} onClose={() => setErr("")} />
            <Link href="/auth/forgot-password" className="block pt-4 text-center text-[15px] font-semibold text-[#7c3aed]">فراموشی رمز عبور؟</Link>
          </form>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (sent) verifyCode(); else sendCode(); }}>
            <div>
              <DField label="شماره موبایل" required value={mobile} maxLength={11}
                onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} />
              <p dir="ltr" className="mt-1.5 text-left text-xs text-gray-400">{mobile.length}/11</p>
            </div>
            {sent && <DField label="کد تأیید" required value={code} onChange={setCode} />}
            <button type="submit" className="btn-purple-d w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
              {busy ? <BtnSpinner /> : sent ? "تأیید" : "دریافت کد تأیید"}
            </button>
            {sent && (
              <button type="button" className="block w-full text-center text-[15px] font-semibold text-[#7c3aed]" onClick={sendCode}>ارسال مجدد کد</button>
            )}
            <TopToast message={err} onClose={() => setErr("")} />
          </form>
        )}

        <p className="mt-8 text-center text-[15px]">
          حساب ندارید؟{" "}
          <Link href="/auth/signup" className="font-semibold text-[#7c3aed] underline underline-offset-4">ثبت‌نام</Link>
        </p>
      </div>
    </div>
    </>
  );
}
