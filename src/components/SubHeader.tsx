"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, IconName } from "./icons";

/**
 * Flutter sub-page chrome (verified across the app 2026-12-05): white page,
 * header with a black chevron back button at the top LEFT (sometimes inside
 * a small light-grey circle), a bold CENTRED title, a faint hairline below,
 * and no app bar / tab bar (AppShell hides its chrome on these routes).
 */
export function SubPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 min-h-dvh bg-white px-4 lg:-mx-6 lg:px-6 dark:bg-[#101014]">
      <div className="mx-auto max-w-[430px]">{children}</div>
    </div>
  );
}

export function SubHeader({ title, circled = false, fallback = "/profile", action }: {
  title: string;
  circled?: boolean;
  fallback?: string;
  action?: React.ReactNode;
}) {
  const router = useRouter();
  const back = () => { if (window.history.length > 1) router.back(); else router.push(fallback); };
  return (
    <div className="relative -mx-4 flex items-center justify-center border-b border-[#ececf1] px-4 py-3.5 lg:-mx-6 lg:px-6 dark:border-[#2a2a32]">
      <button onClick={back} aria-label="بازگشت"
        className={`absolute left-4 flex h-9 w-9 items-center justify-center lg:left-6 ${circled ? "rounded-full bg-gray-100 dark:bg-[#2a2a32]" : ""}`}>
        <Icon name="chevron-left" className="h-6 w-6" />
      </button>
      <h1 className="text-[17px] font-extrabold">{title}</h1>
      {action}
    </div>
  );
}

/** Standalone plain back chevron, no circle (welcome screen — per the
 *  user's screenshot of the Flutter app, 2026-12-06). */
export function BackChevron({ fallback = "/profile" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button aria-label="بازگشت"
      onClick={() => { if (window.history.length > 1) router.back(); else router.push(fallback); }}
      className="flex h-10 w-10 items-center justify-center">
      <Icon name="chevron-left" className="h-7 w-7" />
    </button>
  );
}

/** Standalone back chevron in a small light-grey circle (welcome screen). */
export function CircleBackButton({ fallback = "/profile" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button aria-label="بازگشت"
      onClick={() => { if (window.history.length > 1) router.back(); else router.push(fallback); }}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-[#2a2a32]">
      <Icon name="chevron-left" className="h-6 w-6" />
    </button>
  );
}

/**
 * Option cards from the Flutter language page: separate rounded cards
 * (~12px radius, light-grey border); the selected card has a PURPLE
 * border and a radio at the right edge — purple ring, LIME-GREEN centre.
 */
export function OptionCards<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-3">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button key={o.value} onClick={() => onChange(o.value)}
            className={`flex w-full items-center gap-3 rounded-xl border p-4 text-right ${selected ? "border-[#7c3aed]" : "border-gray-200 dark:border-[#2a2a32]"}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#7c3aed]" : "border-gray-300"}`}>
              {selected && <span className="h-3 w-3 rounded-full bg-[#84cc16]" />}
            </span>
            <span className="flex-1 font-semibold">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Lime-green loading spinner, as in the app. */
export function LimeSpinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-14">
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#84cc16]/25 border-t-[#84cc16]" />
      {label && <p className="text-sm text-gray-500">{label}</p>}
    </div>
  );
}

/**
 * Flutter auth field: rounded ~12px, light-grey border, placeholder as the
 * only label, grey icon inside at the RIGHT edge. Password fields are
 * light-grey FILLED and carry the eye toggle at the right edge instead.
 * `counter` shows the small grey «0/11» counter below the field, at the left.
 */
export function AuthField({
  icon, placeholder, value, onChange, type = "text", filled = false, counter = false, maxLength, dir,
}: {
  icon: IconName;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  filled?: boolean;
  counter?: boolean;
  maxLength?: number;
  dir?: "ltr" | "rtl";
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <div className="relative">
        <input
          type={isPassword ? (show ? "text" : "password") : type}
          className={`w-full rounded-xl border border-gray-300 py-3.5 pl-4 pr-11 text-[15px] outline-none placeholder:text-gray-400 focus:border-[#7c3aed] dark:border-[#3a3a42] ${filled ? "bg-gray-100 dark:bg-[#1c1c22]" : "bg-white dark:bg-[#16161a]"}`}
          placeholder={placeholder} value={value} maxLength={maxLength} dir={dir}
          onChange={(e) => onChange(e.target.value)} />
        {isPassword ? (
          <button type="button" aria-label="نمایش رمز عبور" onClick={() => setShow(!show)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2">
            <Icon name={show ? "eye" : "eye-off"} className="h-5 w-5 text-gray-400" />
          </button>
        ) : (
          <Icon name={icon} className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
        )}
      </div>
      {counter && <p className="mt-1 text-left text-[11px] text-gray-400" dir="ltr">{value.length}/11</p>}
    </div>
  );
}
