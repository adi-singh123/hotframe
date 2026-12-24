import Link from "next/link";
import { PriceBrowse } from "@/components/price-browse";
import { FrameCard } from "@/components/frame-card";
import { Hero } from "@/components/hero";
import { SectionHeading } from "@/components/section-heading";
import { getPublishedFrames, getPublishedStories } from "@/lib/content";
export const dynamic = "force-dynamic";

export default function Home() {
  const frames = getPublishedFrames();
  const stories = getPublishedStories();
  return <main>
    <Hero />
    {frames.length > 0 && <section className="section quick-section" id="quick-look"><div className="section-top"><SectionHeading title="Your quick look" description="A few standout frames to get your search rolling."/><Link className="text-link" href="#search">See all frames <span>→</span></Link></div><div className="frame-grid">{frames.map(frame=><FrameCard key={frame.id} frame={frame} variant="quick"/>)}</div></section>}
    {frames.length > 0 && <section className="search-section" id="search"><div className="section search-inner"><h2 className="price-section-heading">Search Carframe By Price</h2><PriceBrowse frames={frames} /></div></section>}
    {stories.length > 0 && <section className="section stories-section" id="stories"><div className="section-top"><SectionHeading eyebrow="FROM THE GARAGE" title="Stories & inspiration" description="Good cars have stories. Here are a few worth a look."/><Link className="text-link" href="#stories">All stories <span>→</span></Link></div><div className="story-grid">{stories.map((story,index)=><article className="story-card" key={story.title}><div className={`story-art story-art-${index+1}`}><span>{story.label}</span></div><div className="story-copy"><p className="eyebrow">{story.category}</p><h3>{story.title}</h3><Link className="text-link" href="#stories">Read story <span>→</span></Link></div></article>)}</div></section>}
  </main>;
}










