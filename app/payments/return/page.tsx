'use client';
import {Suspense,useEffect,useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
function PaymentReturnContent(){
 const params=useSearchParams();const [message,setMessage]=useState('Checking your payment securely…');
 useEffect(()=>{const id=params.get('transaction_id');const status=params.get('status');const txRef=params.get('tx_ref');
  if(status!=='successful'||!id){if(txRef)fetch('/api/payments/failure',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({txRef})}).catch(()=>{});setMessage('Payment was not completed. Your booking is not confirmed.');return;}
  fetch('/api/payments/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transactionId:id})}).then(async r=>{const d=await r.json();setMessage(r.ok&&d.status==='paid'?'Payment confirmed. Your lesson booking is now confirmed.':'We could not confirm this payment yet. Please contact support before trying again.');}).catch(()=>setMessage('We could not verify the payment. Please contact support.'));
 },[params]);
 return <main className="container" style={{maxWidth:620,paddingTop:80}}><div className="card"><h1>Payment update</h1><p>{message}</p><Link className="btn" href="/dashboard">Go to dashboard</Link></div></main>;
}
export default function PaymentReturn(){return <Suspense fallback={<main className="container" style={{paddingTop:80}}>Checking payment…</main>}><PaymentReturnContent/></Suspense>;}
