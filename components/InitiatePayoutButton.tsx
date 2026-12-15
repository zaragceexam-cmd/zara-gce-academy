'use client';
import {useState} from 'react';
export default function InitiatePayoutButton({bookingId}:{bookingId:string}){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 async function pay(){if(!confirm('Initiate a real tutor payout for this completed lesson?'))return;setBusy(true);setMessage('');try{const r=await fetch('/api/admin/payouts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bookingId})});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage('Payout processing');}catch(e){setMessage(e instanceof Error?e.message:'Payout failed.');}finally{setBusy(false);}}
 return <span><button className="btn" onClick={pay} disabled={busy}>{busy?'Sending…':'Pay tutor'}</button>{message&&<small>{message}</small>}</span>;
}
