"use client";
import Link from "next/link";
import { useCustomer } from "@/components/customer-provider";

function BagIcon({count}:{count:number}) {
  return <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l1.2 12H3.8L5 8Z"/><path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>
  </svg>{count>0&&<span className="bag-count" aria-hidden="true">{count>99?"99+":count}</span>}</>;
}
export function AccountControls() {
  const {user,count,openLogin,signOut}=useCustomer();
  return <div className="account-controls">
    {user?<button type="button" className="account-action" onClick={()=>void signOut()}>Sign out</button>:<button type="button" className="account-action" onClick={openLogin}>Sign in</button>}
    {user?<Link href="/bag" className="bag-link" aria-label={count>0?"Shopping bag, "+count+" items":"Shopping bag"}><BagIcon count={count}/></Link>
      :<button type="button" className="bag-link" aria-label="Shopping bag, sign in to view" onClick={openLogin}><BagIcon count={0}/></button>}
  </div>;
}
