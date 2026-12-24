import { randomUUID } from "node:crypto";
import { store, getFrames } from "@/lib/cms";
import { bagFor, currentUser, saveBag, sameOrigin } from "@/lib/customer-auth";
export const runtime = "nodejs";
const states = ["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"];
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid origin." }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 8192) return Response.json({ error: "Request too large." }, { status: 413 });
  try {
    const text = await request.text(); if (text.length > 8192) return Response.json({ error: "Request too large." }, { status: 413 });
    const body = JSON.parse(text) as Record<string, unknown>;
    const name = String(body.name || "").trim(), phone = String(body.phone || ""), address = String(body.address || "").trim();
    const pincode = String(body.pincode || ""), state = String(body.state || ""), email = String(body.email || "").trim();
    const user = await currentUser(), frames = await getFrames();
    let items: { frameId: string; name: string; priceAmount: number; quantity: number }[] = [];
    if (body.bag === true) {
      if (!user) return Response.json({ error: "Sign in to checkout." }, { status: 401 });
      const bag = await bagFor(user.id);
      items = Object.entries(bag).flatMap(([id, quantity]) => { const frame = frames.find(f => f.id === id); return frame && Number.isInteger(quantity) && quantity > 0 && quantity <= 99 ? [{ frameId: id, name: frame.model, priceAmount: frame.priceAmount, quantity }] : []; });
    } else {
      const frame = frames.find(item => item.id === body.frameId);
      if (frame) items = [{ frameId: frame.id, name: frame.model, priceAmount: frame.priceAmount, quantity: 1 }];
    }
    if (!items.length || !/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(name) || !/^[6-9]\d{9}$/.test(phone) || address.length < 8 || address.length > 300 || /[<>]/.test(address) || !/^[1-9]\d{5}$/.test(pincode) || !states.includes(state) || (email && (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)))) return Response.json({ error: "Please check your delivery details and bag." }, { status: 400 });
    const id = randomUUID(), priceAmount = items.reduce((sum, item) => sum + item.priceAmount * item.quantity, 0);
    await store.put("orders", id, { userId: user?.id || null, items, frameId: items[0].frameId, frameName: items.map(item => `${item.name} × ${item.quantity}`).join(", "), price: `₹${priceAmount.toLocaleString("en-IN")}`, priceAmount, name, phone, address, pincode, state, email, status: "new", createdAt: new Date().toISOString() });
    if (body.bag === true && user) await saveBag(user.id, {});
    return Response.json({ id }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Unable to create order." }, { status: 400 }); }
}
