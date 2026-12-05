"use client";
import { useEffect, useState } from "react";
import { apiClient, ProfileData } from "@/lib/api";
import { Banner } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { Icon } from "@/components/icons";

export default function EditProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({ username: "", firstname: "", lastname: "", mobileNumber: "", nationalCode: "", birthDate: "" });
  const [changePass, setChangePass] = useState(false);
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      username: profile.username ?? "",
      firstname: (profile.firstname ?? profile.firstName ?? "") as string,
      lastname: (profile.lastname ?? profile.lastName ?? "") as string,
      mobileNumber: profile.mobileNumber ?? "",
      nationalCode: (profile.nationalCode ?? profile.national_code ?? "") as string,
      birthDate: (profile.birthDate ?? "") as string,
    });
  }, [profile]);

  if (!profile) return <p className="card mx-auto max-w-[430px] rounded-2xl p-6 text-center text-sm">برای ادامه وارد شوید یا ثبت‌نام کنید</p>;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    setErr(""); setMsg("");
    if (form.nationalCode && !/^\d{10}$/.test(form.nationalCode)) { setErr("کد ملی باید ۱۰ رقم باشد"); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("username", form.username); fd.append("firstname", form.firstname); fd.append("lastname", form.lastname);
      fd.append("mobileNumber", form.mobileNumber); fd.append("nationalCode", form.nationalCode);
      if (form.birthDate) fd.append("birthDate", form.birthDate);
      await apiClient("/profile/update", { method: "POST", body: fd });
      await refreshProfile();
      setMsg("تغییرات با موفقیت ذخیره شد.");
    } catch { setErr("ذخیره تغییرات انجام نشد. دوباره تلاش کنید."); }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-[430px]">
      <h1 className="mb-4 text-xl font-extrabold">ویرایش پروفایل</h1>
      <div className="card space-y-3 rounded-2xl p-4 shadow-sm">
        <div className="flex justify-center"><span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]"><Icon name="user" className="h-10 w-10" /><span className="absolute bottom-0 left-0 flex h-7 w-7 items-center justify-center rounded-full bg-[#7c3aed] text-white"><Icon name="camera" className="h-4 w-4" /></span></span></div>
        <label className="block text-sm font-bold">نام کاربری *<input className="field mt-1" value={form.username} onChange={set("username")} /></label>
        <label className="block text-sm font-bold">نام<input className="field mt-1" placeholder="نام خود را وارد کنید" value={form.firstname} onChange={set("firstname")} /></label>
        <label className="block text-sm font-bold">نام خانوادگی<input className="field mt-1" placeholder="نام خانوادگی خود را وارد کنید" value={form.lastname} onChange={set("lastname")} /></label>
        <label className="block text-sm font-bold">شماره موبایل<input className="field mt-1" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" value={form.mobileNumber} onChange={set("mobileNumber")} /></label>
        <label className="block text-sm font-bold">کد ملی<input className="field mt-1" dir="ltr" placeholder="کد ملی ۱۰ رقمی" maxLength={10} value={form.nationalCode} onChange={set("nationalCode")} /></label>
        <label className="block text-sm font-bold">تاریخ تولد<input className="field mt-1" type="date" value={form.birthDate} onChange={set("birthDate")} /></label>
        <label className="flex items-center justify-between py-1 text-sm font-bold">تغییر رمز عبور
          <input type="checkbox" checked={changePass} onChange={(e) => setChangePass(e.target.checked)} className="h-5 w-5 accent-[#7c3aed]" />
        </label>
        {changePass && <p className="text-xs text-gray-500">تغییر رمز عبور از بخش «فراموشی رمز عبور» در صفحه‌ی ورود انجام می‌شود.</p>}
        {err && <Banner>{err}</Banner>}
        {msg && <Banner tone="warn">{msg}</Banner>}
        <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "در حال ذخیره..." : "ذخیره تغییرات"}</button>
      </div>
    </div>
  );
}
