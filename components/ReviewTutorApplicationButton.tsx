'use client';
import {useState} from 'react';
export default function ReviewTutorApplicationButton({applicationId}:{applicationId:string}){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 async function review(approve:boolean){setBusy(true);setMessage('');try{const r=await fetch('/api/admin/tutor-applications/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({applicationId,approve})});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage(approve?'Approved':'Rejected');window.location.reload();}catch(e){setMessage(e instanceof Error?e.message:'Review failed.');}finally{setBusy(false);}}
 return <span><button className="btn" disabled={busy} onClick={()=>review(true)}>Approve</button> <button className="btn secondary" disabled={busy} onClick={()=>review(false)}>Reject</button>{message&&<small>{message}</small>}</span>;
}
