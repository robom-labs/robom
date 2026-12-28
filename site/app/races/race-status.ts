// 대회 목록의 상태 표(배지 5가지 + 마감일을 모를 때 "공식 사이트 확인"). 날짜만 보고 정한다(브라우저에서는 오늘 기준).
import type { RaceRow } from "@/data/races";
import { daysUntil, formatShortDay, regClosed, regNotOpen, weekday } from "@/lib/dates";

/** 마감 며칠 안을 "마감 임박"으로 보나(달력의 빨간 점도 같은 기준). */
export const CLOSING_DAYS = 7;

export type BadgeKey = "soon" | "open" | "closing" | "closed" | "ended" | "unknown";
export type Badge = { key: BadgeKey; label: string };

export const BADGE_LEGEND: readonly Badge[] = [
  { key: "soon", label: "접수 전" },
  { key: "open", label: "접수 중" },
  { key: "closing", label: "마감 임박" },
  { key: "closed", label: "마감" },
  { key: "ended", label: "끝남" },
];

export function raceBadge(race: Pick<RaceRow, "date" | "regOpen" | "regClose">, today: string): Badge {
  // today 는 날짜 또는 지금 시각(useKoreaNow). 시각이 있으면 마감 시각이 지난 접수를 그날 안에 "마감"으로 본다.
  if (race.date && daysUntil(race.date, today) < 0) return { key: "ended", label: "끝남" };
  const close = race.regClose?.slice(0, 10);
  if (race.regClose && regClosed(race.regClose, today)) return { key: "closed", label: "마감" };
  if (race.regOpen && regNotOpen(race.regOpen, today)) return { key: "soon", label: "접수 전" };
  if (close) {
    const left = daysUntil(close, today);
    if (left === 0) return { key: "closing", label: "오늘 마감" };
    if (left <= CLOSING_DAYS) return { key: "closing", label: `마감 임박 D-${left}` };
    return { key: "open", label: "접수 중" };
  }
  // 시작일만 알거나 아무것도 모르면 지금 받는지 단정하지 않는다.
  return { key: "unknown", label: "공식 사이트 확인" };
}

/** 공식 사이트에서 다시 확인한 지 이만큼 넘으면 "확인한 지 오래됨"(12/9 점검 "자동 갱신" — checked 30일). */
export const STALE_DAYS = 30;

/** 자료의 확인 날짜(checked) → 화면 글. "12월 10일", 오늘부터 며칠 전인지, 오래됐는지. 날짜가 없으면 null. */
export function checkedInfo(checked: string | null | undefined, today: string) {
  if (!checked || !/^\d{4}-\d{2}-\d{2}/.test(checked)) return null;
  const day = checked.slice(0, 10);
  const ago = Math.max(0, -daysUntil(day, today));
  return { day, text: `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`, ago, stale: ago > STALE_DAYS };
}

/** 접수 거르기 묶음: 마감에는 끝난 대회도 들어간다. "공식 사이트 확인"은 전체에서만 보인다. */
export type RegFilter = "all" | "soon" | "open" | "closing" | "closed";
export const REG_FILTERS: readonly { key: RegFilter; label: string }[] = [
  { key: "all", label: "전체" }, { key: "soon", label: "접수 전" }, { key: "open", label: "접수 중" }, { key: "closing", label: "마감 임박" }, { key: "closed", label: "마감" },
];
export function regMatches(badge: Badge, filter: RegFilter) {
  if (filter === "all") return true;
  if (filter === "closed") return badge.key === "closed" || badge.key === "ended";
  return badge.key === filter;
}

/** "2026-12-06T23:59:00+09:00" → "12.6(일) 23:59" (자정 0시는 시각을 뺀다). */
export function closeText(iso: string) {
  const day = iso.slice(0, 10);
  const time = iso.length > 10 ? iso.slice(11, 16) : "";
  return `${formatShortDay(day)}(${weekday(day)})${time && time !== "00:00" ? ` ${time}` : ""}`;
}

/** 접수·마감일 칸의 두 번째 줄. 모르면 "". */
export function regLine(race: Pick<RaceRow, "regOpen" | "regClose">, badge: Badge) {
  if (badge.key === "ended") return "대회 끝";
  // 아직 안 열린 접수는 언제 열리는지가 먼저다("접수 예정 · 마감 2.28"로 보이던 것).
  if (badge.key === "soon" && race.regOpen) return `${closeText(race.regOpen)} 시작`;
  if (race.regClose) return badge.key === "closed" ? `${closeText(race.regClose)} 마감됨` : `마감 ${closeText(race.regClose)}`;
  // 모르는 것은 글로 적지 않는다(목록 줄마다 "마감일 미공개"가 되풀이되던 것, v2 5 대회 B-10) — 화면이 아이콘 하나를 둔다.
  if (race.regOpen) return `${closeText(race.regOpen)} 시작`;
  return "";
}

/** 24판 §15-9 상태 묶음(목록 위 칩). 처음엔 "접수 중". "전체"는 공식 사이트 확인·마감(대회 전)까지 다 보여 준다. */
export type StatusGroup = "today" | "todayClose" | "open" | "soon" | "ended" | "all";
export const STATUS_GROUPS: readonly { key: StatusGroup; label: string }[] = [
  { key: "today", label: "오늘 열리는 대회" }, { key: "todayClose", label: "오늘 접수 마감" }, { key: "open", label: "접수 중" },
  { key: "soon", label: "접수 예정" }, { key: "ended", label: "끝난 대회" }, { key: "all", label: "전체" },
];
export function statusMatches(race: Pick<RaceRow, "date" | "regClose"> & { badge: Badge }, group: StatusGroup, today: string) {
  switch (group) {
    case "today": return race.date === today;
    case "todayClose": return race.regClose?.slice(0, 10) === today && race.badge.key !== "ended" && race.badge.key !== "closed";
    case "open": return race.badge.key === "open" || race.badge.key === "closing";
    case "soon": return race.badge.key === "soon";
    case "ended": return race.badge.key === "ended";
    default: return true;
  }
}

