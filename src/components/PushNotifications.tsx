"use client";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { BtnSpinner } from "@/components/ui";
import { useLang } from "@/lib/i18n";
import { disablePush, enablePush, getPushState, hasStoredToken, PushState } from "@/lib/push";

export default function PushNotifications() {
  const { t } = useLang();
  const [state, setState] = useState<PushState | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const refresh = useCallback(() => {
    setHasToken(hasStoredToken());
    getPushState().then(setState).catch(() => setState("unsupported"));
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("otar-push-changed", refresh);
    return () => window.removeEventListener("otar-push-changed", refresh);
  }, [refresh]);

  async function toggle() {
    setBusy(true);
    setErr("");
    try {
      if (state === "granted" && hasToken) {
        await disablePush();
      } else {
        await enablePush();
      }
      window.dispatchEvent(new Event("otar-push-changed"));
      refresh();
    } catch (error) {
      console.error("[otar-push] toggle failed:", error);
      setErr(t("فعال‌سازی اعلان انجام نشد. دوباره تلاش کنید.", "Could not enable notifications. Please try again."));
      refresh();
    }
    setBusy(false);
  }

  if (state === null) return null;

  return (
    <div className="mt-5 flex items-center gap-4 rounded-2xl border border-[#e7ddfb] bg-[#f7f2ff] px-5 py-4 dark:border-[#2a2a32] dark:bg-[#1c1c22]">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-[#26262f]">
        <Icon name="bell" className="h-6 w-6 text-[#7c3aed]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-extrabold">{t("اعلان‌های مرورگر", "Browser notifications")}</p>
        <p className="mt-1 text-[13px] leading-6 text-gray-600 dark:text-gray-300">
          {state === "granted" && hasToken
            ? t("اعلان‌های اتار روی این مرورگر فعال است.", "Otar notifications are enabled on this browser.")
            : state === "granted"
              ? t("اجازه اعلان داده شده، ولی فعال‌سازی کامل نشده است؛ دوباره تلاش کنید.", "Permission is granted, but activation is incomplete; please try again.")
            : state === "denied"
              ? t("اجازه اعلان در مرورگر بسته شده است؛ از تنظیمات سایت در مرورگر آن را فعال کنید.", "Notifications are blocked in the browser; enable them in the site settings.")
              : state === "unsupported"
                ? t("این مرورگر از اعلان وب پشتیبانی نمی‌کند.", "This browser does not support web notifications.")
                : t("برای باخبرشدن از اعلان‌های جدید، آن‌ها را روی این مرورگر فعال کنید.", "Enable notifications on this browser to get new alerts.")}
        </p>
        {err && <p className="mt-1 text-[13px] font-bold text-red-600">{err}</p>}
      </div>
      {(state === "default" || state === "granted") && (
        <button
          onClick={toggle}
          disabled={busy}
          aria-busy={busy}
          className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition-colors disabled:opacity-60 ${
            state === "granted" && hasToken
              ? "border border-[#7c3aed] bg-white text-[#7c3aed] dark:bg-transparent"
              : "bg-[#7c3aed] text-white"
          }`}
        >
          {busy ? <BtnSpinner className={state === "granted" && hasToken ? "!border-[#7c3aed]/30 !border-t-[#7c3aed]" : undefined} /> : state === "granted" && hasToken ? t("غیرفعال‌سازی", "Disable") : t("فعال‌سازی", "Enable")}
        </button>
      )}
    </div>
  );
}
