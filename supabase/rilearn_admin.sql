-- Read-only, server-authorized administrator reporting. No owner email in source.
-- The project owner provisions an exact email in admin_invites via the SQL editor.
-- Only a verified Google identity matching a pending invitation can claim it.
create schema rilearn_private;
revoke all on schema rilearn_private from public, anon, authenticated;
grant usage on schema rilearn_private to authenticated;

create table rilearn_private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
create table rilearn_private.admin_invites (
  email text primary key check (email = lower(email)),
  claimed_at timestamptz,
  claimed_user_id uuid
);
alter table rilearn_private.admin_users enable row level security;
alter table rilearn_private.admin_invites enable row level security;
revoke all on all tables in schema rilearn_private from public, anon, authenticated;

create function rilearn_private.claim_admin() returns boolean
language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid(); claimed text;
begin
  if caller is null then return false; end if;
  if exists(select 1 from rilearn_private.admin_users where user_id=caller) then return true; end if;
  update rilearn_private.admin_invites invite
    set claimed_at=now(),claimed_user_id=caller
    where invite.claimed_at is null and exists (
      select 1 from auth.users u join auth.identities i on i.user_id=u.id
      where u.id=caller and u.email_confirmed_at is not null
        and lower(u.email)=invite.email and i.provider='google'
        and lower(i.identity_data->>'email')=invite.email
        and i.identity_data->>'email_verified'='true'
    )
    returning email into claimed;
  if claimed is not null then
    insert into rilearn_private.admin_users(user_id) values(caller) on conflict do nothing;
  end if;
  return exists(select 1 from rilearn_private.admin_users where user_id=caller);
end $$;

-- Untrusted JSON is always bounded before casting.
create function rilearn_private.safe_count(s text) returns integer
language sql immutable set search_path = '' as $$
  select case when s ~ '^[0-9]{1,7}$' then s::integer else 0 end
$$;

-- Unit IDs use the existing app's stable vocabulary/exercise/grammar keys.
create function rilearn_private.unit_stats(s jsonb) returns table (
  unit integer, words bigint, mastered bigint, grammar boolean, exercises bigint
)
language sql stable set search_path = '' as $$
  with w as (
    select substring(key from '^\["unit([0-9]{1,3})"')::integer as n,
      count(*) filter(where rilearn_private.safe_count(value->>'attempts')>0) as practiced,
      count(*) filter(where rilearn_private.safe_count(value->>'attempts')>0 and rilearn_private.safe_count(value->>'level')>=2) as mastered
    from jsonb_each(coalesce(s->'words','{}'::jsonb)) group by 1
  ), x as (
    select substring(key from '^([0-9]{1,3})\.[0-9]{1,2}$')::integer as n,
      count(*) filter(where value->'done'='true'::jsonb) as completed
    from jsonb_each(coalesce(s->'exercises','{}'::jsonb)) group by 1
  )
  select g.n,coalesce(w.practiced,0),coalesce(w.mastered,0),coalesce(s->'grammar'->g.n::text->'done'='true'::jsonb,false),coalesce(x.completed,0)
  from generate_series(1,145) g(n) left join w on w.n=g.n left join x on x.n=g.n
$$;

create function rilearn_private.summary(s jsonb) returns jsonb
language sql stable set search_path = '' as $$
 select jsonb_build_object(
   'words',coalesce(sum(words),0),'mastered',coalesce(sum(mastered),0),
   'grammar',count(*) filter(where grammar),'exercises',coalesce(sum(exercises),0),
   'units_started',count(*) filter(where words>0 or grammar or exercises>0),
   'quizzes',coalesce(jsonb_array_length(s->'quizzes'),0),
   'quiz_correct',(select coalesce(sum(least(rilearn_private.safe_count(q->>'correct'),rilearn_private.safe_count(q->>'total'))),0) from jsonb_array_elements(coalesce(s->'quizzes','[]')) q),
   'quiz_total',(select coalesce(sum(rilearn_private.safe_count(q->>'total')),0) from jsonb_array_elements(coalesce(s->'quizzes','[]')) q),
   'days',(select count(*) from jsonb_each(coalesce(s->'days','{}')) d where jsonb_typeof(d.value)='array' and d.value<>'[]'::jsonb)
 ) from rilearn_private.unit_stats(s)
$$;

create function rilearn_private.admin_list(p_search text,p_offset integer,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb; q text := lower(left(coalesce(p_search,''),200));
begin
  if not exists(select 1 from rilearn_private.admin_users where user_id=auth.uid()) then raise insufficient_privilege using message='Administrator access required'; end if;
  with matches as (
    select u.id,u.email,left(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',''),120) as name,
      u.created_at,u.last_sign_in_at,p.updated_at,p.state
    from auth.users u left join public.rilearn_progress p on p.user_id=u.id
    where not coalesce(u.is_anonymous,false)
      and (strpos(lower(coalesce(u.email,'')),q)>0 or strpos(lower(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name','')),q)>0)
  ), page as (
    select * from matches order by coalesce(updated_at,created_at) desc,id
    limit least(greatest(coalesce(p_limit,25),1),50) offset greatest(coalesce(p_offset,0),0)
  )
  select jsonb_build_object('total',(select count(*) from matches),
    'rows',coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'email',email,'name',name,'created_at',created_at,'last_sign_in_at',last_sign_in_at,
      'updated_at',updated_at,'stats',rilearn_private.summary(state)
    ) order by coalesce(updated_at,created_at) desc,id) from page),'[]'::jsonb)) into result;
  return result;
end $$;

create function rilearn_private.admin_detail(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not exists(select 1 from rilearn_private.admin_users where user_id=auth.uid()) then raise insufficient_privilege using message='Administrator access required'; end if;
  select jsonb_build_object(
    'id',u.id,'email',u.email,'name',left(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',''),120),
    'created_at',u.created_at,'last_sign_in_at',u.last_sign_in_at,'updated_at',p.updated_at,
    'stats',rilearn_private.summary(p.state),
    'units',(select jsonb_agg(to_jsonb(t) order by unit) from rilearn_private.unit_stats(p.state) t),
    'quizzes',coalesce((select jsonb_agg(jsonb_build_object(
      'date',case when (v->>'date') ~ '^[0-9]{1,15}$' then (v->>'date')::bigint else null end,
      'total',rilearn_private.safe_count(v->>'total'),
      'correct',least(rilearn_private.safe_count(v->>'correct'),rilearn_private.safe_count(v->>'total')),
      'timeout',rilearn_private.safe_count(v->>'timeout')
    ) order by ord) from (select v,ord from jsonb_array_elements(coalesce(p.state->'quizzes','[]')) with ordinality t(v,ord) limit 20) recent),'[]'::jsonb)
  ) into result from auth.users u left join public.rilearn_progress p on p.user_id=u.id
  where u.id=p_user and not coalesce(u.is_anonymous,false);
  return result;
end $$;

-- PostgREST wrappers are INVOKER functions; elevated functions are not in
-- the exposed schema and check membership for every request.
create function public.rilearn_admin_status() returns boolean
language sql security invoker set search_path = '' as $$ select rilearn_private.claim_admin() $$;
create function public.rilearn_admin_list(p_search text default '',p_offset integer default 0,p_limit integer default 25) returns jsonb
language sql stable security invoker set search_path = '' as $$ select rilearn_private.admin_list(p_search,p_offset,p_limit) $$;
create function public.rilearn_admin_detail(p_user uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$ select rilearn_private.admin_detail(p_user) $$;
revoke all on all functions in schema rilearn_private from public,anon,authenticated;
grant execute on function rilearn_private.claim_admin(), rilearn_private.admin_list(text,integer,integer), rilearn_private.admin_detail(uuid) to authenticated;
revoke all on function public.rilearn_admin_status(),public.rilearn_admin_list(text,integer,integer),public.rilearn_admin_detail(uuid) from public,anon,authenticated;
grant execute on function public.rilearn_admin_status(),public.rilearn_admin_list(text,integer,integer),public.rilearn_admin_detail(uuid) to authenticated;
