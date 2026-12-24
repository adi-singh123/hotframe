import { getHero, type HeroSlide } from "@/lib/cms";
import { HeroCarousel } from "@/components/hero-carousel";

export async function Hero() {
  const content = await getHero();
  const slides: HeroSlide[] = content.heroSlides?.length ? content.heroSlides : content.heroVideo ? [{ type: "video", src: content.heroVideo, alt: content.heroAlt }] : content.heroImage ? [{ type: "image", src: content.heroImage, alt: content.heroAlt }] : [];
  if (!slides.length) return null;
  return <section className="hero">
    <div className="hero-visual"><HeroCarousel slides={slides} interval={content.heroInterval || 5} /></div>
  </section>;
}



