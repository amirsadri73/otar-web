"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, Business, CommentItem } from "@/lib/api";
import { daysLabel, mapsLink, shortTime, timeAgoFa, toFaDigits } from "@/lib/format";
import { Icon, IconName } from "./icons";
import { BusinessImage, TopToast } from "./ui";
import { useAuth } from "./providers";

const TABS = ["info", "reviews", "gallery"] as const;

export default function BusinessDetail({ business: b, initialComments, totalComments }: {
  business: Business; initialComments: CommentItem[]; totalComments: number;
}) {
  const [tab, setTab] = useState<"info" | "reviews" | "gallery">("info");
  // In the app, «امتیازدهی» and «نوشتن نظر» are separate FULL PAGES that
  // replace the detail page (verified in-app 2026-12-06) — modelled here
  // as views of this component.
  const [view, setView] = useState<"detail" | "rate" | "comment">("detail");
  const [openingRate, setOpeningRate] = useState(false);
  const [fav, setFav] = useState(!!b.isSaved);
  const [comments, setComments] = useState(initialComments);
  const [total] = useState(totalComments);
  const [commentText, setCommentText] = useState("");
  // Comment replies (employer request 2026-12-19): the API supports
  // parent_uuid on POST /businesses/{uuid}/comments/store and returns
  // nested replies[]; the Flutter app has no reply UI yet.
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  // The app's rating page opens with all 5 stars already filled — or,
  // when the user has rated before, with THEIR rating (verified live
  // 2026-12-07: after submitting 4, reopening showed 4 pre-filled).
  const [rating, setRating] = useState(5);
  // The public API NEVER returns averageRating (always null, verified
  // live) — the app reads the average from the authenticated
  // GET /businesses/{uuid}/rating/average. That is also why guests see
  // «امتیازی ثبت نشده» even on rated businesses (verified in-app).
  const [avg, setAvg] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const { profile } = useAuth();
  const router = useRouter();
  const pics = b.pictures ?? [];
  const hero = b.firstPicturePath || pics[0]?.picturePath;
  // Desktop (lg) variant state — the mobile tabs/views above are untouched.
  const [dtab, setDtab] = useState<"about" | "services" | "extra" | "reviews">("about");
  const [selPic, setSelPic] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const galleryUrls = pics.length ? pics.map((x) => x.picturePath) : hero ? [hero] : [];
  const todayHours = now ? hoursForDay(b.workingHours ?? [], now) : (b.workingHours?.[0] ?? null);
  const isOpen = now ? computeOpen(b.workingHours ?? [], now) : null;

  const needLogin = () => { if (!profile) { setMsg("برای ادامه وارد شوید یا ثبت‌نام کنید"); return true; } return false; };

  /** Pull a plain number out of the rating endpoints' responses
   *  ({data:{average|rating: n}}, {data: n}, …). */
  function ratingNumber(j: unknown): number | null {
    const d = (j as { data?: unknown })?.data ?? j;
    const raw = typeof d === "number" ? d
      : (d as { average?: unknown; averageRating?: unknown; rating?: unknown; value?: unknown })?.average
      ?? (d as { averageRating?: unknown })?.averageRating
      ?? (d as { rating?: unknown })?.rating
      ?? (d as { value?: unknown })?.value;
    const n = typeof raw === "string" ? Number(raw) : raw;
    return typeof n === "number" && n > 0 ? n : null;
  }

  async function loadAverage() {
    try {
      const j = await apiClient<unknown>(`/businesses/${b.uuid}/rating/average`);
      setAvg(ratingNumber(j));
    } catch { setAvg(null); }
  }

  // The average is authenticated data: fetch it once the profile is
  // known. Guests never call it (the app shows them «امتیازی ثبت نشده»).
  useEffect(() => { if (profile) loadAverage(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [profile]);

  async function toggleFav() {
    if (needLogin()) return;
    const next = !fav; setFav(next);
    try {
      if (next) await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "POST" });
      else await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: "DELETE" });
    } catch { setFav(!next); setMsg("افزودن به علاقه‌مندی‌ها انجام نشد."); }
  }
  // Tapping «امتیازدهی» in the app first spins inside the button, then
  // opens the rating page. GUESTS (verified in-app 2026-12-06): neither
  // page opens — both buttons redirect IMMEDIATELY and DIRECTLY to the
  // LOGIN page («ورود»), with no message and no welcome screen first.
  async function openRate() {
    if (!profile) { router.push("/auth/login"); return; }
    setMsg(""); setOpeningRate(true);
    // The spinner inside the button is the app fetching «امتیاز من»
    // (GET /rating/me) before opening the page; the page then opens
    // pre-filled with it, or with all 5 stars when never rated.
    try {
      const j = await apiClient<unknown>(`/businesses/${b.uuid}/rating/me`);
      setRating(ratingNumber(j) ?? 5);
    } catch { setRating(5); }
    setOpeningRate(false); setView("rate");
  }
  function openComment() {
    if (!profile) { router.push("/auth/login"); return; }
    setMsg(""); setView("comment");
  }
  async function submitRating() {
    setBusy(true);
    try {
      await apiClient(`/businesses/${b.uuid}/rating`, { method: "POST", body: JSON.stringify({ rating }) });
      // The app shows NO success message — it simply returns to the
      // detail page (نظرات tab) with the header average updated.
      setView("detail"); setTab("reviews"); setDtab("reviews");
      loadAverage();
    } catch { setMsg("ثبت امتیاز انجام نشد."); }
    setBusy(false);
  }
  async function submitComment() {
    if (!commentText.trim()) return;
    setBusy(true);
    try {
      await apiClient(`/businesses/${b.uuid}/comments/store`, { method: "POST", body: JSON.stringify({ content: commentText.trim() }) });
      // No message in the app either: it returns to the نظرات tab with
      // the new comment at the TOP («اکنون»). Refetch the list so the
      // row matches the server exactly; the header count is NOT
      // updated in-session in the app, so it is left untouched here.
      try {
        const r = await apiClient<{ data: CommentItem[] }>(`/businesses/${b.uuid}/comments?page=1&perPage=10`);
        if (r.data) setComments(r.data);
      } catch {
        setComments((c) => [{ uuid: `tmp-${Date.now()}`, content: commentText.trim(), createdAt: new Date().toISOString(), user: profile?.username ?? "شما", status: "approved", replies: [] }, ...c]);
      }
      setCommentText(""); setView("detail"); setTab("reviews"); setDtab("reviews");
    } catch { setMsg("ذخیرهٔ نظر انجام نشد."); }
    setBusy(false);
  }
  // Only the business owner may reply (server-enforced, verified
  // 2026-12-19) — the «پاسخ» buttons render only for the owner.
  const isOwner = !!profile?.uuid && profile.uuid === b.userUuid;
  function openReply(uuid: string) {
    if (!profile) { router.push("/auth/login"); return; }
    setMsg(""); setReplyText(""); setReplyTo(replyTo === uuid ? null : uuid);
  }
  async function submitReply(parentUuid: string) {
    if (!replyText.trim()) return;
    setReplyBusy(true);
    try {
      await apiClient(`/businesses/${b.uuid}/comments/store`, {
        method: "POST",
        body: JSON.stringify({ content: replyText.trim(), parent_uuid: parentUuid }),
      });
      try {
        const r = await apiClient<{ data: CommentItem[] }>(`/businesses/${b.uuid}/comments?page=1&perPage=10`);
        if (r.data) setComments(r.data);
      } catch { /* keep current list */ }
      setReplyText(""); setReplyTo(null);
    } catch (e) {
      let m = "ثبت پاسخ انجام نشد.";
      try { const j = JSON.parse((e as Error).message); if (j.message) m = j.message; } catch { /* keep default */ }
      setMsg(m);
    }
    setReplyBusy(false);
  }
  const commenterName = (c: CommentItem) =>
    typeof c.user === "string" ? c.user : c.user?.firstname ?? c.user?.username ?? "کاربر";
  // Inline reply form (shared by mobile/desktop rows).
  const replyForm = (parentUuid: string, desktop: boolean) => (
    <div className={desktop ? "mt-4 pr-[72px]" : "mt-3"}>
      <textarea
        className={desktop ? "dfield !h-auto resize-none" : "field resize-none"}
        rows={3} autoFocus placeholder="پاسخ خود را بنویسید..."
        value={replyText} onChange={(e) => setReplyText(e.target.value)} />
      <div className="mt-2.5 flex gap-2.5">
        <button onClick={() => submitReply(parentUuid)} disabled={replyBusy || !replyText.trim()}
          className={desktop
            ? "btn-purple-d flex items-center justify-center !px-6 !py-2.5 text-sm"
            : "flex h-10 items-center justify-center rounded-xl bg-[#7c3aed] px-6 text-sm font-bold text-white disabled:opacity-50"}>
          {replyBusy
            ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            : "ثبت پاسخ"}
        </button>
        <button onClick={() => { setReplyTo(null); setReplyText(""); }}
          className={desktop
            ? "btn-outline-d !px-6 !py-2.5 text-sm"
            : "flex h-10 items-center justify-center rounded-xl border border-gray-300 px-6 text-sm font-bold dark:border-[#3a3a42]"}>
          لغو
        </button>
      </div>
    </div>
  );
  const share = async () => {
    const url = `${window.location.origin}/business/${b.uuid}`;
    try { await navigator.clipboard.writeText(url); setMsg("کپی شد"); } catch { setMsg(url); }
  };

  // Errors show as a dismissible toast pinned to the TOP of the page
  // (user request 2026-12-19), not inline in the content.
  const toast = <TopToast message={msg} onClose={() => setMsg("")} />;

  // «امتیازدهی» page (in-app capture 2026-12-06): centred title, plain
  // back chevron, hairline; small «امتیاز» label at the top-right, a row
  // of 5 lime stars centred (all filled on open), one full-width purple
  // «ثبت امتیاز». Nothing else on the page.
  if (view === "rate") {
    return (
      <>
      {toast}
      <div className="lg:hidden">
      <div className="-mx-4 min-h-dvh bg-white px-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
        <div className="mx-auto max-w-[410px]">
          <ViewHeader title="امتیازدهی" onBack={() => { setMsg(""); setView("detail"); }} />
          <p className="mt-5 text-sm font-bold">امتیاز</p>
          {/* The app's stars fill LEFT-TO-RIGHT (verified live 2026-12-07:
              tapping the 2nd star from the left set 2), so this row is
              LTR; unfilled stars are grey OUTLINES. */}
          <div dir="ltr" className="mt-5 flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} onClick={() => setRating(i)} aria-label={`امتیاز ${i}`} disabled={busy}>
                <Icon name="star" filled={i <= rating} className={`h-10 w-10 ${i <= rating ? "text-[#84cc16]" : "text-gray-400"}`} />
              </button>
            ))}
          </div>
          <button className="btn-primary mt-7 flex items-center justify-center" onClick={submitRating} disabled={busy}>
            {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : "ثبت امتیاز"}
          </button>
        </div>
      </div>
      </div>
      {/* Desktop امتیازدهی: centred ~560px column, same state/logic. */}
      <div className="hidden lg:block">
        <div className="dwrap pb-24 pt-14">
          <div className="mx-auto max-w-[560px]">
            <button onClick={() => { setMsg(""); setView("detail"); }}
              className="flex items-center gap-1.5 text-[15px] font-bold text-gray-500 transition-colors hover:text-[#7c3aed]">
              <Icon name="chevron-right" className="h-5 w-5" /> بازگشت
            </button>
            <h1 className="mt-6 text-center text-[30px] font-extrabold text-[#7c3aed]">امتیازدهی</h1>
            <p className="mt-2 text-center text-[15px] text-gray-500">{b.title}</p>
            <div className="dcard mt-8 p-9">
              <p className="text-[15px] font-bold">امتیاز</p>
              <div dir="ltr" className="mt-6 flex items-center justify-center gap-2.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button key={i} onClick={() => setRating(i)} aria-label={`امتیاز ${i}`} disabled={busy}
                    className="transition-transform duration-150 hover:scale-110">
                    <Icon name="star" filled={i <= rating} className={`h-12 w-12 ${i <= rating ? "text-[#84cc16]" : "text-gray-400"}`} />
                  </button>
                ))}
              </div>
              <button className="btn-purple-d mt-8 flex w-full items-center justify-center !py-4" onClick={submitRating} disabled={busy}>
                {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : "ثبت امتیاز"}
              </button>
            </div>
          </div>
        </div>
      </div>
      </>
    );
  }

  // «نوشتن نظر» page (same capture): one large bordered text field,
  // placeholder «نظر خود را بنویسید...», one full-width purple
  // «ذخیرهٔ نظر» directly below it. Nothing else.
  if (view === "comment") {
    return (
      <>
      {toast}
      <div className="lg:hidden">
      <div className="-mx-4 min-h-dvh bg-white px-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
        <div className="mx-auto max-w-[430px] lg:max-w-[720px]">
          <ViewHeader title="نوشتن نظر" onBack={() => { setMsg(""); setView("detail"); }} />
          <textarea
            className="mt-5 h-[140px] w-full resize-none rounded-xl border border-gray-300 p-3.5 text-[15px] outline-none placeholder:text-gray-400 focus:border-[#7c3aed] dark:border-[#3a3a42] dark:bg-[#16161a]"
            placeholder="نظر خود را بنویسید..." value={commentText}
            onChange={(e) => setCommentText(e.target.value)} />
          <button className="btn-primary mt-4 flex items-center justify-center" onClick={submitComment} disabled={busy || !commentText.trim()}>
            {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : "ذخیرهٔ نظر"}
          </button>
        </div>
      </div>
      </div>
      {/* Desktop نوشتن نظر: centred ~560px column, same state/logic. */}
      <div className="hidden lg:block">
        <div className="dwrap pb-24 pt-14">
          <div className="mx-auto max-w-[560px]">
            <button onClick={() => { setMsg(""); setView("detail"); }}
              className="flex items-center gap-1.5 text-[15px] font-bold text-gray-500 transition-colors hover:text-[#7c3aed]">
              <Icon name="chevron-right" className="h-5 w-5" /> بازگشت
            </button>
            <h1 className="mt-6 text-center text-[30px] font-extrabold text-[#7c3aed]">نوشتن نظر</h1>
            <p className="mt-2 text-center text-[15px] text-gray-500">{b.title}</p>
            <div className="dcard mt-8 p-9">
              <label className="dlabel" htmlFor="desktop-comment">نظر شما</label>
              <textarea id="desktop-comment" className="dfield h-[180px] resize-none"
                placeholder="نظر خود را بنویسید..." value={commentText}
                onChange={(e) => setCommentText(e.target.value)} />
              <button className="btn-purple-d mt-6 flex w-full items-center justify-center !py-4" onClick={submitComment} disabled={busy || !commentText.trim()}>
                {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : "ذخیرهٔ نظر"}
              </button>
            </div>
          </div>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
    {toast}
    <div className="lg:hidden">
    <div className="mx-auto max-w-[430px] lg:max-w-[720px]">
      {/* Hero — full-bleed like the Flutter app (the page is a pushed
          screen: no app bar / tab bar, see AppShell `bare`). White-circle
          back chevron at the TOP-LEFT, heart at the TOP-RIGHT. */}
      <div className="relative -mx-4 overflow-hidden">
        {hero ? <img src={hero} alt={b.title} className="h-[259px] w-full object-cover" /> : <BusinessImage b={b} className="h-[259px] w-full" />}
        <button onClick={() => { if (window.history.length > 1) router.back(); else router.push("/"); }} aria-label="بازگشت" className="group absolute left-[15px] top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 transition-colors duration-200 hover:bg-white"><Icon name="chevron-left" className="h-[18px] w-[18px] text-[#2b2b2b] transition-transform duration-200 group-hover:scale-110" /></button>
        <button onClick={toggleFav} aria-label="افزودن به علاقه‌مندی‌ها" className="group absolute right-4 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 transition-colors duration-200 hover:bg-white">
          <Icon name="heart" filled={fav} className={`h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${fav ? "text-[#7c3aed]" : "text-[#2b2b2b]"}`} />
        </button>
      </div>

      <div className="px-1">
      <div className="mt-[18px]">
        <h1 className="text-right text-xl font-bold text-[#2b2b2b] dark:text-gray-100">{b.title}</h1>
        {avg != null ? (
          // Flutter (user screenshot 2026-12-06): LIME filled star first,
          // then the rating in LATIN digits, then «(N) نظر» in grey. The
          // value is the authenticated average (see loadAverage) — the
          // public API's averageRating is always null, so it is never
          // read from the business object and never defaulted.
          <p className="mt-3 flex items-center gap-[7px]">
            <Icon name="star" filled className="h-[15px] w-[15px] text-[#b8e740]" />
            <span className="text-sm font-bold text-[#2b2b2b] dark:text-gray-100">{avg.toFixed(1)}</span>
            <span className="text-[13px] text-[#6b6b6b]">({total} نظر)</span>
          </p>
        ) : (
          <p className="mt-1.5 flex items-center gap-2 text-sm text-gray-500">
            <span>امتیازی ثبت نشده</span>
            <span className="inline-flex items-center gap-0.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" className="h-4 w-4 text-gray-400" />)}
            </span>
          </p>
        )}
        {b.categories?.[0] && <p className="mt-2.5 text-sm text-[#6b6b6b]">{b.categories[0].name}</p>}
      </div>

      {/* Actions — plain, icon above label, no button background. With a
          phone number there are THREE (تماس rightmost); without one, the
          two from the earlier capture. Each one tints its background and
          grows its icon on hover. */}
      <div className="mt-10 flex items-start justify-between px-10">
        {(b.mobileNumber || b.landlineNumber) && (
          <a href={`tel:${b.mobileNumber ?? b.landlineNumber}`} className="group flex flex-col items-center gap-3 text-[13px] font-medium text-[#2b2b2b] dark:text-gray-100">
            <Icon name="phone-call" className="h-6 w-6 transition-transform duration-200 group-hover:scale-110" />
            تماس
          </a>
        )}
        <a href={mapsLink(b.latitude, b.longitude)} target="_blank" rel="noreferrer" className="group flex flex-col items-center gap-3 text-[13px] font-medium text-[#2b2b2b] dark:text-gray-100">
          <Icon name="location" className="h-6 w-6 transition-transform duration-200 group-hover:scale-110" />
          مسیریابی
        </a>
        <button onClick={share} className="group flex flex-col items-center gap-3 text-[13px] font-medium text-[#2b2b2b] dark:text-gray-100">
          <Icon name="share" className="h-6 w-6 transition-transform duration-200 group-hover:scale-110" />
          اشتراک‌گذاری
        </button>
      </div>

      {/* Tabs — in the Flutter app اطلاعات is on the LEFT, نظرات centre,
          گالری on the RIGHT, so this row is laid out LTR. The active tab's
          text stays BLACK (bold); only its underline is purple, and one
          shared bar SLIDES along the row (LTR: index 0 sits at the left). */}
      <div dir="ltr" className="relative mt-8 flex h-[50px] border-y border-[#e3e3e3] dark:border-[#2a2a32]">
        <span aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/3 bg-[#7c3aed] transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(${TABS.indexOf(tab) * 100}%)` }} />
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 text-sm transition-colors duration-200 ${tab === t ? "font-bold text-[#2b2b2b] dark:text-gray-100" : "text-[#6b6b6b]"}`}>
            {t === "info" ? "اطلاعات" : t === "reviews" ? "نظرات" : "گالری"}
          </button>
        ))}
      </div>

      {/* Keyed on the tab so the newly shown panel fades in, like the
          bottom tab bar's pages. */}
      <div key={tab} className="page-enter">
      {tab === "info" && (
        // Flutter card order (user screenshot 2026-12-06): بیوگرافی,
        // اطلاعات تماس, آدرس, ساعات کاری, دسته‌بندی‌ها.
        <div className="mt-3.5 space-y-3 pb-4">
          {b.bio && (
            <InfoCard title="بیوگرافی" icon="info">
              <p className="text-sm leading-[22px] text-[#6b6b6b] dark:text-gray-300">{b.bio}</p>
            </InfoCard>
          )}
          {(b.mobileNumber || b.landlineNumber || b.webSiteUrl) && (
            <InfoCard title="اطلاعات تماس" icon="contact">
              <div className="space-y-2.5">
                {b.mobileNumber && (
                  <p className="flex items-center gap-2.5">
                    <Icon name="smartphone" className="h-4 w-4 text-[#2b2b2b] dark:text-gray-300" />
                    <a href={`tel:${b.mobileNumber}`} className="text-[15px] font-medium text-[#2b2b2b] dark:text-gray-100" dir="ltr">{b.mobileNumber}</a>
                  </p>
                )}
                {b.landlineNumber && (
                  <p className="flex items-center gap-2.5">
                    <Icon name="landline" className="h-4 w-4 text-[#2b2b2b] dark:text-gray-300" />
                    <a href={`tel:${b.landlineNumber}`} className="text-[15px] font-medium text-[#2b2b2b] dark:text-gray-100" dir="ltr">{b.landlineNumber}</a>
                  </p>
                )}
                {b.webSiteUrl && (
                  <p className="flex items-center gap-2.5">
                    <Icon name="globe" className="h-4 w-4 text-[#2b2b2b] dark:text-gray-300" />
                    <a href={b.webSiteUrl} target="_blank" rel="noreferrer" className="break-all text-[15px] font-medium text-[#2b2b2b] dark:text-gray-100">{b.webSiteUrl}</a>
                  </p>
                )}
              </div>
            </InfoCard>
          )}
          {b.address && (
            <InfoCard title="آدرس" icon="location">
              <p className="text-sm leading-[22px] text-[#6b6b6b] dark:text-gray-300">{b.address}</p>
            </InfoCard>
          )}
          {b.workingHours?.length ? (
            <InfoCard title="ساعات کاری" icon="clock">
              {b.workingHours.map((w, i) => (
                <div key={i} className="mb-2.5 last:mb-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-[#2b2b2b] dark:text-gray-100">
                    <Icon name="clock" className="h-4 w-4 text-[#b8e740]" />
                    <span>{toFaDigits(shortTime(w.openTime))} – {toFaDigits(shortTime(w.closeTime))}</span>
                  </p>
                  <p className="mt-2 text-xs text-[#9e9e9e]">{daysLabel(w.daysOfWeek)}</p>
                </div>
              ))}
            </InfoCard>
          ) : null}
          {b.categories?.length ? (
            <InfoCard title="دسته‌بندی‌ها" icon="category">
              <div className="flex flex-wrap gap-2.5">
                {b.categories.map((c) => <span key={c.uuid} className="flex h-7 items-center rounded-full bg-[#f4f8e8] px-3 text-[13px] font-medium text-[#252e0d] dark:bg-[#27331a] dark:text-gray-200">{c.name}</span>)}
              </div>
            </InfoCard>
          ) : null}
        </div>
      )}

      {tab === "reviews" && (
        // Flutter comments tab (in-app capture 2026-12-06): plain rows on
        // white, NO cards and NO inline form. Grey avatar circle with the
        // person icon at the right, name beside it, relative time at the
        // far left; the text sits below, indented to under the name; a
        // hairline runs BETWEEN comments only. Empty state is one centred
        // line of text. The two actions live in the fixed bottom bar.
        <div className="pb-24">
          {comments.length === 0 && <p className="pt-3 text-center text-sm">هنوز نظری ثبت نشده است.</p>}
          <div className="divide-y divide-[#d5d5d5] dark:divide-[#2a2a32]">
            {comments.map((c) => (
              <article key={c.uuid} className="py-5 first:pt-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e3e3e3] dark:bg-[#2a2a32]">
                    <Icon name="user" className="h-5 w-5 text-[#6b6b6b]" />
                  </span>
                  <span className="text-sm font-semibold text-[#2b2b2b] dark:text-gray-100">{commenterName(c)}</span>
                  <span className="mr-auto text-xs text-[#6b6b6b]">{timeAgoFa(c.createdAt)}</span>
                </div>
                <p className="mt-4 text-sm leading-[22px] text-[#2b2b2b] dark:text-gray-100">{c.content}</p>
                {isOwner && (<button onClick={() => openReply(c.uuid)}
                  className="mt-1.5 text-[13px] font-bold text-[#7c3aed]">
                  پاسخ
                </button>)}
                {replyTo === c.uuid && replyForm(c.uuid, false)}
                {(c.replies ?? []).length > 0 && (
                  <div className="mt-3 space-y-4 border-r-2 border-[#ececf1] pr-4 dark:border-[#2a2a32]">
                    {(c.replies ?? []).map((r) => (
                      <div key={r.uuid}>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8e8ec] dark:bg-[#2a2a32]">
                            <Icon name="user" className="h-5 w-5 text-gray-500" />
                          </span>
                          <span className="text-sm font-bold">{commenterName(r)}</span>
                          <span className="mr-auto text-xs text-gray-400">{timeAgoFa(r.createdAt)}</span>
                        </div>
                        <p className="mt-1.5 pr-[50px] text-sm leading-7">{r.content}</p>
                        {isOwner && (<button onClick={() => openReply(c.uuid)}
                          className="mt-1 pr-[50px] text-[13px] font-bold text-[#7c3aed]">
                          پاسخ
                        </button>)}
                        
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Bottom action bar — only on the نظرات tab, pinned to the bottom
          of the screen (in-app capture): white bar with a hairline on
          top; «امتیازدهی» lime-filled and wider on the right, «نوشتن نظر»
          white with a grey outline on the left, both ~48px, rounded ~12. */}
      {tab === "reviews" && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e3e3e3] bg-white dark:border-[#2a2a32] dark:bg-[#101014]">
          <div className="mx-auto flex h-[66px] max-w-[410px] gap-2.5 px-3 pb-2 pt-[9px]">
            <button onClick={openRate} disabled={openingRate}
              className="flex h-12 flex-[210] items-center justify-center rounded-xl bg-[#b8e740] text-[15px] font-semibold text-[#2b2b2b]">
              {openingRate
                ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900/25 border-t-gray-900" />
                : "امتیازدهی"}
            </button>
            <button onClick={openComment}
              className="flex h-12 flex-[167] items-center justify-center rounded-xl border border-[#dcdcdc] bg-white text-[15px] font-semibold text-[#2b2b2b] dark:border-[#3a3a42] dark:bg-transparent dark:text-gray-100">
              نوشتن نظر
            </button>
          </div>
        </div>
      )}

      {tab === "gallery" && (
        <div className="-mx-1 mt-4 grid grid-cols-3 gap-2.5">
          {pics.length === 0 && <p className="col-span-3 card rounded-2xl p-6 text-center text-sm text-gray-500">هنوز تصویری وجود ندارد</p>}
          {pics.map((p, i) => (
            <button key={p.uuid} onClick={() => { setSelPic(i); setLightbox(true); }} aria-label="نمایش تصویر بزرگ">
              <img src={p.picturePath} alt={b.title} className="aspect-square w-full rounded-xl object-cover" />
            </button>
          ))}
        </div>
      )}
      </div>

      {/* Gallery lightbox (mobile): tap a gallery image to enlarge;
          swipe left/right to move between images. */}
      {lightbox && pics.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black"
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX == null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (dx < -40) setSelPic((selPic + 1) % pics.length);
            else if (dx > 40) setSelPic((selPic - 1 + pics.length) % pics.length);
            setTouchX(null);
          }}>
          <button aria-label="بستن" onClick={() => setLightbox(false)}
            className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white">
            <Icon name="close" className="h-6 w-6" />
          </button>
          <img src={pics[Math.min(selPic, pics.length - 1)].picturePath} alt={b.title}
            className="max-h-full w-full object-contain" draggable={false} />
          {pics.length > 1 && (
            <>
              <span className="absolute bottom-6 text-sm font-bold text-white" dir="ltr">
                {Math.min(selPic, pics.length - 1) + 1} / {pics.length}
              </span>
              <span className="absolute bottom-6 right-0 left-0 -z-0" aria-hidden />
              <div className="absolute bottom-14 flex gap-1.5">
                {pics.map((p, i) => (
                  <span key={p.uuid} className={`h-1.5 w-1.5 rounded-full ${i === selPic ? "bg-white" : "bg-white/40"}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      </div>
    </div>
      </div>
      {/* ================= Desktop (lg ≥1024px) — client design file
          02-business-detail.png + comments.png. Same state/logic as the
          mobile variant above; mobile markup is untouched. ================= */}
      <div className="hidden lg:block">
        <div className="dwrap pb-24 pt-10">
          {/* Breadcrumb: صفحه اصلی > دسته‌بندی > نام کسب‌وکار */}
          <nav aria-label="مسیر" className="flex items-center gap-2 text-[15px] text-gray-600 dark:text-gray-300">
            <Link href="/" className="transition-colors hover:text-[#7c3aed]">صفحه اصلی</Link>
            {b.categories?.[0] && (
              <>
                <Icon name="chevron-left" className="h-4 w-4 text-gray-400" />
                <Link href={`/category/${b.categories[0].uuid}`} className="transition-colors hover:text-[#7c3aed]">
                  {b.categories[0].name}
                </Link>
              </>
            )}
            <Icon name="chevron-left" className="h-4 w-4 text-gray-400" />
            <span className="max-w-[420px] truncate font-medium text-gray-900 dark:text-gray-100">{b.title}</span>
          </nav>

          <div className="mt-9 grid grid-cols-[440px_1fr] items-start gap-10">
            {/* Right column: info */}
            <div>
              <div className="flex items-start gap-4">
                <h1 className="text-[28px] font-extrabold leading-snug">{b.title}</h1>
                <button onClick={toggleFav} aria-label="افزودن به علاقه‌مندی‌ها"
                  className="mr-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e3e3e8] transition-colors hover:border-[#7c3aed] dark:border-[#2a2a32]">
                  <Icon name="heart" filled={fav} className={`h-6 w-6 ${fav ? "text-[#7c3aed]" : "text-gray-700 dark:text-gray-300"}`} />
                </button>
              </div>
              <p className="mt-3 flex items-center gap-2.5 text-[15px]">
                {b.categories?.[0] && <span className="font-medium">{b.categories[0].name}</span>}
                {avg != null ? (
                  <>
                    <span className="flex items-center gap-1" dir="ltr">
                      <Icon name="star" filled className="h-5 w-5 text-[#84cc16]" />
                      <span className="font-extrabold">{avg.toFixed(1)}</span>
                    </span>
                    <span className="text-gray-500">({toFaDigits(total)}) نظر</span>
                  </>
                ) : (
                  <span className="text-gray-400">امتیازی ثبت نشده</span>
                )}
              </p>

              <div className="my-7 border-t border-[#e3e3e8] dark:border-[#2a2a32]" />

              <div className="space-y-7 text-[17px] font-medium">
                {b.address && (
                  <p className="flex items-center gap-5">
                    <Icon name="location" className="h-6 w-6 shrink-0" />
                    <span className="leading-8">{b.address}</span>
                  </p>
                )}
                {(b.mobileNumber || b.landlineNumber) && (
                  <p className="flex items-center gap-5">
                    <Icon name="phone-call" className="h-6 w-6 shrink-0" />
                    <a href={`tel:${b.mobileNumber ?? b.landlineNumber}`} dir="ltr" className="transition-colors hover:text-[#7c3aed]">
                      {b.mobileNumber ?? b.landlineNumber}
                    </a>
                  </p>
                )}
                {b.webSiteUrl && (
                  <p className="flex items-center gap-5">
                    <Icon name="laptop" className="h-7 w-7 shrink-0" />
                    <a href={b.webSiteUrl} target="_blank" rel="noreferrer" dir="ltr"
                      className="break-all transition-colors hover:text-[#7c3aed]">
                      {b.webSiteUrl.replace(/^https?:\/\//, "")}
                    </a>
                  </p>
                )}
                {todayHours && (
                  <p className="flex items-center gap-5">
                    <Icon name="clock" className="h-7 w-7 shrink-0" />
                    <span>
                      ساعت کاری <span dir="ltr">{shortTime(todayHours.openTime)}</span> الی{" "}
                      <span dir="ltr">{shortTime(todayHours.closeTime)}</span>
                    </span>
                    {isOpen != null && (
                      <span className={`mr-auto font-bold ${isOpen ? "text-[#7c3aed]" : "text-gray-400"}`}>
                        {isOpen ? "باز است" : "بسته است"}
                      </span>
                    )}
                  </p>
                )}
              </div>

              <div className="mt-10 flex gap-4">
                <a href={mapsLink(b.latitude, b.longitude)} target="_blank" rel="noreferrer"
                  className="btn-purple-d flex-[1.55] text-center !py-4">مسیریابی</a>
                <button onClick={share} className="btn-lime flex-1 !py-4">اشتراک گذاری</button>
              </div>
            </div>

            {/* Left: gallery — big image + column of 3 thumbs */}
            <div className="flex h-[540px] gap-5">
              {galleryUrls.length > 1 && (
                <div className="flex w-[230px] shrink-0 flex-col gap-5">
                  {galleryUrls.slice(0, 3).map((src, i) => (
                    <button key={src + i} onClick={() => setSelPic(i)} aria-label={`تصویر ${i + 1}`}
                      className={`relative flex-1 overflow-hidden rounded-2xl ${selPic === i ? "ring-2 ring-[#7c3aed] ring-offset-2 dark:ring-offset-[#101014]" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={b.title} className="absolute inset-0 h-full w-full object-cover" />
                      {i === 2 && galleryUrls.length > 4 && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[22px] font-bold text-white" dir="ltr">
                          +{galleryUrls.length - 4}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {galleryUrls.length > 0 ? (
                <button onClick={() => setLightbox(true)} aria-label="مشاهده تصویر بزرگ"
                  className="relative min-w-0 flex-1 overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={galleryUrls[Math.min(selPic, galleryUrls.length - 1)]} alt={b.title}
                    className="absolute inset-0 h-full w-full object-cover" />
                </button>
              ) : (
                <div className="min-w-0 flex-1 overflow-hidden rounded-2xl">
                  <BusinessImage b={b} className="h-full w-full" />
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-14 flex gap-11 border-b border-[#e3e3e8] dark:border-[#2a2a32]">
            {([
              ["about", "درباره ما"],
              ["services", "خدمات"],
              ["extra", "اطلاعات تکمیلی"],
              ["reviews", "نظرات"],
            ] as const).map(([key, label]) => (
              <button key={key} onClick={() => setDtab(key)}
                className={`-mb-px border-b-[3px] pb-3.5 text-[17px] font-bold transition-colors ${
                  dtab === key
                    ? "border-[#7c3aed] text-[#7c3aed]"
                    : "border-transparent text-gray-800 hover:text-[#7c3aed] dark:text-gray-200"}`}>
                {label}
              </button>
            ))}
          </div>

          <div key={dtab} className="page-enter py-10">
            {dtab === "about" && (
              <div className="flex items-start gap-6">
                <div className="min-w-0 flex-1 rounded-2xl border border-[#d9d9de] p-8 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                  {b.bio
                    ? <p className="text-[16px] leading-9 text-gray-700 dark:text-gray-200">{b.bio}</p>
                    : <p className="text-[16px] text-gray-400">توضیحی برای این کسب‌وکار ثبت نشده است.</p>}
                </div>
                {(b.nearestCityName || b.categories?.length || b.mobileNumber || b.landlineNumber || b.webSiteUrl) ? (
                  <aside className="w-[340px] shrink-0 space-y-5 rounded-2xl border border-[#d9d9de] p-8 text-[15px] dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                    {b.nearestCityName && <p><span className="font-bold">شهر : </span>{b.nearestCityName}</p>}
                    {b.categories?.length ? (
                      <p><span className="font-bold">دسته‌بندی‌ها : </span>{b.categories.map((c) => c.name).join("، ")}</p>
                    ) : null}
                    {(b.mobileNumber || b.landlineNumber) && (
                      <p><span className="font-bold">شماره تماس : </span>
                        <span dir="ltr">{b.mobileNumber ?? b.landlineNumber}</span></p>
                    )}
                    {b.webSiteUrl && (
                      <p className="break-all"><span className="font-bold">وب‌سایت : </span>
                        <span dir="ltr">{b.webSiteUrl.replace(/^https?:\/\//, "")}</span></p>
                    )}
                  </aside>
                ) : null}
              </div>
            )}

            {dtab === "services" && (
              <div className="max-w-3xl">
                {b.categories?.length ? (
                  <>
                    <h3 className="text-[18px] font-extrabold">دسته‌بندی‌ها</h3>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {b.categories.map((c) => (
                        <Link key={c.uuid} href={`/category/${c.uuid}`}
                          className="rounded-full bg-[#f5f3ff] px-4 py-2 text-[14px] font-bold text-[#7c3aed] transition-colors hover:bg-[#ede9fe] dark:bg-[#241b3a]">
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  </>
                ) : null}
                {b.workingHours?.length ? (
                  <>
                    <h3 className="mt-10 text-[18px] font-extrabold">ساعات کاری</h3>
                    <div className="mt-4 space-y-3">
                      {b.workingHours.map((w, i) => (
                        <p key={i} className="flex items-center gap-3 text-[15px]">
                          <Icon name="clock" className="h-5 w-5 text-[#84cc16]" />
                          <span className="font-bold">{daysLabel(w.daysOfWeek)}</span>
                          <span className="text-gray-500">
                            <span dir="ltr">{shortTime(w.openTime)}</span> الی <span dir="ltr">{shortTime(w.closeTime)}</span>
                          </span>
                        </p>
                      ))}
                    </div>
                  </>
                ) : null}
                {!b.categories?.length && !b.workingHours?.length && (
                  <p className="text-gray-400">اطلاعاتی ثبت نشده است.</p>
                )}
              </div>
            )}

            {dtab === "extra" && (
              <div className="rounded-2xl border border-[#d9d9de] p-8 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
                <dl className="grid grid-cols-2 gap-x-12 gap-y-6 text-[15px]">
                  {b.address && (
                    <div><dt className="font-bold">آدرس</dt><dd className="mt-1.5 leading-7 text-gray-600 dark:text-gray-300">{b.address}</dd></div>
                  )}
                  {(b.nearestCityName || b.provinceName) && (
                    <div><dt className="font-bold">شهر / استان</dt>
                      <dd className="mt-1.5 text-gray-600 dark:text-gray-300">{[b.nearestCityName, b.provinceName].filter(Boolean).join("، ")}</dd></div>
                  )}
                  {b.mobileNumber && (
                    <div><dt className="font-bold">شماره موبایل</dt>
                      <dd className="mt-1.5"><a href={`tel:${b.mobileNumber}`} dir="ltr" className="text-gray-600 hover:text-[#7c3aed] dark:text-gray-300">{b.mobileNumber}</a></dd></div>
                  )}
                  {b.landlineNumber && (
                    <div><dt className="font-bold">تلفن ثابت</dt>
                      <dd className="mt-1.5"><a href={`tel:${b.landlineNumber}`} dir="ltr" className="text-gray-600 hover:text-[#7c3aed] dark:text-gray-300">{b.landlineNumber}</a></dd></div>
                  )}
                  {b.webSiteUrl && (
                    <div><dt className="font-bold">وب‌سایت</dt>
                      <dd className="mt-1.5 break-all"><a href={b.webSiteUrl} target="_blank" rel="noreferrer" dir="ltr" className="text-gray-600 hover:text-[#7c3aed] dark:text-gray-300">{b.webSiteUrl}</a></dd></div>
                  )}
                  {b.postalCode && (
                    <div><dt className="font-bold">کد پستی</dt><dd className="mt-1.5 text-gray-600 dark:text-gray-300" dir="ltr">{b.postalCode}</dd></div>
                  )}
                  {b.categories?.length ? (
                    <div><dt className="font-bold">دسته‌بندی‌ها</dt>
                      <dd className="mt-1.5 text-gray-600 dark:text-gray-300">{b.categories.map((c) => c.name).join("، ")}</dd></div>
                  ) : null}
                  {b.workingHours?.length ? (
                    <div><dt className="font-bold">ساعات کاری</dt>
                      <dd className="mt-1.5 space-y-1.5 text-gray-600 dark:text-gray-300">
                        {b.workingHours.map((w, i) => (
                          <p key={i}>{daysLabel(w.daysOfWeek)} : <span dir="ltr">{shortTime(w.openTime)}</span> الی <span dir="ltr">{shortTime(w.closeTime)}</span></p>
                        ))}
                      </dd></div>
                  ) : null}
                </dl>
              </div>
            )}

            {dtab === "reviews" && (
              <div>
                <h2 className="text-[22px] font-extrabold">نظرات کاربران ({toFaDigits(total)})</h2>
                {/* Summary — design's distribution bars are omitted: the API
                    returns no rating distribution (only the average). */}
                <div className="mt-8 flex items-start border-b border-[#e3e3e8] pb-10 dark:border-[#2a2a32]">
                  <div className="flex gap-4">
                    <button onClick={openRate} disabled={openingRate}
                      className="btn-lime flex min-w-[150px] items-center justify-center !py-3.5">
                      {openingRate
                        ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900/25 border-t-gray-900" />
                        : "امتیازدهی"}
                    </button>
                    <button onClick={openComment} className="btn-outline-d min-w-[150px] !py-3.5">نوشتن نظر</button>
                  </div>
                  <div className="mr-auto text-center">
                    <p className="text-[64px] font-extrabold leading-none" dir="ltr">
                      {avg != null ? avg.toFixed(1) : "—"}
                    </p>
                    <p className="mt-4 flex items-center justify-center gap-1" dir="ltr">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Icon key={i} name="star" filled={avg != null && i <= Math.round(avg)}
                          className={`h-7 w-7 ${avg != null && i <= Math.round(avg) ? "text-gray-900 dark:text-gray-100" : "text-gray-300 dark:text-gray-600"}`} />
                      ))}
                    </p>
                    <p className="mt-3.5 text-[15px] text-gray-500">براساس {toFaDigits(total)} نظر</p>
                  </div>
                </div>

                {comments.length === 0 && (
                  <p className="py-10 text-center text-[15px] text-gray-500">هنوز نظری ثبت نشده است.</p>
                )}
                <div className="divide-y divide-[#e3e3e8] dark:divide-[#2a2a32]">
                  {comments.map((c) => (
                    <article key={c.uuid} className="py-7">
                      <div className="flex items-center gap-4">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#e8e8ec] dark:bg-[#2a2a32]">
                          <Icon name="user" className="h-7 w-7 text-gray-500" />
                        </span>
                        <span className="text-[16px] font-bold">{commenterName(c)}</span>
                        <span className="mr-auto text-[13px] text-gray-400">{timeAgoFa(c.createdAt)}</span>
                      </div>
                      <p className="mt-3 pr-[72px] text-[15px] leading-8 text-gray-700 dark:text-gray-200">{c.content}</p>
                      {isOwner && (<button onClick={() => openReply(c.uuid)}
                        className="mt-2 pr-[72px] text-[14px] font-bold text-[#7c3aed] hover:underline">
                        پاسخ
                      </button>)}
                      {replyTo === c.uuid && replyForm(c.uuid, true)}
                      {(c.replies ?? []).length > 0 && (
                        <div className="mr-[72px] mt-5 space-y-5 border-r-2 border-[#e3e3e8] pr-6 dark:border-[#2a2a32]">
                          {(c.replies ?? []).map((r) => (
                            <div key={r.uuid}>
                              <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8e8ec] dark:bg-[#2a2a32]">
                                  <Icon name="user" className="h-5 w-5 text-gray-500" />
                                </span>
                                <span className="text-[15px] font-bold">{commenterName(r)}</span>
                                <span className="mr-auto text-[13px] text-gray-400">{timeAgoFa(r.createdAt)}</span>
                              </div>
                              <p className="mt-2 pr-[56px] text-[15px] leading-8 text-gray-700 dark:text-gray-200">{r.content}</p>
                              {isOwner && (<button onClick={() => openReply(c.uuid)}
                                className="mt-1.5 pr-[56px] text-[14px] font-bold text-[#7c3aed] hover:underline">
                                پاسخ
                              </button>)}
                              
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Lightbox */}
        {lightbox && galleryUrls.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85" onClick={() => setLightbox(false)}>
            <button aria-label="بستن" onClick={() => setLightbox(false)}
              className="absolute left-6 top-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-gray-900">
              <Icon name="close" className="h-6 w-6" />
            </button>
            {galleryUrls.length > 1 && (
              <>
                <button aria-label="تصویر قبلی"
                  onClick={(e) => { e.stopPropagation(); setSelPic((selPic - 1 + galleryUrls.length) % galleryUrls.length); }}
                  className="absolute right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-gray-900">
                  <Icon name="chevron-right" className="h-6 w-6" />
                </button>
                <button aria-label="تصویر بعدی"
                  onClick={(e) => { e.stopPropagation(); setSelPic((selPic + 1) % galleryUrls.length); }}
                  className="absolute left-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-gray-900">
                  <Icon name="chevron-left" className="h-6 w-6" />
                </button>
              </>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={galleryUrls[Math.min(selPic, galleryUrls.length - 1)]} alt={b.title}
              className="max-h-[85vh] max-w-[88vw] rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()} />
            <span className="absolute bottom-6 text-[14px] font-bold text-white" dir="ltr">
              {Math.min(selPic, galleryUrls.length - 1) + 1} / {galleryUrls.length}
            </span>
          </div>
        )}
      </div>
      </>
  );
}

/** Header of the امتیازدهی / نوشتن نظر sub-pages: same chrome as the
 *  app's pushed screens (centred bold title, plain back chevron at the
 *  top-left, hairline below), but the back button returns to the detail
 *  view instead of navigating. */
function ViewHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="relative -mx-4 flex items-center justify-center border-b border-[#ececf1] px-4 py-3.5 lg:-mx-6 lg:px-6 dark:border-[#2a2a32]">
      <button onClick={onBack} aria-label="بازگشت" className="absolute left-4 flex h-9 w-9 items-center justify-center lg:left-6">
        <Icon name="chevron-left" className="h-6 w-6" />
      </button>
      <h1 className="text-[17px] font-extrabold">{title}</h1>
    </div>
  );
}

/** One grey info card, like the Flutter detail page (user screenshot
 *  2026-12-06): bright lime-green icon at the far RIGHT, bold title next
 *  to it, content below, right-aligned. */
function InfoCard({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <section className="rounded-[14px] border border-[#ededed] bg-[#f7f7f7] p-4 dark:border-[#2a2a32] dark:bg-[#1e1e24]">
      <div className="mb-2.5 flex items-center gap-2">
        <Icon name={icon} className="h-[18px] w-[18px] text-[#b8e740]" />
        <h3 className="text-[15px] font-bold text-[#2b2b2b] dark:text-gray-100">{title}</h3>
      </div>
      {children}
    </section>
  );
}


/** daysOfWeek bitmask index for a date: bit 0 = Saturday … bit 6 = Friday
 *  (see daysLabel in format.ts). JS getDay(): Sunday=0 … Saturday=6. */
function dayBitIndex(d: Date): number {
  return (d.getDay() + 1) % 7;
}

function minutesOf(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** The working-hours entry covering today (for the «ساعت کاری» row);
 *  falls back to the first entry when today is not listed. */
function hoursForDay(
  hours: { daysOfWeek: number; openTime: string; closeTime: string }[],
  now: Date,
) {
  if (!hours.length) return null;
  const bit = 1 << dayBitIndex(now);
  return hours.find((w) => w.daysOfWeek & bit) ?? hours[0];
}

/** «باز است» / «بسته است» from workingHours, incl. overnight ranges
 *  (close ≤ open means it closes after midnight). Null = no hours data. */
function computeOpen(
  hours: { daysOfWeek: number; openTime: string; closeTime: string }[],
  now: Date,
): boolean | null {
  if (!hours.length) return null;
  const mins = now.getHours() * 60 + now.getMinutes();
  const todayBit = 1 << dayBitIndex(now);
  const yesterdayBit = 1 << ((dayBitIndex(now) + 6) % 7);
  for (const w of hours) {
    const open = minutesOf(w.openTime);
    const close = minutesOf(w.closeTime);
    if (close > open) {
      if ((w.daysOfWeek & todayBit) && mins >= open && mins < close) return true;
    } else {
      // Overnight: opens today evening, or still open from yesterday.
      if ((w.daysOfWeek & todayBit) && mins >= open) return true;
      if ((w.daysOfWeek & yesterdayBit) && mins < close) return true;
    }
  }
  return false;
}
