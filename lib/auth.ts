import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles")
    .select("id, full_name, email, role, country, preferred_currency")
    .eq("id", user.id).single();
  if (!profile) redirect("/login");
  return { supabase, user, profile };
}

export async function requireRole(role: "admin" | "student" | "tutor") {
  const context = await requireUser();
  if (context.profile.role !== role) redirect("/dashboard");
  return context;
}
