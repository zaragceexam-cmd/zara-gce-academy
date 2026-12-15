import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export default async function AdminHome(){
 const supabase=await createClient();
 const [students,tutors,bookings,payments]=await Promise.all([
  supabase.from("profiles").select("id",{count:"exact",head:true}).eq("role","student"),
  supabase.from("tutor_profiles").select("user_id",{count:"exact",head:true}),
  supabase.from("bookings").select("id",{count:"exact",head:true}),
  supabase.from("payments").select("id",{count:"exact",head:true})
 ]);
 const stats=[["Students",students.count??0],["Tutor profiles",tutors.count??0],["Bookings",bookings.count??0],["Payment records",payments.count??0]];
 return <><h1>Administration overview</h1><p className="muted">Zara GCE Academy marketplace management.</p><div className="grid" style={{marginTop:20}}>{stats.map(([k,v])=><div className="card" key={k}><div className="muted">{k}</div><div className="stat">{v}</div></div>)}</div><div className="card" style={{marginTop:20}}><h2>Quick management</h2><div className="grid">{[["Review tutor applications","/admin/tutors"],["Manage bookings","/admin/bookings"],["Review payments","/admin/payments"],["Platform settings","/admin/settings"]].map(([n,u])=><Link className="card" href={u} key={u}>{n} →</Link>)}</div></div></>;
}
