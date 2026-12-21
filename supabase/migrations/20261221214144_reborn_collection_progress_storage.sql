create table if not exists reborn_internal.collection_progress (character_id uuid primary key references public.reborn_characters(id) on delete cascade, progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress) = 'object'), updated_at timestamptz not null default now());
alter table reborn_internal.collection_progress enable row level security;
revoke all on reborn_internal.collection_progress from public, anon, authenticated;
