import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export default async function Home() {
  const supabase = await createClient();
  const { data: subjects } = await supabase.from("subjects").select("id,name,exam_level").limit(12);
  return <>
    <header className="header"><div className="container" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"15px 0",gap:12}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}><span className="logo">▤</span><div><div className="brand">ZARA GCE ACADEMY</div><small className="muted">Learn. Prepare. Pass.</small></div></div>
      <nav style={{display:"flex",gap:16,alignItems:"center",flexWrap:"wrap"}}><Link href="/tutors">Find tutors</Link><Link href="/subjects">Subjects</Link><Link href="/login" className="btn secondary">Log in</Link><Link href="/signup" className="btn">Get started</Link></nav>
    </div></header>
    <main className="container">
      <section className="hero"><div style={{maxWidth:680}}><small style={{color:"#f3d58d",fontWeight:800,letterSpacing:2}}>YOUR SUCCESS STARTS HERE</small><h1 style={{fontSize:"clamp(34px,6vw,58px)",lineHeight:1.08,margin:"16px 0"}}>Prepare for your GCE with the right tutor.</h1><p style={{color:"#dbeafe",fontSize:17,lineHeight:1.7}}>Connect with qualified tutors in Cameroon and around the world. Learn at your pace, build confidence and achieve your goals.</p><Link href="/tutors" className="btn gold" style={{marginTop:14}}>Find a tutor →</Link></div></section>
      <h2>Explore subjects</h2><div className="grid">{(subjects ?? []).map(s=><div className="card" key={s.id}><b>{s.name}</b><p className="muted">{s.exam_level}</p></div>)}</div>
      <section className="card" style={{margin:"28px 0",display:"flex",justifyContent:"space-between",gap:18,flexWrap:"wrap"}}><div><h2>Teach with Zara GCE Academy</h2><p className="muted">Share your knowledge with students locally and internationally.</p></div><Link className="btn" href="/signup?role=tutor">Become a tutor</Link></section>
    </main>
    <footer className="container muted" style={{padding:"24px 0"}}>© {new Date().getFullYear()} Zara GCE Academy · Learn. Prepare. Pass.</footer>
  </>;
}
