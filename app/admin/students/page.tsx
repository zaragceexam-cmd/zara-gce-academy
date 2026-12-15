import { createClient } from "@/lib/supabase/server";
export default async function Students(){
 const supabase=await createClient();const {data}=await supabase.from("profiles").select("full_name,email,country,role,created_at").eq("role","student").order("created_at",{ascending:false}).limit(100);
 return <><h1>Students</h1><p className="muted">Latest student accounts.</p><div className="card" style={{marginTop:18,overflowX:"auto"}}><table><thead><tr><th>Name</th><th>Email</th><th>Country</th><th>Registered</th></tr></thead><tbody>{(data??[]).map((x,i)=><tr key={i}><td>{x.full_name}</td><td>{x.email}</td><td>{x.country}</td><td>{new Date(x.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div></>;
}
