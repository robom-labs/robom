-- v2s 정모 동시 열기 무료 한도 2 → 3 (약관 v1 이 약속한 숫자와 맞춤) — 더하기만
--
-- 한도표 public.plan_limits 의 줄 하나(key 'meetups_hosting')의 free_limit 값만 바꿈. 함수 · 표 · 칸 · 정책은 그대로.
--   - 지금 값이 2 일 때만 3 으로(다시 돌려도 같음 · 관리자가 따로 바꾼 값은 그대로 · 낮추는 일 없음).
--   - 줄이 없으면(v24 를 건너뛴 곳) v24 와 같은 모양으로 넣음: ('meetups_hosting', 3, 7, '동시에 여는 정모'). 있으면 그대로.
--   - 프리미엄(pass_limit 7)은 안 건드림.
-- runningbom_private.limit_for 의 대신 값(줄이 없을 때만 쓰는 무료 2)은 그대로 둠 — 이 파일 뒤에는 줄이 늘 있어서 안 쓰임.
-- 회원에게 유리한 쪽으로만 바뀜: 이미 연 정모 · 참석 · 기록은 그대로.
-- 되돌리기: supabase/rollback/20261214090000_v2s_meet_hosting_free3_down.sql
begin;

update public.plan_limits set free_limit = 3 where key = 'meetups_hosting' and free_limit = 2;

insert into public.plan_limits(key, free_limit, pass_limit, label) values
  ('meetups_hosting', 3, 7, '동시에 여는 정모')
on conflict (key) do nothing;

commit;
