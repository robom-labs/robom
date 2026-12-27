-- 내 이의 신청 취소, 내가 신고한 것(톡 말, 피드 글, 댓글, 사람)의 상태 읽기. 더하기만(표와 있는 함수는 안 고침).
--   cancel_room_review(action): 운영자가 정하기 전까지만. 취소하면 운영 신고함에서도 빠지고 다시 신청할 수 있음.
--   my_report_states(): 내가 신고한 것만. 말의 내용, 쓴 사람, 정한 사람, 운영 메모는 안 줌.
-- 먼저 있어야 하는 것: 20261212100000. 되돌리기: supabase/rollback/20261227096000_v2s_report_reads_down.sql
begin;

create or replace function public.cancel_room_review(p_action_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q runningbom_private.talk_review_requests%rowtype;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  -- 운영자의 결정(같은 줄을 잠금)과 겹치면 먼저 끝난 쪽을 따름.
  select * into q from runningbom_private.talk_review_requests where action_id = p_action_id and requester_id = v_uid order by created_at desc limit 1 for update;
  if not found then perform runningbom_private.fail('REVIEW_NOT_FOUND', '신청한 적 없음'); end if;
  if q.status <> 'OPEN' then perform runningbom_private.fail('REVIEW_DECIDED', '이미 정해짐'); end if;
  delete from runningbom_private.talk_review_requests where id = q.id;
  delete from runningbom_private.review_queue where target_type = 'TALK_REVIEW' and target_id = q.id;
end $$;

-- kind: CHAT 톡 말, POST 피드 글, COMMENT 댓글, PROFILE 사람. 앞의 셋은 target_id 가 그 글, PROFILE 은 그 사람.
-- state: reviewing 검토 중, done 조치 완료(모두에게 안 보이거나 신고가 확정됨), kept 조치 없음(그대로 둠).
create or replace function public.my_report_states(p_limit integer default 50)
returns table (kind text, target_id uuid, reason text, created_at timestamptz, state text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return query
    select x.kind, x.target_id, x.reason, x.created_at,
           case when x.gone or x.decision = 'ACTIONED' then 'done' when x.decision = 'DISMISSED' then 'kept' else 'reviewing' end
    from (
      select 'CHAT'::text as kind, c.message_id as target_id, c.reason, c.created_at, m.status <> 'ACTIVE' as gone, d.decision::text as decision
      from public.chat_reports c
      join public.chat_messages m on m.id = c.message_id
      -- 내 신고보다 앞선 결정은 내 신고를 본 것이 아님.
      left join runningbom_private.report_decisions d on d.target_type = 'CHAT' and d.target_id = c.message_id and d.decided_at >= c.created_at
      where c.reporter_id = auth.uid()
      union all
      select r.target_type, r.target_id, r.reason, r.created_at,
             case r.target_type when 'POST' then not exists (select 1 from public.posts p where p.id = r.target_id and p.status = 'ACTIVE')
                                when 'COMMENT' then not exists (select 1 from public.comments c where c.id = r.target_id and c.status = 'ACTIVE') else false end,
             r.status
      from public.reports r where r.reporter_id = auth.uid() and r.target_type in ('POST', 'COMMENT', 'PROFILE')
    ) x
    order by x.created_at desc, x.target_id
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

revoke all on function public.cancel_room_review(uuid), public.my_report_states(integer) from public, anon, authenticated;
grant execute on function public.cancel_room_review(uuid), public.my_report_states(integer) to authenticated, service_role;

commit;
