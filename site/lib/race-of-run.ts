// 달린 날 · 달린 시·군·구 → 그날 그곳의 대회(REVISION §63-4 자동 제목 "내 대회 날" · WORK_PACKAGES_V2 9-6 20-D1 ②).
// 인증 제목 `12/12 토 · ○○마라톤 하프` 의 "○○마라톤 하프" 자리에 쓸 대회 이름 · 종목을 지금 대회 자료(data/races.json)에서 찾는다.
// 순수 함수: 대회 목록을 인자로 받는다(사이트 · 앱이 같이 쓰고, 앱은 자기 대회 자료를 넘긴다). 좌표는 받지 않는다 — 서버처럼 시·군·구만.
//
// 규칙(달리지 않은 대회를 붙이지 않는 쪽으로):
//  1) 날짜: 대회 날(date)이 달린 날(한국 날짜)과 같아야 한다. 날짜 없는 대회(date null · 날짜 미정 tba)는 절대 안 맞는다. prevDate(지난 대회 날)는 보지 않는다.
//  2) 곳: 대회의 시·군·구(`${sido} ${city}`)가 달린 길의 시·군·구 가운데 하나여야 한다.
//     길 없는 기록(시·군·구 모름)은 내 대회일 때만: 내 대회 날 + 달린 km 가 내 대회 거리(고른 종목, 없으면 km 에 가장 가까운 종목)의 ±15% 안. auto 없음.
//     대회 쪽 city 가 비었으면 시·군·구가 하나뿐인 시·도(세종)만 맞춘다 — 그 밖은 내 대회일 때만 시·도로 맞춘다.
//     출발 장소 자료(race-venues.json)의 basis(official · last-year · approx)는 보지 않는다: 좌표로 맞추지 않으므로 장소가 대략이어도 결과가 같다.
//  3) 내 대회(myRaceId)가 1)·2)에 맞으면 그 대회(날짜 확정 · 예정 모두). 종목 = 내가 고른 종목(그 대회 종목일 때) → 아니면 달린 거리에 맞는 종목 → 없으면 null.
//  4) 내 대회가 아니면(auto · 기본 켬): 날짜 "확정"(confirmed) 대회 가운데 달린 거리에 맞는 종목이 있는 대회가 **딱 하나**일 때만 그 대회.
//     같은 날 같은 곳에 맞는 대회가 둘 이상이면 고르지 않는다(null) — 화면이 racesOnRunDay 목록으로 물어볼 수 있다. 거리를 모르면 auto 없음.
//  5) 거리 맞음: 종목 거리 d(km)에 대해 0.9d ≤ 달린 km ≤ 1.1d + 0.3(트레일은 0.8d ~ 1.2d + 0.5 — 산길 GPS 오차). 이름에 거리가 없는 종목(건강달리기 등)은 거리로 못 맞춘다.

import type { Race } from "../data/races";

export type RaceLite = Pick<Race, "id" | "name" | "date" | "status" | "sido" | "city" | "distances">;

export type RunRaceQuery = {
  /** 달리기 시작: 한국 날짜 "YYYY-MM-DD" 그대로, 또는 시각(ISO 문자열 · ms · Date — 한국 시간으로 바꿔 날짜를 셈). */
  start: string | number | Date;
  /** 달린 길의 시·군·구 열쇠("서울 마포구" — data/regions.ts 의 key). 하나 또는 여러 개(길이 지난 곳). 모르면 null. */
  regions: string | readonly string[] | null;
  /** 달린 거리(km). 실내 · 근력처럼 모르면 null. */
  km?: number | null;
  /** 내 대회 id(없으면 null · ""). */
  myRaceId?: string | null;
  /** 내 대회에서 고른 종목 이름(예: "하프"). */
  myDistance?: string | null;
  /** 기본 true(내 대회 먼저, 아니면 확정 대회가 딱 하나 맞을 때). false 면 내 대회만 본다. 길 없는 기록은 늘 내 대회만. */
  auto?: boolean;
};

export type RunRace = {
  raceId: string;
  /** 자료 그대로의 대회 이름 */
  name: string;
  /** 제목용 이름: 앞의 연도 · 회차만 뗌("2026 성남 헤리티지 런" → "성남 헤리티지 런") */
  titleName: string;
  /** 종목 이름(자료 그대로, 예: "하프" · "10K"). 모르면 null */
  distance: string | null;
  /** 내 대회로 맞았는지 */
  mine: boolean;
};

const DAY_ISO = /^\d{4}-\d{2}-\d{2}$/;
const KST_MS = 9 * 3_600_000;

/** 시작 값 → 한국 날짜 "YYYY-MM-DD". 못 읽으면 null. */
export function runDayKst(start: RunRaceQuery["start"]): string | null {
  if (typeof start === "string" && DAY_ISO.test(start.trim())) return start.trim();
  const ms = start instanceof Date ? start.getTime() : typeof start === "number" ? start : typeof start === "string" ? Date.parse(start) : NaN;
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + KST_MS).toISOString().slice(0, 10);
}

// 시·도 긴 이름 · 옛 이름 → data/regions.ts 의 짧은 이름. (광주 · 전남은 2026-07-01 통합 → 전남광주)
const SIDO_ALIAS: Record<string, string> = {
  서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천", 대전광역시: "대전", 울산광역시: "울산",
  세종특별자치시: "세종", 경기도: "경기", 강원도: "강원", 강원특별자치도: "강원", 충청북도: "충북", 충청남도: "충남",
  전라북도: "전북", 전북특별자치도: "전북", 광주: "전남광주", 광주광역시: "전남광주", 전남: "전남광주", 전라남도: "전남광주",
  전남광주통합특별시: "전남광주", 경상북도: "경북", 경상남도: "경남", 제주특별자치도: "제주",
};
/** 시·군·구가 하나뿐인 시·도(대회 city 가 비어도 곳이 정해짐). */
const ONLY_CITY: Record<string, string> = { 세종: "세종시" };

/** "서울특별시  마포구" · "세종시" · "세종" → "서울 마포구" · "세종 세종시". 시·도만 있거나 읽을 수 없으면 null. */
export function regionKey(value: string | null | undefined): string | null {
  const words = String(value ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  if (words.length === 1 && (words[0] === "세종시" || SIDO_ALIAS[words[0]] === "세종" || words[0] === "세종")) return "세종 세종시";
  if (words.length < 2) return null;
  const sido = SIDO_ALIAS[words[0]] ?? words[0];
  const city = words.slice(1).join(" ");
  return `${sido} ${city}`;
}

const sidoOf = (key: string) => key.split(" ")[0];

/** 대회의 시·군·구 열쇠. city 가 비었고 시·군·구가 하나뿐인 시·도도 아니면 null. */
function raceKey(race: Pick<RaceLite, "sido" | "city">): string | null {
  const city = race.city?.trim() || ONLY_CITY[race.sido];
  return city ? `${race.sido} ${city}` : null;
}

/** 종목 거리(km). "풀" · "하프" · "10K" · "트레일 28K" · "7.5K" · "21.0975km". 모르면 null. */
export function distanceKmOf(item: { label: string; group?: string }): number | null {
  if (item.group === "full" || /^풀(코스)?$/.test(item.label.trim())) return 42.195;
  if (item.group === "half" || /^하프$/.test(item.label.trim())) return 21.0975;
  const m = /(\d+(?:\.\d+)?)\s*(?:k|km)\b/i.exec(item.label) ?? /(\d+(?:\.\d+)?)\s*(?:k|km)/i.exec(item.label);
  if (m) return Number(m[1]);
  if (item.group === "10k") return 10;
  if (item.group === "5k") return 5;
  return null;
}

/** 달린 km 가 종목에 맞는가(규칙 5). */
export function fitsDistance(item: { label: string; group?: string }, km: number): boolean {
  const d = distanceKmOf(item);
  if (d == null || !(km > 0)) return false;
  const trail = item.group === "trail" || /트레일/.test(item.label);
  return trail ? km >= d * 0.8 && km <= d * 1.2 + 0.5 : km >= d * 0.9 && km <= d * 1.1 + 0.3;
}

/** 맞는 종목 가운데 거리가 가장 가까운 것의 이름. 없으면 null. */
function bestDistance(race: RaceLite, km: number | null | undefined): string | null {
  if (km == null || !(km > 0)) return null;
  let best: string | null = null;
  let gap = Infinity;
  for (const item of race.distances) {
    if (!fitsDistance(item, km)) continue;
    const g = Math.abs((distanceKmOf(item) ?? 0) - km);
    if (g < gap) { gap = g; best = item.label; }
  }
  return best;
}

/** 제목용 이름: 앞의 "2026" · "2026년" · "제12회" 만 뗀다(나머지는 자료 그대로). */
export function raceTitleName(name: string): string {
  const out = name.trim().replace(/^(?:(?:20\d\d년?|제?\d+회)\s+)+/, "").trim();
  return out || name.trim();
}

function regionList(regions: RunRaceQuery["regions"]): string[] {
  const list = regions == null ? [] : typeof regions === "string" ? [regions] : [...regions];
  return [...new Set(list.map(regionKey).filter((key): key is string => key !== null))];
}

/**
 * 그날(한국 날짜) 달린 시·군·구에서 열린 대회 전부(날짜 확정 · 예정, 규칙 1 · 2). 자료 순서 그대로.
 * 거리 · 내 대회는 보지 않는다 — 화면이 "어느 대회였나요" 를 물을 때 쓴다.
 */
export function racesOnRunDay<T extends RaceLite>(query: Pick<RunRaceQuery, "start" | "regions">, races: readonly T[]): T[] {
  const day = runDayKst(query.start);
  const keys = new Set(regionList(query.regions));
  if (!day || !keys.size) return [];
  return races.filter((race) => race.date === day && race.status !== "tba" && raceKey(race) !== null && keys.has(raceKey(race)!));
}

/** 인증 제목에 쓸 대회 하나(규칙 1~5). 없으면 null(= 제목은 보통 꼴). */
/** 길 없는 기록의 거리 비교 폭(내 대회 거리 ±15%). */
export const NO_ROUTE_TOLERANCE = 0.15;

export function raceForRun(query: RunRaceQuery, races: readonly RaceLite[]): RunRace | null {
  const day = runDayKst(query.start);
  if (!day) return null;
  const keys = regionList(query.regions);
  const km = query.km != null && Number.isFinite(query.km) && query.km > 0 ? query.km : null;

  const pack = (race: RaceLite, distance: string | null, mine: boolean): RunRace => ({ raceId: race.id, name: race.name, titleName: raceTitleName(race.name), distance, mine });

  // 길 없는 기록(실내 · 사이트 기록 · 시·군·구 모름): 내 대회 날 + 거리가 내 대회 거리 ±15% 일 때만. auto 없음.
  if (!keys.length) {
    const myId = query.myRaceId?.trim();
    const race = myId ? races.find((item) => item.id === myId) : undefined;
    if (!race || race.date !== day || race.status === "tba" || km == null) return null;
    const chosen = query.myDistance?.trim();
    const picked = chosen ? race.distances.find((item) => item.label === chosen) : undefined;
    let target = picked && distanceKmOf(picked) != null ? picked : undefined;
    if (!target) {
      let gap = Infinity;
      for (const item of race.distances) {
        const d = distanceKmOf(item);
        if (d != null && Math.abs(d - km) < gap) { gap = Math.abs(d - km); target = item; }
      }
    }
    const d = target ? distanceKmOf(target) : null;
    if (!target || d == null || Math.abs(km - d) > d * NO_ROUTE_TOLERANCE) return null;
    return pack(race, target.label, true);
  }

  // 3) 내 대회
  const myId = query.myRaceId?.trim();
  if (myId) {
    const race = races.find((item) => item.id === myId);
    if (race && race.date === day && race.status !== "tba") {
      const key = raceKey(race);
      const here = key ? keys.includes(key) : keys.some((k) => sidoOf(k) === race.sido);
      if (here) {
        const chosen = query.myDistance?.trim();
        const distance = chosen && race.distances.some((item) => item.label === chosen) ? chosen : bestDistance(race, km);
        return pack(race, distance, true);
      }
    }
  }

  // 4) 내 대회가 아니면: 확정 대회 중 거리가 맞는 것이 딱 하나일 때만
  if (query.auto === false || km == null) return null;
  const fits = racesOnRunDay({ start: day, regions: keys }, races)
    .filter((race) => race.status === "confirmed")
    .map((race) => ({ race, distance: bestDistance(race, km) }))
    .filter((item) => item.distance !== null);
  return fits.length === 1 ? pack(fits[0].race, fits[0].distance, false) : null;
}
