"use client";
import Link from "next/link";
import Image from "next/image";
import { Business } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon, IconName } from "./icons";

/** Placeholder used by the Flutter app when a business has no photo:
 *  lavender gradient with a large dark storefront icon in the centre. */
export function BusinessImage({ b, className }: { b: Business; className?: string }) {
  const src = b.firstPicturePath || b.pictures?.[0]?.picturePath;
  if (src) return <img src={src} alt={b.title} className={className} loading="lazy" />;
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br from-[#e9e4fb] to-[#d9d0f8] ${className ?? ""}`}>
      <Icon name="storefront" className="h-16 w-16 text-[#221d33]" />
    </div>
  );
}

export function Stars({ value, className }: { value?: number | null; className?: string }) {
  const v = value ?? 0;
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ""}`} dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" filled={i <= Math.round(v)} className={`h-4 w-4 ${i <= Math.round(v) ? "text-amber-400" : "text-gray-300"}`} />
      ))}
    </span>
  );
}

/** Business card — DELIBERATE FIX vs Flutter: the app's home cards showed only a
 *  storefront icon with no name/rating/distance. Here the card shows them. */
export function BusinessCard({ b }: { b: Business }) {
  return (
    <Link href={`/business/${b.uuid}`} className="card block w-[240px] shrink-0 overflow-hidden rounded-2xl shadow-sm sm:w-auto">
      <BusinessImage b={b} className="h-32 w-full object-cover" />
      <div className="p-3">
        <h3 className="truncate text-[15px] font-bold">{b.title}</h3>
        <p className="mt-0.5 truncate text-xs text-gray-500">{b.categories?.[0]?.name ?? b.nearestCityName ?? ""}</p>
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1">
            <Icon name="star" filled className="h-3.5 w-3.5 text-amber-400" />
            {b.commentsCount ? `${toFaDigits((b.averageRating ?? 5).toFixed(1))} (${toFaDigits(b.commentsCount)} نظر)` : "امتیازی ثبت نشده"}
          </span>
          {b.distance != null && <span className="text-gray-500">{toFaDigits(b.distance.toFixed(1))} کیلومتر</span>}
          {b.distance == null && b.nearestCityName && <span className="text-gray-500">{b.nearestCityName}</span>}
        </div>
      </div>
    </Link>
  );
}

export function SectionHead({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-base font-bold">{title}</h2>
      {href && <Link href={href} className="text-xs text-gray-600 dark:text-gray-400">مشاهده همه</Link>}
    </div>
  );
}

/** Transient message (error/notice): dismissible toast pinned to the TOP
 *  of the page with a close (×) button — user request 2026-12-19, first
 *  applied on the business-detail page, now used app-wide so no error
 *  renders inline in the content. Same amber styling as that first toast. */
export function TopToast({ message, onClose }: { message: string; onClose: () => void }) {
  if (!message) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-[410px] items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 shadow-lg lg:max-w-[560px] dark:border-amber-800 dark:bg-[#2a2110] dark:text-amber-200" role="alert">
      <span className="flex-1">{message}</span>
      <button onClick={onClose} aria-label="بستن پیام"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-amber-100 dark:hover:bg-white/10">
        <Icon name="close" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Banner({ children, tone = "error" }: { children: React.ReactNode; tone?: "error" | "warn" }) {
  return (
    <div className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium ${
      tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
      <Icon name={tone === "error" ? "warning" : "info"} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">{children}</div>
    </div>
  );
}

/** Small white spinner shown inside a filled (purple) button while its
 *  request is in flight — replaces the old «در حال ...» label. */
export function BtnSpinner({ className }: { className?: string }) {
  return (
    <span aria-hidden
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/35 border-t-white align-[-3px] ${className ?? ""}`} />
  );
}

export function Logo({ size = 40 }: { size?: number }) {
  return <Image src="/images/logo.png" alt="اتار" width={size} height={size} className="rounded-full object-cover" priority />;
}

export function MenuRow({ href, icon, title, danger }: { href: string; icon: IconName; title: string; danger?: boolean }) {
  return (
    <Link href={href} className="card flex items-center gap-3 rounded-2xl px-4 py-3.5 shadow-sm">
      <span className={`flex h-9 w-9 items-center justify-center rounded-full ${danger ? "bg-red-50 text-red-500" : "bg-[#ede9fe] text-[#7c3aed]"}`}>
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className={`flex-1 text-[15px] font-semibold ${danger ? "text-red-600" : ""}`}>{title}</span>
      <Icon name="chevron-left" className="h-5 w-5 text-gray-300" />
    </Link>
  );
}
