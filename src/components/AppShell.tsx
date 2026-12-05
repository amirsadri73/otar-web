"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Logo } from "./ui";
import { getTheme, setTheme } from "./providers";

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
  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); }, [pathname]);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    setTheme(next as "light" | "dark");
    setDark(!dark);
  };
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1100px] flex-col">
      {/* Header — Flutter order (visual): theme icon RIGHT, logo + title centre, bell LEFT.
          In RTL flex the first child is on the right, so theme comes first in the DOM. */}
      {!bare && (
      <header className="sticky top-0 z-40 border-b border-[#ececf1] bg-white/95 backdrop-blur dark:border-[#2a2a32] dark:bg-[#1c1c22]/95">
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

      <main className={bare ? "flex-1 px-4 lg:px-6" : "flex-1 px-4 pb-28 pt-4 lg:px-6 lg:pb-10"}>{children}</main>

      {!bare && (
        <nav className="fixed inset-x-0 bottom-0 z-40 overflow-hidden rounded-t-3xl bg-white shadow-[0_-2px_16px_rgba(0,0,0,0.08)] lg:static lg:mt-8 lg:rounded-2xl dark:bg-[#1c1c22]">
          <div className="mx-auto grid max-w-[430px] grid-cols-3 lg:max-w-none">
            {NAV.map((n) => {
              const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href));
              return (
                <Link key={n.href} href={n.href} aria-label={n.label}
                  className={`relative flex items-center justify-center py-4 ${active ? "bg-[#f0fdf4] dark:bg-[#1e2b1e]" : ""}`}>
                  {active && <span className="absolute inset-x-0 top-0 h-1 bg-[#84cc16]" />}
                  <Icon name={n.icon} className="h-6 w-6 text-gray-700 dark:text-gray-300" />
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
