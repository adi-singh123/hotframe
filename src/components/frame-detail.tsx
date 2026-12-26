"use client";
import { FramePlaceholder } from "@/components/frame-placeholder";
import { AddToBag } from "@/components/add-to-bag";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FrameCard, type Frame } from "@/components/frame-card";

export function FrameDetail({ frame, related, children }: { frame: Frame; related: Frame[]; children?: React.ReactNode }) {
  const images = [frame.imageUrl, ...(frame.imageUrls ?? [])].filter((src): src is string => Boolean(src));
  const [active, setActive] = useState(0);
  return (
    <main className="frame-detail-page">
      <nav aria-label="Breadcrumb" className="frame-breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/frames">Car frames</Link></li>
          <li aria-current="page">{frame.model}</li>
        </ol>
      </nav>
      <div className="detail-stage">
      <div className="detail-name-marquee" aria-hidden="true">
        <div className="detail-name-track"><span>{frame.model}</span><span>{frame.model}</span><span>{frame.model}</span><span>{frame.model}</span><span>{frame.model}</span><span>{frame.model}</span><span>{frame.model}</span><span>{frame.model}</span></div>
      </div>
      <div className="detail-layout">
        <section className="detail-gallery" aria-label="Frame images">
          <div className="detail-main-image">{images.length ? <Image src={images[active]} alt={`${frame.model} view ${active + 1}`} fill priority sizes="(max-width: 800px) 90vw, 45vw" /> : <FramePlaceholder label={`${frame.model} image unavailable`} />}</div>
          {images.length > 1 && (
            <div className="detail-arrows">
              <button type="button" aria-label="Previous image" onClick={() => setActive((active - 1 + images.length) % images.length)}>‹</button>
              <button type="button" aria-label="Next image" onClick={() => setActive((active + 1) % images.length)}>›</button>
            </div>
          )}
        </section>
        <section className="detail-info">
          <h1>{frame.seo?.h1 || frame.model}</h1>
          <p className="detail-price">{frame.price}</p>
          <AddToBag id={frame.id} />
        </section>
      </div>
      </div>
      {related.length > 0 && (
        <section className="related-frames" aria-labelledby="related-heading">
          <h2 id="related-heading">Related frames</h2>
          <div className="related-frame-row">{related.map((item) => <FrameCard key={item.id} frame={item} variant="quick" />)}</div>
        </section>
      )}
      {!!frame.highlights?.length && (
        <section className="product-highlights">
          <h2>Product highlights</h2>
          <dl>{frame.highlights.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
        </section>
      )}
      {children}
    </main>
  );
}
