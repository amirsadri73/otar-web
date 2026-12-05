import Link from "next/link";
import { Icon, IconName } from "@/components/icons";
import { SubHeader, SubPage } from "@/components/SubHeader";

export const metadata = { title: "تنظیمات | اتار" };

// Flutter settings page (verified in-app 2026-12-05): a plain white list
// with hairline dividers and black icons at the right — only 3 rows, each
// opening its own page: مدیریت دستگاه‌ها (laptop), زبان برنامه (globe),
// پوسته (sliders).
const ROWS: { href: string; icon: IconName; title: string }[] = [
  { href: "/profile/settings/devices", icon: "laptop", title: "مدیریت دستگاه‌ها" },
  { href: "/profile/language", icon: "globe", title: "زبان برنامه" },
  { href: "/profile/settings/theme", icon: "sliders", title: "پوسته" },
];

export default function SettingsPage() {
  return (
    <SubPage>
      <SubHeader title="تنظیمات" />
      <ul className="divide-y divide-gray-100 dark:divide-[#2a2a32]">
        {ROWS.map((r) => (
          <li key={r.title}>
            <Link href={r.href} className="flex items-center gap-3 py-[17px]">
              <Icon name={r.icon} className="h-6 w-6 shrink-0 text-gray-900 dark:text-gray-100" />
              <span className="flex-1 text-[15px] font-medium">{r.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </SubPage>
  );
}
