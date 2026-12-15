import { createClient } from "@/lib/supabase/server";
export default async function Tutors(){
 const supabase=await createClient();const {data}=await supabase.from("tutor_profiles").select("user_id,biography,qualifications,hourly_rate,currency,verified,profiles(full_name,email,country)").order("verified");
 return <><h1>Tutor applications and profiles</h1><p className="muted">Review qualifications before approving tutors.</p><div className="card" style={{marginTop:18,overflowX:"auto"}}><table><thead><tr><th>Tutor</th><th>Country</th><th>Rate</th><th>Verification</th></tr></thead><tbody>{(data??[]).map((t:any)=><tr key={t.user_id}><td>{t.profiles?.full_name}<br/><small>{t.profiles?.email}</small></td><td>{t.profiles?.country}</td><td>{t.currency} {t.hourly_rate}</td><td>{t.verified?"Verified":"Pending review"}</td></tr>)}</tbody></table></div></>;
}
