// 대회 자료(진짜). 원본은 data/races.json 이고 scripts/build-races.mjs 로만 만든다. 대회를 손으로 지어내지 않는다.
import raw from "./races.json";
import { daysUntil, regClosed, regNotOpen } from "../lib/dates";
import { RENDER_DAY } from "../lib/render-day";
import { locate, type SidoName } from "./regions";

export type DistanceGroup = "full" | "half" | "10k" | "5k" | "trail" | "ultra" | "etc";
export type RaceStatus = "confirmed" | "tentative" | "tba";

export type Race = {
  id: string;
  name: string;
  year: number;
  /** 대회 날. 아직 안 나왔으면 null (그때는 prevDate가 지난 대회 날). */
  date: string | null;
  startTime: string | null;
  sido: SidoName;
  city: string | null;
  venue: string | null;
  kind: "road" | "trail";
  distances: { label: string; group: DistanceGroup }[];
  regOpen: string | null;
  regClose: string | null;
  fee: Record<string, number> | null;
  capacity: number | null;
  organizer: string | null;
  officialUrl: string;
  registrationUrl: string | null;
  status: RaceStatus;
  prevDate: string | null;
  /** 공식 페이지에서 다 확인하지 못한 칸이 있다는 표시. */
  needsCheck: boolean;
  /** 자료 점검 때 공식 요강을 다시 열지 못한 대회(주최 측 확인 필요). data/corrections/notes.json */
  organizerCheck?: boolean;
  checked: string;
  sources: { url: string; checked: string }[];
};

/** 목록·찾기에 쓰는 가벼운 모양(브라우저로 보내는 양을 줄인다). */
export type RaceRow = Pick<Race, "id" | "name" | "date" | "startTime" | "sido" | "city" | "venue" | "kind" | "distances" | "regOpen" | "regClose" | "fee" | "officialUrl" | "registrationUrl" | "status" | "prevDate" | "organizerCheck"> & {
  feeFrom: number | null;
  lat: number;
  lng: number;
};

const data = raw as { asOf: string; count: number; races: Race[] };

export const RACES: readonly Race[] = data.races;
/** 자료 기준일. 화면에 "자료 기준일"로 보여 준다. */
export const RACES_AS_OF = data.asOf;
/** 서버 렌더의 '오늘' = 이번 빌드가 구운 날(자료 기준일보다 이르지 않다). 3시간마다 다시 구우므로 자료를 고치지 않아도
 *  지난 대회는 다가오는 목록에서 빠지고 '끝남'이 된다. 브라우저에서는 useToday 가 진짜 오늘로 다시 계산한다. */
export const RACES_TODAY = RENDER_DAY;

export const DISTANCE_GROUPS: readonly { key: DistanceGroup; label: string }[] = [
  { key: "full", label: "풀" },
  { key: "half", label: "하프" },
  { key: "10k", label: "10K" },
  { key: "5k", label: "5K" },
  { key: "trail", label: "트레일" },
  { key: "ultra", label: "울트라" },
  { key: "etc", label: "그 밖" },
];

export const STATUS_LABEL: Record<RaceStatus, string> = { confirmed: "날짜 확정", tentative: "날짜 예정", tba: "날짜 미정" };

export function getRace(id: string) {
  return RACES.find((race) => race.id === id);
}

export function toRow(race: Race): RaceRow {
  const fees = race.fee ? Object.values(race.fee) : [];
  const spot = locate(race.sido, race.city);
  return {
    id: race.id, name: race.name, date: race.date, startTime: race.startTime, sido: race.sido, city: race.city, venue: race.venue, kind: race.kind,
    distances: race.distances, regOpen: race.regOpen, regClose: race.regClose, fee: race.fee, officialUrl: race.officialUrl, registrationUrl: race.registrationUrl,
    status: race.status, prevDate: race.prevDate, organizerCheck: race.organizerCheck ?? false,
    feeFrom: fees.length ? Math.min(...fees) : null, lat: spot.lat, lng: spot.lng,
  };
}

export const RACE_ROWS: readonly RaceRow[] = RACES.map(toRow);

export type RegState = { key: "open" | "soon" | "closed" | "unknown"; label: string; detail: string };

/** 접수 상태를 말로 돌려준다(색만으로 알리지 않는다). label 은 짧은 상태, detail 은 남은 날 같은 덧말. */
export function registrationState(race: Pick<Race, "regOpen" | "regClose" | "date">, todayIso: string): RegState {
  const open = race.regOpen?.slice(0, 10);
  const close = race.regClose?.slice(0, 10);
  // 대회 날이 지나면 날짜만 보고 저절로 "끝남".
  if (race.date && daysUntil(race.date, todayIso) < 0) return { key: "closed", label: "끝남", detail: "" };
  if (race.regClose && regClosed(race.regClose, todayIso)) return { key: "closed", label: "접수 마감", detail: "" };
  if (open && regNotOpen(race.regOpen!, todayIso)) return { key: "soon", label: "접수 전", detail: daysUntil(open, todayIso) ? `시작 D-${daysUntil(open, todayIso)}` : `오늘 ${race.regOpen!.slice(11, 16)} 시작` };
  if (close) return { key: "open", label: "접수 중", detail: daysUntil(close, todayIso) === 0 ? "오늘 마감" : `마감 D-${daysUntil(close, todayIso)}` };
  // 시작일만 알고 마감일을 모르면 지금 받는지 단정하지 않는다.
  return { key: "unknown", label: "공식 사이트 확인", detail: "" };
}

/** "접수 중 · 마감 D-6" 처럼 한 줄로. */
/** 주최 측 확인 필요 표시 글. */
export const ORGANIZER_CHECK_NOTE = "주최 측 확인 필요";

export const regText = (state: RegState) => (state.detail ? `${state.label} · ${state.detail}` : state.label);

/** 오늘 이후 대회를 가까운 날 순으로. */
export function upcomingRaces<T extends Pick<Race, "date">>(list: readonly T[], todayIso: string) {
  return list.filter((race) => race.date && daysUntil(race.date, todayIso) >= 0);
}

/** 첫 화면용: 지역이 겹치지 않게 섞어서 가까운 대회 n개. */
export function pickMixedRegions<T extends Pick<Race, "date" | "sido">>(list: readonly T[], todayIso: string, count: number) {
  const pool = upcomingRaces(list, todayIso);
  const picked: T[] = [];
  const used = new Set<string>();
  for (const race of pool) {
    if (picked.length >= count) break;
    if (used.has(race.sido)) continue;
    used.add(race.sido);
    picked.push(race);
  }
  for (const race of pool) {
    if (picked.length >= count) break;
    if (!picked.includes(race)) picked.push(race);
  }
  return picked.sort((a, b) => (a.date! < b.date! ? -1 : 1));
}
