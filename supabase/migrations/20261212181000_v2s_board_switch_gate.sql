-- v2s ⑲ 게시판: 스위치가 꺼져 있으면 게시판 글을 표에서 바로 읽어도 안 보이게(RLS 제한 정책 하나). 더하기만.
--   20261212130000_v2s_board · 20261212180000_v2s_board_post_gone 다음.
--
-- 더하는 것
--   정책 posts_board_switch_gate — posts · SELECT · anon, authenticated · AS RESTRICTIVE(지금 정책들과 AND 로 묶임).
--     board_cat 빈 값(피드 글) → 늘 통과(피드는 그대로).
--     board_cat 있음(게시판 글) → board.enabled 가 켜졌거나 운영(public.is_admin)일 때만 통과 — 게시판 함수의 미리 보기 규칙(board_on)과 같음.
--   함수 runningbom_private.posts_board_gate_open() — 위 규칙(스위치 또는 운영). 정책 안에서 손님(anon)도 부를 수 있게 실행 권한을 줌
--     (public.is_admin 은 anon 실행 권한이 없고, Postgres 는 정책 식을 준비할 때 함수 실행 권한을 보므로 정책에 바로 못 씀).
--     member_can_write 처럼 "정책이 부르는 비공개 도우미" — 인자 없음 · 참/거짓 하나만 돌려줌(자료 없음). runningbom_private 는 API 에 안 열림.
--     이름을 board_* 로 하지 않음: board_* 비공개 도우미는 밖에서 못 부른다는 20261212130000 시험의 약속을 그대로 지키려고.
--     board_* 도우미를 부르지 않음 → 게시판 되돌리기와 상관없이 깨지지 않음.
-- 바꾸지 않는 것: 지금 정책 전부(posts_visible_read · posts_owner_deleted_receipt · posts_own_insert · posts_own_update) · 함수 · 뷰.
--   SECURITY DEFINER 함수(게시판 · 피드 · 신고 · 트리거)는 표 주인으로 돌아 RLS 를 거치지 않음 → 동작 그대로.
--   이 정책은 표를 바로 읽는 길(API select · security_invoker 뷰 public_posts — 이미 피드 글만)에만 걸림.
--   (UPDATE 도 읽는 조건이 있으면 SELECT 정책을 함께 봄 → 스위치가 꺼진 동안 회원이 게시판 글을 표로 바로 고치는 길도 막힘.)
-- 20-S1(인증 게시판)이 board.cert.enabled 용 제한 정책을 따로 하나 더 얹을 예정 — 이 정책과 이름이 겹치지 않게.
-- 되돌리기: supabase/rollback/20261212181000_v2s_board_switch_gate_down.sql (정책 하나 · 함수 하나 지움)
begin;

create or replace function runningbom_private.posts_board_gate_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select runningbom_private.flag_on('board.enabled') or (auth.uid() is not null and public.is_admin());
$$;
revoke all on function runningbom_private.posts_board_gate_open() from public, anon, authenticated;
grant execute on function runningbom_private.posts_board_gate_open() to anon, authenticated;

drop policy if exists posts_board_switch_gate on public.posts;
create policy posts_board_switch_gate on public.posts
  as restrictive for select to anon, authenticated
  using (board_cat is null or (select runningbom_private.posts_board_gate_open()));

commit;
