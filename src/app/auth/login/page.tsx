"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, saveTokens } from "@/lib/api";
import { Banner } from "@/components/ui";
import { Icon } from "@/components/icons";
import { useAuth } from "@/components/providers";

export default function LoginPage() {
  const [mode, setMode] = useState<"sms" | "password">("sms");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [sent, setSent] = useState(false);
  // POST /auth/login/mobile answers {status:"verification_required",
  // data:{sessionId, target, expiresAt}} — the verify call needs that
  // sessionId plus the OTP (verified from the Flutter bundle 2026-12-05).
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
      const j = await apiClient<Record<string, unknown>>("/auth/login", { method: "POST", body: JSON.stringify({ mobileNumber: mobile.trim(), password }) });
      storeTokens(j); await refreshProfile(); router.push("/profile");
    } catch { setErr("نام کاربری یا رمز عبور نادرست است"); }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-[430px]">
      <h1 className="mb-1 text-xl font-extrabold">خوش آمدید!</h1>
      <p className="mb-5 text-sm text-gray-500">برای ادامه وارد شوید یا ثبت‌نام کنید</p>
      <div className="card space-y-3 rounded-2xl p-5 shadow-sm">
        <div className="flex rounded-xl bg-[#f3f4f6] p-1 text-sm font-bold">
          <button onClick={() => setMode("sms")} className={`flex-1 rounded-lg py-2 ${mode === "sms" ? "bg-white shadow" : ""}`}>ورود با پیامک</button>
          <button onClick={() => setMode("password")} className={`flex-1 rounded-lg py-2 ${mode === "password" ? "bg-white shadow" : ""}`}>ورود با رمز عبور</button>
        </div>
        <label className="block text-sm font-bold">شماره موبایل
          <input className="field mt-1" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" value={mobile} onChange={(e) => setMobile(e.target.value)} />
        </label>
        {mode === "sms" ? (
          <>
            {sent && (
              <label className="block text-sm font-bold">کد تأیید
                <input className="field mt-1" dir="ltr" placeholder="کد ارسال شده به ..." value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
            )}
            {!sent
              ? <button className="btn-primary" onClick={sendCode} disabled={busy}>{busy ? "در حال ارسال..." : "دریافت کد تأیید"}</button>
              : <><button className="btn-primary" onClick={verifyCode} disabled={busy}>{busy ? "در حال بررسی..." : "تأیید"}</button>
                <button className="w-full text-sm font-semibold text-[#7c3aed]" onClick={sendCode}>ارسال مجدد کد</button></>}
          </>
        ) : (
          <>
            <label className="block text-sm font-bold">رمز عبور
              <span className="relative block">
                <input className="field mt-1" type={showPass ? "text" : "password"} placeholder="رمز عبور" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute left-3 top-1/2 -translate-y-1/2"><Icon name={showPass ? "eye-off" : "eye"} className="h-5 w-5 text-gray-400" /></button>
              </span>
            </label>
            <button className="btn-primary" onClick={loginPassword} disabled={busy}>{busy ? "در حال ورود..." : "ورود"}</button>
            <Link href="/auth/forgot-password" className="block text-center text-sm font-semibold text-[#7c3aed]">رمز عبور را فراموش کرده‌اید؟</Link>
          </>
        )}
        {err && <Banner>{err}</Banner>}
        <p className="text-center text-sm text-gray-500">حساب ندارید؟ <Link href="/auth/signup" className="font-bold text-[#7c3aed]">ثبت‌نام</Link></p>
        <p className="text-center text-xs leading-6 text-gray-400">با ورود یا ثبت‌نام، قوانین و شرایط و سیاست حفظ حریم خصوصی اتار را می‌پذیرید.</p>
      </div>
    </div>
  );
}
