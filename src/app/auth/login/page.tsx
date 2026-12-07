"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, saveTokens } from "@/lib/api";
import { Banner, BtnSpinner } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { AuthField, SubHeader, SubPage } from "@/components/SubHeader";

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

  return (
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
            {err && <Banner>{err}</Banner>}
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
            {err && <Banner>{err}</Banner>}
          </>
        )}
        <p className="!mt-8 text-center text-sm">
          حساب ندارید؟{" "}
          <Link href="/auth/signup" className="font-semibold text-[#7c3aed] underline underline-offset-4">ثبت‌نام</Link>
        </p>
      </div>
    </SubPage>
  );
}
