"use client";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function Login() {
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");const supabase=createClient();const {error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);if(error){setError(error.message);return;}window.location.href="/dashboard";}
 return <main className="container" style={{maxWidth:460,paddingTop:60}}><Link href="/" className="brand">← ZARA GCE ACADEMY</Link><div className="card" style={{marginTop:22}}><h1>Welcome back</h1><p className="muted">Log in to your academy account.</p><form onSubmit={submit}><label>Email address</label><input className="field" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/><label>Password</label><input className="field" type="password" required value={password} onChange={e=>setPassword(e.target.value)}/>{error&&<p style={{color:"crimson"}}>{error}</p>}<button className="btn" disabled={busy}>{busy?"Signing in...":"Log in"}</button></form><p className="muted">New here? <Link href="/signup">Create an account</Link></p></div></main>;
}
