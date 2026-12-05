"use client";
import { useState } from "react";
import Link from "next/link";
import { apiClient, Business, CommentItem } from "@/lib/api";
import { daysLabel, mapsLink, shortTime, timeAgoFa, toFaDigits } from "@/lib/format";
import { Icon, IconName } from "./icons";
import { Banner, BusinessImage } from "./ui";
import { useAuth } from "./providers";

export default function BusinessDetail({ business: b, initialComments, totalComments }: {
  business: Business; initialComments: CommentItem[]; totalComments: number;
}) {
  const [tab, setTab] = useState<"info" | "reviews" | "gallery">("info");
  const [fav, setFav] = useState(!!b.isSaved);
  const [comments, setComments] = useState(initialComments);
  const [commentText, setCommentText] = useState("");
  const [rating, setRating] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const { profile } = useAuth();
  const pics = b.pictures ?? [];
  const hero = b.firstPicturePath || pics[0]?.picturePath;

  const needLogin = () => { if (!profile) { setMsg("برای ادامه وارد شوید یا ثبت‌نام کنید"); return true; } return false; };

  async function toggleFav() {
    if (needLogin()) return;
    const next = !fav; setFav(next);
    try {
      if (next) await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "POST" });
      else await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "DELETE" });
    } catch { setFav(!next); setMsg("افزودن به علاقه‌مندی‌ها انجام نشد."); }
  }
  async function submitRating(v: number) {
    if (needLogin()) return;
    setRating(v); setBusy(true);
    try { await apiClient(`/businesses/${b.uuid}/rating`, { method: "POST", body: JSON.stringify({ rating: v }) }); setMsg("امتیاز ثبت شد."); }
    catch { setMsg("ثبت امتیاز انجام نشد."); }
    setBusy(false);
  }
  async function submitComment() {
    if (needLogin() || !commentText.trim()) return;
    setBusy(true);
    try {
      await apiClient(`/businesses/${b.uuid}/comments/store`, { method: "POST", body: JSON.stringify({ content: commentText.trim() }) });
      setComments((c) => [{ uuid: `tmp-${Date.now()}`, content: commentText.trim(), createdAt: new Date().toISOString(), user: profile?.firstname ?? profile?.username ?? "شما", status: "approved", replies: [] }, ...c]);
      setCommentText(""); setMsg("نظر ذخیره شد.");
    } catch { setMsg("ذخیرهٔ نظر انجام نشد."); }
    setBusy(false);
  }
  const share = async () => {
    const url = `${window.location.origin}/business/${b.uuid}`;
    try { await navigator.clipboard.writeText(url); setMsg("کپی شد"); } catch { setMsg(url); }
  };

  return (
    <div className="mx-auto max-w-[430px] lg:max-w-[720px]">
      {/* Hero — full-bleed like the Flutter app (no rounding, taller).
          Back chevron at the TOP-LEFT, heart at the TOP-RIGHT. */}
      <div className="relative -mx-4 overflow-hidden lg:-mx-6">
        {hero ? <img src={hero} alt={b.title} className="h-[340px] w-full object-cover" /> : <BusinessImage b={b} className="h-[340px] w-full" />}
        <Link href="/" className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow"><Icon name="chevron-left" className="h-6 w-6" /></Link>
        <button onClick={toggleFav} aria-label="افزودن به علاقه‌مندی‌ها" className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow">
          <Icon name="heart" filled={fav} className={`h-6 w-6 ${fav ? "text-red-500" : "text-gray-800"}`} />
        </button>
      </div>

      <div className="mt-4">
        <h1 className="text-right text-2xl font-extrabold">{b.title}</h1>
        {b.commentsCount ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-500">
            <span className="font-bold text-gray-700">{toFaDigits((b.averageRating ?? 5).toFixed(1))}</span>
            <Icon name="star" filled className="h-4 w-4 text-amber-400" />
            <span>({toFaDigits(totalComments)} نظر)</span>
          </p>
        ) : (
          <p className="mt-1.5 flex items-center gap-2 text-sm text-gray-500">
            <span>امتیازی ثبت نشده</span>
            <span className="inline-flex items-center gap-0.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" className="h-4 w-4 text-gray-400" />)}
            </span>
          </p>
        )}
        {b.categories?.[0] && <p className="mt-1.5 text-[15px] text-gray-600">{b.categories[0].name}</p>}
      </div>

      {/* Two plain actions, icon above label, no button background */}
      <div className="mt-5 grid grid-cols-2">
        <a href={mapsLink(b.latitude, b.longitude)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1.5 py-1 text-sm font-bold">
          <Icon name="location" className="h-7 w-7" />
          مسیریابی
        </a>
        <button onClick={share} className="flex flex-col items-center gap-1.5 py-1 text-sm font-bold">
          <Icon name="share" className="h-7 w-7" />
          اشتراک‌گذاری
        </button>
      </div>
      {msg && <div className="mt-3"><Banner tone="warn">{msg}</Banner></div>}

      {/* Tabs — in the Flutter app اطلاعات is on the LEFT, نظرات centre,
          گالری on the RIGHT, so this row is laid out LTR. */}
      <div dir="ltr" className="mt-6 flex border-b border-[#ececf1] text-sm font-bold">
        {(["info", "reviews", "gallery"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`flex-1 border-b-2 pb-2 ${tab === t ? "border-[#7c3aed] text-[#7c3aed]" : "border-transparent text-gray-400"}`}>
            {t === "info" ? "اطلاعات" : t === "reviews" ? "نظرات" : "گالری"}
          </button>
        ))}
      </div>

      {tab === "info" && (
        <div className="mt-4 space-y-3">
          {b.bio && (
            <InfoCard title="بیوگرافی" icon="info">
              <p className="text-[15px]">{b.bio}</p>
            </InfoCard>
          )}
          {b.address && (
            <InfoCard title="آدرس" icon="location">
              <p className="text-[15px]">{b.address}</p>
            </InfoCard>
          )}
          {b.workingHours?.length ? (
            <InfoCard title="ساعات کاری" icon="clock">
              {b.workingHours.map((w, i) => (
                <div key={i} className="mb-2 last:mb-0">
                  <p className="flex items-center gap-2 text-[15px] font-bold">
                    <span>{toFaDigits(shortTime(w.openTime))} – {toFaDigits(shortTime(w.closeTime))}</span>
                    <Icon name="clock" className="h-4 w-4 text-[#84cc16]" />
                  </p>
                  <p className="mt-0.5 text-sm text-gray-500">{daysLabel(w.daysOfWeek)}</p>
                </div>
              ))}
            </InfoCard>
          ) : null}
          {b.categories?.length ? (
            <InfoCard title="دسته‌بندی‌ها" icon="grid">
              <div className="flex flex-wrap gap-1.5">
                {b.categories.map((c) => <span key={c.uuid} className="rounded-full bg-[#f0fdf4] px-3 py-1.5 text-xs font-semibold text-gray-800">{c.name}</span>)}
              </div>
            </InfoCard>
          ) : null}
          {b.mobileNumber && (
            <InfoCard title="موبایل" icon="phone">
              <a href={`tel:${b.mobileNumber}`} className="text-[15px] text-[#7c3aed]" dir="ltr">{b.mobileNumber}</a>
            </InfoCard>
          )}
          {b.landlineNumber && (
            <InfoCard title="تلفن ثابت" icon="phone">
              <span className="text-[15px]" dir="ltr">{b.landlineNumber}</span>
            </InfoCard>
          )}
          {b.webSiteUrl && (
            <InfoCard title="وب‌سایت" icon="globe">
              <a href={b.webSiteUrl} target="_blank" rel="noreferrer" className="break-all text-[15px] text-[#7c3aed]">{b.webSiteUrl}</a>
            </InfoCard>
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="mt-4 space-y-3">
          {comments.length === 0 && <p className="card rounded-2xl p-6 text-center text-sm text-gray-500">هنوز نظری ثبت نشده است.</p>}
          {comments.map((c) => (
            <div key={c.uuid} className="card rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold">{typeof c.user === "string" ? c.user : c.user?.firstname ?? c.user?.username ?? "کاربر"}</span>
                <span className="text-xs text-gray-400">{timeAgoFa(c.createdAt)}</span>
              </div>
              <p className="mt-2 text-[15px]">{c.content}</p>
            </div>
          ))}
          <div className="card space-y-3 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-1">
              <span className="text-sm font-bold">امتیازدهی:</span>
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} onClick={() => submitRating(i)} aria-label={`امتیاز ${i}`} disabled={busy}>
                  <Icon name="star" filled={i <= rating} className={`h-6 w-6 ${i <= rating ? "text-amber-400" : "text-gray-300"}`} />
                </button>
              ))}
              <span className="text-xs text-gray-500">امتیازی بین ۱ تا ۵ انتخاب کنید.</span>
            </div>
            <textarea className="field" rows={3} placeholder="نظر خود را بنویسید..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
            <button className="btn-primary" onClick={submitComment} disabled={busy}>نوشتن نظر</button>
          </div>
        </div>
      )}

      {tab === "gallery" && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {pics.length === 0 && <p className="col-span-2 card rounded-2xl p-6 text-center text-sm text-gray-500">هنوز تصویری وجود ندارد</p>}
          {pics.map((p) => <img key={p.uuid} src={p.picturePath} alt={b.title} className="h-44 w-full rounded-2xl object-cover" />)}
        </div>
      )}
    </div>
  );
}

/** One grey info card, like the Flutter detail page: title on the right with
 *  a bright lime-green icon to its left, content below, right-aligned. */
function InfoCard({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-[#f5f5f7] p-4 dark:bg-[#1e1e24]">
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-[15px] font-extrabold">{title}</h3>
        <Icon name={icon} className="h-5 w-5 text-[#84cc16]" />
      </div>
      {children}
    </section>
  );
}
