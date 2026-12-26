"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCustomer } from "@/components/customer-provider";
import { OrderButton } from "@/components/order-button";
import { frameSlug } from "@/lib/frame-slug";
export function BagView({children}:{children?:React.ReactNode}) {
  const { user, items, update, openLogin, message } = useCustomer();
  const [busy, setBusy] = useState(false);
  async function change(id: string, quantity: number) { setBusy(true); try { await update(id, quantity); } finally { setBusy(false); } }
  const total = items.reduce((sum, item) => sum + item.frame.priceAmount * item.quantity, 0);
  return <main className="bag-page"><h1>Your bag</h1>
    {!user ? <div className="bag-empty"><p>Sign in to see your bag.</p><button className="detail-order" onClick={openLogin}>Sign in</button></div> : !items.length ? <div className="bag-empty"><p>Your bag is empty.</p><Link href="/#search" className="detail-order">Browse frames</Link></div> : <div className="bag-layout">
      <div className="bag-items">{items.map(({ frame, quantity }) => <article className="bag-item" key={frame.id}>
        <div className="bag-item-image"><Image src={frame.imageUrl || "/media/fallback-image.png"} alt={frame.model} fill sizes="100px" /></div>
        <div><Link href={`/${frameSlug(frame.model)}`}><h2>{frame.model}</h2></Link><p>{frame.price}</p>
          <div className="quantity-stepper"><button disabled={busy || quantity <= 1} aria-label="Decrease quantity" onClick={() => void change(frame.id, quantity - 1)}>−</button><span>{quantity}</span><button disabled={busy || quantity >= 99} aria-label="Increase quantity" onClick={() => void change(frame.id, quantity + 1)}>+</button></div>
          <button className="remove-item" disabled={busy} onClick={() => void change(frame.id, 0)}>Remove</button>
        </div>
      </article>)}</div>
      <aside className="bag-total"><h2>Order summary</h2><p>Total <strong>₹{total.toLocaleString("en-IN")}</strong></p><OrderButton bag className="detail-order" /></aside>
    </div>}
    {message && <p role="status">{message}</p>}
    {children}
  </main>;
}
