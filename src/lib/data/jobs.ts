import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern } from "./search";
import { JOB_STATUSES, statusGroup, type JobStatus, type StatusGroup } from "@/lib/domain/status";
import { JOB_SOURCES } from "@/lib/validation/entities";

export const JOB_SORTS = ["updated_desc", "created_desc", "applied_desc", "applied_asc", "title_asc", "company_asc"] as const;
export type JobSort = (typeof JOB_SORTS)[number];
export const PAGE_SIZE = 20;

export interface JobListParams {
  q?: string;
  status?: string;
  group?: string;
  source?: string;
  companyId?: string;
  sort?: string;
  page?: number;
  /** Kanban shows everything (bounded) instead of paginating. */
  all?: boolean;
}

const GROUP_STATUSES = (g: string): JobStatus[] =>
  JOB_STATUSES.filter((s) => statusGroup(s) === (g as StatusGroup));

export async function listJobs(params: JobListParams) {
  const supabase = await createClient();
  const page = Math.max(1, params.page ?? 1);
  let query = supabase
    .from("jobs")
    .select(
      "id, title, status, applied_at, updated_at, created_at, location, work_arrangement, source, url, salary_min, salary_max, salary_currency, salary_period, company:companies!inner(id, name)",
      { count: "exact" },
    );

  const pattern = ilikePattern(params.q);
  if (pattern) {
    // Search title/location/category on jobs and the company name via the embedded resource.
    const { data: companyIds } = await supabase.from("companies").select("id").ilike("name", pattern).limit(200);
    const ids = (companyIds ?? []).map((c) => c.id);
    const ors = [`title.ilike.${pattern}`, `location.ilike.${pattern}`, `category.ilike.${pattern}`];
    if (ids.length) ors.push(`company_id.in.(${ids.join(",")})`);
    query = query.or(ors.join(","));
  }
  if (params.status && (JOB_STATUSES as readonly string[]).includes(params.status)) {
    query = query.eq("status", params.status as JobStatus);
  } else if (params.group) {
    const statuses = GROUP_STATUSES(params.group);
    if (statuses.length) query = query.in("status", statuses);
  }
  if (params.source && (JOB_SOURCES as readonly string[]).includes(params.source)) {
    query = query.eq("source", params.source);
  }
  if (params.companyId && /^[0-9a-f-]{36}$/i.test(params.companyId)) query = query.eq("company_id", params.companyId);

  const sort = (JOB_SORTS as readonly string[]).includes(params.sort ?? "") ? (params.sort as JobSort) : "updated_desc";
  switch (sort) {
    case "created_desc":
      query = query.order("created_at", { ascending: false });
      break;
    case "applied_desc":
      query = query.order("applied_at", { ascending: false, nullsFirst: false });
      break;
    case "applied_asc":
      query = query.order("applied_at", { ascending: true, nullsFirst: false });
      break;
    case "title_asc":
      query = query.order("title", { ascending: true });
      break;
    case "company_asc":
      query = query.order("name", { ascending: true, referencedTable: "companies" }).order("title");
      break;
    default:
      query = query.order("updated_at", { ascending: false });
  }
  query = query.order("id"); // stable pagination

  if (params.all) {
    query = query.limit(500);
  } else {
    const from = (page - 1) * PAGE_SIZE;
    query = query.range(from, from + PAGE_SIZE - 1);
  }

  const { data, error, count } = await query;
  if (error) throw error;
  let rows = data;
  if (sort === "company_asc") {
    // PostgREST orders the embedded table, not the parent rows: sort the page client-side as well.
    rows = [...data].sort((a, b) => a.company.name.localeCompare(b.company.name) || a.title.localeCompare(b.title));
  }
  const total = count ?? 0;
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)), sort };
}

export type JobListRow = Awaited<ReturnType<typeof listJobs>>["rows"][number];

export async function getJob(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .select(
      `id, title, description, requirements, location, work_arrangement, salary_min, salary_max, salary_currency,
       salary_period, source, source_detail, url, category, published_at, applied_at, status, status_changed_at,
       notes, created_at, updated_at, company_id,
       company:companies(id, name, website),
       job_contacts(contact:contacts(id, full_name, position, email, phone, linkedin_url)),
       snapshots:job_cv_snapshots(id, cv_version_id, version_name, language, file_name, mime_type, size_bytes, created_at),
       history:status_history(id, from_status, to_status, note, changed_at)`,
    )
    .eq("id", id)
    .order("created_at", { referencedTable: "job_cv_snapshots", ascending: false })
    .order("changed_at", { referencedTable: "status_history", ascending: false })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type JobDetails = NonNullable<Awaited<ReturnType<typeof getJob>>>;

/** Minimal rows for duplicate detection. */
export async function listDuplicateCandidates() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .select("id, title, company_id, url_normalized, status, company:companies(name)")
    .limit(5000);
  if (error) throw error;
  return data.map((j) => ({
    id: j.id,
    title: j.title,
    company_id: j.company_id,
    company_name: j.company?.name ?? "",
    url_normalized: j.url_normalized,
    status: j.status,
  }));
}

export async function listJobOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .select("id, title, company:companies(name)")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data.map((j) => ({ id: j.id, label: `${j.title} — ${j.company?.name ?? ""}` }));
}
