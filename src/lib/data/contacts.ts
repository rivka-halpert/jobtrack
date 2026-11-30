import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern } from "./search";

export async function listContacts(opts: { q?: string; companyId?: string } = {}) {
  const supabase = await createClient();
  let query = supabase
    .from("contacts")
    .select("id, full_name, position, email, phone, linkedin_url, notes, company_id, company:companies(id, name)")
    .order("full_name")
    .limit(500);
  const pattern = ilikePattern(opts.q);
  if (pattern) query = query.or(`full_name.ilike.${pattern},position.ilike.${pattern},email.ilike.${pattern}`);
  if (opts.companyId) query = query.eq("company_id", opts.companyId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export type ContactRow = Awaited<ReturnType<typeof listContacts>>[number];

export async function listContactOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("id, full_name, company_id, company:companies(name)")
    .order("full_name")
    .limit(1000);
  if (error) throw error;
  return data;
}
