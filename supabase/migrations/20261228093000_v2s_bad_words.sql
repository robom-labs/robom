-- 막는 말을 톡, 정모, 게시판이 같은 목록으로 봄. 더하기만: 있던 글은 다시 보지 않음(새로 쓰거나 바꿀 때만).
--   목록 = 아래 정해 둔 말 + 운영자가 더한 말(runningbom_private.board_banned_words). 띄어 쓴 두 낱말이 이어져 걸리지 않게 빈칸은 살려 둠.
--   걸리는 곳: 톡(이모티콘은 아님), 톡방 이름과 소개와 규칙, 정모 이름과 소개, 지도에서 고른 곳의 이름과 눈에 띄는 것, 게시판.
--   오류: BANNED_WORD. 정모 장소 이름이 누구의 집이면 PIN_LABEL_PRIVATE, 눈에 띄는 것이면 PIN_HINT_PRIVATE.
-- 멈춤 스위치 talk.word_filter_off(처음은 꺼짐 = 막음). 켜면 톡과 정모는 그대로 보내지고 게시판은 운영자가 더한 말만 봄.
-- 먼저 있어야 하는 것: 20261212190000. 20261227* 와는 어느 쪽이 먼저여도 됨.
-- 되돌리기: supabase/rollback/20261228093000_v2s_bad_words_down.sql
begin;

insert into public.feature_flags(key, enabled, payload) values
  ('talk.word_filter_off', false, '{"note":"켜면 톡, 정모, 게시판의 막는 말을 멈춤. 멀쩡한 말이 막힐 때만"}') on conflict (key) do nothing;

-- 견줄 모양: 소문자, NFC, 안 보이는 글자와 한글 사이 기호 뺌. 빈칸은 하나로만 줄임. 사이트 lib/live/bad-words.ts 의 wordNorm 과 같음.
create or replace function runningbom_private.word_norm(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(lower(normalize(coalesce(p, ''), NFC)), '[\u200b-\u200f\u2060\ufeff\u00ad]', '', 'g'), '\s+', ' ', 'g'),
                        '([가-힣ㄱ-ㅎ])[^가-힣ㄱ-ㅎㅏ-ㅣa-z0-9 ]{1,3}(?=[가-힣ㄱ-ㅎ])', '\1', 'g');
$$;

-- 정해 둔 말. 사이트의 BAD_WORD_PATTERNS 와 한 글자도 다르면 안 됨(site/tests/bad-words.test.mjs 가 견줌).
create or replace function runningbom_private.bad_word_patterns() returns text[]
language sql immutable set search_path = '' as $$
  select array[
-- 목록 시작
    '씨[0-9]?발(?!목|바닥|가락|톱|뒤꿈치|등(?!신)|볼|걸음|자국|사이즈|끝|표|휘|견|행|전|송|급|언|대식|디딤|차|(이|은|을|도|만)? ?(아프|아파|아픈|저리|저려|시려|부었|붓|커요|작아|편해|불편))',
    '(^|[^가-힣0-9]|(^|[^가-힣])(아+|하+|와|야|진짜|개|이런|에이))시발(?!점|역|택시|지|목|바닥|가락|톱|뒤꿈치|등(?!신)|볼|걸음|자국|사이즈|끝|표|휘|견|행|전|송|급|언|대식|디딤|차| ?(열차|버스|노선|시각|시간))',
    '(^|[^가-힣])(아+|와|야|진짜|개|이런)?씨팔(?!꿈치|목|뚝|굽)',
    '(^|[^가-힣0-9])시팔(?!꿈치|목|뚝|굽|당|공|달|각|경|월)',
    'ㅅㅂ|ㅆㅂ|ㅆ발|ㅄ',
    '(^|[^가-힣]|개|이런|진짜)병신(?!고|경|청|호|약|체|년)',
    '븅신',
    '좆|썅|엠창|느금마|니미럴|니애미|창녀',
    '지랄(?!탄)',
    '미친 ?(놈|년(?!도|간))',
    '(^|[^가-힣]|개)존나',
    '(^|[^가-힣])염병',
    '개새끼(?!발|손)|새끼야(?!옹)',
    '(^|[^가-힣])개새([^가-힣]|$)',
    '(^|[^가-힣])(이|그|저|애|미친|이런|저런|쌍) ?새끼(?! ?(발|손|줄|고양|강아|오리|거북|곰|사슴|토끼|말|돼지|염소|양|새|두루미|펭귄))',
    '(^|[^에서들])섹스(?!폰)',
    'f+u+c+k|bitch',
    '(^|[^a-z])(bull)?shit(?!ake)',
    '(^|[^a-z])porn',
    '(^|[^a-z])sex([^a-z]|$)'
-- 목록 끝
  ]::text[];
$$;
create or replace function runningbom_private.bad_word_base(p text) returns boolean
language sql immutable set search_path = '' as $$
  select exists (select 1 from (select runningbom_private.word_norm(p) as n) x, unnest(runningbom_private.bad_word_patterns()) r where x.n ~ r);
$$;

-- 운영자가 더한 말. 빈칸을 살린 채로 견줌.
create or replace function runningbom_private.bad_word(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p, '') <> '' and not runningbom_private.flag_on('talk.word_filter_off')
     and (runningbom_private.bad_word_base(p)
       or exists (select 1 from runningbom_private.board_banned_words w where position(w.word in runningbom_private.word_norm(p)) > 0));
$$;

-- 누구의 집이라고 적은 이름. 집결지, 꽃집 앞, 우리집식당은 지나감.
create or replace function runningbom_private.place_is_home(p text) returns boolean
language sql immutable set search_path = '' as $$
  select n ~ '(^|[^가-힣])(우리|저희|내|제|나의|울|친구|남친|여친|남자 ?친구|여자 ?친구|부모님|언니|오빠|누나|동생|방장|크루장|모임장|회원)(님|이|들)?(네|의)? ?(집|자취방|자취집|원룸|투룸|오피스텔|빌라|아파트|숙소|방)($|[^가-힣]|앞|옆|뒤|근처|에서|에|으로|로|입구|마당|현관|주차장|거실|안)'
      or n ~ '^ ?(집|자취방|본가|원룸) ?(앞|옆|뒤|근처|에서|입구|마당|현관)? ?$'
      or n ~ '(^|[^가-힣])자취(방|집)'
    from (select runningbom_private.word_norm(p) as n) x;
$$;

create or replace function runningbom_private.talk_words() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.sticker_id is null and runningbom_private.bad_word(new.body) then perform runningbom_private.fail('BANNED_WORD', '보낼 수 없는 말이 있어요'); end if;
  return new;
end $$;
drop trigger if exists meet_talk_words on public.chat_messages;
create trigger meet_talk_words before insert on public.chat_messages for each row execute function runningbom_private.talk_words();

create or replace function runningbom_private.meetup_words() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o public.meetups%rowtype;
begin
  if tg_op = 'UPDATE' then o := old; end if;
  if (new.title is distinct from o.title and runningbom_private.bad_word(new.title))
     or (new.description is distinct from o.description and runningbom_private.bad_word(new.description))
     or (new.pin_label is distinct from o.pin_label and runningbom_private.bad_word(new.pin_label))
     or (new.pin_hint is distinct from o.pin_hint and runningbom_private.bad_word(new.pin_hint)) then
    perform runningbom_private.fail('BANNED_WORD', '보낼 수 없는 말이 있어요');
  end if;
  if new.pin_label is distinct from o.pin_label and runningbom_private.place_is_home(new.pin_label) then
    perform runningbom_private.fail('PIN_LABEL_PRIVATE', '공공장소 이름만(집 X)');
  end if;
  if new.pin_hint is distinct from o.pin_hint and runningbom_private.place_is_home(new.pin_hint) then
    perform runningbom_private.fail('PIN_HINT_PRIVATE', '공공장소 설명만(집 X)');
  end if;
  return new;
end $$;
drop trigger if exists meetups_vz_words on public.meetups;
create trigger meetups_vz_words before insert or update of title, description, pin_label, pin_hint on public.meetups
  for each row execute function runningbom_private.meetup_words();

create or replace function runningbom_private.room_words() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o public.chat_rooms%rowtype;
begin
  if tg_op = 'UPDATE' then o := old; end if;
  if (new.title is distinct from o.title and runningbom_private.bad_word(new.title))
     or (new.description is distinct from o.description and runningbom_private.bad_word(new.description))
     or (new.rules is distinct from o.rules and runningbom_private.bad_word(new.rules)) then
    perform runningbom_private.fail('BANNED_WORD', '보낼 수 없는 말이 있어요');
  end if;
  return new;
end $$;
drop trigger if exists meet_room_words on public.chat_rooms;
create trigger meet_room_words before insert or update of title, description, rules on public.chat_rooms for each row execute function runningbom_private.room_words();

-- 게시판도 같은 목록. 운영자가 더한 말을 보던 것은 그대로.
create or replace function runningbom_private.board_has_banned(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p is not null and (runningbom_private.bad_word(p)
    or exists (select 1 from runningbom_private.board_banned_words w where position(w.word in runningbom_private.board_norm(p)) > 0));
$$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'runningbom_private'::regnamespace
             and p.proname in ('word_norm', 'bad_word_patterns', 'bad_word_base', 'bad_word', 'place_is_home', 'talk_words', 'meetup_words', 'room_words', 'board_has_banned') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

commit;
