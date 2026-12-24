import { FrameCard } from "@/components/frame-card";
import { getPublishedFrames } from "@/lib/content";
export const dynamic = "force-dynamic";
export default async function FramesPage() {
  const frames = await getPublishedFrames();
  return <main className="section"><h1>All frames</h1>{frames.length ? <div className="frame-grid">{frames.map(frame => <FrameCard key={frame.id} frame={frame} variant="quick" />)}</div> : <p>No frames are available yet.</p>}</main>;
}

