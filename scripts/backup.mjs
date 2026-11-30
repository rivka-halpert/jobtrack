#!/usr/bin/env node
// Full admin backup of the CLOUD project: every application table, user accounts and all storage files.
// Usage: npm run backup
// Needs in .env.local: BACKUP_SUPABASE_URL, BACKUP_SUPABASE_SERVICE_ROLE_KEY.
// The database structure is not dumped: it is defined by supabase/migrations (restore = migrations + this data).
// Output: backups/<date_time>/ — contains ALL users' personal data. Keep it private; never commit or share it.
import { createClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const TABLES = [
  "profiles", "user_settings", "companies", "contacts", "cv_versions", "jobs", "job_contacts",
  "job_cv_snapshots", "status_history", "interviews", "interview_questions", "interview_documents",
  "tasks", "reminders", "notifications", "audit_logs",
];
export const BUCKETS = ["cvs", "cv-snapshots", "interview-docs"];

const allowLocal = process.argv.includes("--allow-local"); // for testing the scripts against the local stack
const url = allowLocal ? process.env.NEXT_PUBLIC_SUPABASE_URL : process.env.BACKUP_SUPABASE_URL;
const key = allowLocal ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.BACKUP_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing BACKUP_SUPABASE_URL / BACKUP_SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
if (!allowLocal && /127\.0\.0\.1|localhost/.test(url)) {
  console.error("BACKUP_SUPABASE_URL points to the local stack — this command backs up the cloud project.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const dir = join("backups", allowLocal ? `local-${stamp}` : stamp);
mkdirSync(join(dir, "data"), { recursive: true });
const manifest = { created_at: new Date().toISOString(), project: new URL(url).host, users: 0, tables: {}, files: {} };

// 1) User accounts (no password hashes are available through the API — users reset their password after a restore)
const users = [];
for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error(`users: ${error.message}`);
  users.push(
    ...data.users.map((u) => ({
      id: u.id,
      email: u.email,
      email_confirmed_at: u.email_confirmed_at ?? null,
      user_metadata: u.user_metadata ?? {},
      created_at: u.created_at,
    })),
  );
  if (data.users.length < 1000) break;
}
writeFileSync(join(dir, "users.json"), JSON.stringify(users, null, 2));
manifest.users = users.length;
console.log(`• users: ${users.length}`);

// 2) Application tables
for (const table of TABLES) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select("*").order("created_at", { ascending: true, nullsFirst: true }).range(from, from + 999);
    if (error) {
      // a few tables have no created_at column
      const retry = await db.from(table).select("*").range(from, from + 999);
      if (retry.error) throw new Error(`${table}: ${retry.error.message}`);
      rows.push(...retry.data);
      if (retry.data.length < 1000) break;
      continue;
    }
    rows.push(...data);
    if (data.length < 1000) break;
  }
  writeFileSync(join(dir, "data", `${table}.json`), JSON.stringify(rows));
  manifest.tables[table] = rows.length;
  console.log(`• ${table}: ${rows.length}`);
}

// 3) Files from private storage buckets
async function listAll(bucket, prefix = "") {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`${bucket}/${prefix}: ${error.message}`);
    for (const entry of data) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id) out.push(path);
      else out.push(...(await listAll(bucket, path)));
    }
    if (data.length < 1000) return out;
  }
}
for (const bucket of BUCKETS) {
  const paths = await listAll(bucket);
  for (const path of paths) {
    const { data, error } = await db.storage.from(bucket).download(path);
    if (error) throw new Error(`${bucket}/${path}: ${error.message}`);
    const target = join(dir, "storage", bucket, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, Buffer.from(await data.arrayBuffer()));
  }
  manifest.files[bucket] = paths.length;
  console.log(`• files ${bucket}: ${paths.length}`);
}

writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`\nBackup saved to ${dir}`);
console.log("It contains every user's personal data — keep it private and delete old backups you no longer need.");
