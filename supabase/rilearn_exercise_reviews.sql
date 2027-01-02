-- Additive change; no UPDATE, DELETE or rewrite of existing progress state.
-- Older RiLearn versions update only state/revision, so saved reviews survive.
alter table public.rilearn_progress
  add column exercise_reviews jsonb not null default '{}'::jsonb
  check (jsonb_typeof(exercise_reviews)='object' and pg_column_size(exercise_reviews)<=5000000);
grant update (exercise_reviews) on table public.rilearn_progress to authenticated;
-- Existing owner-only SELECT/INSERT/UPDATE RLS applies unchanged.
