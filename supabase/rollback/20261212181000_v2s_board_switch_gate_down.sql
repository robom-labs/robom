-- 되돌리기: 20261212181000_v2s_board_switch_gate.sql — 정책 하나 · 함수 하나만 지움. 자료는 그대로.
-- 정책을 먼저 지운 뒤 함수를 지움(정책이 함수를 부르므로). 다른 정책 · 함수는 건드리지 않음.
begin;
drop policy if exists posts_board_switch_gate on public.posts;
drop function if exists runningbom_private.posts_board_gate_open();
commit;
