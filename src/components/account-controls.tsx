"use client";
import Link from "next/link";
import { useCustomer } from "@/components/customer-provider";
export function AccountControls() {
  const { user, count, openLogin, signOut } = useCustomer();
  return <div className="account-controls">
    {user ? <button type="button" className="account-action" onClick={() => void signOut()}>Sign out</button> : <button type="button" className="account-action" onClick={openLogin}>Sign in</button>}
    {user ? <Link href="/bag" className="bag-link">Bag <span>{count}</span></Link> : <button type="button" className="bag-link" onClick={openLogin}>Bag <span>0</span></button>}
  </div>;
}
