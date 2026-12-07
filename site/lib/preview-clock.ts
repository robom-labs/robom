// 미리 보기(예시 러너 "피리") 하나의 시계. 미리 보기 화면의 날짜 글자 · "오늘/내일/어제" · D-day 는 모두 여기서만 정한다.
// 피리의 이야기(훈련·플랜·기록·모임·톡방·내 정보)는 2026-12-06(일)을 '오늘'로 써 두었다(PREVIEW_ANCHOR, "이야기 날짜").
// 화면은 진짜 오늘(한국 시간)에 맞춰 이야기 날짜를 모두 같은 날수(offset = 진짜 오늘 − 12/6)만큼 민다:
//   · 오늘은 늘 롱런 90분 날, 이번 주 숫자·안 읽은 톡·"오늘/내일/N일 뒤"는 오늘에서 떨어진 날수 그대로.
//   · 요일 이름은 민 날짜에서 다시 계산한다(12/7 이면 이야기 속 "토→일 옮김"이 "일→월 옮김").
//   · 진짜 자료(대회 날짜·날씨·대회 목록)는 밀지 않는다 → 내 대회 D-day 는 진짜(12/6 D-91, 12/7 D-90 …).
// 정적 페이지라 서버 렌더와 첫 하이드레이션은 PREVIEW_ANCHOR(offset 0)로 그리고, 브라우저에서 진짜 오늘로 다시 그린다
// (lib/use-preview-clock, useSyncExternalStore — 하이드레이션 어긋남 없음). 시험은 previewClock(날짜)로 날을 넣는다.
import { daysUntil, weekday } from "./dates";

/** 이야기를 써 둔 날: 2026년 12월 6일 일요일. 이야기 자료의 날짜는 모두 이날 기준이다. */
export const PREVIEW_ANCHOR = "2026-12-06";

/** 미리 보기 기기(갤럭시 워치)가 마지막으로 가져온 때: 이야기 날 오후 2:00. 기록·설정·분석이 이 하나를 쓴다. */
export const PREVIEW_SYNC = { device: "갤럭시 워치", at: `${PREVIEW_ANCHOR}T14:00:00+09:00` } as const;

/** 가져온 때 글자(미리 보기): "오늘 오후 2:00 가져옴" · "어제 …" · "12월 5일 …". today 는 같은 시계의 오늘. */
export function syncAtText(iso: string, today: string) {
  const day = iso.slice(0, 10);
  const [hour, minute] = [Number(iso.slice(11, 13)), Number(iso.slice(14, 16))];
  const time = `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
  const when = day === today ? "오늘" : day === isoPlus(today, -1) ? "어제" : `${+day.slice(5, 7)}월 ${+day.slice(8, 10)}일`;
  return `${when} ${time} 가져옴`;
}

const DAY_MS = 86_400_000;

/** "2026-12-06" + n일 */
export function isoPlus(iso: string, days: number) {
  return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + days * DAY_MS).toISOString().slice(0, 10);
}

export type Weekday = "월" | "화" | "수" | "목" | "금" | "토" | "일";
/** 월 = 0 … 일 = 6 */
export const dowOf = (iso: string) => (new Date(`${iso.slice(0, 10)}T00:00:00Z`).getUTCDay() + 6) % 7;

/** 진짜 오늘에서 이야기를 미는 날수(12/6 앞이면 0 — 이야기보다 이른 날은 없다). */
export function previewOffset(today: string) {
  return Math.max(0, daysUntil(today, PREVIEW_ANCHOR));
}

/** "12월 6일 일" (칩·짧은 머리) — 진짜 날짜를 받는다. */
export const shortDayLabel = (iso: string) => `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${weekday(iso)}`;
/** "12월 6일 일요일" */
export const longDayLabel = (iso: string) => `${shortDayLabel(iso)}요일`;

export type PreviewClock = {
  /** 미리 보기 속 오늘(진짜 오늘, 이야기보다 이르면 12/6). */
  today: string;
  /** 이야기 날짜를 미는 날수. */
  offset: number;
  /** 이야기 날짜(12/6 기준) → 화면에 보일 날짜. "2026-12-03" → 오늘이 12/7 이면 "2026-12-04". 시각이 붙어 있으면 그대로 둔다. */
  at: (storyIso: string) => string;
  yesterday: string;
  tomorrow: string;
  /** 오늘의 조각: 12 · 7 · "월" · 요일 번호(월 = 0). */
  day: { iso: string; month: number; day: number; weekday: Weekday; dow: number };
  /** 오늘에서 그날(진짜 날짜)까지 남은 날(지난 날은 음수). */
  daysUntil: (iso: string) => number;
  /** "D-90" · "D-DAY" · "끝남" (진짜 날짜) */
  dday: (iso: string) => string;
  /** 이야기 날짜의 화면 요일("월"). */
  weekdayOf: (storyIso: string) => Weekday;
};

const CACHE = new Map<string, PreviewClock>();

/** 그날의 미리 보기 시계. 인자 없이 부르면 이야기를 써 둔 날(서버 렌더·시험 기본값). */
export function previewClock(today: string = PREVIEW_ANCHOR): PreviewClock {
  const offset = previewOffset(today);
  const key = String(offset);
  const hit = CACHE.get(key);
  if (hit) return hit;
  const iso = isoPlus(PREVIEW_ANCHOR, offset);
  const at = (storyIso: string) => (offset ? isoPlus(storyIso, offset) + storyIso.slice(10) : storyIso);
  const left = (target: string) => daysUntil(target, iso);
  const clock: PreviewClock = {
    today: iso,
    offset,
    at,
    yesterday: isoPlus(iso, -1),
    tomorrow: isoPlus(iso, 1),
    day: { iso, month: +iso.slice(5, 7), day: +iso.slice(8, 10), weekday: weekday(iso) as Weekday, dow: dowOf(iso) },
    daysUntil: left,
    dday: (target) => { const n = left(target); return n > 0 ? `D-${n}` : n === 0 ? "D-DAY" : "끝남"; },
    weekdayOf: (storyIso) => weekday(at(storyIso)) as Weekday,
  };
  CACHE.set(key, clock);
  return clock;
}

/** 톡방 날짜 줄(진짜 날짜): "오늘 · 12월 6일 일요일" · "어제 · 12월 5일 토요일" · "12월 4일 금요일" */
export function chatDayLabel(iso: string, clock: PreviewClock = previewClock()) {
  const left = clock.daysUntil(iso);
  return left === 0 ? `오늘 · ${longDayLabel(iso)}` : left === -1 ? `어제 · ${longDayLabel(iso)}` : longDayLabel(iso);
}

export type StoryDateFormat = "dotted" | "md" | "mdw" | "mdot";

/** "2026. 11. 20"(dotted) · "12월 3일"(md) · "12월 3일 목"(mdw) · "11. 28"(mdot) */
export function storyDateText(iso: string, format: StoryDateFormat) {
  const [y, m, d] = [iso.slice(0, 4), +iso.slice(5, 7), +iso.slice(8, 10)];
  if (format === "dotted") return `${y}. ${m}. ${d}`;
  if (format === "mdot") return `${m}. ${d}`;
  if (format === "mdw") return `${m}월 ${d}일 ${weekday(iso)}`;
  return `${m}월 ${d}일`;
}

/** "2026. 11. 8" → "2026-11-08" */
export const dottedIso = (text: string) => { const [y, m, d] = text.split(".").map((part) => Number(part.trim())); return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; };
