-- 20261228093000 되돌리기. 게시판은 운영자가 더한 말만 보던 때로 돌아감.
begin;
drop trigger if exists meet_talk_words on public.chat_messages;
drop trigger if exists meetups_vz_words on public.meetups;
drop trigger if exists meet_room_words on public.chat_rooms;
create or replace function runningbom_private.board_has_banned(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p is not null and exists (select 1 from runningbom_private.board_banned_words w
                                    where position(w.word in runningbom_private.board_norm(p)) > 0);
$$;
revoke all on function runningbom_private.board_has_banned(text) from public, anon, authenticated;
drop function if exists runningbom_private.talk_words();
drop function if exists runningbom_private.meetup_words();
drop function if exists runningbom_private.room_words();
drop function if exists runningbom_private.bad_word(text);
drop function if exists runningbom_private.bad_word_base(text);
drop function if exists runningbom_private.bad_word_patterns();
drop function if exists runningbom_private.place_is_home(text);
drop function if exists runningbom_private.word_norm(text);
delete from public.feature_flags where key = 'talk.word_filter_off';
commit;
