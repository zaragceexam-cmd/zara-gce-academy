import InitiatePayoutButton from "@/components/InitiatePayoutButton";
import { createClient } from "@/lib/supabase/server";
export default async function Bookings(){
 const supabase=await createClient();const {data}=await supabase.from("bookings").select("id,starts_at,duration_minutes,amount,student_currency,status,profiles!bookings_student_id_fkey(full_name)").order("starts_at",{ascending:false}).limit(100);
 return <><h1>Bookings</h1><p className="muted">Marketplace lesson reservations.</p><div className="card" style={{marginTop:18,overflowX:"auto"}}><table><thead><tr><th>Booking</th><th>Student</th><th>Start</th><th>Duration</th><th>Amount</th><th>Status</th><th>Tutor payout</th></tr></thead><tbody>{(data??[]).map((b:any)=><tr key={b.id}><td>{b.id.slice(0,8)}</td><td>{b.profiles?.full_name??"—"}</td><td>{new Date(b.starts_at).toLocaleString()}</td><td>{b.duration_minutes} min</td><td>{b.student_currency} {b.amount}</td><td>{b.status}</td><td>{b.status==="completed" ? <InitiatePayoutButton bookingId={b.id}/> : "—"}</td></tr>)}</tbody></table></div></>;
}
