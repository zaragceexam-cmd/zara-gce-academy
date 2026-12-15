import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
export async function POST(request: Request) {
 const session=await createClient(); const {data:{user}}=await session.auth.getUser();
 if(!user) return NextResponse.json({error:'Unauthorized'}, {status:401});
 const {data:profile}=await session.from('profiles').select('role').eq('id',user.id).single();
 if(profile?.role!=='tutor') return NextResponse.json({error:'Tutor account required.'},{status:403});
 const {bookingId}=await request.json(); const admin=createAdminClient();
 const {data:booking}=await admin.from('bookings').select('id,tutor_id,starts_at,status').eq('id',bookingId).single();
 if(!booking||booking.tutor_id!==user.id||booking.status!=='confirmed') return NextResponse.json({error:'This confirmed booking cannot be completed.'},{status:400});
 if(new Date(booking.starts_at).getTime()+60*60*1000>Date.now()) return NextResponse.json({error:'A lesson can only be marked complete after its scheduled end time.'},{status:400});
 const {error}=await admin.from('bookings').update({status:'completed'}).eq('id',bookingId).eq('status','confirmed');
 if(error) return NextResponse.json({error:'Could not update booking.'},{status:500});
 return NextResponse.json({status:'completed'});
}
