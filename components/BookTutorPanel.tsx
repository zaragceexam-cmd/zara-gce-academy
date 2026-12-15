'use client';
import {useState} from 'react';
type Subject={id:string;name:string;exam_level:string};
export default function BookTutorPanel({tutorId,subjects}:{tutorId:string;subjects:Subject[]}){
 const [subjectId,setSubjectId]=useState(subjects[0]?.id||'');const [startsAt,setStartsAt]=useState('');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 async function book(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage('');try{const r=await fetch('/api/payments/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tutorId,subjectId,startsAt:new Date(startsAt).toISOString()})});const d=await r.json();if(!r.ok)throw new Error(d.error);window.location.assign(d.checkoutUrl);}catch(e){setMessage(e instanceof Error?e.message:'Could not start checkout.');setBusy(false);}}
 if(!subjects.length)return <p className="muted">Tutor subjects are not available yet.</p>;
 return <form onSubmit={book} style={{marginTop:12}}><label>Subject</label><select className="field" value={subjectId} onChange={e=>setSubjectId(e.target.value)} required>{subjects.map(s=><option key={s.id} value={s.id}>{s.name} · {s.exam_level}</option>)}</select><label>Lesson date and time</label><input className="field" type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} required/><button className="btn" disabled={busy||!subjectId}>{busy?'Preparing secure checkout…':'Book and pay'}</button>{message&&<p role="alert">{message}</p>}</form>;
}
