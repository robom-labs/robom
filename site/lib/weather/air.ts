// 대기질(에어코리아)과 자외선(기상청 생활기상지수). 빌드 때 scripts/air-forecast.mjs 가 받아 둔 정적 파일(/weather-data/air.json) 하나를 읽는다.
// 파일에는 전국 측정소 값이 다 들어 있고, 내 동네에서 가까운 곳은 브라우저 안에서 고른다(어느 동네인지 서버로 나가지 않는다).
// 규칙: 숫자는 측정한 값뿐이다. 앞으로의 먼지는 하루 · 권역 등급만 있고 시간마다의 값은 없다. 없는 것은 null(화면은 그 칸을 숨긴다).
export const AIR_PATH = "/weather-data/air.json";
export const AIR_PROVIDER = { name: "한국환경공단 에어코리아", credit: "한국환경공단 에어코리아 자료", url: "https://www.airkorea.or.kr/", licence: "공공누리 제3유형" } as const;

/** 측정값은 3시간까지, 측정소는 20km 까지. */
export const AIR_MAX_AGE_MS = 3 * 3_600_000;
export const AIR_MAX_KM = 20;

/** 0 좋음 · 1 보통 · 2 나쁨 · 3 매우 나쁨 */
export type AirGrade = 0 | 1 | 2 | 3;
export const AIR_GRADES = ["좋음", "보통", "나쁨", "매우 나쁨"] as const;
/** [측정소, 위도, 경도, PM10, PM2.5, 잰 시각(한국 "YYYY-MM-DDTHH:MM")] */
export type AirStation = [name: string, lat: number, lng: number, pm10: number | null, pm25: number | null, at: string];
/** 날짜 → 권역 → [PM10 등급, PM2.5 등급] */
export type AirOutlook = Record<string, Record<string, [AirGrade | null, AirGrade | null]>>;
/** 동네 열쇠 → base 부터 3시간마다의 지수 */
export type UvTable = { base: string; at: Record<string, (number | null)[]> };
export type AirFile = { v: 1; fetchedAt: number; stations: AirStation[]; outlook: AirOutlook; uv: UvTable | null };

const LIMITS = { pm10: [30, 80, 150], pm25: [15, 35, 75] } as const;
/** 환경부 등급 기준(PM10 30 · 80 · 150, PM2.5 15 · 35 · 75). */
export function airGrade(kind: keyof typeof LIMITS, value: number): AirGrade {
  const over = LIMITS[kind].findIndex((limit) => value <= limit);
  return (over < 0 ? 3 : over) as AirGrade;
}

/** 여러 가지로 적히는 시 · 도 이름 → data/regions.ts 이름. 광주 · 전남은 한 시(2026-07-01). */
export function sidoOf(name: string): string {
  const full: Record<string, string> = { 충청북도: "충북", 충청남도: "충남", 전라북도: "전북", 전북특별자치도: "전북", 전라남도: "전남광주", 경상북도: "경북", 경상남도: "경남", 전남: "전남광주", 광주: "전남광주", 광주광역시: "전남광주" };
  return full[name] ?? (name.startsWith("전남광주") ? "전남광주" : name.slice(0, 2));
}

// ── 받은 답 → 파일(scripts/air-forecast.mjs 가 쓴다) ──
type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "");
/** "2026-12-25 14:00" → "2026-12-25T14:00". 자정은 앞날 "24:00" 으로도 온다. */
export function airTime(value: unknown): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(text(value));
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])).toISOString().slice(0, 16);
}
/** 한국 시각 글 → 밀리초 */
export const airMs = (at: string) => Date.parse(`${at}:00+09:00`);
const fresh = (at: string, now: number) => now - airMs(at) <= AIR_MAX_AGE_MS && airMs(at) - now <= 3_600_000;
/** 값 하나. 「-」 · 빈칸 · 점검 표시가 있으면 null. */
function measured(row: Row, key: "pm10" | "pm25"): number | null {
  const raw = text(row[`${key}Value`]);
  if (!/^\d+$/.test(raw) || text(row[`${key}Flag`])) return null;
  const value = Number(raw);
  return value <= 2000 ? value : null;
}

/** 시 · 도별 실시간 측정 답의 줄들 → 자리를 아는 측정소만. */
export function toStations(rows: readonly Row[], places: readonly (readonly [string, string, number, number])[], now: number): AirStation[] {
  const at = new Map(places.map((p) => [p[0], p]));
  const out: AirStation[] = [];
  for (const row of rows) {
    const place = at.get(text(row.stationName)), time = airTime(row.dataTime);
    if (!place || !time || !fresh(time, now) || (text(row.sidoName) && sidoOf(text(row.sidoName)) !== place[1])) continue;
    const pm10 = measured(row, "pm10"), pm25 = measured(row, "pm25");
    if (pm10 !== null || pm25 !== null) out.push([place[0], place[2], place[3], pm10, pm25, time]);
  }
  return out;
}

/** "서울 : 보통,제주 : 좋음,…" → 권역마다 등급. 모르는 글(예보없음)은 뺀다. */
export function parseGrades(value: unknown): Record<string, AirGrade> {
  const out: Record<string, AirGrade> = {};
  for (const part of text(value).split(",")) {
    const [zone, grade] = part.split(":").map((s) => s.trim());
    const at = AIR_GRADES.findIndex((g) => g.replace(" ", "") === (grade ?? "").replace(/\s/g, ""));
    if (zone && at >= 0) out[zone] = at as AirGrade;
  }
  return out;
}
/** 예보통보 답의 줄들 → 고른 날들의 권역 등급. 같은 날은 늦게 나온 발표가 이긴다. */
export function toOutlook(rows: readonly Row[], days: readonly string[]): AirOutlook {
  const out: AirOutlook = {};
  const order = (row: Row) => text(row.dataTime).replace(/\s*발표.*$/, "").replace(/(\d+)시/, (_, h: string) => h.padStart(2, "0"));
  for (const row of [...rows].sort((a, b) => order(a).localeCompare(order(b)))) {
    const kind = ["PM10", "PM25"].indexOf(text(row.informCode)), day = text(row.informData);
    if (kind < 0 || !days.includes(day)) continue;
    for (const [zone, grade] of Object.entries(parseGrades(row.informGrade))) ((out[day] ??= {})[zone] ??= [null, null])[kind] = grade;
  }
  return out;
}

/** 자외선 답의 줄들 → 동네마다 3시간 값. areas = 동네 열쇠 → 시 · 군 · 구 코드(5자리)들. 그 동네 줄이 없으면 시 · 도 줄. */
export function toUv(rows: readonly Row[], areas: Readonly<Record<string, readonly string[]>>): UvTable | null {
  const dates = rows.map((row) => text(row.date)).filter((d) => /^\d{10}$/.test(d)).sort();
  const last = dates.at(-1);
  if (!last) return null;
  const byArea = new Map(rows.filter((row) => text(row.date) === last).map((row) => [text(row.areaNo), row]));
  const at: UvTable["at"] = {};
  for (const [key, codes] of Object.entries(areas)) {
    const row = codes.map((c) => byArea.get(`${c}00000`)).find(Boolean) ?? [...new Set(codes.map((c) => c.slice(0, 2)))].map((c) => byArea.get(`${c}00000000`)).find(Boolean);
    if (!row) continue;
    const values = Array.from({ length: 17 }, (_, i) => { const v = text(row[`h${i * 3}`]); return /^\d+(\.\d+)?$/.test(v) && Number(v) <= 20 ? Math.round(Number(v)) : null; });
    if (values.some((v) => v !== null)) at[key] = values;
  }
  return Object.keys(at).length ? { base: `${last.slice(0, 4)}-${last.slice(4, 6)}-${last.slice(6, 8)}T${last.slice(8, 10)}:00`, at } : null;
}

// ── 파일 → 내 동네(브라우저) ──
/** 에어코리아는 권역마다의 시 · 군 목록을 공개 쪽에 두지 않는다. 자료마다 달리 넣는 곳은 두 권역 등급이 같을 때만 쓴다. */
const NORTH = ["고양시", "파주시", "의정부시", "양주시", "동두천시", "포천시", "연천군"], EITHER_GG = ["남양주시", "구리시", "가평군", "김포시"];
const EAST = ["강릉시", "동해시", "속초시", "삼척시", "고성군", "양양군"], EITHER_GW = ["태백시"];
export function airZones(key: string): string[] {
  const [sido, city = ""] = key.split(" ");
  if (sido === "경기") return EITHER_GG.includes(city) ? ["경기북부", "경기남부"] : [NORTH.includes(city) ? "경기북부" : "경기남부"];
  if (sido === "강원") return EITHER_GW.includes(city) ? ["영동", "영서"] : [EAST.includes(city) ? "영동" : "영서"];
  if (sido === "전남광주") return [city.endsWith("구") ? "광주" : "전남"];
  return [sido];
}

export type Measured = { value: number; grade: AirGrade; station: string; at: string };
export type AirDay = { pm10: AirGrade | null; pm25: AirGrade | null };
export type AirHere = { pm10: Measured | null; pm25: Measured | null; days: Record<string, AirDay>; uv: Record<string, number> };

const km = (aLat: number, aLng: number, bLat: number, bLng: number) => Math.hypot((aLat - bLat) * 111.2, (aLng - bLng) * 111.2 * Math.cos((((aLat + bLat) / 2) * Math.PI) / 180));

export function airHere(file: AirFile, place: { key: string; lat: number; lng: number }, now = Date.now()): AirHere {
  const near = file.stations.filter((s) => fresh(s[5], now)).map((s) => ({ s, d: km(place.lat, place.lng, s[1], s[2]) })).filter((x) => x.d <= AIR_MAX_KM).sort((a, b) => a.d - b.d);
  const pick = (kind: "pm10" | "pm25", i: 3 | 4): Measured | null => {
    const hit = near.find((x) => x.s[i] !== null)?.s;
    return hit ? { value: hit[i] as number, grade: airGrade(kind, hit[i] as number), station: hit[0], at: hit[5] } : null;
  };
  const days: AirHere["days"] = {}, zones = airZones(place.key);
  for (const [day, byZone] of Object.entries(file.outlook)) {
    const same = (i: 0 | 1) => { const g = zones.map((z) => byZone[z]?.[i] ?? null); return g.every((x) => x === g[0]) ? g[0] : null; };
    const d = { pm10: same(0), pm25: same(1) };
    if (d.pm10 !== null || d.pm25 !== null) days[day] = d;
  }
  const uv: AirHere["uv"] = {}, base = file.uv && airMs(file.uv.base);
  if (file.uv && base) (file.uv.at[place.key] ?? []).forEach((v, i) => { if (v !== null) uv[new Date(base + (i * 3 + 9) * 3_600_000).toISOString().slice(0, 13)] = v; });
  return { pm10: pick("pm10", 3), pm25: pick("pm25", 4), days, uv };
}

export function isAirFile(value: unknown): value is AirFile {
  const doc = value as Partial<AirFile> | null;
  return Boolean(doc && doc.v === 1 && Array.isArray(doc.stations) && doc.outlook && typeof doc.outlook === "object" && typeof doc.fetchedAt === "number");
}
/** 받아 둔 파일. 없거나 못 받으면 null(날씨는 그대로 나온다). */
export async function fetchAir(signal?: AbortSignal): Promise<AirFile | null> {
  try {
    const response = await fetch(AIR_PATH, { signal: signal ?? AbortSignal.timeout(8_000), credentials: "omit", referrerPolicy: "no-referrer" });
    const doc: unknown = response.ok ? await response.json() : null;
    return isAirFile(doc) ? doc : null;
  } catch {
    return null;
  }
}
