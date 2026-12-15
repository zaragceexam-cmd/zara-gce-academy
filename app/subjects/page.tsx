import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export default async function Subjects(){
 const supabase=await createClient();const {data}=await supabase.from("subjects").select("id,name,exam_level").order("name");
 return <main className="container" style={{paddingTop:30}}><Link href="/" className="brand">← ZARA GCE ACADEMY</Link><h1 style={{marginTop:20}}>Subjects and examinations</h1><div className="grid" style={{marginTop:20}}>{(data??[]).map(s=><div className="card" key={s.id}><b>{s.name}</b><p className="muted">{s.exam_level}</p></div>)}</div></main>;
}
