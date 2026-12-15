import { requireRole } from "@/lib/auth";
export default async function TutorProfile(){
 const {supabase,user}=await requireRole("tutor");const {data}=await supabase.from("tutor_profiles").select("*").eq("user_id",user.id).maybeSingle();
 return <main className="container" style={{paddingTop:30}}><h1>My tutor profile</h1><div className="card" style={{marginTop:18}}><p>Verification: {data?.verified?"Verified":"Pending review"}</p><p>Hourly rate: {data?.currency??"XAF"} {data?.hourly_rate??"Not set"}</p><p className="muted">{data?.biography??"Complete your profile after the tutor application workflow is enabled."}</p></div></main>;
}
