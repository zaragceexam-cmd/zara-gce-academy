import Link from "next/link";
import { requireRole } from "@/lib/auth";
export default async function Tutor(){
 const {profile}=await requireRole("tutor");
 return <main className="container" style={{paddingTop:30}}><h1>Tutor workspace</h1><p>Welcome, {profile.full_name}. Your tutor application and teaching tools.</p><div className="grid" style={{marginTop:20}}><Link className="card" href="/tutor/profile">Tutor profile →</Link><Link className="card" href="/tutor/bookings">Lesson bookings →</Link><Link className="card" href="/tutor/payout-settings">Payout details →</Link></div></main>;
}
