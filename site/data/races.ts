// 대회 자료(진짜). 원본은 data/races.json 이고 scripts/build-races.mjs 로만 만든다. 대회를 손으로 지어내지 않는다.
import raw from "./races.json";
import { daysUntil } from "../lib/dates";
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
  checked: string;
  sources: { url: string; checked: string }[];
};

/** 목록·찾기에 쓰는 가벼운 모양(브라우저로 보내는 양을 줄인다). */
export type RaceRow = Pick<Race, "id" | "name" | "date" | "sido" | "city" | "venue" | "kind" | "distances" | "regOpen" | "regClose" | "status" | "prevDate"> & {
  feeFrom: number | null;
  lat: number;
  lng: number;
};

const data = raw as { asOf: string; count: number; races: Race[] };

export const RACES: readonly Race[] = data.races;
/** 자료 기준일. 화면에 "자료 기준일"로 보여 주고, 서버 렌더의 '오늘'로도 쓴다. */
export const RACES_AS_OF = data.asOf;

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
    id: race.id, name: race.name, date: race.date, sido: race.sido, city: race.city, venue: race.venue, kind: race.kind,
    distances: race.distances, regOpen: race.regOpen, regClose: race.regClose, status: race.status, prevDate: race.prevDate,
    feeFrom: fees.length ? Math.min(...fees) : null, lat: spot.lat, lng: spot.lng,
  };
}

export const RACE_ROWS: readonly RaceRow[] = RACES.map(toRow);

export type RegState = { key: "open" | "soon" | "closed" | "unknown"; label: string };

/** 접수 상태를 말로 돌려준다(색만으로 알리지 않는다). */
export function registrationState(race: Pick<Race, "regOpen" | "regClose" | "date">, todayIso: string): RegState {
  const open = race.regOpen?.slice(0, 10);
  const close = race.regClose?.slice(0, 10);
  if (race.date && daysUntil(race.date, todayIso) < 0) return { key: "closed", label: "끝난 대회" };
  if (close && daysUntil(close, todayIso) < 0) return { key: "closed", label: "접수 마감" };
  if (open && daysUntil(open, todayIso) > 0) return { key: "soon", label: `접수 전 · D-${daysUntil(open, todayIso)}` };
  if (close) return { key: "open", label: `접수 중 · 마감 D-${daysUntil(close, todayIso)}` };
  if (open) return { key: "open", label: "접수 중" };
  return { key: "unknown", label: "접수 일정은 공식 사이트" };
}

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
