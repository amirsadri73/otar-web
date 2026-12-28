"use client";
import Link from "next/link";
import { useAuth } from "@/components/providers";
import { Icon, IconName } from "@/components/icons";
import { LimeSpinner } from "@/components/SubHeader";
import { ProfileSidebar, profileSidebarItems } from "@/components/desktop";
import { useState } from "react";
import { useLang } from "@/lib/i18n";

const MENU: { href: string; icon: IconName; title: string; en: string; authOnly?: boolean }[] = [
  { href: "/profile/businesses", icon: "bag", title: "کسب‌وکارهای من", en: "My Businesses", authOnly: true },
  { href: "/register-business", icon: "plus-circle", title: "ثبت کسب‌وکار جدید", en: "Add New Business", authOnly: true },
  { href: "/profile/contact", icon: "phone", title: "تماس با ما", en: "Contact Us" },
  { href: "/profile/faq", icon: "help", title: "راهنما و سؤالات متداول", en: "Help & FAQ" },
  { href: "/profile/comments", icon: "support", title: "نظرات من", en: "My Reviews", authOnly: true },
  { href: "/profile/settings/devices", icon: "laptop", title: "مدیریت دستگاه‌ها", en: "Manage Devices", authOnly: true },
  { href: "/profile/settings/theme", icon: "sliders", title: "پوسته", en: "Theme" },
  { href: "/profile/about", icon: "info", title: "درباره ما", en: "About Us" },
  { href: "/profile/privacy", icon: "lock", title: "حریم خصوصی", en: "Privacy" },
  { href: "/profile/terms", icon: "terms", title: "قوانین و شرایط", en: "Terms & Conditions" },
  { href: "/profile/language", icon: "globe", title: "زبان برنامه", en: "App Language" },
];

const SHORTCUTS: { href: string; icon: IconName; title: string; en: string }[] = [
  { href: "/profile/edit", icon: "edit", title: "ویرایش پروفایل", en: "Edit Profile" },
  { href: "/profile/businesses", icon: "bag", title: "کسب و کارهای من", en: "My Businesses" },
  { href: "/favorites", icon: "heart", title: "علاقه مندی ها", en: "Favorites" },
  { href: "/profile/comments", icon: "support", title: "نظرات من", en: "My Reviews" },
  { href: "/register-business", icon: "plus-circle", title: "ثبت کسب‌وکار جدید", en: "Add New Business" },
];

function MenuList({ guest }: { guest: boolean }) {
  const { t } = useLang();
  return (
    <ul className="divide-y divide-gray-100 border-t border-gray-100 dark:divide-[#2a2a32] dark:border-[#2a2a32]">
      {MENU.map((m) => (
        <li key={m.title}>
          <Link href={guest && m.authOnly ? "/auth/welcome" : m.href} className="flex items-center gap-3 py-[17px]">
            <Icon name={m.icon} className="h-6 w-6 shrink-0 text-gray-900 dark:text-gray-100" />
            <span className="flex-1 text-[15px] font-medium">{t(m.title, m.en)}</span>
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
  const { t } = useLang();
  const [confirmLogout, setConfirmLogout] = useState(false);
  if (loading) return (
    <>
      <div className="lg:hidden">
        <div className="-mx-4 -mt-4 min-h-[70dvh] bg-white px-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
          <LimeSpinner />
        </div>
      </div>
      <div className="hidden lg:block"><LimeSpinner /></div>
    </>
  );

  const line1 = profile?.email ?? profile?.username
    ?? ([profile?.firstname ?? profile?.firstName, profile?.lastname ?? profile?.lastName].filter(Boolean).join(" ") || t("کاربر", "User"));
  const line2 = profile?.mobileNumber ?? "";
  const displayName = [profile?.firstname ?? profile?.firstName, profile?.lastname ?? profile?.lastName].filter(Boolean).join(" ")
    || profile?.username || t("کاربر", "User");

  return (
    <>
      <div className="lg:hidden">
        <div className="-mx-4 -mt-4 bg-white px-4 pb-4 pt-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
          <div className="mx-auto max-w-[430px] lg:max-w-[640px]">
            {!profile ? (
              <>
                <div className="flex flex-col items-center pb-7 pt-2 text-center">
                  <Avatar size={76} />
                  <p className="mt-4 text-lg font-extrabold">{t("به اتار خوش آمدید", "Welcome to Otar")}</p>
                  <p className="mt-1.5 text-sm text-gray-500">{t("برای مشاهده پروفایل و مدیریت کسب‌وکارها وارد شوید.", "Log in to view your profile and manage businesses.")}</p>
                  <Link href="/auth/welcome" className="mt-5 block w-full rounded-[14px] bg-[#84cc16] py-3.5 font-bold text-gray-900">
                    {t("ورود / ثبت‌نام", "Login / Sign up")}
                  </Link>
                </div>
                <MenuList guest />
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 pb-5">
                  <Avatar />
                  <div className="min-w-0 flex-1 text-right">
                    <p dir="ltr" className="truncate font-bold">{line1}</p>
                    {line2 && <p dir="ltr" className="mt-0.5 text-sm text-gray-500">{line2}</p>}
                  </div>
                  <Link href="/profile/edit" aria-label={t("ویرایش پروفایل", "Edit Profile")} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100">
                    <Icon name="edit" className="h-5 w-5 text-gray-900 dark:text-gray-100" />
                  </Link>
                  <button onClick={() => setConfirmLogout(true)} aria-label={t("خروج", "Log out")} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-red-50">
                    <Icon name="log-out" className="h-5 w-5 text-red-500" />
                  </button>
                </div>
                <MenuList guest={false} />
              </>
            )}
          </div>
        </div>
      </div>

      <div className="hidden lg:block">
        <div className="dwrap grid grid-cols-[300px_1fr] items-start gap-10 pb-20 pt-12">
          <ProfileSidebar title="پروفایل کاربری"
            items={profile ? profileSidebarItems(logout) : profileSidebarItems(logout).filter((i) => i.label !== "خروج")}
            active="" />
          <div className="dcard p-8">
            {!profile ? (
              <div className="flex flex-col items-center py-8 text-center">
                <Avatar size={96} />
                <p className="mt-5 text-xl font-extrabold">{t("به اتار خوش آمدید", "Welcome to Otar")}</p>
                <p className="mt-2 text-sm text-gray-500">{t("برای مشاهده پروفایل و مدیریت کسب‌وکارها وارد شوید.", "Log in to view your profile and manage businesses.")}</p>
                <Link href="/auth/login" className="btn-purple-d mt-7 !px-14">{t("ورود / ثبت‌نام", "Login / Sign up")}</Link>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-5">
                  {profile.avatar
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={profile.avatar} alt="" className="h-24 w-24 rounded-full object-cover" />
                    : <Avatar size={96} />}
                  <div className="min-w-0">
                    <p className="truncate text-[22px] font-extrabold">{displayName}</p>
                    {profile.email && <p dir="ltr" className="mt-1.5 truncate text-right text-[14px] text-gray-500">{profile.email}</p>}
                    {line2 && <p dir="ltr" className="mt-0.5 text-right text-[14px] text-gray-500">{line2}</p>}
                  </div>
                  <Link href="/profile/edit" className="btn-outline-d mr-auto shrink-0 !px-6 !py-2.5 font-bold text-[#7c3aed]">
                    {t("ویرایش پروفایل", "Edit Profile")}
                  </Link>
                </div>
                <div className="mt-9 grid grid-cols-3 gap-4 border-t border-gray-100 pt-8 dark:border-[#2a2a32]">
                  {SHORTCUTS.map((s) => (
                    <Link key={s.title} href={s.href}
                      className="flex items-center gap-3 rounded-2xl border border-[#e3e3e8] px-5 py-4 transition-colors hover:border-[#7c3aed] hover:text-[#7c3aed] dark:border-[#2a2a32]">
                      <Icon name={s.icon} className="h-6 w-6 shrink-0" />
                      <span className="text-[15px] font-bold">{t(s.title, s.en)}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setConfirmLogout(false)}>
          <div className="card w-full max-w-sm rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <Icon name="log-out" className="mx-auto h-10 w-10 text-gray-900 dark:text-gray-100" />
            <h3 className="mt-3 text-lg font-extrabold">{t("خروج", "Log out")}</h3>
            <p className="mt-2 font-semibold">{t("آیا می‌خواهید از حساب کاربری خود خارج شوید؟", "Do you want to log out of your account?")}</p>
            <p className="mt-1 text-sm text-gray-500">{t("پس از خروج، برای دسترسی مجدد باید دوباره وارد شوید.", "After logging out, you must log in again to get access.")}</p>
            <div className="mt-6 flex gap-3">
              <button className="btn-primary flex-1" onClick={logout}>{t("خروج", "Log out")}</button>
              <button className="btn-outline flex-1" onClick={() => setConfirmLogout(false)}>{t("لغو", "Cancel")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
