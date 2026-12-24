import Link from "next/link";
import Image from "next/image";
import { PriceBrowse } from "@/components/price-browse";
import { FrameCard } from "@/components/frame-card";
import { Hero } from "@/components/hero";
import { SectionHeading } from "@/components/section-heading";
import { getHomeCopy } from "@/lib/home-copy";
import { getPublishedFrames, getPublishedStories } from "@/lib/content";
export const dynamic = "force-dynamic";

export default async function Home() {
  const copy = await getHomeCopy();
  const frames = await getPublishedFrames();
  const stories = await getPublishedStories();
  return <main>
    <Hero />
    {frames.length > 0 && <section className="section quick-section" id="quick-look"><div className="section-top"><SectionHeading title={copy.quickTitle} description={copy.quickDescription}/><Link className="text-link" href="/frames">See all frames <span>→</span></Link></div><div className="frame-grid">{frames.map(frame=><FrameCard key={frame.id} frame={frame} variant="quick"/>)}</div></section>}
    {frames.length > 0 && <section className="search-section" id="search"><div className="section search-inner"><h2 className="price-section-heading">{copy.priceTitle}</h2><PriceBrowse frames={frames} /></div></section>}
    {stories.length > 0 && <section className="section stories-section" id="stories"><div className="section-top"><SectionHeading eyebrow={copy.storyEyebrow} title={copy.storyTitle} description={copy.storyDescription}/><Link className="text-link" href="/stories">All stories <span>→</span></Link></div><div className="story-grid">{stories.map((story,index)=><article className="story-card" key={story.id}>{story.imageUrl ? <div className="story-art story-image"><Image src={story.imageUrl} alt={story.title} fill sizes="(max-width: 600px) 76vw, 33vw" /></div> : <div className={`story-art story-art-${index+1}`}><span>{story.label}</span></div>}<div className="story-copy"><p className="eyebrow">{story.category}</p><h3>{story.title}</h3><Link className="text-link" href={`/stories/${story.id}`}>Read story <span>→</span></Link></div></article>)}</div></section>}
  </main>;
}










