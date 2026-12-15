import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
import BookTutorPanel from '@/components/BookTutorPanel';
export default async function Tutors(){
 const supabase=await createClient();
 const [{data:tutors},{data:{user}}]=await Promise.all([
  supabase.from('tutor_profiles').select('user_id,biography,hourly_rate,currency,profiles(full_name,country),tutor_subjects(subject_id,subjects(id,name,exam_level))').eq('verified',true).eq('accepting_students',true).limit(60),
  supabase.auth.getUser(),
 ]);
 let canBook=false;if(user){const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).single();canBook=profile?.role==='student';}
 return <main className="container" style={{paddingTop:30}}><Link href="/" className="brand">← ZARA GCE ACADEMY</Link><h1 style={{marginTop:20}}>Find a tutor</h1><p className="muted">Browse verified tutors accepting students.</p><div className="grid" style={{marginTop:20}}>{(tutors??[]).map((t:any)=>{const subjects=(t.tutor_subjects??[]).map((x:any)=>x.subjects).filter(Boolean);return <div className="card" key={t.user_id}><h3>{t.profiles?.full_name}</h3><p className="muted">{t.profiles?.country}</p><p>{t.biography}</p><b>{t.currency} {t.hourly_rate} / hour</b>{canBook?<BookTutorPanel tutorId={t.user_id} subjects={subjects}/>:<p><Link href="/login" className="btn" style={{marginTop:12}}>Log in to book</Link></p>}</div>;})}</div></main>;
}
