import store from "../../cms-hotfram/store.cjs";
import type { Frame } from "@/components/frame-card";
export type HeroSlide = { type: "image" | "video"; src: string; alt: string };
export type HeroSettings = { heroVideo?: string; heroSlides?: HeroSlide[]; heroInterval?: number; heroEyebrow: string; heroTitle: string; heroDescription: string; heroImage: string; heroAlt: string };
export type Story = { id: string; category: string; label: string; title: string; published: boolean; body?: string; imageUrl?: string };
export async function getFrames(): Promise<Frame[]> { return ((await store.list("frames")) as (Frame & { published: boolean })[]).filter(frame => frame.published); }
export async function getStories(): Promise<Story[]> { return ((await store.list("stories")) as Story[]).filter(story => story.published); }
export async function getHero(): Promise<HeroSettings> { return (await store.get("settings", "site") || {}) as HeroSettings; }
export { store };

