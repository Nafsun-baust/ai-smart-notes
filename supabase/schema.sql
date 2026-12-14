-- ============================================================
-- AI Smart Notes — PostgreSQL Schema & Row-Level Security (RLS)
-- ============================================================

-- 1. Create the notes table
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  content text not null check (char_length(trim(content)) > 0),
  ai_summary text,
  ai_tags text[] not null default '{}',
  ai_action_items text[] not null default '{}',
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Add composite index for fast user-scoped chronological queries
create index if not exists idx_notes_user_created
  on public.notes (user_id, created_at desc);

-- 3. Auto-update updated_at timestamp on every row update (with fixed search_path)
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_notes_updated on public.notes;
create trigger on_notes_updated
  before update on public.notes
  for each row
  execute function public.handle_updated_at();

-- 4. Grant table access to authenticated role (separate from RLS)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.notes to authenticated;

-- 5. Enable Row-Level Security (RLS) — blocks all access by default until policies exist
alter table public.notes enable row level security;

-- 6. RLS Policies: Authenticated users can ONLY access their own rows
drop policy if exists "Users can view their own notes" on public.notes;
create policy "Users can view their own notes"
  on public.notes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own notes" on public.notes;
create policy "Users can insert their own notes"
  on public.notes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own notes" on public.notes;
create policy "Users can update their own notes"
  on public.notes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own notes" on public.notes;
create policy "Users can delete their own notes"
  on public.notes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
