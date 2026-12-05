"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, saveTokens } from "@/lib/api";
import { Banner } from "@/components/ui";
import { useAuth } from "@/components/providers";

export default function SignupPage() {
  const [mobile, setMobile] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const router = useRouter(); const { refreshProfile } = useAuth();

  async function signup() {
    setErr("");
    if (!/^09\d{9}$/.test(mobile.trim())) { setErr("شماره موبایل معتبر نیست (مثال: 09123456789)"); return; }
    if (password.length < 8) { setErr("رمز عبور باید حداقل ۸ کاراکتر باشد"); return; }
    setBusy(true);
    try { await apiClient("/auth/signup", { method: "POST", body: JSON.stringify({ mobileNumber: mobile.trim(), username: username.trim(), password }) }); setSent(true); }
    catch { setErr("ثبت‌نام انجام نشد. دوباره تلاش کنید."); }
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
    <div className="mx-auto max-w-[430px]">
      <h1 className="mb-1 text-xl font-extrabold">ثبت‌نام</h1>
      <p className="mb-5 text-sm text-gray-500">اطلاعات خود را وارد کنید</p>
      <div className="card space-y-3 rounded-2xl p-5 shadow-sm">
        <label className="block text-sm font-bold">شماره موبایل *<input className="field mt-1" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" value={mobile} onChange={(e) => setMobile(e.target.value)} /></label>
        <label className="block text-sm font-bold">نام کاربری *<input className="field mt-1" value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label className="block text-sm font-bold">رمز عبور *<input className="field mt-1" type="password" placeholder="حداقل ۸ کاراکتر" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {sent && <label className="block text-sm font-bold">کد تأیید<input className="field mt-1" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} /></label>}
        {!sent
          ? <button className="btn-primary" onClick={signup} disabled={busy}>{busy ? "در حال ارسال..." : "ثبت‌نام"}</button>
          : <button className="btn-primary" onClick={verify} disabled={busy}>{busy ? "در حال بررسی..." : "تأیید"}</button>}
        {err && <Banner>{err}</Banner>}
        <p className="text-center text-sm text-gray-500">قبلاً حساب دارید؟ <Link href="/auth/login" className="font-bold text-[#7c3aed]">ورود</Link></p>
      </div>
    </div>
  );
}
