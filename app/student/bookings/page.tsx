import { requireRole } from "@/lib/auth";
export default async function StudentBookings(){
 const {supabase,user}=await requireRole("student");
 const {data}=await supabase.from("bookings").select("id,starts_at,duration_minutes,amount,student_currency,status").eq("student_id",user.id).order("starts_at",{ascending:false});
 return <main className="container" style={{paddingTop:30}}><h1>My bookings</h1><div className="card" style={{marginTop:18,overflowX:"auto"}}><table><thead><tr><th>Start</th><th>Duration</th><th>Amount</th><th>Status</th></tr></thead><tbody>{(data??[]).map(b=><tr key={b.id}><td>{new Date(b.starts_at).toLocaleString()}</td><td>{b.duration_minutes} min</td><td>{b.student_currency} {b.amount}</td><td>{b.status}</td></tr>)}</tbody></table></div></main>;
}
