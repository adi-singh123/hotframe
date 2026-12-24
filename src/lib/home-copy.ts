import { store } from "@/lib/cms";
export const defaultHomeCopy = { quickTitle: "Your quick look", quickDescription: "A few standout frames to get your search rolling.", priceTitle: "Search Carframe By Price", storyEyebrow: "FROM THE GARAGE", storyTitle: "Stories & inspiration", storyDescription: "Good cars have stories. Here are a few worth a look." };
export type HomeCopy = typeof defaultHomeCopy;
export async function getHomeCopy(): Promise<HomeCopy> {
  const site = await store.get("settings", "site");
  const copy = site?.homeCopy as Partial<HomeCopy> | undefined;
  return { ...defaultHomeCopy, ...copy };
}

