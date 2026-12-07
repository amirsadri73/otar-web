"use client";
import React, { useEffect, useState } from "react";
import { apiClient, ProfileData } from "@/lib/api";
import { Banner, BtnSpinner } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { Icon, IconName } from "@/components/icons";
import { LimeSpinner, SubHeader, SubPage } from "@/components/SubHeader";
import { Toggle } from "@/components/SearchFilters";

// Flutter edit-profile page (verified in-app 2026-12-05): centred grey
// avatar circle with a grey camera icon INSIDE it; fields with FLOATING
// labels (small grey label in a notch on the top border), white fill,
// grey icon at the right edge; birth date is the exception — bold label
// above + light-grey filled field; then a «تغییر رمز عبور» row with a
// toggle at the left; purple «ذخیره تغییرات» at the end.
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
      birthDate: ((profile.birthDate ?? "") as string).slice(0, 10),
    });
  }, [profile]);

  if (!profile) return <SubPage><SubHeader title="ویرایش پروفایل" /><LimeSpinner /></SubPage>;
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
        {err && <Banner>{err}</Banner>}
        {msg && <Banner tone="warn">{msg}</Banner>}
        <button className="btn-primary !mt-7" onClick={save} disabled={busy} aria-busy={busy}>{busy ? <BtnSpinner /> : "ذخیره تغییرات"}</button>
      </div>
    </SubPage>
  );
}
