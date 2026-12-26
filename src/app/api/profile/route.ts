import { currentUser, publicUser, sameOrigin } from "@/lib/customer-auth";
import { store } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET() {
  const user = await currentUser();
  return user ? reply({ user: publicUser(user) }) : reply({ error: "Please sign in." }, 401);
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Invalid origin." }, 403);
  const user = await currentUser();
  if (!user) return reply({ error: "Please sign in." }, 401);
  if (Number(request.headers.get("content-length") || 0) > 4096) return reply({ error: "Request too large." }, 413);
  try {
    const text = await request.text();
    if (text.length > 4096) return reply({ error: "Request too large." }, 413);
    const body = JSON.parse(text) as Record<string, unknown>;
    const field = (key: string) => typeof body[key] === "string" ? (body[key] as string).trim() : "";
    const name = field("name"), phone = field("phone"), address = field("address"), pincode = field("pincode");
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(name)) return reply({ error: "Enter a valid name." }, 400);
    if (!/^\d{10}$/.test(phone)) return reply({ error: "Enter a 10-digit phone number." }, 400);
    if (address.length < 5 || address.length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/.test(address)) return reply({ error: "Enter a valid address (5 to 500 characters)." }, 400);
    if (!/^[1-9]\d{5}$/.test(pincode)) return reply({ error: "Enter a valid 6-digit PIN code." }, 400);
    const updated = { ...user, name, phone, address, pincode };
    await store.put("users", user.id, updated);
    return reply({ user: publicUser(updated) });
  } catch {
    return reply({ error: "Unable to save your profile." }, 400);
  }
}
