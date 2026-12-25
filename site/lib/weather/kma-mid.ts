// 기상청 중기예보(육상, 4~10일 뒤 하루 비 올 확률)를 읽는다. 빌드 때 scripts/kma-forecast.mjs 가
// public/weather-data/kma-mid/<regId>.json 으로 만든다(공공데이터포털 중기예보 조회서비스, 단기예보와 같은 열쇠). 양(mm)은 없다.
// 최저 · 최고 기온은 시 · 군 구역이 달라 kma-mid/ta.json 하나에 따로 있다(중기기온).
// 화면: "비 60%" + 작은 "양은 3일 전부터"(rain-text.ts rainForDay). 파일이 없으면(404) null.

/** 반나절 · 하루의 비 올 확률과 하늘 글(기상청 글 그대로). */
export type KmaMidHalf = { pop: number; sky?: string };
/** pop = 그날 높은 쪽 확률. am · pm = 오전 · 오후로 온 날만, sky = 하루로 온 날만. 옛 파일에는 없다. */
export type KmaMidDay = { date: string; pop: number; am?: KmaMidHalf; pm?: KmaMidHalf; sky?: string; /** 지난 발표에서 이어받은 줄만: 그 발표 시각 */ tmFc?: string };
export type KmaMidFile = { v: 1; provider: "kma-mid"; regId: string; tmFc: string; fetchedAt: number; days: KmaMidDay[] };

/** 강원 영동(동해안) 시·군. 나머지 강원은 영서. */
const GANGWON_EAST = ["강릉시", "동해시", "삼척시", "속초시", "고성군", "양양군"];

/** 시·도(·시군구) → 중기 육상예보 구역 번호. */
export function midRegId(sido: string, city?: string | null): string | null {
  switch (sido) {
    case "서울": case "인천": case "경기": return "11B00000";
    case "강원": return city && GANGWON_EAST.includes(city) ? "11D20000" : "11D10000";
    case "대전": case "세종": case "충남": return "11C20000";
    case "충북": return "11C10000";
    case "전남광주": case "광주": case "전남": return "11F20000";
    case "전북": return "11F10000";
    case "대구": case "경북": return "11H10000";
    case "부산": case "울산": case "경남": return "11H20000";
    case "제주": return "11G00000";
    default: return null;
  }
}

export const kmaMidPath = (regId: string) => `/weather-data/kma-mid/${regId}.json`;

export function isKmaMidFile(value: unknown): value is KmaMidFile {
  const doc = value as Partial<KmaMidFile> | null;
  return Boolean(doc && doc.v === 1 && doc.provider === "kma-mid" && Array.isArray(doc.days) && typeof doc.regId === "string");
}

/** 그 구역 중기예보 파일. 없거나 모양이 틀리면 null(화면은 "대회 3일 전부터"처럼 기다리는 말). */
export async function fetchKmaMid(regId: string, signal?: AbortSignal): Promise<KmaMidFile | null> {
  try {
    const response = await fetch(kmaMidPath(regId), { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) return null;
    const doc: unknown = await response.json();
    return isKmaMidFile(doc) ? doc : null;
  } catch {
    return null;
  }
}

/** 시 · 군 · 구 열쇠 → 기온 구역, 구역 → 날짜 → [최저, 최고]. */
export type KmaMidTempFile = { v: 1; provider: "kma-mid-ta"; tmFc: string; fetchedAt: number; zones: Record<string, string>; temps: Record<string, Record<string, [low: number, high: number, tmFc?: string]>> };
export const KMA_MID_TEMP_PATH = "/weather-data/kma-mid/ta.json";
export function isKmaMidTempFile(value: unknown): value is KmaMidTempFile {
  const doc = value as Partial<KmaMidTempFile> | null;
  return Boolean(doc && doc.v === 1 && doc.provider === "kma-mid-ta" && doc.zones && doc.temps);
}
/** 그 시 · 군 · 구의 나흘 뒤부터 최저 · 최고 기온. 없으면 빈 것(화면은 그 칸을 비운다). */
export async function fetchKmaMidTemps(key: string, signal?: AbortSignal): Promise<Record<string, [low: number, high: number, tmFc?: string]>> {
  try {
    const response = await fetch(KMA_MID_TEMP_PATH, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    const doc: unknown = response.ok ? await response.json() : null;
    return isKmaMidTempFile(doc) ? doc.temps[doc.zones[key] ?? ""] ?? {} : {};
  } catch {
    return {};
  }
}

/** 그날(YYYY-MM-DD) 비 올 확률. 없으면 null. */
export const midPopOn = (file: KmaMidFile, date: string) => file.days.find((day) => day.date === date)?.pop ?? null;
