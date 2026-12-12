"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Logo } from "./ui";
import { getTheme, setTheme } from "./providers";
import { DesktopFooter, DesktopHeader } from "./desktop";

// Flutter tab bar: thin dark-grey OUTLINE icons, never filled, NO text labels.
// Active tab does NOT change the icon — the whole tab gets a pale lime-green
// background plus a bright lime-green bar along the TOP edge of the bar.
const NAV = [
  { href: "/", label: "خانه", icon: "home" as const },
  { href: "/search", label: "جستجو", icon: "search" as const },
  { href: "/profile", label: "پروفایل", icon: "user" as const },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const hideNav = pathname.startsWith("/auth") || pathname.startsWith("/register-business");
  // Flutter sub-pages (auth screens, profile sub-pages, notifications) are
  // pushed screens: no app bar and no tab bar — they carry their own header
  // (back chevron + centred title, see SubHeader).
  const bare = hideNav || pathname === "/notifications" || pathname.startsWith("/business/") || (pathname.startsWith("/profile/") && pathname !== "/profile");
  const activeIndex = NAV.findIndex((n) => n.href === pathname || (n.href !== "/" && pathname.startsWith(n.href)));
  // Desktop design (2026-12-12): top nav on every page; the lime footer
  // only on the listing/content pages that show it in the design file.
  const showFooter = pathname === "/" || pathname === "/search" || pathname === "/categories"
    || pathname.startsWith("/category/") || pathname === "/nearby" || pathname === "/popular"
    || pathname === "/newest" || pathname.startsWith("/business/") || pathname === "/favorites"
    || pathname === "/profile/businesses";
  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); }, [pathname]);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    setTheme(next as "light" | "dark");
    setDark(!dark);
  };
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1100px] flex-col lg:max-w-none lg:bg-white dark:lg:bg-[#101014]">
      {/* Desktop top navigation (design file) — mobile keeps the app chrome. */}
      <DesktopHeader />
      {/* Header — Flutter order (visual): theme icon RIGHT, logo + title centre, bell LEFT.
          In RTL flex the first child is on the right, so theme comes first in the DOM. */}
      {!bare && (
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white lg:hidden dark:border-[#2a2a32] dark:bg-[#1c1c22]">
        <div className="mx-auto flex max-w-[430px] items-center justify-between px-4 py-3 lg:max-w-none lg:px-6">
          <button onClick={toggleTheme} aria-label="تغییر پوسته" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
            <Icon name={dark ? "moon" : "sun"} className="h-6 w-6" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <Logo size={38} />
            <span className="text-[15px] font-bold">معرفی کسب و کار</span>
          </Link>
          <Link href="/notifications" aria-label="اعلان‌ها" className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
            <Icon name="bell" className="h-6 w-6" />
          </Link>
        </div>
      </header>
      )}

      <main className={bare ? "flex-1 px-4 lg:px-0" : "flex-1 px-4 pb-28 pt-4 lg:px-0 lg:pb-0 lg:pt-0"}>
        {/* Keyed on the route so switching tabs fades the new page in. */}
        <div key={pathname} className={bare ? undefined : "page-enter"}>{children}</div>
      </main>

      {showFooter && <DesktopFooter />}

      {!bare && (
        <nav className="fixed inset-x-0 bottom-0 z-40 overflow-hidden rounded-t-3xl bg-white lg:hidden dark:bg-[#1c1c22]">
          <div className="relative mx-auto grid max-w-[430px] grid-cols-3 lg:max-w-none">
            {/* One lime bar that SLIDES along the top edge to the active tab.
                The document is RTL, so the first tab sits at the RIGHT: the
                bar starts at the left edge and translateX walks it back. */}
            <span aria-hidden
              className="pointer-events-none absolute left-0 top-0 h-1 w-1/3 bg-[#84cc16] transition-transform duration-300 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${(NAV.length - 1 - Math.max(activeIndex, 0)) * 100}%)` }} />
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-label={n.label}
                className="group relative flex items-center justify-center py-4 transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-white/5">
                <Icon name={n.icon} className="h-6 w-6 text-gray-700 transition-transform duration-200 group-hover:scale-110 dark:text-gray-300" />
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
