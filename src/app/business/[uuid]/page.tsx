import { notFound } from "next/navigation";
import { getBusiness, getBusinessComments, Paged, CommentItem } from "@/lib/api";
import BusinessDetail from "@/components/BusinessDetail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  try {
    const b = await getBusiness(uuid);
    return { title: `${b.title} | اتار`, description: b.bio ?? b.address ?? "معرفی کسب و کار" };
  } catch { return { title: "کسب‌وکار | اتار" }; }
}

export default async function BusinessPage({ params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  const [business, comments] = await Promise.all([
    getBusiness(uuid).catch(() => null),
    getBusinessComments(uuid, 1, 10).catch(() => ({ data: [], meta: {} }) as Paged<CommentItem>),
  ]);
  if (!business) notFound();
  return <BusinessDetail business={business} initialComments={comments.data ?? []} totalComments={comments.meta?.total ?? business.commentsCount ?? 0} />;
}
