-- 되돌리기 ⑦ 20261210090600_ov13_week_streak — 서버 함수 2개 없앰(user_settings 의 weekly_run_goal 값은 남겨도 아무 일 안 함).
begin;
drop function if exists public.get_week_streak(integer, integer);
drop function if exists public.set_weekly_goal(integer);
commit;
