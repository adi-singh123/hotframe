import { FramePlaceholder } from "@/components/frame-placeholder";
import { OrderButton } from "@/components/order-button";
import Image from "next/image";
import Link from "next/link";
import { frameSlug } from "@/lib/frame-slug";

import type { Seo } from "@/lib/seo";

export type Frame = {
  seo?: Seo;
  id: string;
  model: string;
  price: string;
  priceAmount: number;
  priceRange?: string;
  fuel?: string;
  mileage?: string;
  tag?: string;
  tone?: string;
  category: string;
  imageUrl?: string;
  imageUrls?: string[];
  highlights?: { label: string; value: string }[];
};

export function FrameCard({ frame, variant }: { frame: Frame; variant: "quick" | "result" }) {
  return (
    <article className={`frame-card frame-${variant}`}>
      <Link href={`/${frameSlug(frame.model)}`} className="frame-card-link" aria-label={`Order ${frame.model} for ${frame.price}`}>
        <div className="frame-media">
          {frame.imageUrl ? <Image src={frame.imageUrl} alt={frame.model} fill sizes="(max-width: 600px) 75vw, (max-width: 900px) 43vw, 25vw" /> : <FramePlaceholder label={`${frame.model} image unavailable`} />}
        </div>
        <div className="frame-card-content frame-summary">
          <h3>{frame.model}</h3>
          <strong>{frame.price}</strong>

        </div>
      </Link>
      <OrderButton id={frame.id} className="order-now card-order-button" />
    </article>
  );
}








