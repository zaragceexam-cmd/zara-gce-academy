import {createClient} from '@/lib/supabase/server';
export default async function AdminPayouts(){
 const supabase=await createClient();
 const {data}=await supabase.from('tutor_payouts').select('id,booking_id,tutor_id,amount,currency,status,provider_reference,provider_transfer_id,created_at,profiles(full_name,email)').order('created_at',{ascending:false}).limit(100);
 return <><h1>Tutor payouts</h1><p className="muted">Outgoing tutor earnings. A payout remains processing until Flutterwave confirms the transfer.</p><div className="card" style={{marginTop:18,overflowX:'auto'}}><table><thead><tr><th>Tutor</th><th>Booking</th><th>Amount</th><th>Provider reference</th><th>Status</th></tr></thead><tbody>{(data??[]).map((p:any)=><tr key={p.id}><td>{p.profiles?.full_name||p.tutor_id.slice(0,8)}</td><td>{p.booking_id.slice(0,8)}</td><td>{p.currency} {p.amount}</td><td>{p.provider_reference}</td><td>{p.status}</td></tr>)}</tbody></table></div></>;
}
