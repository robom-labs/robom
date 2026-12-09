-- Email remains exclusively in Auth. Public availability never exposes emails.
-- Timestamp matches the applied remote migration history, read back after apply.
create function runningbom_private.nickname_availability(next_nickname text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare chosen text; permitted boolean;
begin
 if next_nickname is null or char_length(next_nickname)>128 then
  return jsonb_build_object('valid',false,'available',false,'nickname','');
 end if;
 chosen:=regexp_replace(trim(pg_catalog.normalize(next_nickname,'NFKC')),'\s+',' ','g');
 permitted:=char_length(chosen) between 2 and 16
  and chosen ~ '^[[:alnum:]_. ]+$'
  and lower(chosen) not in ('관리자','운영자','러닝봄','runningbom','robom','admin','support','operator');
 return jsonb_build_object('valid',permitted,'nickname',chosen,'available',permitted and not exists(
  select 1 from public.profiles p
  where lower(regexp_replace(trim(p.nickname),'\s+',' ','g'))=lower(chosen)
  and p.user_id is distinct from auth.uid()
 ));
end;$$;
revoke all on function runningbom_private.nickname_availability(text) from public;
grant execute on function runningbom_private.nickname_availability(text) to anon,authenticated;

create function public.check_nickname_available(next_nickname text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select runningbom_private.nickname_availability(next_nickname);
$$;
revoke all on function public.check_nickname_available(text) from public;
grant execute on function public.check_nickname_available(text) to anon,authenticated;

-- Keep every legacy handle, but do not require a new runner to enter a second ID.
-- The normalized unique nickname index remains the atomic concurrency authority.
create or replace function public.claim_member_profile(next_handle text,next_nickname text) returns void
language plpgsql security invoker set search_path='' as $$
declare checked jsonb; internal_handle text;
begin
 if not runningbom_private.member_can_write() then raise exception '이메일 확인 후 다시 로그인해 주세요.';end if;
 checked:=runningbom_private.nickname_availability(next_nickname);
 if not (checked->>'valid')::boolean then raise exception '닉네임은 2~16자의 한글·영문·숫자·띄어쓰기·밑줄·마침표로 정해 주세요.';end if;
 if not (checked->>'available')::boolean then raise exception '이미 사용 중인 닉네임이에요.' using errcode='23505';end if;
 internal_handle:=coalesce(nullif(lower(trim(next_handle)),''),'r'||substr(replace(auth.uid()::text,'-',''),1,19));
 insert into public.member_handles(user_id,handle) values(auth.uid(),internal_handle) on conflict(user_id) do nothing;
 insert into public.profiles(user_id,nickname) values(auth.uid(),checked->>'nickname')
 on conflict(user_id) do update set nickname=excluded.nickname,updated_at=now();
 perform public.record_user_consent('COMMUNITY_RULES','2026-10-18','ACCEPTED');
end;$$;
revoke all on function public.claim_member_profile(text,text) from public,anon;
grant execute on function public.claim_member_profile(text,text) to authenticated;

-- No email lookup RPC, new table, auth.users grant, identity reassignment or RLS weakening.
