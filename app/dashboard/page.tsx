import Link from "next/link";
import { requireUser } from "@/lib/auth";
export default async function Dashboard() {
 const {profile}=await requireUser();
 const links = profile.role==="admin" ? [["Admin overview","/admin"],["Manage students","/admin/students"],["Manage tutors","/admin/tutors"],["Bookings","/admin/bookings"],["Payments","/admin/payments"],["Settings","/admin/settings"]] : profile.role==="tutor" ? [["Tutor workspace","/tutor"],["My bookings","/tutor/bookings"],["My profile","/tutor/profile"]] : [["Student dashboard","/student"],["Find tutors","/tutors"],["Apply to teach","/tutor/apply"],["My bookings","/student/bookings"]];
 return <main className="container" style={{paddingTop:35}}><div className="card"><h1>Welcome, {profile.full_name}</h1><p className="muted">Your account role: {profile.role}</p><div className="grid" style={{marginTop:20}}>{links.map(([label,url])=><Link className="card" href={url} key={url}><b>{label} →</b></Link>)}</div><form action="/auth/signout" method="post" style={{marginTop:20}}><button className="btn secondary">Sign out</button></form></div></main>;
}
