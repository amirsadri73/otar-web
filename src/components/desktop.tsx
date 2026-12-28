"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { apiClient, Business } from "@/lib/api";
import { toFaDigits } from "@/lib/format";
import { Icon, IconName } from "./icons";
import { BusinessImage } from "./ui";
import { useAuth, setTheme } from "./providers";
import { useLang, translateText } from "@/lib/i18n";
import { formatDistance } from "./SearchFilters";

export function displayRating(b: Business): number | null {
  return b.averageRating ?? (b.commentsCount ? 5 : null);
}

export function PinLogo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/images/logo.png" alt="اتار" className={className ?? "h-11 w-11 rounded-xl object-cover"} />;
}

const NAV = [
  { href: "/", label: "صفحه اصلی", en: "Home" },
  { href: "/search", label: "جستجو", en: "Search" },
  { href: "/categories", label: "دسته بندی ها", en: "Categories" },
  { href: "/register-business", label: "ثبت کسب و کار", en: "Add Business" },
  { href: "/profile/contact", label: "تماس با ما", en: "Contact Us" },
];

function navActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/categories") return pathname.startsWith("/categories") || pathname.startsWith("/category/");
  return pathname.startsWith(href);
}

export function DesktopHeader() {
  const pathname = usePathname();
  const { profile, loading } = useAuth();
  const { t } = useLang();
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); }, [pathname]);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    setTheme(next);
    setDark(!dark);
  };
  return (
    <header className="sticky top-0 z-40 hidden bg-white/95 backdrop-blur lg:block dark:bg-[#101014]/95">
      <div className="dwrap flex h-[92px] items-center gap-10">
        <Link href="/" aria-label="اتار" className="shrink-0"><PinLogo /></Link>
        <nav className="flex items-center gap-9">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`text-[15px] transition-colors hover:text-[#7c3aed] ${navActive(pathname, n.href) ? "font-bold text-[#7c3aed]" : "font-medium"}`}>
              {t(n.label, n.en)}
            </Link>
          ))}
        </nav>
        <div className="mr-auto flex items-center gap-3">
          <button onClick={toggleTheme} aria-label={t("تغییر پوسته", "Toggle theme")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 dark:hover:bg-white/10">
            <Icon name={dark ? "moon" : "sun"} className="h-5 w-5" />
          </button>
          {!loading && profile ? (
            <>
              <Link href="/notifications" aria-label={t("اعلان‌ها", "Notifications")}
                className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-gray-100 dark:hover:bg-white/10">
                <Icon name="bell" className="h-6 w-6" />
              </Link>
              <Link href="/profile" className="flex items-center gap-2.5 rounded-full py-1 pl-4 pr-1 transition-colors hover:bg-gray-100 dark:hover:bg-white/10">
                {profile.avatar
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={profile.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                  : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ede9fe]"><Icon name="user" className="h-5 w-5 text-[#7c3aed]" /></span>}
                <span className="text-[15px] font-bold">
                  {[profile.firstname ?? profile.firstName, profile.lastname ?? profile.lastName].filter(Boolean).join(" ") || profile.username || t("پروفایل", "Profile")}
                </span>
              </Link>
            </>
          ) : (
            <Link href="/auth/login" className="btn-purple-d !px-7">{t("ورود/ثبت نام", "Login / Sign up")}</Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function DesktopFooter() {
  const { t } = useLang();
  const col = "space-y-3.5 text-[14px] text-gray-600 dark:text-gray-300";
  const head = "mb-5 text-[16px] font-extrabold text-[#7c3aed]";
  return (
    <footer className="footer-bg mt-20 hidden lg:block">
      <div className="dwrap grid grid-cols-[1.4fr_.8fr_.8fr_auto] gap-10 py-14">
        <div>
          <div className="flex items-center gap-3">
            <PinLogo className="h-14 w-14 rounded-2xl object-cover" />
            <span className="text-[22px] font-extrabold">اتار</span>
          </div>
          <p className="mt-5 text-[16px] font-bold leading-8 text-[#7c3aed]">
            {t("بهترین کسب و کارها در", "The best businesses in")}<br />{t("دستان شما", "your hands")}
          </p>
        </div>
        <div>
          <h4 className={head}>{t("دسترسی سریع", "Quick Access")}</h4>
          <ul className={col}>
            <li><Link href="/categories" className="hover:text-[#7c3aed]">{t("دسته بندی ها", "Categories")}</Link></li>
            <li><Link href="/profile/businesses" className="hover:text-[#7c3aed]">{t("کسب و کارهای من", "My Businesses")}</Link></li>
            <li><Link href="/profile/faq" className="hover:text-[#7c3aed]">{t("سوالات متداول", "FAQ")}</Link></li>
            <li><a href="https://otarapp.ir" target="_blank" rel="noreferrer" className="hover:text-[#7c3aed]">{t("دانلود اپلیکیشن", "Download App")}</a></li>
          </ul>
        </div>
        <div>
          <h4 className={head}>{t("درباره ما", "About Us")}</h4>
          <ul className={col}>
            <li><Link href="/profile/terms" className="hover:text-[#7c3aed]">{t("قوانین و مقررات", "Terms & Conditions")}</Link></li>
            <li><Link href="/profile/privacy" className="hover:text-[#7c3aed]">{t("حریم خصوصی مشتریان", "Customer Privacy")}</Link></li>
            <li><Link href="/profile/contact" className="hover:text-[#7c3aed]">{t("تماس با ما", "Contact Us")}</Link></li>
            <li><Link href="/profile/about" className="hover:text-[#7c3aed]">{t("درباره ما", "About Us")}</Link></li>
          </ul>
        </div>
        <div className="flex items-start justify-end">
          <a referrerPolicy="origin" target="_blank" rel="noopener" href="https://trustseal.enamad.ir/?id=8600927&Code=51mD1kvpJ4UogPJ70HeDQEamqh7xTRV0">
            <img src="/api/enamad" alt="نماد اعتماد الکترونیکی" style={{ cursor: "pointer" }} className="h-[100px] w-auto" />
          </a>
        </div>
      </div>
      <div className="flex items-center justify-center gap-6 pb-8 text-[#7c3aed]">
        <a href="https://www.instagram.com/OtarGroup" target="_blank" rel="noreferrer" aria-label="اینستاگرام"><Icon name="instagram" className="h-6 w-6" /></a>
        <a href="https://www.linkedin.com/company/otargroup" target="_blank" rel="noreferrer" aria-label="لینکدین"><Icon name="linkedin" className="h-6 w-6" /></a>
        <a href="https://ble.ir/otarapp" target="_blank" rel="noreferrer" aria-label="بله"><Icon name="bale" className="h-5 w-5" /></a>
        <a href="https://otarapp.ir" target="_blank" rel="noreferrer" aria-label="تلگرام"><Icon name="telegram" className="h-6 w-6" /></a>
      </div>
    </footer>
  );
}

export function FavHeart({ b, circle = true, className }: { b: Business; circle?: boolean; className?: string }) {
  const [fav, setFav] = useState(!!b.isSaved);
  const { profile } = useAuth();
  const router = useRouter();
  async function toggle(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (!profile) { router.push("/auth/login"); return; }
    const next = !fav; setFav(next);
    try {
      await apiClient(`/profile/businesses/${b.uuid}/favorite`, { method: next ? "POST" : "DELETE" });
    } catch { setFav(!next); }
  }
  return (
    <button onClick={toggle} aria-label="افزودن به علاقه‌مندی‌ها"
      className={`flex items-center justify-center ${circle ? "h-9 w-9 rounded-full bg-white shadow" : ""} ${className ?? ""}`}>
      <Icon name="heart" filled={fav} className={`h-5 w-5 text-[#7c3aed] ${circle ? "" : "drop-shadow-[0_1px_2px_rgba(255,255,255,.9)]"}`} />
    </button>
  );
}

function RatingStar({ b, className }: { b: Business; className?: string }) {
  const r = displayRating(b);
  if (r == null) return <span className={`text-[12px] text-gray-400 ${className ?? ""}`}>امتیازی ثبت نشده</span>;
  return (
    <span className={`flex items-center gap-1 ${className ?? ""}`} dir="ltr">
      <Icon name="star" filled className="h-[18px] w-[18px] text-[#84cc16]" />
      <span className="text-[15px] font-bold">{r.toFixed(1)}</span>
    </span>
  );
}

export function HomeCard({ b, trash }: { b: Business; trash?: () => void }) {
  return (
    <Link href={`/business/${b.uuid}`} className="dcard group block overflow-hidden">
      <div className="relative">
        <BusinessImage b={b} className="h-[150px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        <FavHeart b={b} className="absolute right-3 top-3" />
        {trash && (
          <button aria-label="حذف از علاقه‌مندی‌ها"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); trash(); }}
            className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow">
            <Icon name="trash" className="h-5 w-5 text-[#84cc16]" />
          </button>
        )}
      </div>
      <div className="p-4">
        <h3 className="truncate text-[15px] font-bold">{b.title}</h3>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1 text-[12px] text-gray-500">
            <Icon name="location" className="h-4 w-4" />
            {b.distance != null ? formatDistance(b.distance) : (b.nearestCityName ?? "")}
          </span>
          <RatingStar b={b} />
        </div>
        <p className="mt-2 truncate text-[12px] text-gray-500">{b.address ?? ""}</p>
      </div>
    </Link>
  );
}

export function ListCard({ b }: { b: Business }) {
  return (
    <Link href={`/business/${b.uuid}`} className="dcard group block overflow-hidden">
      <div className="relative overflow-hidden">
        <BusinessImage b={b} className="h-[215px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        <FavHeart b={b} circle={false} className="absolute right-4 top-4" />
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="truncate text-[17px] font-extrabold">{b.title}</h3>
          <RatingStar b={b} />
        </div>
        <p className="mt-2.5 truncate text-[13px] text-gray-500">
          {b.categories?.map((c) => c.name).join(" ، ") || b.nearestCityName || ""}
        </p>
        <p className="mt-3 flex items-center gap-1.5 truncate text-[13px] text-gray-500">
          <Icon name="location" className="h-4 w-4 shrink-0" />
          <span className="truncate">{b.address ?? ""}</span>
        </p>
      </div>
    </Link>
  );
}

export function SearchRowCard({ b }: { b: Business }) {
  const r = displayRating(b);
  return (
    <Link href={`/business/${b.uuid}`}
      className="relative flex gap-5 rounded-2xl border border-[#e3e3e8] bg-white p-4 transition-shadow hover:shadow-md dark:border-[#2a2a32] dark:bg-[#1c1c22]">
      <BusinessImage b={b} className="h-[150px] w-[245px] shrink-0 rounded-xl object-cover" />
      <div className="flex min-w-0 flex-1 flex-col py-1">
        <h3 className="truncate text-[18px] font-extrabold">{b.title}</h3>
        <p className="mt-2 truncate text-[14px] text-gray-500">
          {b.categories?.map((c) => c.name).join(" ، ") || b.nearestCityName || ""}
        </p>
        {r != null && (
          <p className="mt-2 flex items-center gap-1.5">
            <span className="text-[13px] text-gray-500">({toFaDigits(b.commentsCount ?? 0)}) نظر</span>
            <span className="flex items-center gap-1" dir="ltr">
              <Icon name="star" filled className="h-[18px] w-[18px] text-[#84cc16]" />
              <span className="text-[15px] font-bold">{r.toFixed(1)}</span>
            </span>
          </p>
        )}
        <p className="mt-auto truncate pt-3 text-[14px] text-gray-600 dark:text-gray-300">
          {[b.nearestCityName, b.address].filter(Boolean).join(" ، ")}
        </p>
      </div>
      <FavHeart b={b} circle={false} className="absolute left-5 top-5" />
    </Link>
  );
}

export function DSectionHead({ title, linkLabel, href }: { title: string; linkLabel?: string; href?: string }) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <h2 className="text-[26px] font-extrabold">{title}</h2>
      {href && linkLabel && (
        <Link href={href} className="text-[15px] font-bold text-[#7c3aed] hover:underline">{linkLabel}</Link>
      )}
    </div>
  );
}

export function Pagination({ page, totalPages, onPage }: {
  page: number; totalPages: number; onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  const pages: (number | "…")[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const box = "flex h-12 w-12 items-center justify-center rounded-[10px] border text-[16px] font-bold transition-colors";
  return (
    <div dir="ltr" className="mt-10 flex items-center justify-center gap-2.5">
      <button aria-label="قبلی" disabled={page <= 1} onClick={() => onPage(page - 1)}
        className={`${box} border-[#7c3aed] text-[#7c3aed] disabled:opacity-35`}>
        <Icon name="chevron-left" className="h-5 w-5" />
      </button>
      {pages.map((p, i) => p === "…" ? (
        <span key={`e${i}`} className={`${box} border-[#7c3aed] text-[#7c3aed]`}>…</span>
      ) : (
        <button key={p} onClick={() => onPage(p)}
          className={`${box} ${p === page ? "border-[#7c3aed] bg-[#7c3aed] text-white" : "border-[#7c3aed] text-gray-900 hover:bg-[#f5f3ff] dark:text-gray-100 dark:hover:bg-white/5"}`}>
          {p}
        </button>
      ))}
      <button aria-label="بعدی" disabled={page >= totalPages} onClick={() => onPage(page + 1)}
        className={`${box} border-[#7c3aed] text-[#7c3aed] disabled:opacity-35`}>
        <Icon name="chevron-right" className="h-5 w-5" />
      </button>
    </div>
  );
}

interface SideItem { href?: string; icon: IconName; label: string; en?: string; onClick?: () => void }

export function ProfileSidebar({ title, items, active }: { title?: string; items: SideItem[]; active: string }) {
  const { t } = useLang();
  return (
    <aside className="rounded-2xl bg-[#f1f1f3] p-6 dark:bg-[#1c1c22]">
      {title && <h3 className="mb-6 text-[17px] font-extrabold">{t(title, title === "پروفایل کاربری" ? "User Profile" : title)}</h3>}
      <ul className="space-y-6">
        {items.map((it) => {
          const cls = `flex items-center gap-3.5 text-[15px] ${active === it.label ? "font-bold text-[#7c3aed]" : "font-medium hover:text-[#7c3aed]"}`;
          const inner = (<><Icon name={it.icon} className="h-6 w-6 shrink-0" />{t(it.label, it.en ?? it.label)}</>);
          return (
            <li key={it.label}>
              {it.href
                ? <Link href={it.href} className={cls}>{inner}</Link>
                : <button onClick={it.onClick} className={cls}>{inner}</button>}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export function profileSidebarItems(logout: () => void): SideItem[] {
  return [
    { href: "/favorites", icon: "heart", label: "علاقه مندی ها", en: "Favorites" },
    { href: "/profile/businesses", icon: "bag", label: "کسب و کارهای من", en: "My Businesses" },
    { href: "/profile/comments", icon: "support", label: "نظرات من", en: "My Reviews" },
    { href: "/profile/edit", icon: "user", label: "اطلاعات حساب کاربری", en: "Account Info" },
    { href: "/profile/change-password", icon: "lock", label: "تغییر رمز عبور", en: "Change Password" },
    { href: "/profile/settings/devices", icon: "laptop", label: "مدیریت دستگاه‌ها", en: "Manage Devices" },
    { href: "/profile/settings/theme", icon: "sliders", label: "پوسته", en: "Theme" },
    { href: "/profile/language", icon: "globe", label: "زبان برنامه", en: "App Language" },
    { href: "/notifications", icon: "bell", label: "اعلان ها", en: "Notifications" },
    { href: "/profile/contact", icon: "phone", label: "تماس با ما", en: "Contact Us" },
    { href: "/profile/faq", icon: "help", label: "راهنما و سؤالات متداول", en: "Help & FAQ" },
    { href: "/profile/about", icon: "info", label: "درباره ما", en: "About Us" },
    { href: "/profile/terms", icon: "terms", label: "قوانین و شرایط", en: "Terms & Conditions" },
    { href: "/profile/privacy", icon: "lock", label: "حریم خصوصی", en: "Privacy" },
    { icon: "log-out", label: "خروج", en: "Log out", onClick: logout },
  ];
}

export function ProfileDesktop({ title, active, children }: {
  title?: string; active: string; children: React.ReactNode;
}) {
  const { profile, logout } = useAuth();
  const { lang } = useLang();
  const items = profile ? profileSidebarItems(logout) : profileSidebarItems(logout).filter((i) => i.label !== "خروج");
  return (
    <div className="dwrap grid grid-cols-[300px_1fr] items-start gap-10 pb-20 pt-12">
      <ProfileSidebar title="پروفایل کاربری" items={items} active={active} />
      <div className="min-w-0">
        {title && <h1 className="mb-8 text-[26px] font-extrabold">{translateText(lang, title)}</h1>}
        {children}
      </div>
    </div>
  );
}

export function settingsSidebarItems(logout: () => void): SideItem[] {
  return [
    { href: "/profile/edit", icon: "user", label: "اطلاعات حساب کاربری" },
    { href: "/profile/edit", icon: "lock", label: "تغییر رمز عبور" },
    { href: "/notifications", icon: "bell", label: "اعلان ها" },
    { href: "/profile/privacy", icon: "lock", label: "حریم خصوصی" },
    { href: "/profile/language", icon: "settings", label: "زبان و منطقه" },
    { icon: "log-out", label: "خروج از حساب", onClick: logout },
  ];
}

export function StaticShell({ title, illustration, children }: {
  title: string; illustration?: string; children: React.ReactNode;
}) {
  const { lang } = useLang();
  return (
    <div className="dwrap relative pb-24 pt-14">
      <h1 className="text-center text-[34px] font-extrabold text-[#7c3aed]">{translateText(lang, title)}</h1>
      <div className="relative z-10">{children}</div>
      {illustration && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={illustration} alt="" className="pointer-events-none absolute bottom-0 left-0 hidden w-[330px] xl:block" />
      )}
    </div>
  );
}
