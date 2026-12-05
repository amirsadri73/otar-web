"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiClient, Category, getCategoriesTree } from "@/lib/api";
import { bitmaskFromDays, toFaDigits, WEEKDAYS_FA } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Banner } from "@/components/ui";
import { useAuth } from "@/components/providers";
import { FullMapPicker, MiniMap } from "@/components/MapPicker";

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

  if (loading) return <p className="p-6 text-center text-sm text-gray-500">در حال بارگذاری...</p>;
  if (!profile) {
    return <div className="mx-auto max-w-[430px]"><div className="card rounded-2xl p-8 text-center shadow-sm"><p className="font-bold">برای ادامه وارد شوید یا ثبت‌نام کنید</p><Link href="/auth/login" className="btn-primary mt-5 block">ورود / ثبت‌نام</Link></div></div>;
  }
  const nationalCode = (profile.nationalCode ?? profile.national_code ?? "") as string;
  if (!nationalCode) {
    return (
      <div className="mx-auto max-w-[430px]">
        <h1 className="mb-4 text-xl font-extrabold">ثبت کسب‌وکار جدید</h1>
        <Banner tone="warn">برای ثبت کسب‌وکار ابتدا باید کد ملی خود را در پروفایل ثبت کنید.</Banner>
        <Link href="/profile/edit" className="btn-primary mt-4 block text-center">تکمیل پروفایل</Link>
      </div>
    );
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

  if (done) {
    return (
      <div className="mx-auto max-w-[430px] text-center">
        <div className="card rounded-2xl p-8 shadow-sm">
          <Icon name="check-circle" className="mx-auto h-16 w-16 text-[#16a34a]" />
          <h1 className="mt-4 text-xl font-extrabold">کسب‌وکار با موفقیت ثبت شد!</h1>
          <p className="mt-2 text-sm leading-7 text-gray-600">پس از بررسی، کسب‌وکار شما در برنامه نمایش داده خواهد شد</p>
          <Link href="/profile/businesses" className="btn-primary mt-6 block">کسب‌وکارهای من</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[430px]">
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

      {/* Category picker sheet */}
      {catOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setCatOpen(false)}>
          <div className="sheet max-h-[80vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setDocSheet(false)}>
          <div className="sheet w-full max-w-[430px] space-y-3 rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setHoursSheet(false)}>
          <div className="sheet w-full max-w-[430px] space-y-4 rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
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
    </div>
  );
}
