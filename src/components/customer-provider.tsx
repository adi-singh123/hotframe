"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Frame } from "@/components/frame-card";
import type { PublicUser } from "@/lib/customer-auth";

export type BagItem = { frame: Frame; quantity: number };
type Pending = {id:string;quantity:number};
type ProfileFields = { name: string; phone: string; address: string; pincode: string };
type CustomerContext = { ready: boolean; saveProfile: (fields: ProfileFields) => Promise<void>; user: PublicUser | null; items: BagItem[]; count: number; openLogin: () => void; signOut: () => Promise<void>; add: (id: string, quantity: number) => Promise<boolean>; update: (id: string, quantity: number) => Promise<void>; message: string };
const Context = createContext<CustomerContext | null>(null);
export function useCustomer() { const value = useContext(Context); if (!value) throw new Error("Customer provider missing"); return value; }
async function request(path: string, method = "GET", data?: object) {
  const response = await fetch("/api/" + path, { method, cache: "no-store", headers: data ? { "Content-Type": "application/json" } : undefined, body: data ? JSON.stringify(data) : undefined });
  const result = await response.json(); if (!response.ok) throw new Error(result.error || "Request failed."); return result;
}
function flowData():{returnTo?:string;pending?:Pending|null} {
  try{return JSON.parse(sessionStorage.getItem("hotfram_google_flow")||"{}");}catch{return {};}
}
function safePath(value?:string) {
  if(!value||!value.startsWith("/")||value.startsWith("//")||value.includes("\\"))return "/";
  const url=new URL(value,window.location.origin);
  return url.origin===window.location.origin?url.pathname+url.search+url.hash:"/";
}
function GoogleIcon() {
  return <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/>
    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-5l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.5H5.8v5.3A20 20 0 0 0 24 44Z"/>
    <path fill="#FBBC05" d="M12.6 27.4a12 12 0 0 1 0-7.7v-5.3H5.8a20 20 0 0 0 0 18.3l6.8-5.3Z"/>
    <path fill="#EA4335" d="M24 11.2c3 0 5.7 1 7.8 3.1l5.9-5.9A19.6 19.6 0 0 0 24 3 20 20 0 0 0 5.8 14.4l6.8 5.3c1.6-4.9 6.1-8.5 11.4-8.5Z"/>
  </svg>;
}
export function CustomerProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null), [items, setItems] = useState<BagItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false), [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const [googleEnabled,setGoogleEnabled]=useState(false);
  const [loginForFrame,setLoginForFrame]=useState(false);
  const pending = useRef<Pending | null>(null), dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live=true;
    void (async()=>{
      try {
        const url=new URL(window.location.href);
        let result=url.searchParams.get("google");
        if(result){
          url.searchParams.delete("google");
          const target=safePath(flowData().returnTo);
          const here=url.pathname+url.search+url.hash;
          if(target!==here){
            sessionStorage.setItem("hotfram_google_result",result);
            window.location.replace(target);return;
          }
          window.history.replaceState(window.history.state,"",here);
        } else {
          result=sessionStorage.getItem("hotfram_google_result");
          sessionStorage.removeItem("hotfram_google_result");
        }
        const auth=await request("auth");if(!live)return;
        setUser(auth.user);setGoogleEnabled(!!auth.googleEnabled);
        if(auth.user){
          const bag=await request("bag");if(!live)return;setItems(bag.items);
        }
        if(result){
          const saved=flowData();sessionStorage.removeItem("hotfram_google_flow");
          if(result==="success"&&auth.user){
            if(saved.pending){
              try{const bag=await request("bag","POST",{frameId:saved.pending.id,quantity:saved.pending.quantity});if(live){setItems(bag.items);setMessage("Added to your bag.");}}
              catch{if(live)setMessage("Signed in, but the frame could not be added to your bag.");}
            }else if(live)setMessage("Signed in with Google.");
          }else if(live){
            pending.current=saved.pending||null;setLoginForFrame(!!saved.pending);setMode("login");setOpen(true);
            setError(result==="account-exists"?"An account with this email already exists. Please sign in with your password.":result==="unavailable"?"Google sign-in is currently unavailable.":result==="cancelled"?"Google sign-in was cancelled.":"Google sign-in failed. Please try again.");
          }
        }
      }catch{/* Keep signed out if the service is unavailable. */}finally{if(live)setReady(true);}
    })();
    return()=>{live=false;};
  },[]);
  useEffect(() => { const el = dialog.current; if (!el) return; if (open && !el.open) el.showModal(); else if (!open && el.open) el.close(); }, [open]);
  const openLogin = useCallback(() => { pending.current = null; setLoginForFrame(false); setError(""); setMode("login"); setOpen(true); }, []);
  function googleSignIn(){
    setError("");
    if(!googleEnabled){setError("Google sign-in is currently unavailable.");return;}
    try{
      sessionStorage.setItem("hotfram_google_flow",JSON.stringify({returnTo:window.location.pathname+window.location.search+window.location.hash,pending:pending.current}));
      // OAuth requires a full browser navigation.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/api/auth/google");
    }catch{setError("Please enable browser storage to continue with Google.");}
  }
  async function add(id: string, quantity: number) {
    setMessage("");
    if (!user) { pending.current = { id, quantity }; setLoginForFrame(true); setError(""); setMode("login"); setOpen(true); return false; }
    try { const bag = await request("bag", "POST", { frameId: id, quantity }); setItems(bag.items); setMessage("Added to your bag."); return true; }
    catch (err) { setMessage(err instanceof Error ? err.message : "Unable to update bag."); return false; }
  }
  async function update(id: string, quantity: number) {
    try { const bag = await request("bag", "POST", { frameId: id, quantity, replace: true }); setItems(bag.items); setMessage(""); }
    catch (err) { setMessage(err instanceof Error ? err.message : "Unable to update bag."); }
  }
  async function saveProfile(fields: ProfileFields) {
    const result = await request("profile", "PATCH", fields);
    setUser(result.user);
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
  return <Context.Provider value={{ ready, saveProfile, user, items, count: items.reduce((n, item) => n + item.quantity, 0), openLogin, signOut, add, update, message }}>
    {children}
    <dialog ref={dialog} className="customer-dialog" onClose={() => { setOpen(false); pending.current = null; }} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div className="customer-dialog-content">
        <button type="button" className="dialog-close" aria-label="Close sign in" onClick={() => setOpen(false)}>×</button>
        <h2>{mode === "login" ? "Sign in" : "Create an account"}</h2>
        <p>{loginForFrame ? "Sign in to add this frame to your bag." : "Access your Hotfram account."}</p>
        <button type="button" className="google-signin" onClick={googleSignIn} disabled={busy}><GoogleIcon/> Continue with Google</button>
        <div className="auth-divider"><span>or use email</span></div>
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
