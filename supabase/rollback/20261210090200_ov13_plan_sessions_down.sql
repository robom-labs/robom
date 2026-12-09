-- 되돌리기 ③ 20261210090200_ov13_plan_sessions — 서버 함수를 없애 화면이 쓰지 못하게(표와 기록은 남김).
-- ④ activities_log 되돌리기를 먼저(그쪽이 int_in·plan_sessions 를 씀).
begin;
drop function if exists public.mark_session(uuid, text, uuid, date, text, jsonb);
drop function if exists public.put_plan_sessions(uuid, jsonb, date);
revoke select on public.plan_sessions from authenticated;
commit;
-- 완전히(끝냄·건너뜀 기록이 사라짐 — 백업 먼저, 피리님 확인 뒤에만):
--   alter table public.activities drop column if exists plan_session_id;   -- ④ 완전 되돌리기와 같이
--   drop table if exists public.plan_sessions;
--   drop function if exists runningbom_private.session_json_ok(jsonb);
--   drop function if exists runningbom_private.int_in(text, integer, integer);
