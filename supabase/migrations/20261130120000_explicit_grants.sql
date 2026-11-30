-- Explicit table privileges, independent of the project's "auto-grant new tables"
-- setting. Access to rows is still governed by RLS (owner-only policies).
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Anonymous visitors get nothing on application tables.
revoke all on all tables in schema public from anon;

-- Future tables created by later migrations inherit the same privileges.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public revoke all on tables from anon;
