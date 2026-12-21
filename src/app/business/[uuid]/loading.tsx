import { LimeSpinner } from "@/components/SubHeader";

export default function Loading() {
  return (
    <div className="-mx-4 flex min-h-dvh items-center justify-center bg-white lg:-mx-6 dark:bg-[#101014]">
      <LimeSpinner />
    </div>
  );
}
