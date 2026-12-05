import { LimeSpinner } from "@/components/SubHeader";

// While any page's data is being fetched, the Flutter app shows its
// lime-green spinner — never a blank or text-only wait. This root
// fallback gives every server-rendered route the same behaviour.
export default function Loading() {
  return (
    <div className="flex min-h-[55dvh] items-center justify-center">
      <LimeSpinner />
    </div>
  );
}
