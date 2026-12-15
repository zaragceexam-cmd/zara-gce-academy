'use client';
import {useState} from 'react';
export default function CompleteLessonButton({bookingId}:{bookingId:string}){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 async function complete(){setBusy(true);setMessage('');try{const r=await fetch('/api/tutors/bookings/complete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bookingId})});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage('Completed');window.location.reload();}catch(e){setMessage(e instanceof Error?e.message:'Could not complete lesson.');}finally{setBusy(false);}}
 return <span><button className="btn" onClick={complete} disabled={busy}>{busy?'Updating…':'Mark complete'}</button>{message&&<small>{message}</small>}</span>;
}
