"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { listenForeground, syncPushToken } from "@/lib/push";

interface PushToast {
  title: string;
  body: string;
  url: string;
}

export default function PushProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [toast, setToast] = useState<PushToast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    syncPushToken();
    listenForeground((payload) => {
      const data = payload.data ?? {};
      setToast({
        title: payload.notification?.title ?? data.title ?? "اتار",
        body: payload.notification?.body ?? data.body ?? data.message ?? "",
        url: payload.fcmOptions?.link ?? data.url ?? data.link ?? "/notifications",
      });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setToast(null), 8000);
    }).then((fn) => {
      if (cancelled) fn();
      else unsubscribe = fn;
    }).catch(() => {});
    return () => {
      cancelled = true;
      unsubscribe?.();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <>
      {children}
      {toast && (
        <div className="fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-[410px] items-start gap-3 rounded-2xl border border-[#e7ddfb] bg-white px-4 py-3 shadow-lg lg:max-w-[560px] dark:border-[#2a2a32] dark:bg-[#1c1c22]" role="alert">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f7f2ff] dark:bg-[#26262f]">
            <Icon name="bell" className="h-5 w-5 text-[#7c3aed]" />
          </span>
          <button
            className="min-w-0 flex-1 text-start"
            onClick={() => {
              setToast(null);
              router.push(toast.url);
            }}
          >
            <span className="block truncate text-sm font-extrabold">{toast.title}</span>
            {toast.body && <span className="mt-0.5 block text-[13px] leading-6 text-gray-600 dark:text-gray-300">{toast.body}</span>}
          </button>
          <button onClick={() => setToast(null)} aria-label="بستن اعلان" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
