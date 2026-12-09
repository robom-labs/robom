-- 되돌리기 ④ 20261210090300_ov13_activities_log — 기록 적기 서버 함수·연결 검사 끄기. 적힌 기록·새 열은 남김(앱은 새 열을 모름 → 영향 없음).
begin;
drop function if exists public.log_run(jsonb);
drop function if exists public.update_run(uuid, jsonb);
drop function if exists public.delete_run(uuid);
drop function if exists runningbom_private.run_input_ok(jsonb);
drop trigger if exists activities_link_guard on public.activities;
drop function if exists runningbom_private.activity_link_guard();
commit;
-- 완전히(파일 요약 기록의 출처 표시가 바뀌고 새 열 값이 사라짐 — 백업 먼저):
--   update public.activities set source = 'SELF_LOGGED' where source = 'FILE_IMPORT';
--   alter table public.activities drop constraint if exists activities_source_check;
--   alter table public.activities add constraint activities_source_check check (source in ('COACH_COMPLETED', 'HEALTH_LINKED', 'SELF_LOGGED', 'CREW_ATTENDANCE'));
--   drop index if exists public.activities_user_import_hash; drop index if exists public.activities_plan_session_idx;
--   alter table public.activities drop column if exists duration_sec, drop column if exists avg_pace_sec, drop column if exists feel,
--     drop column if exists note, drop column if exists title, drop column if exists plan_session_id, drop column if exists place_id,
--     drop column if exists avg_hr, drop column if exists max_hr, drop column if exists elevation_gain_m, drop column if exists cadence_spm,
--     drop column if exists file_kind, drop column if exists import_hash, drop column if exists updated_at;
