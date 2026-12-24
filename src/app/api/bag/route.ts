import { getFrames } from "@/lib/cms";
import { bagFor, currentUser, sameOrigin, saveBag } from "@/lib/customer-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function reply(data: object, status = 200) { return Response.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
async function view(items: Record<string, number>) {
  const frames = await getFrames();
  return Object.entries(items).flatMap(([id, quantity]) => { const frame = frames.find(f => f.id === id); return frame && Number.isInteger(quantity) && quantity > 0 ? [{ frame, quantity }] : []; });
}
export async function GET() { const user = await currentUser(); return reply({ items: user ? await view(await bagFor(user.id)) : [] }); }
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Invalid origin." }, 403);
  const user = await currentUser(); if (!user) return reply({ error: "Sign in to use your bag." }, 401);
  try {
    const body = await request.json() as { frameId?: string; quantity?: number; replace?: boolean };
    const frame = (await getFrames()).find(f => f.id === body.frameId);
    if (!frame || !Number.isInteger(body.quantity) || Number(body.quantity) < 0 || Number(body.quantity) > 99) return reply({ error: "Invalid frame or quantity." }, 400);
    const items = await bagFor(user.id), quantity = body.replace ? Number(body.quantity) : (items[frame.id] || 0) + Number(body.quantity);
    if (quantity > 99) return reply({ error: "Maximum quantity is 99." }, 400);
    if (quantity === 0) delete items[frame.id]; else items[frame.id] = quantity;
    await saveBag(user.id, items); return reply({ items: await view(items) });
  } catch { return reply({ error: "Unable to update bag." }, 400); }
}
