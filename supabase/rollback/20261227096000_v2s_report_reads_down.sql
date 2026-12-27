-- 20261227096000 되돌리기. 함수 둘만 지움(자료는 그대로).
begin;
drop function if exists public.cancel_room_review(uuid), public.my_report_states(integer);
commit;
