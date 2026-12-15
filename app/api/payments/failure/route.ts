import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 const {txRef}=await request.json();if(typeof txRef!=='string'||!txRef.startsWith('ZARA-'))return NextResponse.json({error:'Invalid reference.'},{status:400});
 const admin=createAdminClient();const {data:payment}=await admin.from('payments').select('id,booking_id,status').eq('tx_ref',txRef).single();if(!payment)return NextResponse.json({error:'Payment not found.'},{status:404});
 const {data:booking}=await admin.from('bookings').select('student_id,status').eq('id',payment.booking_id).single();if(booking?.student_id!==user.id)return NextResponse.json({error:'Forbidden.'},{status:403});
 if(payment.status==='paid')return NextResponse.json({error:'This payment has already been confirmed.'},{status:409});
 await admin.from('payments').update({status:'failed'}).eq('id',payment.id).eq('status','pending');
 await admin.from('bookings').update({status:'cancelled'}).eq('id',payment.booking_id).eq('status','pending');
 return NextResponse.json({status:'cancelled'});
}
