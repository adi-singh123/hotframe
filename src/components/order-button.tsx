"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCustomer } from "@/components/customer-provider";

const states = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];

export function OrderButton({ id, bag = false, className }: { id?: string; bag?: boolean; className?: string }) {
  const { user } = useCustomer();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(data.name.trim())) { setError("Enter a valid name using letters and spaces."); return; }
    if (!/^[6-9]\d{9}$/.test(data.phone)) { setError("Enter a valid 10-digit Indian mobile number."); return; }
    if (data.address.trim().length < 8 || /[<>]/.test(data.address)) { setError("Enter a complete address without HTML tags."); return; }
    if (!/^\d{6}$/.test(data.pincode) || data.pincode.startsWith("0")) { setError("Enter a valid 6-digit PIN code."); return; }
    if (!states.includes(data.state)) { setError("Select a state or union territory."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, frameId: id, bag }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create order.");
      setError(""); dialog.current?.close(); if (bag) window.location.assign(`/order/${encodeURIComponent(result.id)}`); else router.push(`/order/${encodeURIComponent(result.id)}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create order."); } finally { setBusy(false); }
  }
  return <>
    <button type="button" className={className} onClick={() => { setError(""); dialog.current?.showModal(); }}>{bag ? "Checkout" : "Order now"}</button>
    <dialog ref={dialog} className="order-dialog" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="order-dialog-inner">
        <button type="button" className="dialog-close" aria-label="Close order details" onClick={() => dialog.current?.close()}>×</button>
        <h2>Delivery details</h2>
        <p>Enter your details to continue with your frame order.</p>
        <form onSubmit={submit}>
          <label>Full name<input name="name" defaultValue={user?.name || ""} autoComplete="name" onInput={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/[^\p{L}\p{M} .'-]/gu, ""); }} required minLength={2} maxLength={80} placeholder="Your full name" /></label>
          <label>Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" onInput={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 10); }} /></label>
          <label className="dialog-wide">Address<textarea name="address" autoComplete="street-address" required minLength={8} maxLength={300} placeholder="House number, street, city" rows={3} /></label>
          <label>PIN code<input name="pincode" inputMode="numeric" autoComplete="postal-code" required pattern="[1-9][0-9]{5}" maxLength={6} placeholder="6-digit PIN" onInput={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 6); }} /></label>
          <label>State / union territory<select name="state" autoComplete="address-level1" required defaultValue=""><option value="" disabled>Select state</option>{states.map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
          <label className="dialog-wide">Email <span>(optional)</span><input name="email" defaultValue={user?.email || ""} type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" /></label>
          {error && <p className="dialog-error dialog-wide" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="dialog-submit dialog-wide">{busy ? "Submitting…" : "Place order request"}</button>
        </form>
      </div>
    </dialog>
  </>;
}



