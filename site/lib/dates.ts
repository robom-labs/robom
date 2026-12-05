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

export function daysUntil(iso: string, todayIso: string) {
  return dayNumber(iso) - dayNumber(todayIso);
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

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function monthLabel(key: string) {
  return `${key.slice(0, 4)}년 ${Number(key.slice(5, 7))}월`;
}
