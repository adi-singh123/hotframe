import { InfoPage } from "@/components/info-page";
export const metadata = { title: "About us" };
export default function Page() { return <InfoPage title={"About us"} intro={"Hot Wheels Frames brings car inspired frame designs to collectors and enthusiasts."} sections={[{ title: "Our story", text: "We started with a love for automotive design and the small details that make a collection personal." },{ title: "Our collection", text: "Explore frame designs, compare prices and choose a piece for your space." }]} />; }
