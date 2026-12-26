"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCustomer } from "@/components/customer-provider";

function BagIcon({count}:{count:number}) {
  return <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l1.2 12H3.8L5 8Z"/><path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>
  </svg>{count>0&&<span className="bag-count" aria-hidden="true">{count>99?"99+":count}</span>}</>;
}
function UserIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1.5a7 7 0 0 1 14 0V20"/>
  </svg>;
}

export function AccountControls() {
  const {user,count,openLogin,signOut}=useCustomer();
  const [expanded,setExpanded]=useState(false);
  const menu=useRef<HTMLDivElement>(null), trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!expanded)return;
    function outside(event:PointerEvent){if(!menu.current?.contains(event.target as Node))setExpanded(false);}
    function escape(event:KeyboardEvent){if(event.key==="Escape"){setExpanded(false);trigger.current?.focus();}}
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[expanded]);
  return <div className="account-controls">
    {user?<div className="user-menu" ref={menu}>
      <button type="button" ref={trigger} className="user-menu-trigger" aria-label="Account menu" aria-expanded={expanded} aria-controls="customer-account-menu" onClick={()=>setExpanded(!expanded)}><UserIcon/></button>
      {expanded&&<div id="customer-account-menu" className="user-menu-panel">
        <div className="user-menu-name">{user.name}</div>
        <Link href="/profile" onClick={()=>setExpanded(false)}>Profile</Link>
        <button type="button" onClick={()=>{setExpanded(false);void signOut();}}>Logout</button>
      </div>}
    </div>:<button type="button" className="account-action" onClick={openLogin}>Sign in</button>}
    {user?<Link href="/bag" className="bag-link" aria-label={count>0?"Shopping bag, "+count+" items":"Shopping bag"}><BagIcon count={count}/></Link>
      :<button type="button" className="bag-link" aria-label="Shopping bag, sign in to view" onClick={openLogin}><BagIcon count={0}/></button>}
  </div>;
}
