-- 되돌리기: 20261214090000_v2s_meet_hosting_free3.sql — 정모 동시 열기 무료 한도를 3 → 2 로. 지금 값이 3 일 때만(관리자가 따로 바꾼 값은 그대로).
-- 줄은 지우지 않음(v24 가 만든 줄). 이미 3개를 열어 둔 무료 회원의 정모는 그대로 두고, 새로 열 때만 2개에서 막힘.
begin;
update public.plan_limits set free_limit = 2 where key = 'meetups_hosting' and free_limit = 3;
commit;
