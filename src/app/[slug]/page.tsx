import { notFound } from "next/navigation";
import { FrameDetail } from "@/components/frame-detail";
import { getPublishedFrames } from "@/lib/content";
import { frameSlug } from "@/lib/frame-slug";

export const dynamic = "force-dynamic";

export default async function FramePage({ params }: { params: Promise<{ slug: string }> }) {
  const frames = await getPublishedFrames();
  const { slug } = await params;
  const frame = frames.find((item) => frameSlug(item.model) === slug);
  if (!frame) notFound();
  const related = frames.filter((item) => item.category === frame.category && item.id !== frame.id);
  return <FrameDetail key={frame.id} frame={frame} related={related} />;
}


