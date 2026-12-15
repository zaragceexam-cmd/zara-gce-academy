import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).single();
 if(profile?.role!=='admin')return NextResponse.json({error:'Administrator access required.'},{status:403});
 const {applicationId,approve}=await request.json();if(!applicationId||typeof approve!=='boolean')return NextResponse.json({error:'Invalid review request.'},{status:400});
 const {error}=await supabase.rpc('review_tutor_application',{p_application_id:applicationId,p_approve:approve});
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({reviewed:true});
}
