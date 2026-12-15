import { createClient } from "@/lib/supabase/server";
export default async function Payments(){
 const supabase=await createClient();const {data}=await supabase.from("payments").select("id,booking_id,amount,currency,academy_commission,tutor_earnings,status,created_at").order("created_at",{ascending:false}).limit(100);
 return <><h1>Payments and commissions</h1><p className="muted">Payment status and marketplace commission ledger.</p><div className="card" style={{marginTop:18,overflowX:"auto"}}><table><thead><tr><th>Reference</th><th>Gross</th><th>Academy share</th><th>Tutor share</th><th>Status</th></tr></thead><tbody>{(data??[]).map(p=><tr key={p.id}><td>{p.id.slice(0,8)}</td><td>{p.currency} {p.amount}</td><td>{p.currency} {p.academy_commission??"—"}</td><td>{p.currency} {p.tutor_earnings??"—"}</td><td>{p.status}</td></tr>)}</tbody></table></div></>;
}
