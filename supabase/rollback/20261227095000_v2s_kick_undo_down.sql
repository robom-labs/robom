-- 20261227095000 되돌리기. 기다리던 알림을 먼저 보내고 지움. 내보낸 것과 막은 것은 그대로 남음.
begin;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'runningbom-kick-notify';
  end if;
end $$;
select runningbom_private.kick_notify_sweep(now() + interval '1 day');
drop trigger if exists room_exit_returned on public.chat_members;
drop function if exists public.kick_with_undo(text, uuid, text, text), public.undo_kick(uuid), public.my_room_exits(), public.hide_room_exit(uuid, boolean);
drop function if exists runningbom_private.kick_notify_sweep(timestamptz), runningbom_private.room_exit_returned();
drop table if exists runningbom_private.room_kick_undo, runningbom_private.room_exit_marks;
drop index if exists public.chat_room_actions_kicked_idx;
delete from public.feature_flags where key = 'talk.kick_hide';
commit;
