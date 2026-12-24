import store from "../../cms-hotfram/store.cjs";
import type { Frame } from "@/components/frame-card";

export type HeroSlide = { type: "image" | "video"; src: string; alt: string };
export type HeroSettings = { heroVideo?: string; heroSlides?: HeroSlide[]; heroInterval?: number; heroEyebrow: string; heroTitle: string; heroDescription: string; heroImage: string; heroAlt: string };
export type Story = { id: string; category: string; label: string; title: string; published: boolean };
export function getFrames(): Frame[] { return (store.list("frames") as (Frame & { published: boolean })[]).filter(frame => frame.published); }
export function getStories(): Story[] { return (store.list("stories") as Story[]).filter(story => story.published); }
export function getHero(): HeroSettings { return store.get("settings", "site") as HeroSettings; }
export { store };

