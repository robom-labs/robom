// 서버 오류 → 화면 한 줄(MASTER_PLAN §15-2: 명사형으로 짧게).
// 서버 규칙(v24_meet_safety runningbom_private.fail): message = 코드(예 ROOM_NOT_OPEN), hint = 화면 한 줄(예 "3명 모이면 열림" — 숫자는 서버 값).
// 옛 서버 함수는 한국어 문장을 message 로 던지거나(도배 막기·규칙 동의) Postgres 코드(22023 등)만 준다 → 아래에서 코드로 바꾼다.
import type { DbError } from "./db";

export type LiveError = { code: string; text: string; hint?: string; raw?: string };

/** 코드별 화면 한 줄. 날짜·숫자처럼 서버가 아는 값이 hint 에 있으면 그것을 쓴다(HINT_FIRST). */
export const ERROR_TEXT: Record<string, string> = {
  AUTH_REQUIRED: "로그인 필요",
  ACCOUNT_NOT_WRITABLE: "계정 확인 필요",
  PROFILE_REQUIRED: "가입 마무리 필요",
  SIGNUP_REQUIRED: "가입 마무리 필요",
  CONSENT_REQUIRED: "필수 동의 필요",
  COMMUNITY_RULES_REQUIRED: "소통 규칙 동의 필요",
  MEET_AGE_REQUIRED: "만 19세부터",
  BIRTH_YEAR_REQUIRED: "출생연도 먼저",
  BIRTH_YEAR_LOCKED: "출생연도 변경 불가 · 고객센터",
  UNDER_14: "만 14세부터",
  RULES_REQUIRED: "규칙 3줄 동의 필요",
  ROOM_NOT_FOUND: "없는 방",
  ROOM_CLOSED: "닫힌 방",
  // 몇 명부터인지는 서버 스위치(meet.room_min_members)가 정한다 → 숫자는 서버 hint 로만(HINT_FIRST).
  ROOM_NOT_OPEN: "인원이 모이면 대화 시작",
  ROOM_NEEDS_3: "인원이 모여야 대화",
  SOLO_RATE_LIMIT: "혼자인 방은 1분에 3개까지",
  NOT_ROOM_MEMBER: "방 멤버만",
  MUTED: "말 막기 중",
  ROOM_BANNED: "이 방 다시 입장 불가",
  LIMIT_CHAT_ROOMS: "톡방 한도 다 참",
  LIMIT_CREW_ROOMS_OWNED: "운영 크루방 한도 다 참",
  ACCOUNT_TOO_NEW: "가입 14일부터",
  LEVEL_OR_RUNS: "Lv.5 또는 기록 10번부터",
  TEMP_TOO_LOW: "러닝 온도 부족",
  RECENT_SANCTION: "최근 90일 제재 기록",
  SANCTIONED: "이용 제한 중",
  MEETUP_TIME_WINDOW: "모이는 시각 05:00~22:00",
  MEETUP_TOO_SOON: "출발 3시간 전까지 열기",
  MEETUP_TOO_FAR: "2주 안 날짜만",
  MEETUP_CAPACITY: "최대 인원 4~30명",
  FEATURE_OFF: "준비 중",
  REPLY_GONE: "지워진 말",
  POLL_TEXT: "투표 제목 60자, 항목 30자까지",
  POLL_TEXT_PRIVATE: "투표에 연락처, 돈 이야기는 빼고",
  POLL_OPTIONS: "서로 다른 항목 2~6개",
  POLL_LIMIT: "투표는 하루 10개까지",
  POLL_CHOICE: "항목 다시 고르기",
  POLL_CLOSED: "끝난 투표",
  POLL_GONE: "없는 투표",
  PHOTO_NOT_FOUND: "사진 다시 고르기",
  PHOTO_TOO_BIG: "너무 큰 사진",
  PHOTO_LIMIT: "사진은 하루 5장까지",
  MEETUP_EDIT_CLOSED: "고치기는 출발 2시간 전까지",
  MEETUP_EDIT_LIMIT: "고치기는 하루 10번까지",
  MEETUP_TITLE: "정모 이름 2~40자",
  MEETUP_TITLE_PRIVATE: "정모 이름에 연락처는 빼고",
  NOT_MEETUP_HOST: "고치기는 정모를 연 사람만",
  SEAT_LEFT: "지금 자리 있음",
  SEAT_ALERT_LIMIT: "자리 알림은 20개까지",
  FRIEND_NOT_FOUND: "친구 추가 안 됨",
  FRIEND_LIMIT: "친구는 300명까지",
  MEETUP_PLACE_NOT_PUBLIC: "공공장소만",
  MEETUP_FULL: "자리 없음",
  MEETUP_JOIN_BANNED: "정모 참석 막힘",
  MEETUP_NOT_OPEN: "참석 마감",
  MEETUP_NOT_FOUND: "없는 정모",
  MEETUP_REJOIN_BLOCKED: "늦은 취소 뒤 다시 참석 불가",
  MEETUP_HOST_LIMIT: "여는 정모 한도",
  MEETUP_NOT_ACTIVE: "끝난 정모",
  HOST_USE_CANCEL: "연 사람은 정모 취소로",
  NOT_HOST: "연 사람만",
  ROOM_MANAGER_REQUIRED: "방장·부방장만",
  ROOM_LEADER_REQUIRED: "방장만",
  ATTENDANCE_TOO_EARLY: "출발 뒤 출석 확인",
  ATTENDANCE_TOO_LATE: "출석 확인 기간 끝",
  ATTENDANCE_INCOMPLETE: "모든 참석자 체크 필요",
  ATTENDANCE_OVERLAP: "참석·노쇼 겹침",
  ATTENDANCE_NOT_MEMBER: "참석자 아님",
  PRAISE_CLOSED: "칭찬 기간 끝",
  PRAISE_NOT_ALLOWED: "함께 뛴 사람만",
  ALREADY_PRAISED: "이미 칭찬함",
  STICKER_LIMIT: "이모티콘 연속 3개까지",
  STICKER_NOT_AVAILABLE: "쓸 수 없는 이모티콘",
  KICK_REASON_REQUIRED: "내보내는 사유 선택",
  CO_LEADER_LIMIT: "부방장 2명까지",
  NEW_LEADER_NOT_ALLOWED: "넘길 수 없는 멤버",
  MESSAGE_NOT_FOUND: "없는 말",
  REPORT_NOT_ALLOWED: "신고 불가",
  REPORT_ALREADY_OPEN: "이미 신고함",
  SANCTION_NOT_FOUND: "없는 제재",
  APPEAL_ALREADY_USED: "이의 신청 1번만",
  APPEAL_NOT_FOUND: "없는 이의 신청",
  NOT_APPEALABLE: "이의 신청 불가",
  PLACE_CATEGORY_NOT_ALLOWED: "공공장소 종류만",
  PLACE_REQUEST_CONTACT: "연락처·링크·주소 없이",
  PLACE_REQUEST_LIMIT: "장소 요청 한도",
  PLACE_NOT_READY: "정모 장소 준비 중 · 추가 요청",
  // v24_meet_admin
  ROOM_TITLE_LENGTH: "방 이름 2~30자",
  ROOM_TEXT_LENGTH: "소개 300자까지",
  ROOM_RULES_LIMIT: "규칙 3줄 · 줄마다 40자",
  INVALID_PACE: "페이스 확인",
  INVALID_REGION: "지역 확인",
  ADMIN_REQUIRED: "운영자만",
  PLACE_REQUEST_NOT_FOUND: "없는 요청 · 이미 처리됨",
  INVALID_COORD: "좌표 확인 · 국내 범위만",
  REASON_REQUIRED: "사유 필요",
  SEVERITY_REQUIRED: "확정 세기 선택",
  REPORT_TARGET_GONE: "대상 없음",
  UNKNOWN_LIMIT: "없는 한도",
  RATE_LIMITED: "잠시 뒤 다시",
  DUPLICATE_MESSAGE: "같은 말 반복 불가",
  NICKNAME_TAKEN: "이미 쓰는 닉네임",
  NICKNAME_INVALID: "2~10자, 한글·영문·숫자만",
  NICKNAME_BANNED: "쓸 수 없는 말",
  NICKNAME_CHANGE_TOO_SOON: "닉네임은 30일에 한 번",
  INVALID_INPUT: "입력 확인",
  NOT_ALLOWED: "권한 없음",
  NETWORK: "연결 끊김 · 다시 시도",
  NOT_CONFIGURED: "서버 연결 준비 중",
  UNKNOWN: "잠시 뒤 다시",
};

/** 서버 hint 에 날짜·온도처럼 그때그때 다른 값이 들어 있는 코드. */
const HINT_FIRST = new Set(["SANCTIONED", "MUTED", "MEETUP_JOIN_BANNED", "TEMP_TOO_LOW", "ROOM_NOT_OPEN", "ROOM_NEEDS_3", "SOLO_RATE_LIMIT", "MEETUP_HOST_LIMIT"]);

/** 옛 함수가 던지는 한국어 문장·영어 문장 → 코드. */
const SENTENCE_CODES: [RegExp, string][] = [
  [/잠시 쉬었다/, "RATE_LIMITED"],
  [/같은 내용|같은 글이 이미/, "DUPLICATE_MESSAGE"],
  [/소통 이용 규칙/, "COMMUNITY_RULES_REQUIRED"],
  [/이미 사용 중인 닉네임/, "NICKNAME_TAKEN"],
  [/만 14세/, "UNDER_14"],
  [/row-level security|permission denied/i, "NOT_ALLOWED"],
  [/authentication required|JWT|not authenticated/i, "AUTH_REQUIRED"],
  [/verified sign-in|이메일 확인 후|account is not writable/i, "ACCOUNT_NOT_WRITABLE"],
  [/report already open/i, "REPORT_ALREADY_OPEN"],
  [/Failed to fetch|NetworkError|network/i, "NETWORK"],
];

export function toLiveError(error: DbError | null | undefined): LiveError | null {
  if (!error) return null;
  const message = (error.message ?? "").trim();
  const head = message.split(/[\s:]/)[0];
  let code = /^[A-Z][A-Z0-9_]{2,40}$/.test(head) && head in ERROR_TEXT ? head : "";
  if (!code && /^[A-Z][A-Z0-9]*_[A-Z0-9_]{1,40}$/.test(head) && message === head) code = head;
  if (!code) code = SENTENCE_CODES.find(([pattern]) => pattern.test(message))?.[1] ?? "";
  if (!code && error.code === "NETWORK") code = "NETWORK";
  if (!code && (error.code === "22023" || error.code === "23514" || error.code === "22P02")) code = "INVALID_INPUT";
  if (!code && error.code === "23505") code = "DUPLICATE_MESSAGE";
  if (!code && (error.code === "42501" || error.code === "PGRST301")) code = "AUTH_REQUIRED";
  if (!code) code = "UNKNOWN";
  const hint = error.hint?.trim() || undefined;
  const text = HINT_FIRST.has(code) && hint ? hint : ERROR_TEXT[code] ?? hint ?? ERROR_TEXT.UNKNOWN;
  return { code, text, hint, raw: message };
}

export const errorText = (code: string) => ERROR_TEXT[code] ?? ERROR_TEXT.UNKNOWN;
