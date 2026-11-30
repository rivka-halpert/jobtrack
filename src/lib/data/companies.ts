import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern } from "./search";

export async function listCompanies(q?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("companies")
    .select("id, name, website, industry, updated_at, jobs(count), contacts(count)")
    .order("name", { ascending: true })
    .limit(500);
  const pattern = ilikePattern(q);
  if (pattern) query = query.or(`name.ilike.${pattern},industry.ilike.${pattern}`);
  const { data, error } = await query;
  if (error) throw error;
  return data.map((c) => ({
    ...c,
    jobsCount: c.jobs[0]?.count ?? 0,
    contactsCount: c.contacts[0]?.count ?? 0,
  }));
}

export async function listCompanyOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("companies").select("id, name").order("name").limit(1000);
  if (error) throw error;
  return data;
}

export async function getCompany(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .select(
      "id, name, website, industry, address, phone, email, notes, created_at, updated_at, jobs(id, title, status, applied_at, updated_at), contacts(id, full_name, position, email, phone, linkedin_url)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type CompanyDetails = NonNullable<Awaited<ReturnType<typeof getCompany>>>;
