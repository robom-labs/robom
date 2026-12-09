-- ov13 ⑦ 주 단위 연속 기록 (기획 ⑥-5: "3주 연속 목표 달성". 하루라도 빠지면 0 이 되는 매일 연속은 하지 않음)
--
-- 목표: 내가 정한 "주 n회"(1~7, 기본 3). user_settings.settings.weekly_run_goal 에(새 표 없음).
-- 한 주에 운동한 날 수 = 달린 기록(activities)이 있는 날 + 플랜에서 "끝냈어요"(기록 없이)한 날(쉬는 날 줄 제외), 한국 시각 날짜로 셈.
-- 연속: 목표를 채운 주가 이어진 수. 못 채운 주라도 **그 달(주 시작일 기준)에 처음**이면 "쉼"으로 보고 끊지 않음(달마다 1번).
-- 이번 주는 채웠으면 더하고, 아직이면 끊지 않음.
-- 되돌리기: supabase/rollback/20261210090600_ov13_week_streak_down.sql
begin;

create or replace function public.set_weekly_goal(p_goal integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_goal is null or p_goal not between 1 and 7 then perform runningbom_private.fail('INVALID_INPUT', '주 1~7회'); end if;
  insert into public.user_settings(user_id, settings) values (auth.uid(), jsonb_build_object('weekly_run_goal', p_goal))
  on conflict (user_id) do update set settings = public.user_settings.settings || jsonb_build_object('weekly_run_goal', p_goal), updated_at = now();
  return jsonb_build_object('weekly_goal', p_goal);
end $$;
revoke all on function public.set_weekly_goal(integer) from public, anon, authenticated;
grant execute on function public.set_weekly_goal(integer) to authenticated;

-- p_week_start: 주 시작 요일(0 일요일 · 1 월요일, 설정 › 표시의 weekStart). p_weeks: 돌려줄 최근 주 수(1~26).
-- 돌려주는 값: { weekly_goal, streak, best, this_week: { start, count, left }, weeks: [{ start, count, met, rest }, …(오래된 것부터)] }
create or replace function public.get_week_streak(p_week_start integer default 1, p_weeks integer default 12) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_goal integer;
  v_today date := runningbom_private.kst_today();
  v_this date;
  v_first date;
  w date;
  v_count integer;
  v_run integer := 0;
  v_best integer := 0;
  v_rest_month date := null;
  v_rest boolean;
  v_weeks jsonb := '[]'::jsonb;
  v_show integer := least(greatest(coalesce(p_weeks, 12), 1), 26);
  v_counts jsonb;
  v_this_count integer;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_week_start is null or p_week_start not in (0, 1) then perform runningbom_private.fail('INVALID_INPUT', '주 시작 요일 확인'); end if;
  select case when (s.settings->>'weekly_run_goal') ~ '^[1-7]$' then (s.settings->>'weekly_run_goal')::integer end
    into v_goal from public.user_settings s where s.user_id = v_uid;
  v_goal := coalesce(v_goal, 3);
  v_this := v_today - ((extract(dow from v_today)::integer - p_week_start + 7) % 7);
  v_first := v_this - 7 * 104;

  -- 주 시작일 → 운동한 날 수
  select coalesce(jsonb_object_agg(ws::text, n), '{}'::jsonb) into v_counts from (
    select d - ((extract(dow from d)::integer - p_week_start + 7) % 7) as ws, count(distinct d)::integer as n
      from (
        select (a.completed_at at time zone 'Asia/Seoul')::date as d from public.activities a
         where a.user_id = v_uid and a.completed_at >= (v_first::timestamp at time zone 'Asia/Seoul')
        union
        select s.on_date from public.plan_sessions s
         where s.user_id = v_uid and s.status = 'done' and s.activity_id is null and s.kind <> 'rest' and s.on_date >= v_first
      ) days
     where d <= v_today
     group by 1
  ) x;

  w := v_first;
  while w < v_this loop
    v_count := coalesce((v_counts->>(w::text))::integer, 0);
    v_rest := false;
    if v_count >= v_goal then
      v_run := v_run + 1;
    elsif v_run > 0 and v_rest_month is distinct from date_trunc('month', w)::date then
      v_rest := true; v_rest_month := date_trunc('month', w)::date;   -- 그 달 첫 빠짐: 쉼으로(이어짐)
    else
      v_run := 0;
    end if;
    v_best := greatest(v_best, v_run);
    if w >= v_this - 7 * (v_show - 1) then
      v_weeks := v_weeks || jsonb_build_object('start', w, 'count', v_count, 'met', v_count >= v_goal, 'rest', v_rest);
    end if;
    w := w + 7;
  end loop;

  v_this_count := coalesce((v_counts->>(v_this::text))::integer, 0);
  if v_this_count >= v_goal then v_run := v_run + 1; v_best := greatest(v_best, v_run); end if;
  v_weeks := v_weeks || jsonb_build_object('start', v_this, 'count', v_this_count, 'met', v_this_count >= v_goal, 'rest', false);

  return jsonb_build_object('weekly_goal', v_goal, 'streak', v_run, 'best', v_best,
    'this_week', jsonb_build_object('start', v_this, 'count', v_this_count, 'left', greatest(v_goal - v_this_count, 0)),
    'weeks', v_weeks);
end $$;
revoke all on function public.get_week_streak(integer, integer) from public, anon, authenticated;
grant execute on function public.get_week_streak(integer, integer) to authenticated;

commit;
