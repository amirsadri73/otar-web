import { LimeSpinner } from "@/components/SubHeader";

// The detail page is a full-bleed pushed screen in the app (white page),
// so its loading state is a lime spinner centred on white.
export default function Loading() {
  return (
    <div className="-mx-4 flex min-h-dvh items-center justify-center bg-white lg:-mx-6 dark:bg-[#101014]">
      <LimeSpinner />
    </div>
  );
}
