import {redirect} from 'next/navigation';
import {requireUser} from '@/lib/auth';
import {createClient} from '@/lib/supabase/server';
import TutorApplicationForm from '@/components/TutorApplicationForm';
export default async function TutorApply(){
 const {profile}=await requireUser();if(profile.role!=='student')redirect('/dashboard');
 const supabase=await createClient();const {data:existingRows}=await supabase.from('tutor_applications').select('status').eq('user_id',profile.id).order('created_at',{ascending:false}).limit(1);const existing=existingRows?.[0];
 const {data:subjects}=await supabase.from('subjects').select('id,name,exam_level').eq('active',true).order('exam_level').order('name');
 return <main className="container" style={{maxWidth:760,paddingTop:35}}><div className="card"><h1>Apply to become a tutor</h1>{existing?<p>Your application status: <b>{existing.status}</b></p>:<><p className="muted">Submit your teaching background, qualifications, rate and subjects. The academy must approve your application before your tutor profile becomes visible.</p><TutorApplicationForm subjects={subjects||[]}/></>}</div></main>;
}
