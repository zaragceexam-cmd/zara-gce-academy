import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in first.'},{status:401});
 const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).single();
 if(profile?.role!=='student')return NextResponse.json({error:'Only student accounts can apply to become tutors.'},{status:403});
 const input=await request.json();const biography=String(input.biography||'').trim();const qualifications=String(input.qualifications||'').trim();const hourlyRate=Number(input.hourlyRate);const currency=String(input.currency||'XAF');const subjectIds=Array.isArray(input.subjectIds)?[...new Set(input.subjectIds.map(String))]:[];
 if(biography.length<80||biography.length>4000||qualifications.length<5||!Number.isFinite(hourlyRate)||hourlyRate<=0||(currency==='XAF'&&!Number.isInteger(hourlyRate))||!['XAF','USD','EUR','GBP'].includes(currency)||subjectIds.length===0)return NextResponse.json({error:'Complete all required fields and choose at least one subject.'},{status:400});
 const {error}=await supabase.from('tutor_applications').insert({user_id:user.id,biography,qualifications,hourly_rate:hourlyRate,currency,subject_ids:subjectIds});
 if(error)return NextResponse.json({error:error.code==='23505'?'You already submitted a tutor application.':error.message},{status:400});
 return NextResponse.json({submitted:true});
}
