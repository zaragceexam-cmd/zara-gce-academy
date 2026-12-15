import {createClient} from '@/lib/supabase/server';
import ReviewTutorApplicationButton from '@/components/ReviewTutorApplicationButton';
export default async function TutorApplications(){
 const supabase=await createClient();const {data}=await supabase.from('tutor_applications').select('id,biography,qualifications,hourly_rate,currency,status,created_at,profiles(full_name,email,country)').order('created_at',{ascending:false});
 return <><h1>Tutor applications</h1><p className="muted">Review teaching experience and approve qualified applicants.</p><div className="grid" style={{marginTop:18}}>{(data??[]).map((a:any)=><article className="card" key={a.id}><h3>{a.profiles?.full_name||'Applicant'}</h3><p className="muted">{a.profiles?.email} · {a.profiles?.country}</p><p><b>Rate:</b> {a.currency} {a.hourly_rate}</p><p><b>Biography</b><br/>{a.biography}</p><p><b>Qualifications</b><br/>{a.qualifications}</p><p>Status: {a.status}</p>{a.status==='pending'&&<ReviewTutorApplicationButton applicationId={a.id}/>}</article>)}</div></>;
}
