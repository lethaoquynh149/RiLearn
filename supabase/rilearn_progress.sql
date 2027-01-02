-- RiLearn: only an authenticated owner can read or write their progress.
-- Public client uses a publishable API key; no service role is needed.
create table public.rilearn_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (
    jsonb_typeof(state) = 'object'
    and state->>'version' = '1'
    and state ?& array['version','words','days','quizzes','exercises','grammar']
    and jsonb_typeof(state->'words') = 'object'
    and jsonb_typeof(state->'days') = 'object'
    and jsonb_typeof(state->'quizzes') = 'array'
    and jsonb_typeof(state->'exercises') = 'object'
    and jsonb_typeof(state->'grammar') = 'object'
    and pg_column_size(state) <= 5000000
  ),
  revision bigint not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now()
);
alter table public.rilearn_progress enable row level security;
revoke all on table public.rilearn_progress from public, anon, authenticated;
grant select, insert on table public.rilearn_progress to authenticated;
grant update (state, revision, updated_at) on table public.rilearn_progress to authenticated;
create policy "rilearn_owner_select" on public.rilearn_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "rilearn_owner_insert" on public.rilearn_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "rilearn_owner_update" on public.rilearn_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
