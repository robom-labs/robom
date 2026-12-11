-- 되돌리기: 20261212100000_v2s_talk_roles.sql — 새 함수 · 트리거를 지우고 pick_successor 를 v24 그대로 되돌림.
-- 되돌린 뒤 함수 · 트리거 · 정책 모양 = 바탕 next 와 같음(시험: supabase/tests/20261212100000_v2s_talk_roles.test.sql 의 "되돌리기" 안내).
-- 가려진 글: 원문을 되돌려 넣고, 옛 방식의 가림(status 'QUARANTINED' — 운영 신고함에서 봄)으로 바꿈 → 가린 글이 다시 드러나지 않음.
-- 남기는 것(지우면 자료가 사라짐): 새 칸 · 제약 · 색인(join_mode · slow_mode_sec · tags · notice_ids · notify_mode · hidden_at · hidden_by —
--   함수 · 트리거가 없어지면 아무 일도 안 함) · runningbom_private 의 새 표 9개(관리 기록 · 요청 · 원문 — API 로 못 읽음) · 스위치 줄(꺼 둠).
begin;

-- 1. 가린 글 → 원문 + 옛 가림
update public.chat_messages c set body = o.body, sticker_id = o.sticker_id, status = 'QUARANTINED'
from runningbom_private.talk_hidden_originals o
where o.message_id = c.id and c.hidden_at is not null;
insert into runningbom_private.review_queue(target_type, target_id, reason)
select 'CHAT', o.message_id, '방장 · 부방장이 가린 글(talk 되돌리기)' from runningbom_private.talk_hidden_originals o
on conflict do nothing;

-- 2. 트리거
drop trigger if exists talk_join_guard on public.chat_members;
drop trigger if exists talk_slow_guard on public.chat_messages;
drop trigger if exists talk_create_guard on public.chat_rooms;

-- 3. 새 함수
drop function if exists public.talk_unread_counts(text[]);
drop function if exists public.talk_badges(text, uuid, uuid[]);
drop function if exists public.talk_room_info(text);
drop function if exists public.talk_mod_log(text, integer, timestamptz);
drop function if exists public.talk_find_rooms(text[], text, integer);
drop function if exists public.talk_list_join_requests(text);
drop function if exists public.talk_meetup_board(uuid);
drop function if exists public.talk_hide_message(uuid, boolean, text);
drop function if exists public.talk_mute(text, uuid, integer, text);
drop function if exists public.talk_kick(text, uuid, text, text);
drop function if exists public.talk_ban(text, uuid, text, text);
drop function if exists public.talk_set_co_leader(text, uuid, boolean);
drop function if exists public.talk_pin_notice(text, uuid, boolean);
drop function if exists public.talk_set_join_mode(text, text);
drop function if exists public.talk_request_join(text, boolean, text);
drop function if exists public.talk_decide_join(text, uuid, boolean);
drop function if exists public.talk_set_slow_mode(text, integer);
drop function if exists public.talk_set_room_tags(text, text[]);
drop function if exists public.talk_set_room_notify(text, text);
drop function if exists public.talk_set_meetup_leader(uuid, uuid, boolean);
drop function if exists public.talk_meetup_checkin(uuid, uuid, boolean);
drop function if exists public.talk_set_meetup_notice(uuid, text);
drop function if exists public.talk_ask_review(uuid, text);
drop function if exists public.talk_answer_leader_offer(text, boolean);
drop function if exists public.admin_talk_reviews(text, integer);
drop function if exists public.admin_decide_talk_review(uuid, boolean, text);
drop function if exists runningbom_private.talk_leader_sweep(timestamptz);
drop function if exists runningbom_private.talk_join_guard();
drop function if exists runningbom_private.talk_slow_guard();
drop function if exists runningbom_private.talk_create_guard();
drop function if exists runningbom_private.talk_can_manage_meetup(uuid, boolean);
drop function if exists runningbom_private.talk_check_target(text, text);
drop function if exists runningbom_private.talk_is_crew(text);
drop function if exists runningbom_private.talk_log(text, uuid, uuid, text, text, text, uuid, uuid);
drop function if exists runningbom_private.talk_co_leader_limit(text);
drop function if exists runningbom_private.talk_limit(text, integer);

-- 4. runningbom_private.pick_successor: v24_meet_safety 그대로(줄 705~714). 권한도 v24 와 같게(서버만).
create or replace function runningbom_private.pick_successor(p_room text, p_except uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id from public.chat_members m
  where m.room_id = p_room and m.user_id <> p_except
    and not runningbom_private.is_sanctioned(m.user_id)
  order by (m.role = 'co_leader') desc,
           case when m.role = 'co_leader' then m.last_active_at end desc nulls last,
           runningbom_private.temp_for(m.user_id) desc, m.joined_at
  limit 1;
$$;
revoke all on function runningbom_private.pick_successor(text, uuid) from public, anon, authenticated;
grant execute on function runningbom_private.pick_successor(text, uuid) to service_role;

-- 5. 스위치는 꺼 둠(줄은 남김)
update public.feature_flags set enabled = false, updated_at = now() where key in ('talk.create_rules', 'talk.leader_succession') and enabled;

commit;
