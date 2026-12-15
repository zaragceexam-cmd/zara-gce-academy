import Link from "next/link";
import { requireRole } from "@/lib/auth";
export default async function AdminLayout({children}:{children:React.ReactNode}) {
 await requireRole("admin");
 return <div className="layout"><aside className="sidebar"><h2 style={{fontWeight:900}}>▤ ZARA GCE</h2><p style={{fontSize:12,color:"#bfdbfe"}}>ADMINISTRATION</p><hr style={{margin:"20px 0",opacity:.2}}/>{[["Overview","/admin"],["Students","/admin/students"],["Tutors","/admin/tutors"],["Tutor applications","/admin/tutor-applications"],["Bookings","/admin/bookings"],["Payments","/admin/payments"],["Tutor payouts","/admin/payouts"],["Settings","/admin/settings"]].map(([n,u])=><Link href={u} key={u}>{n}</Link>)}<Link href="/dashboard" style={{marginTop:30}}>← Account dashboard</Link></aside><section style={{padding:24,minWidth:0}}>{children}</section></div>;
}
