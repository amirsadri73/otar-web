"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { Icon, IconName } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { Toggle } from "@/components/SearchFilters";
import { ProfileSidebar, settingsSidebarItems } from "@/components/desktop";

// Flutter settings page (verified in-app 2026-12-05): a plain white list
// with hairline dividers and black icons at the right — only 3 rows, each
// opening its own page: مدیریت دستگاه‌ها (laptop), زبان برنامه (globe),
// پوسته (sliders). Mobile below is unchanged.
//
// Desktop (design settings.png): «تنظیمات» title, settings sidebar
// (اطلاعات حساب کاربری active), the same account form as edit-profile,
// and the «عکس پروفایل» card. مدیریت دستگاه‌ها / پوسته (not in the design
// sidebar) stay reachable via the buttons under the form. NOTE: this page
// became a client component for the desktop form, so the old
// `metadata` export (title «تنظیمات | اتار») had to go.
const ROWS: { href: string; icon: IconName; title: string }[] = [
  { href: "/profile/settings/devices", icon: "laptop", title: "مدیریت دستگاه‌ها" },
  { href: "/profile/language", icon: "globe", title: "زبان برنامه" },
  { href: "/profile/settings/theme", icon: "sliders", title: "پوسته" },
];

function DField({ label, required, ...props }: {
  label: string; required?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="dlabel">{label}{required && <span className="text-red-500"> *</span>}</label>
      <input {...props} className="dfield" />
    </div>
  );
}

export default function SettingsPage() {
  const { profile, loading, refreshProfile, logout } = useAuth();
  const [form, setForm] = useState({ username: "", firstname: "", lastname: "", mobileNumber: "", nationalCode: "", birthDate: "", email: "", bio: "" });
  const [changePass, setChangePass] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      username: profile.username ?? "",
      firstname: (profile.firstname ?? profile.firstName ?? "") as string,
      lastname: (profile.lastname ?? profile.lastName ?? "") as string,
      mobileNumber: profile.mobileNumber ?? "",
      nationalCode: (profile.nationalCode ?? profile.national_code ?? "") as string,
      birthDate: ((profile.birthDate ?? "") as string).slice(0, 10),
      email: profile.email ?? "",
      bio: (profile.bio ?? profile.about ?? "") as string,
    });
  }, [profile]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const fullName = [form.firstname, form.lastname].filter(Boolean).join(" ");
  const setFullName = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    const i = v.indexOf(" ");
    setForm((f) => ({ ...f, firstname: i === -1 ? v : v.slice(0, i), lastname: i === -1 ? "" : v.slice(i + 1) }));
  };

  async function save() {
    setErr(""); setMsg("");
    if (form.nationalCode && !/^\d{10}$/.test(form.nationalCode)) { setErr("کد ملی باید ۱۰ رقم باشد"); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("username", form.username); fd.append("firstName", form.firstname); fd.append("lastName", form.lastname);
      fd.append("mobileNumber", form.mobileNumber); fd.append("nationalCode", form.nationalCode);
      if (form.birthDate) fd.append("birthday", form.birthDate);
      if (form.email) fd.append("email", form.email);
      if (form.bio) fd.append("bio", form.bio);
      if (photo) fd.append("profile_picture", photo);
      await apiClient("/profile/update", { method: "POST", body: fd });
      await refreshProfile();
      setMsg("تغییرات با موفقیت ذخیره شد.");
    } catch { setErr("ذخیره تغییرات انجام نشد. دوباره تلاش کنید."); }
    setBusy(false);
  }

  const avatarSrc = photoPreview ?? profile?.avatar ?? null;

  return (
    <>
      {/* ---------- Mobile (Flutter replica, unchanged) ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="تنظیمات" />
          <ul className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
            {ROWS.map((r) => (
              <li key={r.title}>
                <Link href={r.href} className="flex items-center gap-3 py-[17px]">
                  <Icon name={r.icon} className="h-6 w-6 shrink-0 text-gray-900 dark:text-gray-100" />
                  <span className="flex-1 text-[15px] font-medium">{r.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </SubPage>
      </div>

      {/* ---------- Desktop (settings.png) ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap pb-20 pt-12">
          <h1 className="mb-9 text-[26px] font-extrabold">تنظیمات</h1>
          <div className="grid grid-cols-[300px_1fr_300px] items-start gap-10">
            <ProfileSidebar items={settingsSidebarItems(logout)} active="اطلاعات حساب کاربری" />

            {loading ? (
              <LimeSpinner />
            ) : !profile ? (
              <p className="py-14 text-center text-[15px] text-gray-500">
                برای مشاهده تنظیمات <Link href="/auth/login" className="font-bold text-[#7c3aed]">وارد شوید</Link>
              </p>
            ) : (
              <div>
                <h2 className="mb-7 text-[22px] font-extrabold">اطلاعات حساب کاربری</h2>
                <div className="space-y-5">
                  <DField label="نام و نام خانوادگی" required value={fullName} onChange={setFullName} />
                  <DField label="شماره موبایل" required value={form.mobileNumber} onChange={set("mobileNumber")} dir="ltr" maxLength={11} />
                  <DField label="ایمیل" type="email" value={form.email} onChange={set("email")} dir="ltr" />
                  <div>
                    <label className="dlabel">درباره من<span className="text-red-500"> *</span></label>
                    <textarea value={form.bio} onChange={set("bio")} rows={5} placeholder="درباره خودتان بنویسید..."
                      className="dfield resize-none" />
                  </div>
                  <DField label="نام کاربری" value={form.username} onChange={set("username")} />
                  <DField label="کد ملی" value={form.nationalCode} onChange={set("nationalCode")} dir="ltr" maxLength={10} />
                  <DField label="تاریخ تولد" type="date" value={form.birthDate} onChange={set("birthDate")} />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[15px] font-bold">تغییر رمز عبور</span>
                    <Toggle on={changePass} onChange={setChangePass} label="تغییر رمز عبور" />
                  </div>
                  {changePass && <p className="text-xs leading-6 text-gray-500">تغییر رمز عبور از بخش «فراموشی رمز عبور» در صفحه‌ی ورود انجام می‌شود.</p>}
                  <TopToast message={err} onClose={() => setErr("")} />
                  <TopToast message={msg} onClose={() => setMsg("")} />
                  <button className="btn-purple-d w-full !py-4" onClick={save} disabled={busy} aria-busy={busy}>
                    {busy ? <BtnSpinner /> : "ذخیره تغییرات"}
                  </button>
                  <div className="flex gap-3 pt-2">
                    <Link href="/profile/settings/devices" className="btn-outline-d flex flex-1 items-center justify-center gap-2">
                      <Icon name="laptop" className="h-5 w-5" /> مدیریت دستگاه‌ها
                    </Link>
                    <Link href="/profile/settings/theme" className="btn-outline-d flex flex-1 items-center justify-center gap-2">
                      <Icon name="sliders" className="h-5 w-5" /> پوسته
                    </Link>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h2 className="mb-5 text-center text-[17px] font-bold">عکس پروفایل</h2>
              <div className="flex flex-col items-center rounded-2xl border border-[#d9d9de] px-6 py-10 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                {avatarSrc
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={avatarSrc} alt="" className="h-[140px] w-[140px] rounded-full object-cover" />
                  : (
                    <span className="flex h-[140px] w-[140px] items-center justify-center rounded-full bg-gray-200 dark:bg-[#2a2a32]">
                      <Icon name="user-fill" className="h-16 w-16 text-gray-400" />
                    </span>
                  )}
                <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setPhoto(f);
                    setPhotoPreview(URL.createObjectURL(f));
                  }} />
                <button onClick={() => fileRef.current?.click()} disabled={!profile}
                  className="btn-outline-d mt-7 !px-8 !py-2.5 font-bold text-[#7c3aed] disabled:opacity-50">
                  تغییر عکس
                </button>
                <p className="mt-8 text-[14px] text-gray-600 dark:text-gray-300">PNG, JPG حداکثر 2MB</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
