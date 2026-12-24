import Link from "next/link";
import { getPublishedStories } from "@/lib/content";
export const dynamic = "force-dynamic";
export default async function StoriesPage() {
  const stories = await getPublishedStories();
  return <main className="info-page"><h1>Stories</h1>{stories.length ? stories.map(story => <section key={story.id}><p className="eyebrow">{story.category}</p><h2><Link href={`/stories/${story.id}`}>{story.title}</Link></h2></section>) : <p>No stories are available yet.</p>}</main>;
}

