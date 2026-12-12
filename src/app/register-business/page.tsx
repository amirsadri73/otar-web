"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, Category, getCategoriesTree } from "@/lib/api";
import { bitmaskFromDays, toFaDigits, WEEKDAYS_FA } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Banner } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { FullMapPicker, MiniMap } from "@/components/MapPicker";
import { LimeSpinner } from "@/components/SubHeader";

interface Doc { title: string; description: string; file: File | null }
interface Hours { days: number[]; open: string; close: string }

export default function RegisterBusinessPage() {
  const { profile, loading } = useAuth();
  const [step, setStep] = useState(1);
  const [banner, setBanner] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [tree, setTree] = useState<Category[]>([]);
  const [catOpen, setCatOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedCats, setSelectedCats] = useState<Category[]>([]);
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [mobile, setMobile] = useState("");
  const [landline, setLandline] = useState("");
  const [postal, setPostal] = useState("");
  const [website, setWebsite] = useState("");
  const [docs, setDocs] = useState<Doc[]>([]);
  const [docSheet, setDocSheet] = useState(false);
  const [docTitle, setDocTitle] = useState(""); const [docDesc, setDocDesc] = useState(""); const [docFile, setDocFile] = useState<File | null>(null);
  const [docErr, setDocErr] = useState("");
  const [hours, setHours] = useState<Hours[]>([]);
  const [hoursSheet, setHoursSheet] = useState(false);
  const [hDays, setHDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [hOpen, setHOpen] = useState("09:00"); const [hClose, setHClose] = useState("18:00");
  const [pictures, setPictures] = useState<File[]>([]);
  const [preview, setPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [fieldErr, setFieldErr] = useState({ docs: false, hours: false });

  useEffect(() => { getCategoriesTree().then(setTree).catch(() => {}); }, []);

  if (loading) return <LimeSpinner />;
  if (!profile) {
    return (<>
      <div className="mx-auto max-w-[430px] lg:hidden"><div className="card rounded-2xl p-8 text-center shadow-sm"><p className="font-bold">برای ادامه وارد شوید یا ثبت‌نام کنید</p><Link href="/auth/login" className="btn-primary mt-5 block">ورود / ثبت‌نام</Link></div></div>
      <div className="hidden lg:block"><div className="dwrap py-16"><div className="dcard mx-auto max-w-[560px] p-10 text-center"><p className="text-lg font-bold">برای ادامه وارد شوید یا ثبت‌نام کنید</p><Link href="/auth/login" className="btn-purple-d mt-6 block text-center">ورود / ثبت‌نام</Link></div></div></div>
    </>);
  }
  const nationalCode = (profile.nationalCode ?? profile.national_code ?? "") as string;
  if (!nationalCode) {
    return (<>
      <div className="mx-auto max-w-[430px] lg:hidden">
        <h1 className="mb-4 text-xl font-extrabold">ثبت کسب‌وکار جدید</h1>
        <Banner tone="warn">برای ثبت کسب‌وکار ابتدا باید کد ملی خود را در پروفایل ثبت کنید.</Banner>
        <Link href="/profile/edit" className="btn-primary mt-4 block text-center">تکمیل پروفایل</Link>
      </div>
      <div className="hidden lg:block"><div className="dwrap py-16"><div className="mx-auto max-w-[560px]">
        <h1 className="mb-5 text-2xl font-extrabold">ثبت کسب‌وکار جدید</h1>
        <Banner tone="warn">برای ثبت کسب‌وکار ابتدا باید کد ملی خود را در پروفایل ثبت کنید.</Banner>
        <Link href="/profile/edit" className="btn-purple-d mt-5 block text-center">تکمیل پروفایل</Link>
      </div></div></div>
    </>);
  }

  const top = tree.filter((c) => !c.parentUuid);
  const subs = (uuid: string) => tree.filter((c) => c.parentUuid === uuid);
  const toggleCat = (c: Category) => {
    setSelectedCats((s) => s.some((x) => x.uuid === c.uuid) ? s.filter((x) => x.uuid !== c.uuid) : [...s, c]);
  };

  const next1 = () => { if (!name.trim()) { setBanner("نام کسب‌وکار الزامی است"); return; } setBanner(""); setStep(2); };
  const next2 = () => {
    if (!address.trim()) { setBanner("آدرس وارد نشده است"); return; }
    if (lat == null || lng == null) { setBanner("موقعیتی انتخاب نشده است"); return; }
    setBanner(""); setStep(3);
  };
  const addDoc = () => {
    if (!docTitle.trim() || !docFile) { setDocErr("این فیلد الزامی است"); return; }
    setDocs((d) => [...d, { title: docTitle.trim(), description: docDesc.trim(), file: docFile }]);
    setDocTitle(""); setDocDesc(""); setDocFile(null); setDocErr(""); setDocSheet(false);
  };
  const addHours = () => {
    setHours((h) => [...h, { days: hDays, open: hOpen, close: hClose }]);
    setHoursSheet(false);
  };
  const confirmStep3 = () => {
    const noDocs = docs.length === 0; const noHours = hours.length === 0;
    setFieldErr({ docs: noDocs, hours: noHours });
    if (noDocs || noHours) return;
    setPreview(true);
  };
  async function submit() {
    setSubmitting(true); setBanner("");
    try {
      const fd = new FormData();
      fd.append("title", name.trim());
      selectedCats.forEach((c) => fd.append("categoryUuids[]", c.uuid));
      fd.append("address", address.trim());
      fd.append("latitude", String(lat)); fd.append("longitude", String(lng));
      if (mobile.trim()) fd.append("mobileNumber", mobile.trim());
      if (postal.trim()) fd.append("postalCode", postal.trim());
      if (bio.trim()) fd.append("bio", bio.trim());
      if (website.trim()) fd.append("webSiteUrl", website.trim());
      if (landline.trim()) fd.append("landlineNumber", landline.trim());
      pictures.forEach((f) => fd.append("pictures[]", f));
      docs.forEach((d, i) => {
        if (d.file) fd.append(`documents[${i}][file]`, d.file);
        fd.append(`documents[${i}][title]`, d.title);
        if (d.description) fd.append(`documents[${i}][description]`, d.description);
      });
      hours.forEach((h, i) => {
        fd.append(`workingHours[${i}][daysOfWeek]`, String(bitmaskFromDays(h.days)));
        fd.append(`workingHours[${i}][openTime]`, `${h.open}:00`);
        fd.append(`workingHours[${i}][closeTime]`, `${h.close}:00`);
      });
      await apiClient("/businesses", { method: "POST", body: fd });
      setDone(true);
    } catch { setBanner("ثبت کسب‌وکار ناموفق بود. دوباره تلاش کنید."); }
    setSubmitting(false);
  }

  // Desktop (design file): single category + subcategory selects, both wired
  // into the same selectedCats state the mobile picker uses, so both UUIDs go
  // out in the existing categoryUuids[] payload field.
  const mainCat = selectedCats.find((c) => !c.parentUuid);
  const subCat = selectedCats.find((c) => c.parentUuid && (!mainCat || c.parentUuid === mainCat.uuid));
  const pickMainCat = (uuid: string) => { const c = top.find((x) => x.uuid === uuid); setSelectedCats(c ? [c] : []); };
  const pickSubCat = (uuid: string) => { const sub = tree.find((x) => x.uuid === uuid); setSelectedCats(mainCat ? (sub ? [mainCat, sub] : [mainCat]) : (sub ? [sub] : [])); };
  // Desktop step 1 main image = pictures[0] (API uses the first picture as thumbnail).
  const setMainPicture = (f: File | null) => { if (f) setPictures((pics) => pics.length ? [f, ...pics.slice(1)] : [f]); };
  // Desktop «ثبت نهایی»: same docs/hours validation as confirmStep3, then existing submit().
  const finalSubmit = () => {
    const noDocs = docs.length === 0; const noHours = hours.length === 0;
    setFieldErr({ docs: noDocs, hours: noHours });
    if (noDocs || noHours) return;
    submit();
  };

  if (done) {
    return (<>
      <div className="mx-auto max-w-[430px] text-center lg:hidden">
        <div className="card rounded-2xl p-8 shadow-sm">
          <Icon name="check-circle" className="mx-auto h-16 w-16 text-[#16a34a]" />
          <h1 className="mt-4 text-xl font-extrabold">کسب‌وکار با موفقیت ثبت شد!</h1>
          <p className="mt-2 text-sm leading-7 text-gray-600">پس از بررسی، کسب‌وکار شما در برنامه نمایش داده خواهد شد</p>
          <Link href="/profile/businesses" className="btn-primary mt-6 block">کسب‌وکارهای من</Link>
        </div>
      </div>
      <div className="hidden lg:block"><div className="dwrap py-16"><div className="dcard mx-auto max-w-[560px] p-10 text-center">
        <Icon name="check-circle" className="mx-auto h-16 w-16 text-[#16a34a]" />
        <h1 className="mt-4 text-2xl font-extrabold">کسب‌وکار با موفقیت ثبت شد!</h1>
        <p className="mt-2 leading-7 text-gray-600 dark:text-gray-400">پس از بررسی، کسب‌وکار شما در برنامه نمایش داده خواهد شد</p>
        <Link href="/profile/businesses" className="btn-purple-d mt-6 block text-center">کسب‌وکارهای من</Link>
      </div></div></div>
    </>);
  }


  return (<>
    {/* ===== Desktop (lg) — client design file; same state/logic as mobile ===== */}
    <div className="hidden lg:block">
      <div className="dwrap py-10">
        <div className="grid grid-cols-[1.35fr_1fr] items-start gap-14">
          {/* Form column (right in RTL) */}
          <div>
            {/* Stepper — LTR as designed: 1 left … 3 right */}
            <div dir="ltr" className="relative mb-10 px-2">
              <span aria-hidden className="absolute inset-x-16 top-8 border-t-2 border-[#d9d9de] dark:border-[#2a2a32]" />
              <div className="relative flex justify-between">
                {[{ n: 1, label: "اطلاعات پایه" }, { n: 2, label: "اطلاعات تماس و موقعیت" }, { n: 3, label: "تصاویر و تایید نهایی" }].map(({ n, label }) => (
                  <button key={n} type="button" disabled={n >= step} onClick={() => setStep(n)}
                    className="flex w-36 flex-col items-center gap-3 text-center disabled:cursor-default">
                    <span className={`flex h-16 w-16 items-center justify-center rounded-full text-xl font-extrabold ${step === n ? "bg-[#7c3aed] text-white" : "bg-[#e7e7e7] text-gray-800 dark:bg-[#2a2a32] dark:text-gray-200"}`}>{n}</span>
                    <span dir="rtl" className={`text-[15px] leading-6 ${step === n ? "font-extrabold" : "font-semibold text-gray-700 dark:text-gray-300"}`}>{label}</span>
                  </button>
                ))}
              </div>
            </div>
            {banner && <div className="mb-5"><Banner>{banner}</Banner></div>}

            {step === 1 && (
              <div className="space-y-5">
                <label className="flex h-[190px] cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-[10px] bg-[#f2f2f2] text-gray-400 dark:bg-[#232329]">
                  {pictures[0]
                    ? <img src={URL.createObjectURL(pictures[0])} alt={pictures[0].name} className="h-full w-full object-cover" />
                    : <><Icon name="camera" className="h-14 w-14" /><span className="text-[15px]">افزودن تصویر اصلی <span className="text-red-500">*</span></span></>}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setMainPicture(e.target.files?.[0] ?? null)} />
                </label>
                <input className="dfield" placeholder="نام کسب و کار *" value={name} onFocus={() => setBanner("")} onChange={(e) => setName(e.target.value)} />
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <select className="dfield appearance-none pl-10" value={mainCat?.uuid ?? ""} onChange={(e) => pickMainCat(e.target.value)}>
                      <option value="">انتخاب دسته بندی *</option>
                      {top.map((c) => <option key={c.uuid} value={c.uuid}>{c.name}</option>)}
                    </select>
                    <Icon name="chevron-down" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  </div>
                  <div className="relative">
                    <select className="dfield appearance-none pl-10 disabled:opacity-50" value={subCat?.uuid ?? ""} disabled={!mainCat} onChange={(e) => pickSubCat(e.target.value)}>
                      <option value="">انتخاب زیر دسته بندی</option>
                      {(mainCat ? subs(mainCat.uuid) : []).map((c) => <option key={c.uuid} value={c.uuid}>{c.name}</option>)}
                    </select>
                    <Icon name="chevron-down" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                <textarea className="dfield" rows={5} placeholder="توضیح کوتاهی درباره کسب و کار خود بنویسید... *" value={bio} onChange={(e) => setBio(e.target.value)} />
                <div className="grid grid-cols-2 gap-4 pt-1">
                  <Link href="/profile" className="btn-outline-d text-center">انصراف</Link>
                  <button className="btn-purple-d" onClick={next1}>مرحله بعد</button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <input className="dfield" placeholder="آدرس *" value={address} onChange={(e) => setAddress(e.target.value)} />
                <div>
                  <p className="mb-2 font-bold text-gray-500 dark:text-gray-400">موقعیت روی نقشه <span className="text-red-500">*</span></p>
                  <div className="[&>div]:[height:185px_!important] [&>div]:rounded-[10px]">
                    <MiniMap lat={lat} lng={lng} onOpen={() => setMapOpen(true)} />
                  </div>
                  {lat != null && lng != null && <p className="mt-2 text-xs text-gray-500" dir="ltr">موقعیت انتخاب‌شده: {lat.toFixed(6)}, {lng.toFixed(6)}</p>}
                </div>
                <input className="dfield" dir="ltr" placeholder="شماره تماس *" value={mobile} onChange={(e) => setMobile(e.target.value)} />
                {/* Existing optional fields the design omits — kept so nothing is lost */}
                <div className="grid grid-cols-2 gap-4">
                  <input className="dfield" dir="ltr" placeholder="شماره تلفن ثابت" value={landline} onChange={(e) => setLandline(e.target.value)} />
                  <input className="dfield" dir="ltr" placeholder="کد پستی (۱۰ رقم)" maxLength={10} value={postal} onChange={(e) => setPostal(e.target.value)} />
                </div>
                <input className="dfield" dir="ltr" placeholder="آدرس وب‌سایت" value={website} onChange={(e) => setWebsite(e.target.value)} />
                <div className="grid grid-cols-2 gap-4 pt-1">
                  <Link href="/profile" className="btn-outline-d text-center">انصراف</Link>
                  <button className="btn-purple-d" onClick={next2}>مرحله بعد</button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <p className="mb-3 font-bold text-gray-500 dark:text-gray-400">تصاویر کسب و کار <span className="text-red-500">*</span></p>
                  <div className="grid grid-cols-3 gap-4">
                    {pictures.map((f, i) => (
                      <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-[#f2f2f2] dark:bg-[#232329]">
                        <img src={URL.createObjectURL(f)} alt={f.name} className="h-full w-full object-cover" />
                        <button onClick={() => setPictures((pics) => pics.filter((_, j) => j !== i))} aria-label="حذف تصویر"
                          className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow"><Icon name="close" className="h-4 w-4 text-gray-600" /></button>
                      </div>
                    ))}
                    {Array.from({ length: Math.max(5 - pictures.length, 1) }).map((_, i) => (
                      <label key={`add-${i}`} className="flex aspect-[4/3] cursor-pointer items-center justify-center rounded-[10px] bg-[#f2f2f2] text-gray-400 dark:bg-[#232329]">
                        <Icon name={pictures.length === 0 && i === 0 ? "camera" : "plus"} className="h-9 w-9" />
                        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setPictures((pics) => [...pics, ...Array.from(e.target.files ?? [])])} />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Required by API/app, omitted in design — restyled to match */}
                <div className={`rounded-[10px] border p-5 dark:border-[#2a2a32] ${fieldErr.docs ? "border-red-400" : "border-[#d9d9de]"}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-extrabold">اسناد <span className="text-red-500">*</span></h2>
                    <button className="btn-outline-d !px-5 !py-2 text-sm" onClick={() => setDocSheet(true)}>افزودن سند</button>
                  </div>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">حداقل یک مدرک برای تأیید کسب‌وکار خود بارگذاری کنید.</p>
                  {docs.length === 0
                    ? <p className="mt-3 rounded-[10px] bg-[#f3f4f6] p-3 text-center text-sm text-gray-500 dark:bg-[#232329]">سندی اضافه نشده</p>
                    : docs.map((d, i) => <p key={i} className="mt-2 rounded-[10px] bg-[#f3f4f6] px-3 py-2 text-sm font-semibold dark:bg-[#232329]">{d.title} — {d.file?.name}</p>)}
                  {fieldErr.docs && <p className="mt-1 text-xs text-red-500">این فیلد الزامی است</p>}
                </div>

                <div className={`rounded-[10px] border p-5 dark:border-[#2a2a32] ${fieldErr.hours ? "border-red-400" : "border-[#d9d9de]"}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-extrabold">ساعات کاری <span className="text-red-500">*</span></h2>
                    <button className="btn-outline-d !px-5 !py-2 text-sm" onClick={() => setHoursSheet(true)}>افزودن ساعات کاری</button>
                  </div>
                  {hours.length === 0
                    ? <p className="mt-3 rounded-[10px] bg-[#f3f4f6] p-3 text-center text-sm text-gray-500 dark:bg-[#232329]">ساعات کاری اضافه نشده</p>
                    : hours.map((h, i) => (
                      <div key={i} className="mt-2 flex items-center gap-2 rounded-[10px] bg-[#f3f4f6] px-3 py-2 dark:bg-[#232329]">
                        <Icon name="clock" className="h-5 w-5 text-[#16a34a]" />
                        <div className="flex-1"><p className="text-sm font-bold" dir="ltr">{toFaDigits(h.open)} - {toFaDigits(h.close)}</p><p className="text-xs text-gray-500 dark:text-gray-400">{h.days.map((d) => WEEKDAYS_FA[d]).join("، ")}</p></div>
                        <button onClick={() => setHours((hh) => hh.filter((_, j) => j !== i))} aria-label="حذف"><Icon name="close" className="h-5 w-5 text-gray-400" /></button>
                      </div>
                    ))}
                  {fieldErr.hours && <p className="mt-1 text-xs text-red-500">این فیلد الزامی است</p>}
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <button className="btn-outline-d" onClick={() => { setPreview(false); setStep(1); }}>ویرایش</button>
                  <button className="btn-purple-d disabled:opacity-60" onClick={finalSubmit} disabled={submitting}>{submitting ? "در حال ارسال..." : "ثبت نهایی"}</button>
                </div>
              </div>
            )}
          </div>

          {/* Tips column (left in RTL) */}
          <aside className="rounded-2xl border border-[#d9d9de] p-8 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
            <h2 className="mb-4 text-xl font-extrabold">نکات مهم:</h2>
            <ul className="space-y-3 leading-8 text-gray-700 dark:text-gray-300">
              {[
                "تصویر اصلی واضح و باکیفیت انتخاب کنید؛ اولین تصویر به‌عنوان تصویر اصلی کسب‌وکار شما نمایش داده می‌شود.",
                "دسته‌بندی و زیر دسته‌بندی را دقیق انتخاب کنید تا مشتریان راحت‌تر شما را پیدا کنند.",
                "آدرس را کامل بنویسید و موقعیت دقیق روی نقشه را مشخص کنید تا مسیریابی برای مشتریان درست انجام شود.",
                "شماره تماس فعال وارد کنید؛ مشتریان از همین شماره با شما در ارتباط خواهند بود.",
                "برای تأیید کسب‌وکار، حداقل یک سند معتبر (مثل جواز کسب) بارگذاری کنید.",
                "ساعات کاری را دقیق ثبت کنید تا وضعیت باز یا بسته بودن کسب‌وکار درست نمایش داده شود.",
                "پس از ثبت نهایی، کسب‌وکار شما پس از بررسی و تأیید در اتار نمایش داده خواهد شد.",
              ].map((t) => (
                <li key={t} className="flex gap-2"><span aria-hidden className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7c3aed]" /><span>{t}</span></li>
              ))}
            </ul>
            <img src="/images/desktop/hero-illustration.png" alt="" className="mx-auto mt-8 w-full max-w-[380px]" />
          </aside>
        </div>
      </div>
    </div>

    {/* ===== Mobile (unchanged Flutter replica) ===== */}
    <div className="mx-auto max-w-[430px] lg:hidden">
      <h1 className="mb-4 text-xl font-extrabold">{step === 3 ? "تصاویر و تأیید نهایی" : "ثبت کسب‌وکار جدید"}</h1>
      {/* Stepper — 3 circles, RTL: 1 right, 3 left; only current step purple */}
      <div className="mb-6 flex items-center justify-center gap-3" dir="rtl">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold ${step === n ? "bg-[#7c3aed] text-white" : "bg-[#ececf1] text-gray-500"}`}>{toFaDigits(n)}</span>
        ))}
      </div>
      {banner && <div className="mb-4"><Banner>{banner}</Banner></div>}

      {step === 1 && (
        <div className="card space-y-4 rounded-2xl p-4 shadow-sm">
          <label className="block text-sm font-bold">نام *<input className="field mt-1" placeholder="نام کسب‌وکار" value={name} onFocus={() => setBanner("")} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block text-sm font-bold">بیوگرافی<textarea className="field mt-1" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} /></label>
          <div>
            <p className="mb-2 text-sm font-bold">انتخاب دسته‌بندی</p>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {selectedCats.map((c) => <span key={c.uuid} className="rounded-full bg-[#dcfce7] px-3 py-1 text-xs font-bold text-[#16a34a]">{c.name}</span>)}
            </div>
            <button className="btn-outline w-full" onClick={() => setCatOpen(true)}>افزودن دسته‌بندی</button>
          </div>
          <button className="btn-primary" onClick={next1}>مرحله بعد</button>
        </div>
      )}

      {step === 2 && (
        <div className="card space-y-4 rounded-2xl p-4 shadow-sm">
          <label className="block text-sm font-bold">آدرس *<input className="field mt-1" placeholder="آدرس کامل را وارد کنید" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
          <div>
            <p className="mb-2 text-sm font-bold">موقعیت روی نقشه</p>
            <MiniMap lat={lat} lng={lng} onOpen={() => setMapOpen(true)} />
            {lat != null && lng != null && <p className="mt-2 text-xs text-gray-500" dir="ltr">موقعیت انتخاب‌شده: {lat.toFixed(6)}, {lng.toFixed(6)}</p>}
          </div>
          <label className="block text-sm font-bold">شماره موبایل<input className="field mt-1" dir="ltr" placeholder="شماره موبایل (مثال: ۰۹۱۲۳۴۵۶۷۸۹)" value={mobile} onChange={(e) => setMobile(e.target.value)} /></label>
          <label className="block text-sm font-bold">شماره تلفن ثابت<input className="field mt-1" dir="ltr" placeholder="شماره تلفن ثابت (مثال: ۰۲۱۱۳۳۴۴۶۷)" value={landline} onChange={(e) => setLandline(e.target.value)} /></label>
          <label className="block text-sm font-bold">کد پستی<input className="field mt-1" dir="ltr" placeholder="کد پستی (۱۰ رقم)" maxLength={10} value={postal} onChange={(e) => setPostal(e.target.value)} /></label>
          <label className="block text-sm font-bold">آدرس وب‌سایت<input className="field mt-1" dir="ltr" placeholder="آدرس وب‌سایت" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          <div className="flex gap-2">
            <button className="btn-outline flex-1" onClick={() => setStep(1)}>بازگشت</button>
            <button className="btn-primary flex-[2]" onClick={next2}>مرحله بعد</button>
          </div>
        </div>
      )}

      {step === 3 && !preview && (
        <div className="space-y-4">
          <div className={`card rounded-2xl p-4 shadow-sm ${fieldErr.docs ? "border-red-400" : ""}`}>
            <div className="flex items-center gap-1"><h2 className="font-extrabold">اسناد *</h2><span className="text-gray-400" title="حداقل یک مدرک برای تأیید کسب‌وکار خود بارگذاری کنید.">؟</span></div>
            <p className="mt-1 text-xs text-gray-500">حداقل یک مدرک برای تأیید کسب‌وکار خود بارگذاری کنید.</p>
            {docs.length === 0 ? <p className="mt-3 rounded-xl bg-[#f3f4f6] p-3 text-center text-sm text-gray-500">سندی اضافه نشده</p>
              : docs.map((d, i) => <p key={i} className="mt-2 rounded-xl bg-[#f3f4f6] px-3 py-2 text-sm font-semibold">{d.title} — {d.file?.name}</p>)}
            {fieldErr.docs && <p className="mt-1 text-xs text-red-500">این فیلد الزامی است</p>}
            <button className="btn-outline mt-3 w-full" onClick={() => setDocSheet(true)}>افزودن سند</button>
          </div>

          <div className={`card rounded-2xl p-4 shadow-sm ${fieldErr.hours ? "border-red-400" : ""}`}>
            <h2 className="font-extrabold">ساعات کاری *</h2>
            {hours.length === 0 ? <p className="mt-3 rounded-xl bg-[#f3f4f6] p-3 text-center text-sm text-gray-500">ساعات کاری اضافه نشده</p>
              : hours.map((h, i) => (
                <div key={i} className="mt-2 flex items-center gap-2 rounded-xl bg-[#f3f4f6] px-3 py-2">
                  <Icon name="clock" className="h-5 w-5 text-[#16a34a]" />
                  <div className="flex-1"><p className="text-sm font-bold" dir="ltr">{toFaDigits(h.open)} - {toFaDigits(h.close)}</p><p className="text-xs text-gray-500">{h.days.map((d) => WEEKDAYS_FA[d]).join("، ")}</p></div>
                  <button onClick={() => setHours((hh) => hh.filter((_, j) => j !== i))} aria-label="حذف"><Icon name="close" className="h-5 w-5 text-gray-400" /></button>
                </div>
              ))}
            {fieldErr.hours && <p className="mt-1 text-xs text-red-500">این فیلد الزامی است</p>}
            <button className="btn-outline mt-3 w-full" onClick={() => setHoursSheet(true)}>افزودن ساعات کاری</button>
          </div>

          <div className="card rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-1"><h2 className="font-extrabold">تصاویر کسب‌وکار</h2><span className="text-gray-400" title="این تصاویر در پروفایل کسب‌وکار شما به مشتریان نمایش داده می‌شوند.">؟</span></div>
            <p className="mt-1 text-xs text-gray-500">این تصاویر در پروفایل کسب‌وکار شما به مشتریان نمایش داده می‌شوند. اولین تصویر فهرست به‌عنوان تصویر بندانگشتی کسب‌وکار استفاده می‌شود.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {pictures.map((f, i) => <img key={i} src={URL.createObjectURL(f)} alt={f.name} className="h-20 w-20 rounded-xl object-cover" />)}
              <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-xl bg-[#f3f4f6] text-gray-400"><Icon name="camera" className="h-7 w-7" /><input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setPictures((p) => [...p, ...Array.from(e.target.files ?? [])])} /></label>
            </div>
          </div>

          <div className="flex gap-2">
            <button className="btn-outline flex-1" onClick={() => setStep(2)}>بازگشت</button>
            <button className="btn-primary flex-[2]" onClick={confirmStep3}>تأیید و پیش‌نمایش کسب‌وکار</button>
          </div>
        </div>
      )}

      {step === 3 && preview && (
        <div className="space-y-4">
          <div className="card rounded-2xl p-4 shadow-sm">
            <h2 className="mb-3 font-extrabold">پیش‌نمایش کسب‌وکار</h2>
            <p className="text-lg font-extrabold">{name}</p>
            {bio && <p className="mt-1 text-sm text-gray-600">{bio}</p>}
            <p className="mt-2 text-sm"><span className="font-bold text-gray-500">دسته‌بندی: </span>{selectedCats.map((c) => c.name).join("، ")}</p>
            <p className="mt-1 text-sm"><span className="font-bold text-gray-500">آدرس: </span>{address}</p>
            <p className="mt-1 text-sm"><span className="font-bold text-gray-500">اسناد: </span>{toFaDigits(docs.length)} سند</p>
            <p className="mt-1 text-sm"><span className="font-bold text-gray-500">تصاویر: </span>{toFaDigits(pictures.length)} تصویر</p>
          </div>
          <div className="flex gap-2">
            <button className="btn-outline flex-1" onClick={() => setPreview(false)}>بازگشت</button>
            <button className="btn-primary flex-[2]" onClick={submit} disabled={submitting}>{submitting ? "در حال ارسال..." : "ارسال نهایی"}</button>
          </div>
        </div>
      )}

    </div>

    {/* Category picker sheet */}
      {catOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 lg:items-center" onClick={() => setCatOpen(false)}>
          <div className="sheet max-h-[80vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 lg:max-w-[560px] lg:rounded-3xl lg:dark:bg-[#1c1c22]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-extrabold">دسته‌بندی‌ها {selectedCats.length > 0 && <span className="text-[#16a34a]">{toFaDigits(selectedCats.length)} ✓</span>}</h3>
              <button onClick={() => setCatOpen(false)} aria-label="بستن"><Icon name="close" className="h-6 w-6" /></button>
            </div>
            {top.map((c) => (
              <div key={c.uuid}>
                <div className="flex items-center gap-2 rounded-xl px-2 py-2.5 hover:bg-gray-50">
                  <input type="checkbox" checked={selectedCats.some((x) => x.uuid === c.uuid)} onChange={() => toggleCat(c)} className="h-5 w-5 accent-[#16a34a]" />
                  <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#dcfce7]">
                    {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover" /> : <Icon name="grid" className="h-5 w-5 text-[#16a34a]" />}
                  </span>
                  <button className="flex-1 text-right font-semibold" onClick={() => toggleCat(c)}>{c.name}</button>
                  {subs(c.uuid).length > 0 && <button onClick={() => setExpanded(expanded === c.uuid ? null : c.uuid)} aria-label="زیردسته‌ها"><Icon name="chevron-down" className={`h-5 w-5 text-gray-400 transition ${expanded === c.uuid ? "rotate-180" : ""}`} /></button>}
                </div>
                {expanded === c.uuid && subs(c.uuid).map((s) => (
                  <button key={s.uuid} onClick={() => toggleCat(s)} className={`mr-8 flex w-[calc(100%-2rem)] items-center gap-2 rounded-xl px-3 py-2 text-right text-sm ${selectedCats.some((x) => x.uuid === s.uuid) ? "bg-[#dcfce7]" : "hover:bg-gray-50"}`}>
                    <input type="checkbox" readOnly checked={selectedCats.some((x) => x.uuid === s.uuid)} className="h-4 w-4 accent-[#16a34a]" />
                    <span className="font-semibold">{s.name}</span>
                  </button>
                ))}
              </div>
            ))}
            <div className="mt-4 flex gap-2">
              <button className="btn-outline flex-1" onClick={() => setSelectedCats([])}>پاک کردن</button>
              <button className="btn-green flex-1" onClick={() => setCatOpen(false)}>✓ انتخاب</button>
            </div>
          </div>
        </div>
      )}

      {/* Document sheet */}
      {docSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 lg:items-center" onClick={() => setDocSheet(false)}>
          <div className="sheet w-full max-w-[430px] space-y-3 rounded-t-3xl bg-white p-5 pb-8 lg:max-w-[560px] lg:rounded-3xl lg:dark:bg-[#1c1c22]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold">افزودن سند</h3>
            <label className="block text-sm font-bold">عنوان سند *<input className={`field mt-1 ${docErr && !docTitle.trim() ? "field-error" : ""}`} value={docTitle} onChange={(e) => setDocTitle(e.target.value)} /></label>
            {docErr && !docTitle.trim() && <p className="text-xs text-red-500">این فیلد الزامی است</p>}
            <label className="block text-sm font-bold">توضیحات سند<textarea className="field mt-1" rows={2} value={docDesc} onChange={(e) => setDocDesc(e.target.value)} /></label>
            <label className={`block rounded-xl bg-[#f3f4f6] p-4 text-center text-sm font-semibold text-gray-500 ${docErr && !docFile ? "border-2 border-red-400" : ""}`}>
              پیوست تصویر یا PDF {docFile ? `— ${docFile.name}` : ""}
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} />
            </label>
            {docErr && !docFile && <p className="text-xs text-red-500">این فیلد الزامی است</p>}
            <div className="flex gap-2">
              <button className="btn-outline flex-1" onClick={() => setDocSheet(false)}>لغو</button>
              <button className="btn-primary flex-1" onClick={addDoc}>افزودن</button>
            </div>
          </div>
        </div>
      )}

      {/* Working hours sheet */}
      {hoursSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 lg:items-center" onClick={() => setHoursSheet(false)}>
          <div className="sheet w-full max-w-[430px] space-y-4 rounded-t-3xl bg-white p-5 pb-8 lg:max-w-[560px] lg:rounded-3xl lg:dark:bg-[#1c1c22]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold">افزودن ساعات کاری</h3>
            <div>
              <p className="mb-2 text-sm font-bold">انتخاب روزها</p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS_FA.map((d, i) => (
                  <button key={d} onClick={() => setHDays((ds) => ds.includes(i) ? ds.filter((x) => x !== i) : [...ds, i])}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${hDays.includes(i) ? "bg-[#7c3aed] text-white" : "bg-white text-gray-600 ring-1 ring-gray-200"}`}>{d}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-bold">ساعت باز شدن<input type="time" className="field mt-1" dir="ltr" value={hOpen} onChange={(e) => setHOpen(e.target.value)} /></label>
              <label className="block text-sm font-bold">ساعت بسته شدن<input type="time" className="field mt-1" dir="ltr" value={hClose} onChange={(e) => setHClose(e.target.value)} /></label>
            </div>
            <div className="flex gap-2">
              <button className="btn-outline flex-1" onClick={() => setHoursSheet(false)}>لغو</button>
              <button className="btn-primary flex-1" onClick={addHours}>افزودن</button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen map */}
      {mapOpen && (
        <FullMapPicker initial={lat != null && lng != null ? [lat, lng] : [35.0245, 50.3536]}
          onClose={() => setMapOpen(false)}
          onConfirm={(la, ln, addr) => {
            setLat(la); setLng(ln);
            if (addr) setAddress(addr); // matches the Flutter app: reverse-geocoded address overwrites the typed address
            setMapOpen(false);
          }} />
      )}
  </>);
}
