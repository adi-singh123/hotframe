"use client";

import { useEffect, useRef, useState } from "react";
import { FrameCard, type Frame } from "@/components/frame-card";

const ranges = [
  { label: "Under ₹1,000", matches: (price: number) => price < 1000 },
  { label: "₹1,000 – ₹2,000", matches: (price: number) => price >= 1000 && price <= 2000 },
];

export function PriceBrowse({ frames }: { frames: Frame[] }) {
  const [selected, setSelected] = useState(0);
  const carousel = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const results = frames.filter((frame) => ranges[selected].matches(frame.priceAmount));
  useEffect(() => {
    const element = carousel.current;
    if (!element) return;
    const update = () => setHasOverflow(element.scrollWidth > element.clientWidth + 1);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => observer.disconnect();
  }, [selected, frames]);
  function scrollCards(direction: number) {
    const element = carousel.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth * 0.75, behavior: "smooth" });
  }
  return (
    <div className="price-browser" data-card-count={Math.min(results.length, 3)}>
      <div className="price-browser-bar">
        <div className="price-tabs" role="group" aria-label="Filter frames by price">
          {ranges.map((range, index) => (
            <button key={range.label} type="button" aria-pressed={selected === index} onClick={() => { setSelected(index); if (carousel.current) carousel.current.scrollLeft = 0; }}>{range.label}</button>
          ))}
        </div>
        {hasOverflow && <div className="carousel-controls">
          <button type="button" aria-label="Scroll frames left" onClick={() => scrollCards(-1)}>‹</button>
          <button type="button" aria-label="Scroll frames right" onClick={() => scrollCards(1)}>›</button>
        </div>}
      </div>
      <div className="price-card-row" ref={carousel}>
        {results.length ? results.map((frame) => <FrameCard key={frame.id} frame={frame} variant="result" />) : <p>No frames in this price range yet.</p>}
      </div>
    </div>
  );
}


