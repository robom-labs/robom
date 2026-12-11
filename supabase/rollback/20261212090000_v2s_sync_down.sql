-- 되돌리기: 20261212090000_v2s_sync.sql — 새 함수 · 정책을 지우고 읽기 권한을 거둠. 표 6개와 그 안 자료 · 스위치 줄(꺼진 채)은 남김.
-- 되돌린 뒤 함수 · 트리거 · 정책 모양은 바탕(next)과 같음. 표는 RLS 켠 채 권한 없음 → 밖에서 못 읽고 못 씀.
begin;
drop function if exists public.sync_pull(timestamptz);
drop function if exists public.split_runs(uuid);
drop function if exists public.merge_runs(uuid, uuid, text);
drop function if exists public.sync_clear_resume(bigint);
drop function if exists public.sync_put_resume(jsonb);
drop function if exists public.sync_put_settings(jsonb);
drop function if exists runningbom_private.sync_settings_ok(jsonb);
drop function if exists public.sync_set_favorite(text, text, boolean);
drop function if exists public.sync_revert_item(text, text);
drop function if exists public.sync_put_item(jsonb);
drop function if exists public.sync_revert_line(text);
drop function if exists public.sync_put_lines(jsonb);
drop function if exists runningbom_private.run_merge_out(public.run_merges);
drop function if exists runningbom_private.sync_resume_out(public.sync_resume);
drop function if exists runningbom_private.sync_item_out(public.sync_items);
drop function if exists runningbom_private.sync_item_snap(public.sync_items);
drop function if exists runningbom_private.sync_line_out(public.sync_lines);
drop function if exists runningbom_private.sync_line_snap(public.sync_lines);
drop function if exists runningbom_private.sync_fail(text);
drop function if exists runningbom_private.sync_blocks_problem(jsonb, integer);
drop function if exists runningbom_private.sync_doc_problem(jsonb, integer, integer);
drop function if exists runningbom_private.sync_ms(bigint);
drop function if exists runningbom_private.sync_id_ok(text);
drop function if exists runningbom_private.sync_limit(text);
drop policy if exists sync_lines_own_read on public.sync_lines;
drop policy if exists sync_items_own_read on public.sync_items;
drop policy if exists sync_favorites_own_read on public.sync_favorites;
drop policy if exists sync_settings_own_read on public.sync_settings;
drop policy if exists sync_resume_own_read on public.sync_resume;
drop policy if exists run_merges_own_read on public.run_merges;
revoke all on public.sync_lines, public.sync_items, public.sync_favorites, public.sync_settings, public.sync_resume, public.run_merges from public, anon, authenticated;
update public.feature_flags set enabled = false, updated_at = now() where key = 'sync.limits' and enabled;
commit;
-- 완전히(기기끼리 맞춘 플랜 · 내 것 · 즐겨찾기 · 설정 · 이어 하기 · 합친 묶음이 사라짐 — 백업 먼저, 피리님 확인 뒤에만):
--   drop table if exists public.run_merges, public.sync_resume, public.sync_settings, public.sync_favorites, public.sync_items, public.sync_lines;
--   delete from public.feature_flags where key = 'sync.limits';
