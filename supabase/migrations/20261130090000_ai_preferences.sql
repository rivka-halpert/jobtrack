-- Per-user AI preferences. The API key itself is never stored in the database.
alter table public.user_settings
  add column ai_enabled boolean not null default true,
  add column ai_model_tier text not null default 'quality'
    check (ai_model_tier in ('quality', 'economy'));

comment on column public.user_settings.ai_enabled is
  'Default for the per-action "use AI" checkbox. AI never runs in the background.';
comment on column public.user_settings.ai_model_tier is
  'quality = AI_MODEL env (default claude-opus-5-5); economy = claude-haiku-5-5.';
