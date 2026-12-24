import type { Frame } from "@/components/frame-card";
import { getFrames, getStories } from "@/lib/cms";
export const getPublishedFrames = (): Frame[] => getFrames();
export const getPublishedStories = () => getStories();
