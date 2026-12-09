-- 되돌리기 ⑤ 20261210090400_ov13_my_races — 서버 함수·읽기 끄기(고른 대회는 남김).
begin;
drop function if exists public.save_my_race(text, jsonb);
drop function if exists public.remove_my_race(text);
revoke select on public.my_races from authenticated;
commit;
-- 완전히(고른 대회가 사라짐 — 백업 먼저): drop table if exists public.my_races; delete from public.plan_limits where key = 'my_races';
