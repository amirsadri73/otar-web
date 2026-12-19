"use client";
import React, { useEffect, useRef, useState } from "react";
import { apiClient } from "@/lib/api";
import { BtnSpinner, TopToast } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { Icon, IconName } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { Toggle } from "@/components/SearchFilters";
import { ProfileSidebar, profileSidebarItems } from "@/components/desktop";

// Flutter edit-profile page (verified in-app 2026-12-05): centred grey
// avatar circle with a grey camera icon INSIDE it; fields with FLOATING
// labels (small grey label in a notch on the top border), white fill,
// grey icon at the right edge; birth date is the exception — bold label
// above + light-grey filled field; then a «تغییر رمز عبور» row with a
// toggle at the left; purple «ذخیره تغییرات» at the end.
//
// Desktop (design 05-edit-profile.png): 3 columns — profile sidebar
// (right), «ویرایش پروفایل» form (نام و نام خانوادگی / شماره موبایل /
// ایمیل / درباره من, mapped onto the same state; the extra existing
// fields stay below in the same style), «عکس پروفایل» card (left).
function FloatField({ label, icon, value, onChange, dir, maxLength }: {
  label: string; icon: IconName; value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  dir?: "ltr" | "rtl"; maxLength?: number;
}) {
  return (
    <div className="relative mt-2">
      <span className="absolute -top-2.5 right-3 z-10 bg-white px-1.5 text-xs text-gray-500 dark:bg-[#101014]">{label}</span>
      <input value={value} onChange={onChange} dir={dir} maxLength={maxLength}
        className="w-full rounded-xl border border-gray-300 bg-white py-3.5 pl-4 pr-11 text-[15px] outline-none focus:border-[#7c3aed] dark:border-[#3a3a42] dark:bg-transparent" />
      <Icon name={icon} className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
    </div>
  );
}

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

export default function EditProfilePage() {
  const { profile, refreshProfile, logout } = useAuth();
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

  if (!profile) return (
    <>
      <div className="lg:hidden"><SubPage><SubHeader title="ویرایش پروفایل" /><LimeSpinner /></SubPage></div>
      <div className="hidden lg:block"><LimeSpinner /></div>
    </>
  );
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  // Design has one «نام و نام خانوادگی» field — split on the first space
  // back into the API's firstname/lastname.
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

  const avatarSrc = photoPreview ?? profile.avatar ?? null;

  return (
    <>
      {/* ---------- Mobile (Flutter replica, unchanged) ---------- */}
      <div className="lg:hidden">
        <SubPage>
          <SubHeader title="ویرایش پروفایل" />
          <div className="flex justify-center pt-7">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-200 dark:bg-[#2a2a32]">
              <Icon name="camera" className="h-9 w-9 text-gray-400" />
            </span>
          </div>

          <div className="space-y-5 pb-10 pt-8">
            <FloatField label="نام کاربری" icon="mail" value={form.username} onChange={set("username")} />
            <FloatField label="نام" icon="user" value={form.firstname} onChange={set("firstname")} />
            <FloatField label="نام خانوادگی" icon="user" value={form.lastname} onChange={set("lastname")} />
            <FloatField label="شماره موبایل" icon="phone" value={form.mobileNumber} onChange={set("mobileNumber")} dir="ltr" maxLength={11} />
            <FloatField label="کد ملی" icon="user" value={form.nationalCode} onChange={set("nationalCode")} dir="ltr" maxLength={10} />
            <div>
              <h3 className="mb-2 text-right text-[15px] font-bold">تاریخ تولد</h3>
              <div className="relative">
                <input type="date" value={form.birthDate} onChange={set("birthDate")}
                  className="w-full rounded-xl border border-gray-300 bg-gray-100 py-3.5 pl-4 pr-11 text-[15px] outline-none focus:border-[#7c3aed] dark:border-[#3a3a42] dark:bg-[#1c1c22]" />
                <Icon name="calendar" className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[15px] font-bold">تغییر رمز عبور</span>
              <Toggle on={changePass} onChange={setChangePass} label="تغییر رمز عبور" />
            </div>
            {changePass && <p className="text-xs leading-6 text-gray-500">تغییر رمز عبور از بخش «فراموشی رمز عبور» در صفحه‌ی ورود انجام می‌شود.</p>}
            <TopToast message={err} onClose={() => setErr("")} />
            <TopToast message={msg} onClose={() => setMsg("")} />
            <button className="btn-primary !mt-7" onClick={save} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "ذخیره تغییرات"}</button>
          </div>
        </SubPage>
      </div>

      {/* ---------- Desktop (05-edit-profile.png) ---------- */}
      <div className="hidden lg:block">
        <div className="dwrap grid grid-cols-[300px_1fr_300px] items-start gap-10 pb-20 pt-12">
          <ProfileSidebar title="پروفایل کاربری" items={profileSidebarItems(logout)} active="" />

          <div>
            <h1 className="mb-7 text-[26px] font-extrabold">ویرایش پروفایل</h1>
            <div className="space-y-5">
              <DField label="نام و نام خانوادگی" required value={fullName} onChange={setFullName} />
              <DField label="شماره موبایل" required value={form.mobileNumber} onChange={set("mobileNumber")} dir="ltr" maxLength={11} />
              <DField label="ایمیل" type="email" value={form.email} onChange={set("email")} dir="ltr" />
              <div>
                <label className="dlabel">درباره من<span className="text-red-500"> *</span></label>
                <textarea value={form.bio} onChange={set("bio")} rows={5} placeholder="درباره خودتان بنویسید..."
                  className="dfield resize-none" />
              </div>
              {/* Extra existing fields the design omits, same style */}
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
            </div>
          </div>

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
              <button onClick={() => fileRef.current?.click()}
                className="btn-outline-d mt-7 !px-8 !py-2.5 font-bold text-[#7c3aed]">
                تغییر عکس
              </button>
              <p className="mt-8 text-[14px] text-gray-600 dark:text-gray-300">PNG, JPG حداکثر 2MB</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
