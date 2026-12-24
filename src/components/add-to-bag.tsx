"use client";
import { useState } from "react";
import { useCustomer } from "@/components/customer-provider";
export function AddToBag({ id }: { id: string }) {
  const [quantity, setQuantity] = useState(1), [busy, setBusy] = useState(false);
  const { add, message } = useCustomer();
  return <div className="add-to-bag">
    <label>Quantity</label>
    <div className="quantity-stepper"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)}>−</button><span aria-live="polite">{quantity}</span><button type="button" aria-label="Increase quantity" disabled={quantity >= 99} onClick={() => setQuantity(q => q + 1)}>+</button></div>
    <button type="button" className="detail-order" disabled={busy} onClick={async () => { setBusy(true); try { await add(id, quantity); } finally { setBusy(false); } }}>Add to bag</button>
    {message && <p className="bag-message" role="status">{message}</p>}
  </div>;
}
