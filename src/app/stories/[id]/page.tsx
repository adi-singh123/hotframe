import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { store } from "@/lib/cms";
export const dynamic = "force-dynamic";
export default async function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(id)) notFound();
  const story = await store.get("stories", id);
  if (!story?.published) notFound();
  return <main className="info-page"><Link href="/#stories" className="detail-back">← Back to stories</Link>
    <p className="eyebrow">{String(story.category)}</p><h1>{String(story.title)}</h1>
    {typeof story.imageUrl === "string" && story.imageUrl && <Image src={story.imageUrl} alt={String(story.title)} width={900} height={550} className="story-detail-image" />}
    {typeof story.body === "string" && story.body && <p className="story-body">{story.body}</p>}
  </main>;
}

