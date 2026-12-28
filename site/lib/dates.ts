// 날짜 계산과 한국어 표시. 정적 페이지라 서버 렌더는 자료 기준일을, 브라우저는 오늘을 쓴다.
const DAY = 86_400_000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** "2027-03-21" → 그날 0시(한국 시간)의 UTC 밀리초. 시간대에 흔들리지 않게 UTC로만 계산한다. */
export function dayNumber(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY;
}

/** 지금 한국 날짜를 "YYYY-MM-DD"로 돌려준다. */
export function todayInKorea(now: Date = new Date()) {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}

/** 날 번호(dayNumber) → "YYYY-MM-DD". */
export function isoOfDay(day: number) {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

/** 날짜에 n일 더하기. */
export function addDaysIso(iso: string, n: number) {
  return isoOfDay(dayNumber(iso) + n);
}

// ── 달력 주 (모든 화면 공통: 한 주는 일요일 ~ 토요일, REVISION §48 1절) ──

/** 그 날이 든 달력 주의 일요일. */
export function weekSunday(iso: string) {
  return isoOfDay(dayNumber(iso) - sundayIndex(iso));
}

/** 그 날이 든 달력 주의 토요일. */
export function weekSaturday(iso: string) {
  return isoOfDay(dayNumber(iso) - sundayIndex(iso) + 6);
}

/** start 가 든 달력 주를 1주차로 셀 때 iso 는 몇 주차인지(달력 주 기준, 금요일에 시작하면 그 주 금·토가 1주차). */
export function calendarWeekNumber(start: string, iso: string) {
  return Math.floor((dayNumber(weekSunday(iso)) - dayNumber(weekSunday(start))) / 7) + 1;
}

/** 요일 글자(일 = 0 … 토 = 6) — 달력 머리줄 순서. 토요일은 파랑, 일요일은 빨강으로 칠한다(dayTone). */
export const SUNDAY_FIRST = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 요일 색 이름: 일요일 "sun"(빨강) · 토요일 "sat"(파랑) · 그 밖 "". */
export function dayTone(sundayIdx: number): "sun" | "sat" | "" {
  return sundayIdx === 0 ? "sun" : sundayIdx === 6 ? "sat" : "";
}

/** 가입·설정에 저장된 요일 번호(월 = 0 … 일 = 6)를 달력 칸 번호(일 = 0 … 토 = 6)로. 저장된 값은 그대로 둔다. */
export const mondayToSunday = (mondayIdx: number) => (mondayIdx + 1) % 7;
/** 달력 칸 번호(일 = 0)를 저장 번호(월 = 0)로. */
export const sundayToMonday = (sundayIdx: number) => (sundayIdx + 6) % 7;

export function daysUntil(iso: string, todayIso: string) {
  return dayNumber(iso) - dayNumber(todayIso);
}

/** "…T16:00:00+09:00" 의 시각 "16:00". 날짜만 있으면 "". */
const clockOf = (iso: string) => (iso.length > 10 ? iso.slice(11, 16) : "");

/**
 * 접수가 끝났나 · 아직 안 열렸나. now 는 오늘 날짜("2026-12-28")거나 지금 시각("2026-12-28T17:30", 한국).
 * 시각까지 주면 그날 안에서도 본다: 16시에 끝난 접수가 밤까지 "오늘 마감"으로 남지 않게. 마감 시각이 0시(시각을 모름)면 날짜만 본다.
 */
export function regClosed(close: string, now: string) {
  const left = daysUntil(close, now), at = clockOf(close), clock = clockOf(now);
  return left < 0 || (left === 0 && clock !== "" && at !== "" && at !== "00:00" && clock > at);
}
export function regNotOpen(open: string, now: string) {
  const left = daysUntil(open, now), clock = clockOf(now);
  return left > 0 || (left === 0 && clock !== "" && clock < clockOf(open));
}

export function dday(iso: string, todayIso: string) {
  const left = daysUntil(iso, todayIso);
  if (left === 0) return "D-DAY";
  return left > 0 ? `D-${left}` : `D+${-left}`;
}

export function weekday(iso: string) {
  return WEEKDAYS[new Date(Date.UTC(...ymd(iso))).getUTCDay()];
}

function ymd(iso: string): [number, number, number] {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return [year, month - 1, day];
}

/** "2027-03-21" → "3월 21일(일)" */
export function formatDay(iso: string) {
  const [, month, day] = ymd(iso);
  return `${month + 1}월 ${day}일(${weekday(iso)})`;
}

/** "2027-03-21" → "2027년 3월 21일(일)" */
export function formatFullDay(iso: string) {
  return `${iso.slice(0, 4)}년 ${formatDay(iso)}`;
}

/** "2027-03-21" → "2027.3.21" (좁은 칸의 연도 있는 날짜 · 지난 대회 날) */
export function formatDotDay(iso: string) {
  const [year, month, day] = ymd(iso);
  return `${year}.${month + 1}.${day}`;
}

/** "2027-03-21" → "3.21" (표 안의 짧은 날짜) */
export function formatShortDay(iso: string) {
  const [, month, day] = ymd(iso);
  return `${month + 1}.${day}`;
}

/** "2026-06-01T19:00:00+09:00" → "6월 1일(월) 19:00" */
export function formatDateTime(iso: string) {
  const time = iso.length > 10 ? iso.slice(11, 16) : "";
  return time && time !== "00:00" ? `${formatDay(iso)} ${time}` : formatDay(iso);
}

/** 요일 번호(일 = 0 … 토 = 6). 모든 화면의 주는 일요일~토요일이다(REVISION §48 1절). */
export function sundayIndex(iso: string) {
  return new Date(Date.UTC(...ymd(iso))).getUTCDay();
}

/** 그날이 든 주의 일요일 "YYYY-MM-DD". 주 묶음·주간 거리·연속 주가 모두 이 함수로 주를 나눈다. */
export function sundayOf(iso: string) {
  return new Date((dayNumber(iso) - sundayIndex(iso)) * DAY).toISOString().slice(0, 10);
}

/** 달력·표 머리의 요일 글자(일요일부터). */
export const WEEKDAYS_SUN = WEEKDAYS;

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function monthLabel(key: string) {
  return `${key.slice(0, 4)}년 ${Number(key.slice(5, 7))}월`;
}

/**
 * 정적 HTML 을 그릴 '오늘'(서버 렌더와 첫 하이드레이션이 함께 쓰는 날).
 * 빌드 때 정한 날(NEXT_PUBLIC_BUILD_DAY, vite.config.ts 가 굽는 날 한국 날짜로 넣는다)과 자료 기준일 중 늦은 날이다.
 * 사이트는 3시간마다 다시 구워지므로, 대회 자료를 고치지 않아도 지난 대회는 정적 HTML 에서도 '끝남'이 되고 다가오는 목록에서 빠진다.
 * 빌드 날이 없거나 모양이 틀리면 지금 한국 날짜(now)를 쓴다.
 */
export function pickRenderDay(buildDay: string | undefined, asOf: string, now: string = todayInKorea()) {
  const day = buildDay && /^\d{4}-\d{2}-\d{2}$/.test(buildDay) ? buildDay : now;
  return day > asOf ? day : asOf;
}
