"use client";
import Link from "next/link";
import { useAuth } from "@/components/providers";
import { Icon, IconName } from "@/components/icons";
import { LimeSpinner } from "@/components/SubHeader";
import { useState } from "react";

// The Flutter profile tab, verified in-app 2026-12-05 (signed-in + guest):
// white page, NO cards. Signed-in header: light-grey avatar circle (~68px)
// at the right, email (bold) + phone (grey) to its left, black edit pencil
// and red logout icon at the far left, hairline below. Guest header: the
// same avatar centred, «به اتار خوش آمدید», grey subtext, and a full-width
// bright lime-green «ورود / ثبت‌نام» button with dark text. Below both:
// ONE continuous list of the same 9 rows — black outline icons on the
// right, hairline dividers, no chevrons, tall airy rows (~57px pitch).
const MENU: { href: string; icon: IconName; title: string; authOnly?: boolean }[] = [
  { href: "/profile/businesses", icon: "bag", title: "کسب‌وکارهای من", authOnly: true },
  { href: "/register-business", icon: "plus-circle", title: "ثبت کسب‌وکار جدید", authOnly: true },
  { href: "/profile/contact", icon: "phone", title: "تماس با ما" },
  { href: "/profile/faq", icon: "help", title: "راهنما و سؤالات متداول" },
  { href: "/profile/settings", icon: "settings", title: "تنظیمات" },
  { href: "/profile/about", icon: "info", title: "درباره ما" },
  { href: "/profile/privacy", icon: "lock", title: "حریم خصوصی" },
  { href: "/profile/terms", icon: "terms", title: "قوانین و شرایط" },
  { href: "/profile/language", icon: "globe", title: "زبان برنامه" },
];

function MenuList({ guest }: { guest: boolean }) {
  return (
    <ul className="divide-y divide-gray-100 border-t border-gray-100 dark:divide-[#2a2a32] dark:border-[#2a2a32]">
      {MENU.map((m) => (
        <li key={m.title}>
          <Link href={guest && m.authOnly ? "/auth/welcome" : m.href} className="flex items-center gap-3 py-[17px]">
            <Icon name={m.icon} className="h-6 w-6 shrink-0 text-gray-900 dark:text-gray-100" />
            <span className="flex-1 text-[15px] font-medium">{m.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Avatar({ size = 68 }: { size?: number }) {
  const icon = Math.round(size * 0.55);
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-gray-200 dark:bg-[#2a2a32]" style={{ width: size, height: size }}>
      <span style={{ width: icon, height: icon }} className="text-gray-400 [&>svg]:h-full [&>svg]:w-full">
        <Icon name="user-fill" className="h-full w-full" />
      </span>
    </span>
  );
}

export default function ProfilePage() {
  const { profile, loading, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  if (loading) return (
    <div className="-mx-4 -mt-4 min-h-[70dvh] bg-white px-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
      <LimeSpinner />
    </div>
  );

  const line1 = profile?.email ?? profile?.username
    ?? ([profile?.firstname ?? profile?.firstName, profile?.lastname ?? profile?.lastName].filter(Boolean).join(" ") || "کاربر");
  const line2 = profile?.mobileNumber ?? "";

  return (
    <div className="-mx-4 -mt-4 bg-white px-4 pb-4 pt-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
      <div className="mx-auto max-w-[430px] lg:max-w-[640px]">
        {!profile ? (
          <>
            {/* Guest header — centred avatar + welcome + lime button */}
            <div className="flex flex-col items-center pb-7 pt-2 text-center">
              <Avatar size={76} />
              <p className="mt-4 text-lg font-extrabold">به اتار خوش آمدید</p>
              <p className="mt-1.5 text-sm text-gray-500">برای مشاهده پروفایل و مدیریت کسب‌وکارها وارد شوید.</p>
              <Link href="/auth/welcome" className="mt-5 block w-full rounded-[14px] bg-[#84cc16] py-3.5 font-bold text-gray-900">
                ورود / ثبت‌نام
              </Link>
            </div>
            <MenuList guest />
          </>
        ) : (
          <>
            {/* Signed-in header — avatar right, email/phone, edit + logout */}
            <div className="flex items-center gap-3 pb-5">
              <Avatar />
              <div className="min-w-0 flex-1 text-right">
                <p dir="ltr" className="truncate font-bold">{line1}</p>
                {line2 && <p dir="ltr" className="mt-0.5 text-sm text-gray-500">{line2}</p>}
              </div>
              <Link href="/profile/edit" aria-label="ویرایش پروفایل" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100">
                <Icon name="edit" className="h-5 w-5 text-gray-900 dark:text-gray-100" />
              </Link>
              <button onClick={() => setConfirmLogout(true)} aria-label="خروج" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-red-50">
                <Icon name="log-out" className="h-5 w-5 text-red-500" />
              </button>
            </div>
            <MenuList guest={false} />
          </>
        )}
      </div>

      {/* Logout dialog — Flutter: black exit icon, «خروج», question, grey
          subtext, purple «خروج» (right) + outlined «لغو» (left) */}
      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setConfirmLogout(false)}>
          <div className="card w-full max-w-sm rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <Icon name="log-out" className="mx-auto h-10 w-10 text-gray-900 dark:text-gray-100" />
            <h3 className="mt-3 text-lg font-extrabold">خروج</h3>
            <p className="mt-2 font-semibold">آیا می‌خواهید از حساب کاربری خود خارج شوید؟</p>
            <p className="mt-1 text-sm text-gray-500">پس از خروج، برای دسترسی مجدد باید دوباره وارد شوید.</p>
            <div className="mt-6 flex gap-3">
              <button className="btn-primary flex-1" onClick={logout}>خروج</button>
              <button className="btn-outline flex-1" onClick={() => setConfirmLogout(false)}>لغو</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
