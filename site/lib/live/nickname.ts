// 닉네임 규칙 한 곳(MASTER_PLAN §15-24). 서버 migration 20261207120000_v24_nickname_unique.sql 과 같은 규칙:
//   같은 닉네임 = 앞뒤 빈칸 없앰 → 한글 조합 정규화(NFC) → 영문 소문자.  "피리" = "피리 ",  "PIRI" = "piri".
//   새 닉네임 = 2~10자, 한글·영문·숫자만(가운데 빈칸·기호 없음), 금지어(사칭 낱말 + 욕설)가 들어 있으면 안 됨.
// 화면은 여기서 먼저 걸러 서버에 덜 묻고, 겹침(이미 쓰는 닉네임)은 서버 nickname_check 만 안다. 저장 때 서버가 다시 확인한다.

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 10;
/** 바꾸기 간격(일). 서버 change_nickname · nickname_guard 와 같음. */
export const NICKNAME_CHANGE_DAYS = 30;

/** 서버 runningbom_private.nickname_banned 와 같은 목록(정규화한 이름 안에 들어 있으면 금지). 통합 시험이 서버와 같은지 본다. */
export const NICKNAME_BANNED = [
  "로봄", "러닝봄", "운영자", "운영진", "운영팀", "관리자", "공식", "고객센터", "admin", "robom", "runningbom", "operator",
  "시발", "씨발", "씨팔", "시팔", "병신", "븅신", "좆", "존나", "개새", "새끼", "썅", "지랄", "염병", "미친놈", "미친년",
  "느금", "니미", "엠창", "섹스", "보지", "자지", "창녀", "fuck", "shit", "bitch", "porn", "sex",
] as const;

/** 저장할 모양: 앞뒤 빈칸 없앰 + NFC(대소문자는 쓴 그대로). */
export function cleanNickname(value: string): string {
  return value.replace(/^\s+|\s+$/gu, "").normalize("NFC");
}

/** 같은 닉네임인지 볼 때 쓰는 열쇠(서버 profiles.nickname_norm 과 같음). */
export function normalizeNickname(value: string): string {
  return cleanNickname(value).toLowerCase();
}

export function sameNickname(a: string, b: string): boolean {
  return normalizeNickname(a) === normalizeNickname(b);
}

/** 화면에서 바로 알 수 있는 것만: 규칙 어김(invalid) · 금지어(banned). 통과면 null(겹침은 서버에 물어야 앎). */
export function nicknameRuleProblem(value: string): "invalid" | "banned" | null {
  const clean = cleanNickname(value);
  const length = Array.from(clean).length;
  if (length < NICKNAME_MIN || length > NICKNAME_MAX || !/^[가-힣A-Za-z0-9]+$/u.test(clean)) return "invalid";
  const key = clean.toLowerCase();
  if (NICKNAME_BANNED.some((word) => key.includes(word))) return "banned";
  return null;
}

/** 확인 한 번의 결과. limited = 너무 자주 눌러 잠깐 막힘, error = 연결 실패. */
export type NicknameVerdict = "ok" | "taken" | "invalid" | "banned" | "limited" | "error";
/** 칸 상태: idle = 아직 확인 안 함(또는 확인 뒤 글자를 바꿈), checking = 묻는 중. race = 저장 때 남이 먼저 가져감. */
export type NicknameStatus = "idle" | "checking" | NicknameVerdict | "race";

export const NICKNAME_TEXT: Record<NicknameStatus, string> = {
  idle: "중복 확인을 눌러 주세요",
  checking: "확인하고 있어요",
  ok: "쓸 수 있는 닉네임",
  taken: "이미 쓰는 닉네임",
  invalid: "2~10자, 한글·영문·숫자만",
  banned: "쓸 수 없는 말",
  limited: "잠깐 뒤 다시 · 너무 자주 확인함",
  error: "확인 실패 · 잠시 뒤 다시",
  race: "방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로",
};

/** 결과 한 줄의 색: 초록(ok) · 빨강(겹침·규칙·금지어·먼저 가져감) · 보통. */
export function nicknameTone(status: NicknameStatus): "ok" | "bad" | "plain" {
  if (status === "ok") return "ok";
  if (status === "taken" || status === "invalid" || status === "banned" || status === "race") return "bad";
  return "plain";
}

/** 미리 보기(서버 값 없는 빌드·로그인 전 설정): 이미 쓰는 닉네임 흉내. 예시 러너 피리 · 시험 이름. */
export const PREVIEW_TAKEN_NICKNAMES = ["피리", "시험러너비", "러너", "runner"] as const;

export function previewNicknameVerdict(value: string, mine?: string | null): NicknameVerdict {
  const problem = nicknameRuleProblem(value);
  if (problem) return problem;
  const key = normalizeNickname(value);
  if (mine && normalizeNickname(mine) === key) return "ok";
  return PREVIEW_TAKEN_NICKNAMES.some((name) => normalizeNickname(name) === key) ? "taken" : "ok";
}

/** 다음 바꿀 수 있는 날(서울 날짜) → "2027. 1. 6". */
export function nicknameDateText(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00+09:00` : iso) : iso;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date);
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return `${pick("year")}. ${pick("month")}. ${pick("day")}`;
}
