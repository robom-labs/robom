// 정모 찾기 계산(⑲ 19-M1 · REVISION_v24 §62-5 · §62-15 · 9-6 "지금"): 시각 글 · 카드 날짜 블록 · 거르기 6 · 가까운 순 · 기준점 둘레 시·군·구.
// 화면(components/meet/MeetFind · MeetMap)은 이 파일만 부른다. React 없음 → tests/meet-find.test.mjs 가 바로 부른다.
// 위치 규칙(62-A): 기준점 좌표는 이 기기 안 계산에만. 서버로는 시·군·구 이름(열쇠)만 보낸다 — regionsNear 가 그 목록을 만든다.
import { REGIONS, distanceKm } from "@/data/regions";

export type Weekday = "월" | "화" | "수" | "목" | "금" | "토" | "일";
const WEEK: readonly Weekday[] = ["일", "월", "화", "수", "목", "금", "토"];
export const isWeekend = (weekday: string) => weekday === "토" || weekday === "일";

// ── 시각 · 날짜 글(63-A ⑤ · 63-1 가) ──

/** "06:30" → { word: "오전", clock: "6:30" }. 12시는 "낮" · 0시는 "밤"(12시간 · 앞 0 없음). */
export function clockParts(hhmm: string): { word: "오전" | "오후" | "낮" | "밤"; clock: string } {
  const [h, m] = hhmm.split(":").map(Number);
  const hour = ((Number.isFinite(h) ? h : 0) % 24 + 24) % 24;
  const minute = String(Number.isFinite(m) ? m : 0).padStart(2, "0");
  const word = hour === 0 ? "밤" : hour === 12 ? "낮" : hour < 12 ? "오전" : "오후";
  return { word, clock: `${hour % 12 || 12}:${minute}` };
}
/** "06:30" → "오전 6:30" · "12:00" → "낮 12:00" · "00:00" → "밤 12:00" · "19:00" → "오후 7:00". */
export function clock12(hhmm: string) {
  const { word, clock } = clockParts(hhmm);
  return `${word} ${clock}`;
}

export type MeetDate = { month: number; day: number; weekday: string; time: string; diff: number };

/** 카드 날짜 블록 윗줄: 오늘 → "오늘" · 내일 → "내일(토)" · 그 밖 → "토 12/19". 평일 남색 · 주말 코랄 · 오늘 금테(화면 data-*). */
export function dateBlock(date: MeetDate) {
  const top = date.diff === 0 ? "오늘" : date.diff === 1 ? `내일(${date.weekday})` : `${date.weekday} ${date.month}/${date.day}`;
  return { top, ...clockParts(date.time), weekend: isWeekend(date.weekday), today: date.diff === 0 };
}

/** 시각이 든 날짜 한 줄(상세 · 고른 핀): "오늘 · 오후 7:30" · "내일(토) · 오전 6:30" · "토 12/19 · 오전 6:30". */
export function dateLine(date: MeetDate) {
  return `${dateBlock(date).top} · ${clock12(date.time)}`;
}

// ── 페이스 · 거리 글 ──

/** "5:30" → 330. 걷뛰 · 틀린 꼴은 null. */
export function paceSec(label: string): number | null {
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(label.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
/** 330 → `5'30"`(63-A ⑤ 표기 한 벌). */
export const paceMark = (sec: number) => `${Math.floor(sec / 60)}'${String(Math.round(sec % 60)).padStart(2, "0")}"`;
/** 화면에 적는 이름. 저장 · 서버 값은 "걷뛰" 그대로예요. */
export const WALKRUN_NAME = "걷기·달리기";
export const isWalkRun = (label: string) => label === "walkrun" || label === "걷뛰";
/** 페이스 조 띠: 한 조 `5'30"` · 여러 조 `5'30"~6'30"` · 걷기·달리기 조만 그 이름. */
export function paceRange(paces: readonly string[]) {
  const secs = paces.map(paceSec).filter((sec): sec is number => sec !== null).sort((a, b) => a - b);
  if (secs.length === 0) return paces.some(isWalkRun) ? WALKRUN_NAME : "";
  const range = secs.length === 1 ? paceMark(secs[0]) : `${paceMark(secs[0])}~${paceMark(secs[secs.length - 1])}`;
  return paces.some(isWalkRun) ? `${range} · ${WALKRUN_NAME}` : range;
}
/** 달리는 거리 칩: 5 → "5K" · 10 → "10K" · 21.1 → "하프" · 42.2 → "풀" · 8.5 → "8.5K". */
export function runKmTag(km: number) {
  if (!km) return "";
  if (Math.abs(km - 21.1) < 0.2) return "하프";
  if (Math.abs(km - 42.2) < 0.3) return "풀";
  return `${Number.isInteger(km) ? km : km.toFixed(1)}K`;
}
/** 기준점에서의 거리 글: 0.8km · 12km(10km 넘으면 소수 없이). */
export function awayText(km: number) {
  return km < 10 ? `${(Math.round(km * 10) / 10).toFixed(1)}km` : `${Math.round(km)}km`;
}

// ── 거르기 6(62-5 나 · 63-1 다: 요일에 "평일") ──

export const DAY_OPTIONS = ["오늘", "내일", "평일", "주말", "월", "화", "수", "목", "금", "토", "일"] as const;
export type DayOption = (typeof DAY_OPTIONS)[number];
export const TIME_OPTIONS = [
  { key: "새벽", from: 5, to: 8 },
  { key: "오전", from: 8, to: 12 },
  { key: "오후", from: 12, to: 18 },
  { key: "저녁", from: 18, to: 21 },
  { key: "밤", from: 21, to: 29 },
] as const;
export type TimeOption = (typeof TIME_OPTIONS)[number]["key"];
/** 시트 안 줄에 쓰는 범위 글(`오전 5~8시` 꼴은 63-1 다). */
export function timeRange(key: TimeOption) {
  const band = TIME_OPTIONS.find((item) => item.key === key)!;
  return band.to > 24 ? `${band.from}시~` : `${band.from}~${band.to}시`;
}
export const PACE_OPTIONS = [
  { key: "~4:30", from: 0, to: 270 },
  { key: "4:30~5:30", from: 270, to: 330 },
  { key: "5:30~6:30", from: 330, to: 390 },
  { key: "6:30~7:30", from: 390, to: 450 },
  { key: "7:30~", from: 450, to: 10_000 },
  { key: "걷뛰", from: -1, to: -1 },
] as const;
export type PaceOption = (typeof PACE_OPTIONS)[number]["key"];
export const RUN_OPTIONS = [
  { key: "~5K", from: 0, to: 5.05 },
  { key: "5~10K", from: 5.05, to: 10.05 },
  { key: "10K~하프", from: 10.05, to: 21.2 },
  { key: "하프~", from: 21.2, to: 1000 },
] as const;
export type RunOption = (typeof RUN_OPTIONS)[number]["key"];
export const RADIUS_OPTIONS = [5, 10, 20, 40] as const;
/** 반경: km 한 값 · null = 전국(고르지 않음과 같음). */
export type Radius = (typeof RADIUS_OPTIONS)[number] | null;

export type MeetFilter = {
  days: DayOption[];
  times: TimeOption[];
  paces: PaceOption[];
  runs: RunOption[];
  radius: Radius;
  beginner: boolean;
};
export const EMPTY_FILTER: MeetFilter = { days: [], times: [], paces: [], runs: [], radius: null, beginner: false };
export const FILTER_GROUPS = ["days", "times", "paces", "runs", "radius", "beginner"] as const;
export type FilterGroup = (typeof FILTER_GROUPS)[number];
export const GROUP_LABEL: Record<FilterGroup, string> = { days: "요일", times: "시간대", paces: "페이스", runs: "거리", radius: "반경", beginner: "초보 환영" };

export const filterCount = (f: MeetFilter) => f.days.length + f.times.length + f.paces.length + f.runs.length + (f.radius !== null ? 1 : 0) + (f.beginner ? 1 : 0);
export const groupOn = (f: MeetFilter, group: FilterGroup) => (group === "radius" ? f.radius !== null : group === "beginner" ? f.beginner : f[group].length > 0);

/** 내 페이스(초/km)가 든 페이스 칸. */
export function paceOptionOf(sec: number): PaceOption {
  return PACE_OPTIONS.find((item) => item.from >= 0 && sec >= item.from && sec < item.to)?.key ?? "7:30~";
}

/** 칩 글: 고른 게 하나면 그 이름(주말 · 오전 · 5km), 여럿이면 "요일 2", 없으면 묶음 이름. 페이스가 내 페이스 칸 하나면 "내 페이스". */
export function chipLabel(f: MeetFilter, group: FilterGroup, myPace: PaceOption | null = null): string {
  if (group === "beginner") return GROUP_LABEL.beginner;
  if (group === "radius") return f.radius === null ? GROUP_LABEL.radius : `${f.radius}km`;
  const picked = f[group] as readonly string[];
  if (picked.length === 0) return GROUP_LABEL[group];
  if (group === "paces" && myPace && picked.length === 1 && picked[0] === myPace) return "내 페이스";
  return picked.length === 1 ? picked[0] : `${GROUP_LABEL[group]} ${picked.length}`;
}

/** 칩 줄 아래 한 줄 요약에 쓰는 낱말들(`주말 · 오전 · 5km`). 개수는 화면이 끝에 붙인다. */
export function filterWords(f: MeetFilter, myPace: PaceOption | null = null, inView = false): string[] {
  const words: string[] = [];
  for (const group of FILTER_GROUPS) {
    if (group === "radius") { if (inView) words.push("지도 안"); else if (f.radius !== null) words.push(`${f.radius}km`); continue; }
    if (!groupOn(f, group)) continue;
    words.push(chipLabel(f, group, myPace));
  }
  return words;
}

export function toggleIn<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** 거르는 데 쓰는 정모 한 줄(미리 보기 · 서버 정모 둘 다 이 모양으로 바꿔 넣는다). */
export type FindItem = {
  id: string;
  date: MeetDate;
  /** 모이는 자리(핀 또는 장소) — 기기 안 거리 계산에만. */
  lat: number;
  lng: number;
  paces: readonly string[];
  /** 달리는 거리(km). 0 = 모름. */
  km: number;
  beginner: boolean;
};

const dayMatch = (date: MeetDate, days: readonly DayOption[]) => days.length === 0 || days.some((day) => {
  if (day === "오늘") return date.diff === 0;
  if (day === "내일") return date.diff === 1;
  if (day === "평일") return !isWeekend(date.weekday);
  if (day === "주말") return isWeekend(date.weekday);
  return date.weekday === day;
});
const hourOf = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h + m / 60; };
const timeMatch = (time: string, times: readonly TimeOption[]) => times.length === 0 || times.some((key) => {
  const band = TIME_OPTIONS.find((item) => item.key === key)!;
  const h = hourOf(time);
  const hh = h < 5 ? h + 24 : h; // 0~5시는 "밤" 칸(21~29)
  return hh >= band.from && hh < band.to;
});
const paceMatch = (paces: readonly string[], picked: readonly PaceOption[]) => picked.length === 0 || picked.some((key) => {
  if (key === "걷뛰") return paces.some(isWalkRun);
  const band = PACE_OPTIONS.find((item) => item.key === key)!;
  return paces.some((label) => { const sec = paceSec(label); return sec !== null && sec >= band.from && sec < band.to; });
});
const runMatch = (km: number, runs: readonly RunOption[]) => runs.length === 0 || (km > 0 && runs.some((key) => {
  const band = RUN_OPTIONS.find((item) => item.key === key)!;
  return km >= band.from && km < band.to;
}));

export type Point = { lat: number; lng: number };

/** 거르기 6을 한 번에(묶음끼리는 "그리고", 묶음 안은 "또는"). 반경은 기준점이 있을 때만. */
export function applyFilter<T extends FindItem>(items: readonly T[], f: MeetFilter, base: Point | null): T[] {
  return items.filter((item) => dayMatch(item.date, f.days)
    && timeMatch(item.date.time, f.times)
    && paceMatch(item.paces, f.paces)
    && runMatch(item.km, f.runs)
    && (!f.beginner || item.beginner)
    && (f.radius === null || !base || distanceKm(base, item) <= f.radius));
}

export type Sort = "near" | "date";
const dateKey = (d: MeetDate) => d.diff * 10_000 + hourOf(d.time) * 60;

/** 가까운 순(기준점 · 같으면 빠른 날짜) 또는 날짜순. 기준점이 없으면 날짜순. 거리(km)를 같이 돌려준다. */
export function sortItems<T extends FindItem>(items: readonly T[], base: Point | null, sort: Sort): { item: T; km: number | null }[] {
  const rows = items.map((item) => ({ item, km: base ? distanceKm(base, item) : null }));
  return rows.sort((a, b) => (sort === "near" && a.km !== null && b.km !== null && Math.abs(a.km - b.km) > 0.05 ? a.km - b.km : 0)
    || dateKey(a.item.date) - dateKey(b.item.date));
}

/** 결과 0 → [반경 넓히기] 다음 칸(5 → 10 → 20 → 40 → 전국). 전국이면 null. */
export function widerRadius(radius: Radius): Radius | "nation" | null {
  if (radius === null) return null;
  const next = RADIUS_OPTIONS.find((value) => value > radius);
  return next ?? "nation";
}

// ── 기준점 둘레 시·군·구(서버에 보내는 것은 이 이름 목록뿐) ──

/** 서버 list_meetups_in · meetup_counts_in 이 한 번에 받는 곳 수. */
export const REGIONS_MAX = 30;
/** 시·군·구 가운데 점에서 가장자리까지의 여유(큰 군은 20km 넘음). */
const REGION_SLACK_KM = 15;

/** 기준점 둘레 시·군·구 열쇠(가까운 순 · 30곳까지). radius null(전국) = 가까운 30곳. 기준점의 동네는 늘 맨 앞. */
export function regionsNear(base: Point & { key?: string | null }, radius: Radius, max = REGIONS_MAX): string[] {
  const rows = REGIONS.map((region) => ({ key: region.key, km: distanceKm(base, region) }))
    .filter((row) => radius === null || row.km <= radius + REGION_SLACK_KM)
    .sort((a, b) => a.km - b.km)
    .map((row) => row.key);
  const first = base.key && REGIONS.some((region) => region.key === base.key) ? [base.key] : [];
  return [...new Set([...first, ...rows])].slice(0, max);
}

/** 지도 범위가 걸치는 시·군·구(⑳ 20-M1 · 63-1 다 "이 지역에서 다시 찾기"). 범위 · 좌표는 이 기기 안 계산에만 — 돌려주는 건 이름뿐.
 *  시·군·구 가운데 점이 범위를 slackKm 만큼 넓힌 상자 안에 들면 넣는다(가운데가 화면 밖이어도 땅이 걸치는 곳). 범위 가운데에서 가까운 순 · max 곳까지. */
export function regionsInBounds(bounds: { south: number; west: number; north: number; east: number }, slackKm = 8, max = REGIONS_MAX * 3): string[] {
  const midLat = (bounds.north + bounds.south) / 2;
  const dLat = slackKm / 111;
  const dLng = slackKm / (111 * Math.cos((midLat * Math.PI) / 180));
  const center = { lat: midLat, lng: (bounds.east + bounds.west) / 2 };
  return REGIONS.filter((region) => region.lat >= bounds.south - dLat && region.lat <= bounds.north + dLat && region.lng >= bounds.west - dLng && region.lng <= bounds.east + dLng)
    .map((region) => ({ key: region.key, km: distanceKm(center, region) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, max)
    .map((row) => row.key);
}

/** 모든 시·군·구를 30곳씩(전국으로 넓힐 때). */
export function regionChunks(max = REGIONS_MAX): string[][] {
  const keys = REGIONS.map((region) => region.key);
  return Array.from({ length: Math.ceil(keys.length / max) }, (_, index) => keys.slice(index * max, index * max + max));
}

// ── 지난 거르기 기억(이 기기 · 좌표 없음) ──

export const FIND_STORAGE_KEY = "robom:meet-find:v1";
type Store = Pick<Storage, "getItem" | "setItem">;
const pick = <T extends string>(value: unknown, allowed: readonly T[]): T[] => (Array.isArray(value) ? value.filter((item): item is T => allowed.includes(item as T)) : []);

export function parseFilter(raw: string | null | undefined): MeetFilter {
  try {
    const value = raw ? JSON.parse(raw) as Partial<Record<keyof MeetFilter, unknown>> : null;
    if (!value || typeof value !== "object") return EMPTY_FILTER;
    const radius = RADIUS_OPTIONS.includes(value.radius as never) ? value.radius as Radius : null;
    return {
      days: pick(value.days, DAY_OPTIONS),
      times: pick(value.times, TIME_OPTIONS.map((item) => item.key)),
      paces: pick(value.paces, PACE_OPTIONS.map((item) => item.key)),
      runs: pick(value.runs, RUN_OPTIONS.map((item) => item.key)),
      radius,
      beginner: value.beginner === true,
    };
  } catch {
    return EMPTY_FILTER;
  }
}
export function readFilter(store: Store | null = typeof localStorage === "undefined" ? null : localStorage): MeetFilter {
  try { return parseFilter(store?.getItem(FIND_STORAGE_KEY)); } catch { return EMPTY_FILTER; }
}
export function saveFilter(f: MeetFilter, store: Store | null = typeof localStorage === "undefined" ? null : localStorage) {
  try { store?.setItem(FIND_STORAGE_KEY, JSON.stringify(f)); } catch { /* 저장 못 해도 화면은 그대로 */ }
}

/** ISO 시각 → 한국 날짜 조각(서버 정모 → MeetDate). */
export function kstDate(iso: string, now = new Date()): MeetDate {
  const at = new Date(Date.parse(iso) + 9 * 3_600_000);
  const today = Date.UTC(new Date(now.getTime() + 9 * 3_600_000).getUTCFullYear(), new Date(now.getTime() + 9 * 3_600_000).getUTCMonth(), new Date(now.getTime() + 9 * 3_600_000).getUTCDate());
  const day = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate());
  return {
    month: at.getUTCMonth() + 1, day: at.getUTCDate(), weekday: WEEK[at.getUTCDay()],
    time: `${String(at.getUTCHours()).padStart(2, "0")}:${String(at.getUTCMinutes()).padStart(2, "0")}`,
    diff: Math.round((day - today) / 86_400_000),
  };
}
