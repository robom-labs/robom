-- ov13 ⑤ 내 대회(계정에 저장 → 폰·PC 같이) (기획 ⑥-6, flow-runner 7번)
--
-- 대회 id 는 사이트 대회 자료의 slug(예: 2027-seoul-marathon). 대회 자료 자체는 사이트 파일에 있고, 여기에는 "내가 고른 것"만.
-- 상태: interested(관심) · registered(접수함) · done(완주) · dns(안 나감) · dnf(중간에 멈춤). 알림(alert)은 plan_limits 'race_alerts' 한도.
-- 표는 본인만 읽음. 쓰기는 save_my_race · remove_my_race.
-- 되돌리기: supabase/rollback/20261210090400_ov13_my_races_down.sql
begin;

create table if not exists public.my_races (
  user_id uuid not null references auth.users(id) on delete cascade,
  race_id text not null check (race_id ~ '^[a-z0-9][a-z0-9-]{1,119}$'),
  status text not null default 'interested' check (status in ('interested', 'registered', 'done', 'dns', 'dnf')),
  race_date date,                                                            -- 고를 때 대회 날(정렬·D-day용 사본)
  course text check (course is null or char_length(course) <= 20),         -- 10K · 하프 · 풀 …
  goal_sec integer check (goal_sec is null or goal_sec between 600 and 86400),
  result_sec integer check (result_sec is null or result_sec between 600 and 86400),
  result_activity_id uuid references public.activities(id) on delete set null,
  alert boolean not null default false,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, race_id)
);
create index if not exists my_races_user_date_idx on public.my_races(user_id, race_date);

alter table public.my_races enable row level security;
drop policy if exists my_races_own_read on public.my_races;
create policy my_races_own_read on public.my_races for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.my_races from anon, authenticated;
grant select on public.my_races to authenticated;

insert into public.plan_limits(key, free_limit, pass_limit, label) values
  ('my_races', 20, 100, '내 대회')
on conflict (key) do nothing;

-- 1. 넣기·고치기(같은 대회면 고침). p = { status?, race_date?, course?, goal_sec?, result_sec?, result_activity_id?, alert?, note? }
--    빠진 칸은 그대로 두고, null 을 보내면 비움.
create or replace function public.save_my_race(p_race_id text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_count integer; v_limit integer; v_alerts integer; v_alert_limit integer; r public.my_races; v_new boolean;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  p := coalesce(p, '{}'::jsonb);
  if p_race_id is null or p_race_id !~ '^[a-z0-9][a-z0-9-]{1,119}$' or jsonb_typeof(p) <> 'object' or octet_length(p::text) > 1000
     or (p ? 'status' and coalesce(p->>'status', '') not in ('interested', 'registered', 'done', 'dns', 'dnf'))
     or (p->>'race_date' is not null and (p->>'race_date') !~ '^\d{4}-\d{2}-\d{2}$')
     or (p->>'course' is not null and char_length(p->>'course') > 20)
     or (case when (p->>'goal_sec') ~ '^\d{3,5}$' then (p->>'goal_sec')::integer not between 600 and 86400 else p->>'goal_sec' is not null end)
     or (case when (p->>'result_sec') ~ '^\d{3,5}$' then (p->>'result_sec')::integer not between 600 and 86400 else p->>'result_sec' is not null end)
     or (p->>'note' is not null and char_length(p->>'note') > 200)
     or (p ? 'alert' and jsonb_typeof(p->'alert') <> 'boolean')
     or (p->>'result_activity_id' is not null and (p->>'result_activity_id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
    perform runningbom_private.fail('INVALID_INPUT', '대회 정보 확인');
  end if;
  if p->>'result_activity_id' is not null and not exists (select 1 from public.activities a where a.id = (p->>'result_activity_id')::uuid and a.user_id = v_uid) then
    perform runningbom_private.fail('NOT_FOUND', '기록 없음');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('my_races:' || v_uid::text, 13));
  v_new := not exists (select 1 from public.my_races where user_id = v_uid and race_id = p_race_id);
  if v_new then
    select count(*) into v_count from public.my_races where user_id = v_uid;
    v_limit := runningbom_private.limit_for(v_uid, 'my_races');
    if v_limit is not null and v_count >= v_limit then perform runningbom_private.fail('LIMIT_MY_RACES', '내 대회는 ' || v_limit || '개까지'); end if;
    insert into public.my_races(user_id, race_id) values (v_uid, p_race_id);
  end if;
  update public.my_races set
    status = coalesce(case when p ? 'status' then p->>'status' end, status),
    race_date = case when p ? 'race_date' then (p->>'race_date')::date else race_date end,
    course = case when p ? 'course' then nullif(trim(p->>'course'), '') else course end,
    goal_sec = case when p ? 'goal_sec' then (p->>'goal_sec')::integer else goal_sec end,
    result_sec = case when p ? 'result_sec' then (p->>'result_sec')::integer else result_sec end,
    result_activity_id = case when p ? 'result_activity_id' then (p->>'result_activity_id')::uuid else result_activity_id end,
    alert = case when p ? 'alert' then (p->>'alert')::boolean else alert end,
    note = case when p ? 'note' then nullif(trim(p->>'note'), '') else note end,
    updated_at = now()
  where user_id = v_uid and race_id = p_race_id
  returning * into r;
  if r.alert then
    select count(*) into v_alerts from public.my_races where user_id = v_uid and alert;
    v_alert_limit := runningbom_private.limit_for(v_uid, 'race_alerts');
    if v_alert_limit is not null and v_alerts > v_alert_limit then perform runningbom_private.fail('LIMIT_RACE_ALERTS', '대회 알림은 ' || v_alert_limit || '개까지'); end if;
  end if;
  return to_jsonb(r) - 'user_id' || jsonb_build_object('created', v_new);
end $$;
revoke all on function public.save_my_race(text, jsonb) from public, anon, authenticated;
grant execute on function public.save_my_race(text, jsonb) to authenticated;

create or replace function public.remove_my_race(p_race_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  delete from public.my_races where user_id = auth.uid() and race_id = p_race_id;
  return found;
end $$;
revoke all on function public.remove_my_race(text) from public, anon, authenticated;
grant execute on function public.remove_my_race(text) to authenticated;

commit;
