"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { AuthField, SubHeader, SubPage } from "@/components/SubHeader";
import { useLang } from "@/lib/i18n";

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

export default function LoginPage() {
  const [mode, setMode] = useState<"password" | "sms">("password");
  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [sent, setSent] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const { t } = useLang();

  const keep = { "X-Otar-Remember": "1" };

  async function sendCode() {
    setErr("");
    if (!/^09\d{9}$/.test(mobile.trim())) { setErr(t("شماره موبایل باید با ۰۹ شروع شده و ۱۱ رقم باشد", "Mobile number must start with 09 and have 11 digits")); return; }
    setBusy(true);
    try {
      const j = await apiClient<Record<string, unknown>>("/auth/login/mobile", { method: "POST", headers: keep, body: JSON.stringify({ mobileNumber: mobile.trim() }) });
      const d = (j.data ?? j) as Record<string, string>;
      if (!d.sessionId) { await refreshProfile(); router.push("/profile"); return; }
      setSessionId(d.sessionId); setSent(true);
    } catch { setErr(t("ارسال کد انجام نشد. دوباره تلاش کنید.", "Could not send the code. Try again.")); }
    setBusy(false);
  }
  async function verifyCode() {
    setErr(""); setBusy(true);
    try {
      await apiClient<Record<string, unknown>>("/auth/login/verify", { method: "POST", headers: keep, body: JSON.stringify({ sessionId, otp: code.trim() }) });
      await refreshProfile(); router.push("/profile");
    } catch { setErr(t("کد تأیید نامعتبر", "Invalid verification code")); }
    setBusy(false);
  }
  async function loginPassword() {
    setErr(""); setBusy(true);
    try {
      await apiClient<Record<string, unknown>>("/auth/login", {
        method: "POST",
        headers: remember ? keep : {},
        body: JSON.stringify({ mobileNumber: username.trim(), password }),
      });
      await refreshProfile(); router.push("/profile");
    } catch { setErr(t("نام کاربری یا رمز عبور نادرست است", "Wrong username or password")); }
    setBusy(false);
  }

  const tabCls = (active: boolean) =>
    `flex-1 pb-3 pt-1 text-center text-[15px] font-bold transition-colors ${active ? "text-[#7c3aed]" : "text-gray-400"}`;

  const dTabCls = (active: boolean) =>
    `flex-1 pb-2.5 pt-1 text-center text-sm font-bold transition-colors ${active ? "text-[#7c3aed]" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"}`;

  const title = t("ورود", "Login");

  return (
    <>
    <div className="lg:hidden">
    <SubPage>
      <SubHeader title={title} fallback="/auth/welcome" />
      <div className="relative mt-5 flex border-b border-gray-200 dark:border-[#2a2a32]">
        <button className={tabCls(mode === "password")} onClick={() => setMode("password")}>{t("ورود با رمز عبور", "Login with password")}</button>
        <button className={tabCls(mode === "sms")} onClick={() => setMode("sms")}>{t("ورود با پیامک", "Login with SMS")}</button>
        <span aria-hidden className="pointer-events-none absolute bottom-0 h-0.5 w-1/2 bg-[#7c3aed] transition-all duration-300 ease-out"
          style={{ right: mode === "password" ? 0 : "50%" }} />
      </div>

      <div className="mt-6 space-y-4 pb-10">
        {mode === "password" ? (
          <>
            <AuthField icon="user" placeholder={t("نام کاربری", "Username")} value={username} onChange={setUsername} />
            <AuthField icon="eye-off" placeholder={t("رمز عبور", "Password")} value={password} onChange={setPassword} type="password" filled />
            <label className="flex cursor-pointer items-center gap-2.5 pt-1">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-5 w-5 shrink-0 rounded accent-[#7c3aed]" />
              <span className="text-sm font-medium">{t("مرا به خاطر بسپار", "Remember me")}</span>
            </label>
            <button className="btn-primary !mt-6" onClick={loginPassword} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : title}</button>
            <TopToast message={err} onClose={() => setErr("")} />
            <Link href="/auth/forgot-password" className="block pt-3 text-center text-sm font-semibold text-[#7c3aed]">{t("رمز عبور را فراموش کرده‌اید؟", "Forgot your password?")}</Link>
          </>
        ) : (
          <>
            <AuthField icon="phone" placeholder={t("شماره موبایل", "Mobile number")} value={mobile} onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} counter maxLength={11} dir="ltr" />
            {sent && <AuthField icon="check-circle" placeholder={t("کد تأیید", "Verification code")} value={code} onChange={setCode} dir="ltr" />}
            {!sent
              ? <button className="btn-primary" onClick={sendCode} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : t("دریافت کد تأیید", "Get verification code")}</button>
              : <><button className="btn-primary" onClick={verifyCode} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : t("تأیید", "Verify")}</button>
                <button className="w-full text-sm font-semibold text-[#7c3aed]" onClick={sendCode}>{t("ارسال مجدد کد", "Resend code")}</button></>}
            <TopToast message={err} onClose={() => setErr("")} />
          </>
        )}
        <p className="!mt-8 text-center text-sm">
          {t("حساب ندارید؟", "No account yet?")}{" "}
          <Link href="/auth/signup" className="font-semibold text-[#7c3aed] underline underline-offset-4">{t("ثبت‌نام", "Sign up")}</Link>
        </p>
      </div>
    </SubPage>
    </div>

    <div className="hidden lg:block">
      <div className="mx-auto w-full max-w-[540px] px-6 pb-24 pt-16">
        <h1 className="text-center text-[30px] font-extrabold text-[#7c3aed]">{title}</h1>
        <div className="relative mt-8 flex border-b border-gray-200 dark:border-[#2a2a32]">
          <button type="button" className={dTabCls(mode === "password")} onClick={() => setMode("password")}>{t("ورود با رمز عبور", "Login with password")}</button>
          <button type="button" className={dTabCls(mode === "sms")} onClick={() => setMode("sms")}>{t("ورود با پیامک", "Login with SMS")}</button>
          <span aria-hidden className="pointer-events-none absolute bottom-0 h-0.5 w-1/2 bg-[#7c3aed] transition-all duration-300 ease-out"
            style={{ right: mode === "password" ? 0 : "50%" }} />
        </div>

        {mode === "password" ? (
          <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); loginPassword(); }}>
            <DField label={t("نام کاربری", "Username")} required value={username} onChange={setUsername} />
            <DField label={t("رمز عبور", "Password")} required type="password" value={password} onChange={setPassword} />
            <label className="flex cursor-pointer items-center gap-2.5 pt-1">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-5 w-5 shrink-0 rounded accent-[#7c3aed]" />
              <span className="text-[15px] font-medium">{t("مرا به خاطر بسپار", "Remember me")}</span>
            </label>
            <button type="submit" className="btn-purple-d w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
              {busy ? <BtnSpinner /> : title}
            </button>
            <TopToast message={err} onClose={() => setErr("")} />
            <Link href="/auth/forgot-password" className="block pt-4 text-center text-[15px] font-semibold text-[#7c3aed]">{t("فراموشی رمز عبور؟", "Forgot password?")}</Link>
          </form>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (sent) verifyCode(); else sendCode(); }}>
            <div>
              <DField label={t("شماره موبایل", "Mobile number")} required value={mobile} maxLength={11}
                onChange={(v) => setMobile(v.replace(/[^\d]/g, ""))} />
              <p dir="ltr" className="mt-1.5 text-left text-xs text-gray-400">{mobile.length}/11</p>
            </div>
            {sent && <DField label={t("کد تأیید", "Verification code")} required value={code} onChange={setCode} />}
            <button type="submit" className="btn-purple-d w-full !py-4 text-base disabled:cursor-not-allowed disabled:opacity-55" disabled={busy} aria-busy={busy}>
              {busy ? <BtnSpinner /> : sent ? t("تأیید", "Verify") : t("دریافت کد تأیید", "Get verification code")}
            </button>
            {sent && (
              <button type="button" className="block w-full text-center text-[15px] font-semibold text-[#7c3aed]" onClick={sendCode}>{t("ارسال مجدد کد", "Resend code")}</button>
            )}
            <TopToast message={err} onClose={() => setErr("")} />
          </form>
        )}

        <p className="mt-8 text-center text-[15px]">
          {t("حساب ندارید؟", "No account yet?")}{" "}
          <Link href="/auth/signup" className="font-semibold text-[#7c3aed] underline underline-offset-4">{t("ثبت‌نام", "Sign up")}</Link>
        </p>
      </div>
    </div>
    </>
  );
}
