"use client";
import { useState, type FormEvent } from "react";
import { useCustomer } from "@/components/customer-provider";

export function ProfileForm() {
  const {user,ready,openLogin,saveProfile}=useCustomer();
  if(!ready)return <main className="profile-page"><p role="status">Loading your profile…</p></main>;
  if(!user)return <main className="profile-page"><h1>My profile</h1><p>Sign in to view and edit your profile.</p><button className="profile-save" onClick={openLogin}>Sign in</button></main>;
  return <ProfileEditor key={user.id} user={user} saveProfile={saveProfile}/>;
}

function ProfileEditor({user,saveProfile}:{user:NonNullable<ReturnType<typeof useCustomer>["user"]>;saveProfile:ReturnType<typeof useCustomer>["saveProfile"]}) {
  const [name,setName]=useState(user.name), [phone,setPhone]=useState(user.phone||"");
  const [address,setAddress]=useState(user.address||""), [pincode,setPincode]=useState(user.pincode||"");
  const [busy,setBusy]=useState(false), [notice,setNotice]=useState(""), [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setNotice("");setError("");
    try{await saveProfile({name,phone,address,pincode});setNotice("Profile saved successfully.");}
    catch(err){setError(err instanceof Error?err.message:"Unable to save your profile.");}
    finally{setBusy(false);}
  }
  return <main className="profile-page">
    <div className="profile-panel">
      <h1>My profile</h1><p>Manage your personal and delivery details.</p>
      <form className="profile-form" onSubmit={submit}>
        <label>Full name<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" minLength={2} maxLength={80} required/></label>
        <label>Email<input value={user.email} type="email" autoComplete="email" readOnly/><small>Email is linked to your sign-in account.</small></label>
        <label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,"").slice(0,10))} type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[0-9]{10}" maxLength={10} required/></label>
        <label>Address<textarea value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" minLength={5} maxLength={500} rows={3} required/></label>
        <label>PIN code<input value={pincode} onChange={e=>setPincode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} required/></label>
        {error&&<p role="alert" className="profile-error">{error}</p>}
        {notice&&<p role="status">{notice}</p>}
        <button className="profile-save" disabled={busy}>{busy?"Saving…":"Save profile"}</button>
      </form>
    </div>
  </main>;
}
