import Link from "next/link";
import { requireRole } from "@/lib/auth";
export default async function Student(){
 const {profile}=await requireRole("student");
 return <main className="container" style={{paddingTop:30}}><h1>Student dashboard</h1><p>Welcome, {profile.full_name}</p><div className="grid" style={{marginTop:20}}><Link className="card" href="/tutors">Find a tutor →</Link><Link className="card" href="/student/bookings">My bookings →</Link><Link className="card" href="/subjects">Explore subjects →</Link></div></main>;
}
