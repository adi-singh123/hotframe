import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { store } from "@/lib/cms";
const cookieName = "hotfram_customer";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
type User = { id: string; name: string; email: string; salt: string; passwordHash: string };
export type PublicUser = Pick<User, "id" | "name" | "email">;
export function publicUser(user: User): PublicUser { return { id: user.id, name: user.name, email: user.email }; }
export async function findUser(email: string) { return await store.get("users", hash(email)) as User | null; }
export async function createUser(name: string, email: string, password: string) {
  const id = hash(email), salt = randomBytes(16).toString("hex");
  if (await store.get("users", id)) return null;
  const user: User = { id, name, email, salt, passwordHash: scryptSync(password, salt, 64).toString("hex") };
  return await store.createUser(id, user) ? user : null;
}
export function verifyPassword(user: User | null, password: string) {
  const candidate = scryptSync(password, user?.salt || "hotfram-invalid-user", 64);
  const expected = user ? Buffer.from(user.passwordHash, "hex") : Buffer.alloc(64);
  return expected.length === candidate.length && timingSafeEqual(candidate, expected) && !!user;
}
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await store.put("customerSessions", hash(token), { userId, expires: Date.now() + 30 * 86400000 });
  (await cookies()).set(cookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86400 });
}
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await store.get("customerSessions", hash(token));
  if (!session || typeof session.expires !== "number" || session.expires < Date.now()) return null;
  return await store.get("users", String(session.userId)) as User | null;
}
export async function endSession() {
  const jar = await cookies(), token = jar.get(cookieName)?.value;
  if (token) await store.delete("customerSessions", hash(token));
  jar.delete(cookieName);
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === request.headers.get("host"); } catch { return false; }
}
export async function bagFor(userId: string): Promise<Record<string, number>> {
  return ((await store.get("bags", userId))?.items || {}) as Record<string, number>;
}
export async function saveBag(userId: string, items: Record<string, number>) { await store.put("bags", userId, { items }); }
