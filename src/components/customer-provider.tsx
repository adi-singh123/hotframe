"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Frame } from "@/components/frame-card";
import type { PublicUser } from "@/lib/customer-auth";

export type BagItem = { frame: Frame; quantity: number };
type CustomerContext = { user: PublicUser | null; items: BagItem[]; count: number; openLogin: () => void; signOut: () => Promise<void>; add: (id: string, quantity: number) => Promise<boolean>; update: (id: string, quantity: number) => Promise<void>; message: string };
const Context = createContext<CustomerContext | null>(null);
export function useCustomer() { const value = useContext(Context); if (!value) throw new Error("Customer provider missing"); return value; }
async function request(path: string, method = "GET", data?: object) {
  const response = await fetch(`/api/${path}`, { method, cache: "no-store", headers: data ? { "Content-Type": "application/json" } : undefined, body: data ? JSON.stringify(data) : undefined });
  const result = await response.json(); if (!response.ok) throw new Error(result.error || "Request failed."); return result;
}
export function CustomerProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null), [items, setItems] = useState<BagItem[]>([]);
  const [open, setOpen] = useState(false), [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const pending = useRef<{ id: string; quantity: number } | null>(null), dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { let live = true; void (async () => { try { const auth = await request("auth"); if (!live) return; setUser(auth.user); if (auth.user) { const bag = await request("bag"); if (live) setItems(bag.items); } } catch { /* Keep signed out if unavailable. */ } })(); return () => { live = false; }; }, []);
  useEffect(() => { const el = dialog.current; if (!el) return; if (open && !el.open) el.showModal(); else if (!open && el.open) el.close(); }, [open]);
  const openLogin = useCallback(() => { pending.current = null; setError(""); setMode("login"); setOpen(true); }, []);
  async function add(id: string, quantity: number) {
    setMessage("");
    if (!user) { pending.current = { id, quantity }; setError(""); setMode("login"); setOpen(true); return false; }
    try { const bag = await request("bag", "POST", { frameId: id, quantity }); setItems(bag.items); setMessage("Added to your bag."); return true; }
    catch (err) { setMessage(err instanceof Error ? err.message : "Unable to update bag."); return false; }
  }
  async function update(id: string, quantity: number) {
    try { const bag = await request("bag", "POST", { frameId: id, quantity, replace: true }); setItems(bag.items); setMessage(""); }
    catch (err) { setMessage(err instanceof Error ? err.message : "Unable to update bag."); }
  }
  async function signOut() { try { await request("auth", "DELETE"); setUser(null); setItems([]); setMessage("Signed out."); } catch { setMessage("Unable to sign out."); } }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const auth = await request("auth", "POST", { ...values, mode }); setUser(auth.user);
      let bag = await request("bag"); setItems(bag.items);
      const action = pending.current;
      if (action) { bag = await request("bag", "POST", { frameId: action.id, quantity: action.quantity }); setItems(bag.items); setMessage("Added to your bag."); }
      pending.current = null; setOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }
  return <Context.Provider value={{ user, items, count: items.reduce((n, item) => n + item.quantity, 0), openLogin, signOut, add, update, message }}>
    {children}
    <dialog ref={dialog} className="customer-dialog" onClose={() => { setOpen(false); pending.current = null; }} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div className="customer-dialog-content">
        <button type="button" className="dialog-close" aria-label="Close sign in" onClick={() => setOpen(false)}>×</button>
        <h2>{mode === "login" ? "Sign in" : "Create an account"}</h2>
        <p>{pending.current ? "Sign in to add this frame to your bag." : "Access your Hotfram account."}</p>
        <form key={mode} onSubmit={submit}>
          {mode === "signup" && <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={80} required /></label>}
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>Password<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} maxLength={128} required /></label>
          {error && <p className="dialog-error" role="alert">{error}</p>}
          <button className="dialog-submit" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <button type="button" className="switch-auth" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>{mode === "login" ? "New here? Create an account" : "Already registered? Sign in"}</button>
      </div>
    </dialog>
  </Context.Provider>;
}
