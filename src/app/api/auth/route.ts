import { googleEnabled } from "@/lib/google-auth";
import { createUser, currentUser, endSession, findUser, publicUser, sameOrigin, startSession, verifyPassword } from "@/lib/customer-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const attempts = new Map<string, { count: number; until: number }>();
const reply = (data: object, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() { const user = await currentUser(); return reply({ user: user ? publicUser(user) : null, googleEnabled: googleEnabled() }); }
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Invalid origin." }, 403);
  await endSession(); return reply({ ok: true });
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Invalid origin." }, 403);
  if (Number(request.headers.get("content-length") || 0) > 4096) return reply({ error: "Request too large." }, 413);
  try {
    const text = await request.text(); if (text.length > 4096) return reply({ error: "Request too large." }, 413);
    const body = JSON.parse(text) as Record<string, unknown>;
    const email = String(body.email || "").trim().toLowerCase(), password = String(body.password || ""), name = String(body.name || "").trim();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128 || !["login", "signup"].includes(String(body.mode))) return reply({ error: "Enter a valid email and a password of 8 to 128 characters." }, 400);
    const key = email, now = Date.now();
    if (attempts.size > 10000) for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
    const entry = attempts.get(key); if (entry && entry.until > now && entry.count >= 10) return reply({ error: "Too many attempts. Try again in 10 minutes." }, 429);
    let user;
    if (body.mode === "signup") {
      if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(name)) return reply({ error: "Enter a valid name." }, 400);
      user = await createUser(name, email, password);
      if (!user) return reply({ error: "An account with this email already exists. Please sign in." }, 409);
    } else {
      user = await findUser(email);
      if (!verifyPassword(user, password)) { attempts.set(key, { count: entry && entry.until > now ? entry.count + 1 : 1, until: entry && entry.until > now ? entry.until : now + 600000 }); return reply({ error: "Email or password is incorrect." }, 401); }
    }
    if (!user) return reply({ error: "Unable to sign in." }, 401);
    attempts.delete(key); await endSession(); await startSession(user.id); return reply({ user: publicUser(user) });
  } catch { return reply({ error: "Unable to sign in." }, 400); }
}
