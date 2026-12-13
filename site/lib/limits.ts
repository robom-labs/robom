// ㉒ 22-W1: 고객센터 "이용 한도가 있나요?"에 적는 숫자는 여기 한 곳에서만 읽는다(약관 제11조 ⑥ 은 숫자 없이 "고객센터에 적음" — 숫자가 적히는 곳은 여기뿐).
// 지금(LIMITS_FREE_OPEN = false) = 운영 서버 값(supabase/migrations 가운데 가장 늦은 값):
//   plan_limits 무료 행 — 20261207100000_v24_meet_safety.sql:88-89(chat_rooms 3 · crew_rooms_owned 1)
//   meetups_hosting 3 — 처음 값은 같은 파일 :90 의 2. 서버 방이 DB 적용(A회차) 끝에 약관 v1("동시에 여는 정모 3개까지")에 맞춰 3으로 올린다(총괄 12/14).
//   그 마이그레이션이 이 PR 보다 먼저 들어가야 시험(tests/free-notice.test.mjs — 가장 늦은 마이그레이션 값과 비교)이 맞는다.
//   톡 30초 6개 — 20261018090407_member_chat_automation.sql:96-97(guard_social_insert)
//   피드 글 1분 3 · 하루 30 · 댓글 1분 10 · 하루 200 — 20261210090500_ov13_feed.sql:80-83 · 169-172
// plan_limits 는 무료 · 패스 행이 따로라(30 · 5 · 7) 지금은 "요금과 상관없이 모두에게 같게" 줄을 쓰지 않는다.
// 켜는 날(서버 launch.free_open 을 켜는 날 · REVISION §65-1 나 · §65-2) = LIMITS_FREE_OPEN 한 줄을 true 로: ㉒ 값(7 · 100 · 5) + 그 줄.
// tests/free-notice.test.mjs 가 지금 값을 마이그레이션 글에서 다시 읽어 맞춰 본다(화면과 서버가 어긋나지 않게).

/** 켜는 날 갈래 하나. 서버 스위치 launch.free_open 을 켜는 날 true 로 바꾼다(그 전에는 false). */
export const LIMITS_FREE_OPEN = false;

/** plan_limits 열쇠마다 숫자. now = 지금 운영 무료 행 · open = ㉒ 값(§65-1 나). */
export const ROOM_LIMITS = {
  now: { meetupsHosting: 3, chatRooms: 3, crewRoomsOwned: 1 },
  open: { meetupsHosting: 7, chatRooms: 100, crewRoomsOwned: 5 },
} as const;

/** 올리는 속도(서버 트리거 · 두 갈래 같음 — 요금과 상관없는 값). */
export const RATE_LIMITS = {
  chat: { seconds: 30, count: 6 },
  post: { perMinute: 3, perDay: 30 },
  comment: { perMinute: 10, perDay: 200 },
} as const;

export type LimitRow = { label: string; value: string };

/** 고객센터에 적는 줄. freeOpen = 켜는 날 갈래(시험이 두 갈래를 다 본다). */
export function helpLimitRows(freeOpen: boolean = LIMITS_FREE_OPEN): readonly LimitRow[] {
  const rooms = freeOpen ? ROOM_LIMITS.open : ROOM_LIMITS.now;
  return [
    { label: "동시에 여는 정모", value: `${rooms.meetupsHosting}개` },
    { label: "들어갈 수 있는 톡방", value: `${rooms.chatRooms}개 · 공식 동네방은 한도 밖` },
    { label: "운영할 수 있는 크루방", value: `${rooms.crewRoomsOwned}개` },
    { label: "톡 보내기", value: `${RATE_LIMITS.chat.seconds}초에 ${RATE_LIMITS.chat.count}개` },
    { label: "피드 글", value: `1분에 ${RATE_LIMITS.post.perMinute}개 · 하루 ${RATE_LIMITS.post.perDay}개` },
    { label: "댓글", value: `1분에 ${RATE_LIMITS.comment.perMinute}개 · 하루 ${RATE_LIMITS.comment.perDay}개` },
  ];
}

/** 켜는 날에만 붙는 한 줄(약관 제11조 ⑥ 과 같은 뜻). 지금은 null(안 보임). */
export function helpLimitsSameLine(freeOpen: boolean = LIMITS_FREE_OPEN): string | null {
  return freeOpen ? "요금과 상관없이 모두에게 같게 적용하는 한도예요." : null;
}
