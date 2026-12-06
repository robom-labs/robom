// 미리 보기(예시 러너 "피리") 하나의 시계. 미리 보기 화면의 날짜 글자 · "오늘/내일/어제" · D-day 는 모두 여기서만 정한다.
// 진짜 자료(날씨·대회 목록)는 진짜 오늘을 쓰고, 피리의 이야기(훈련·플랜·기록·모임·톡방·내 정보)는 이 날을 쓴다.
// 이야기 속 이번 주(4주차, 11/30~12/6): 토요일 롱런을 오늘(일)로 옮기고 회복런은 건너뜀 — 플랜 2주차와 같은 방식.
import { daysUntil, weekday } from "./dates";

/** 미리 보기 속 오늘: 2026년 12월 6일 일요일. */
export const PREVIEW_TODAY = "2026-12-06";

const DAY_MS = 86_400_000;

/** "2026-12-06" + n일 */
export function isoPlus(iso: string, days: number) {
  return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + days * DAY_MS).toISOString().slice(0, 10);
}

export const PREVIEW_YESTERDAY = isoPlus(PREVIEW_TODAY, -1);
export const PREVIEW_TOMORROW = isoPlus(PREVIEW_TODAY, 1);

/** 미리 보기 속 오늘의 조각: 12 · 6 · "일" · 요일 번호(월 = 0). */
export const PREVIEW_DAY = {
  iso: PREVIEW_TODAY,
  month: +PREVIEW_TODAY.slice(5, 7),
  day: +PREVIEW_TODAY.slice(8, 10),
  weekday: weekday(PREVIEW_TODAY) as "월" | "화" | "수" | "목" | "금" | "토" | "일",
  /** 월 = 0 … 일 = 6 */
  dow: (new Date(`${PREVIEW_TODAY}T00:00:00Z`).getUTCDay() + 6) % 7,
} as const;

/** 미리 보기 오늘에서 그날까지 남은 날(지난 날은 음수). */
export const previewDaysUntil = (iso: string) => daysUntil(iso, PREVIEW_TODAY);

/** "D-91" · "D-DAY" · "끝남" */
export function previewDday(iso: string) {
  const left = previewDaysUntil(iso);
  return left > 0 ? `D-${left}` : left === 0 ? "D-DAY" : "끝남";
}

/** "12월 6일 일" (칩·짧은 머리) */
export const shortDayLabel = (iso: string) => `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${weekday(iso)}`;
/** "12월 6일 일요일" */
export const longDayLabel = (iso: string) => `${shortDayLabel(iso)}요일`;

/** 톡방 날짜 줄: "오늘 · 12월 6일 일요일" · "어제 · 12월 5일 토요일" · "12월 4일 금요일" */
export function chatDayLabel(iso: string) {
  const left = previewDaysUntil(iso);
  return left === 0 ? `오늘 · ${longDayLabel(iso)}` : left === -1 ? `어제 · ${longDayLabel(iso)}` : longDayLabel(iso);
}
