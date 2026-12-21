import { LimeSpinner } from "@/components/SubHeader";

export default function Loading() {
  return (
    <div className="flex min-h-[55dvh] items-center justify-center">
      <LimeSpinner />
    </div>
  );
}
