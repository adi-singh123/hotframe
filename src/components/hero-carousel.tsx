"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { HeroSlide } from "@/lib/cms";

function SlideVideo({ src, active, alt, onEnded }: { src: string; active: boolean; alt: string; onEnded: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (active) { element.currentTime = 0; void element.play().catch(() => {}); } else element.pause();
  }, [active]);
  return <video ref={video} src={src} muted onEnded={onEnded} playsInline preload={active ? "auto" : "metadata"} aria-label={alt} />;
}

export function HeroCarousel({ slides, interval }: { slides: HeroSlide[]; interval: number }) {
  const [index, setIndex] = useState(0);
  const [animated, setAnimated] = useState(true);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<number | null>(null);
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true); }, []);
  useEffect(() => {
    if (paused || slides.length < 2 || index === slides.length || slides[index]?.type === "video") return;
    const timer = window.setTimeout(() => setIndex(i => i + 1), Math.max(2, interval) * 1000);
    return () => window.clearTimeout(timer);
  }, [index, paused, interval, slides]);
  function reset() {
    if (index !== slides.length) return;
    setAnimated(false); setIndex(0);
    requestAnimationFrame(() => requestAnimationFrame(() => setAnimated(true)));
  }
  const track = slides.length > 1 ? [...slides, slides[0]] : slides;
  return <div className="hero-carousel" aria-label="Banner slides" onTouchStart={event => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={event => {
    if (touchStart.current === null || slides.length < 2) return;
    const distance = touchStart.current - event.changedTouches[0].clientX; touchStart.current = null;
    if (distance > 45 && index < slides.length) { setAnimated(true); setIndex(index + 1); }
    else if (distance < -45) { if (index === 0) { setAnimated(false); setIndex(slides.length - 1); requestAnimationFrame(() => requestAnimationFrame(() => setAnimated(true))); } else { setAnimated(true); setIndex(index - 1); } }
  }}>
    <div className="hero-slide-track" style={{ transform: `translateX(-${index * 100}%)`, transition: animated ? "transform 600ms ease" : "none" }} onTransitionEnd={event => { if (event.target === event.currentTarget) reset(); }}>
      {track.map((slide, i) => <div key={`${slide.src}-${i}`} className="hero-slide" aria-hidden={i !== index}>
        {slide.type === "video" ? <SlideVideo src={slide.src} alt={slide.alt} active={i === index && !paused} onEnded={() => { if (!paused && slides.length > 1 && i === index && index < slides.length) setIndex(index + 1); }} /> : <Image src={slide.src} alt={slide.alt} fill priority={i === 0} sizes="100vw" />}
      </div>)}
    </div>
    {slides.length > 1 && <div className="hero-slide-controls" aria-label="Banner controls">
      <button className="hero-arrow" type="button" aria-label="Previous banner" onClick={() => {
        if (index === 0) { setAnimated(false); setIndex(slides.length - 1); requestAnimationFrame(() => requestAnimationFrame(() => setAnimated(true))); }
        else { setAnimated(true); setIndex(index - 1); }
      }}>‹</button>
      <div className="hero-slide-dots">{slides.map((slide, i) => <button key={`${slide.src}-${i}`} type="button" aria-label={`Show banner ${i + 1}`} aria-pressed={index % slides.length === i} onClick={() => { setAnimated(true); setIndex(i); }} />)}</div>
      <button className="hero-arrow" type="button" aria-label="Next banner" onClick={() => { if (index < slides.length) { setAnimated(true); setIndex(index + 1); } }}>›</button>
      <button className="hero-pause-accessible" type="button" onClick={() => setPaused(p => !p)}>{paused ? "Play banners" : "Pause banners"}</button>
    </div>}
  </div>;
}

