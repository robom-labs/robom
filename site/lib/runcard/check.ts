// 인증 카드 자료(판 1) 검사 — 서버(20-S1)가 지킬 규칙과 같은 것(REVISION_v24 §63-4 마 · §63-A ② · ③).
// 앱 · 사이트가 올리기 전에 같은 검사를 해서 "서버에서 거절"을 미리 막아요. 서버 SQL 이 이 규칙의 원본을 따라 만들어져요.
//
//   - 크기: JSON 4KB(UTF-8 바이트) 이하 — 모르는 이름을 버리기 전의 크기로 봐요(서버가 받는 몸체 크기).
//   - 거절: 어디에 있든 좌표 · 몸 자료 이름(lat · lon · lng · gpx · hr · kcal · weight 와 그 변형 — forbiddenKey).
//   - 모르는 이름은 버려요(맨 위 · items · total · fields · route).
//   - 숫자 범위: 거리 0~300km · 시간 1초~48시간(정수) · 페이스가 시간 ÷ 거리와 ±5% 안 · 합계가 줄들의 합과 ±5% 안.
//   - label · 동네 · 도장 · 닉네임 20자 · 좌표처럼 보이는 숫자(소수 넷째 자리 이상) 거절. (막는 말 · 연락처 가림은 서버 몫)
//   - 고른 칸 6칸까지 · 길 점 2~120개 · 0~1000 정수 · trim 은 0 · 200 · 500 · 1000(게시판이면 200 이상).
//   - 면 faces: "route" · "stats" 중 1~2개(겹침 · 모르는 이름 · 빈 배열 = "faces"). 없으면 옛 카드(길 있으면 둘 다, 없으면 stats).
//     faces 에 "route" 가 없는데 route 가 있으면 "route.face"(길 모양 검사보다 먼저). 순서: v · theme · date · side · faces · items · total · fields · route.face · route.
import { parseDay } from "./format";
import { cleanText } from "./title";
import { BOARD_MIN_TRIM, CARD_FACES, CARD_FIELD_KEYS, FEELS, ITEM_KINDS, MAX_FIELDS, TRIM_OPTIONS, type CardFace, type CardFields, type CardItem, type CardRoute, type CardTotal, type ItemKind, type RunCard, type Side, type TrimOption } from "./types";

export const CARD_MAX_BYTES = 4096;
export const LABEL_MAX = 20;
export const KM_MAX = 300;
export const SEC_MAX = 48 * 3600;
export const ITEMS_MAX = 6;
/** 시간 · 페이스 · 합계가 서로 맞아야 하는 폭 */
export const MATCH_TOLERANCE = 0.05;
const DEPTH_MAX = 8;
const THEME_RE = /^[a-z][a-z0-9-]{0,23}$/;
const COORD_LIKE = /\d\.\d{4,}/;

/** 이 낱말이 이름에 (낱말로) 들어 있으면 거절: 좌표 · GPS · 몸 자료 */
const FORBIDDEN_TOKENS = new Set([
  "lat", "lon", "lng", "latitude", "longitude", "latlng", "latlon", "lnglat", "lonlat",
  "coord", "coords", "coordinate", "coordinates", "gps", "gpx", "geo", "geojson", "polyline",
  "hr", "hrm", "bpm", "pulse", "heart", "heartrate",
  "kcal", "cal", "cals", "calorie", "calories",
  "weight", "kg", "lbs", "bmi", "height", "fat", "age", "birth", "birthday", "birthyear", "dob",
]);
/** 이 조각이 이름 어디에든 있으면 거절 */
const FORBIDDEN_PARTS = /heart|calori|kcal|weight|latitude|longitude|gpx|birth/;
/** 한글 이름 조각(서버 BOARD_API §8-2 와 같은 목록) */
const FORBIDDEN_KO = /심박|맥박|칼로리|열량|몸무게|체중|체지방|신장|나이|생일|위도|경도|좌표|주소|위치/;
/** 동네는 시 · 군 · 구까지만(동 · 읍 · 면 단위 거절 — 서버와 같음) */
const REGION_END = /[시군구]$/;

/** 좌표 · 몸 자료처럼 보이는 이름인가(startLat · avg_hr · maxHR · heartRate · bodyWeight · Kcal · 심박수 · 위도 …) */
export function forbiddenKey(name: string): boolean {
  if (FORBIDDEN_KO.test(String(name))) return true;
  const flat = String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (FORBIDDEN_PARTS.test(flat)) return true;
  const tokens = String(name)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/);
  return tokens.some((token) => FORBIDDEN_TOKENS.has(token)) || FORBIDDEN_TOKENS.has(flat);
}

/** UTF-8 바이트 수(TextEncoder 없이) */
export function utf8Bytes(text: string): number {
  let bytes = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export type CheckOptions = {
  /** 게시판에 올리는 카드(가림 200m 이상) */
  board?: boolean;
  /** 한국 날짜 오늘("YYYY-MM-DD" — koreaDay(Date.now())). 주면 date 는 이날 +1일까지만(서버와 같음). */
  today?: string;
};

/** 카드 date 가장 이른 날(서버와 같음) */
export const DATE_MIN = "2000-01-01";
const KST_MS = 9 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** 시각(ms) → 한국 날짜 "YYYY-MM-DD". 시계는 부르는 쪽이 줘요. */
export function koreaDay(ms: number): string {
  return isoDay(ms + KST_MS);
}

/** "YYYY-MM-DD" 다음 날 */
function nextDay(day: string): string | null {
  const parts = parseDay(day);
  if (!parts) return null;
  return isoDay(Date.UTC(parts[0], parts[1] - 1, parts[2]) + DAY_MS);
}
export type CheckResult = { ok: true; card: RunCard } | { ok: false; reason: string };

class Reject {
  reason: string;
  constructor(reason: string) {
    this.reason = reason;
  }
}
const fail = (reason: string): never => {
  throw new Reject(reason);
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isInt = (v: unknown): v is number => isNum(v) && Number.isInteger(v);
const near = (a: number, b: number, floor: number) => Math.abs(a - b) <= Math.max(floor, MATCH_TOLERANCE * Math.abs(b));

function findForbidden(value: unknown, depth: number): string | null {
  if (depth > DEPTH_MAX) return "too_deep";
  if (Array.isArray(value)) {
    for (const v of value) {
      const found = findForbidden(v, depth + 1);
      if (found) return found;
    }
  } else if (isObj(value)) {
    for (const [key, v] of Object.entries(value)) {
      if (forbiddenKey(key)) return `forbidden:${key}`;
      const found = findForbidden(v, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function text(value: unknown, where: string): string {
  if (typeof value !== "string") return fail(where);
  const clean = cleanText(value);
  if (!clean || Array.from(clean).length > LABEL_MAX || COORD_LIKE.test(clean)) return fail(where);
  return clean;
}

function checkItem(value: unknown, i: number): CardItem {
  const at = `items[${i}]`;
  if (!isObj(value)) return fail(at);
  if (!(ITEM_KINDS as readonly unknown[]).includes(value.kind)) return fail(`${at}.kind`);
  const item: CardItem = { kind: value.kind as ItemKind, label: text(value.label, `${at}.label`), sec: 0 };
  if (value.km !== undefined) {
    if (!isNum(value.km) || value.km < 0 || value.km > KM_MAX) return fail(`${at}.km`);
    item.km = value.km;
  }
  if (!isInt(value.sec) || value.sec < 1 || value.sec > SEC_MAX) return fail(`${at}.sec`);
  item.sec = value.sec;
  if (value.pace !== undefined) {
    if (!isNum(value.pace) || value.pace <= 0 || !item.km) return fail(`${at}.pace`);
    if (!near(value.pace, item.sec / item.km, 1)) return fail(`${at}.pace`);
    item.pace = value.pace;
  }
  return item;
}

function checkTotal(value: unknown, items: CardItem[]): CardTotal {
  if (!isObj(value)) return fail("total");
  if (!isInt(value.sec) || value.sec < 1 || value.sec > SEC_MAX) return fail("total.sec");
  const sumSec = items.reduce((sum, item) => sum + item.sec, 0);
  if (!near(value.sec, sumSec, 1)) return fail("total.sec");
  const total: CardTotal = { sec: value.sec };
  if (value.km !== undefined) {
    const withKm = items.filter((item) => item.km !== undefined);
    if (!isNum(value.km) || value.km < 0 || value.km > KM_MAX || withKm.length === 0) return fail("total.km");
    if (!near(value.km, withKm.reduce((sum, item) => sum + (item.km ?? 0), 0), 0.01)) return fail("total.km");
    total.km = value.km;
  }
  return total;
}

const inRange = (v: unknown, lo: number, hi: number) => isNum(v) && v >= lo && v <= hi;
const PACE_MIN = 100;
const PACE_MAX = 3600;

function checkFields(value: unknown): CardFields {
  if (value === undefined) return {};
  if (!isObj(value)) return fail("fields");
  const keys = CARD_FIELD_KEYS.filter((key) => value[key] !== undefined);
  if (keys.length > MAX_FIELDS) return fail("fields.count");
  const out: CardFields = {};
  for (const key of keys) {
    const v = value[key];
    const where = `fields.${key}`;
    switch (key) {
      case "cadence":
        if (!inRange(v, 100, 260)) fail(where);
        out.cadence = v as number;
        break;
      case "laps":
        if (!Array.isArray(v) || v.length < 1 || v.length > 5 || !v.every((pace) => inRange(pace, PACE_MIN, PACE_MAX))) fail(where);
        out.laps = (v as number[]).slice();
        break;
      case "bestKm":
        if (!inRange(v, PACE_MIN, PACE_MAX)) fail(where);
        out.bestKm = v as number;
        break;
      case "feel":
        if (!(FEELS as readonly unknown[]).includes(v)) fail(where);
        out.feel = v as CardFields["feel"];
        break;
      case "monthKm":
        if (!inRange(v, 0, 5000)) fail(where);
        out.monthKm = v as number;
        break;
      case "streak":
        if (!isInt(v) || v < 0 || v > 1000) fail(where);
        out.streak = v as number;
        break;
      case "region": {
        const region = text(v, where);
        if (!REGION_END.test(region)) fail(where);
        out.region = region;
        break;
      }
      case "stamp":
      case "nick":
        out[key] = text(v, where);
        break;
    }
  }
  return out;
}

function checkRoute(value: unknown, board: boolean): CardRoute {
  if (!isObj(value)) return fail("route");
  const { pts, ar, trim } = value;
  if (!Array.isArray(pts) || pts.length < 2 || pts.length > 120) return fail("route.pts");
  const clean: [number, number][] = [];
  for (const p of pts) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every((v) => isInt(v) && v >= 0 && v <= 1000)) return fail("route.pts");
    clean.push([p[0], p[1]]);
  }
  if (!inRange(ar, 0.01, 100)) return fail("route.ar");
  if (!(TRIM_OPTIONS as readonly unknown[]).includes(trim)) return fail("route.trim");
  if (board && (trim as number) < BOARD_MIN_TRIM) return fail("route.trim");
  return { pts: clean, ar: ar as number, trim: trim as TrimOption };
}

/**
 * 면(faces) 검사: "route" · "stats" 둘 중에서 1~2개 · 겹침 · 모르는 이름 · 빈 배열 · 배열 아님 = "faces".
 * faces 가 없는 옛 카드는 길이 있으면 ["route","stats"], 없으면 ["stats"] 로 봐요. 돌려줄 때는 CARD_FACES 순서로.
 */
function checkFaces(value: unknown, hasRoute: boolean): CardFace[] {
  if (value === undefined) return hasRoute ? ["route", "stats"] : ["stats"];
  if (!Array.isArray(value) || value.length < 1 || value.length > CARD_FACES.length) return fail("faces");
  if (!value.every((face) => (CARD_FACES as readonly unknown[]).includes(face)) || new Set(value).size !== value.length) return fail("faces");
  return CARD_FACES.filter((face) => value.includes(face));
}

function build(input: Obj, board: boolean, today?: string): RunCard {
  if (input.v !== 1) fail("v");
  if (typeof input.theme !== "string" || !THEME_RE.test(input.theme)) fail("theme");
  if (typeof input.date !== "string" || !parseDay(input.date) || input.date < DATE_MIN) fail("date");
  if (today !== undefined) {
    const latest = nextDay(today);
    if (!latest || (input.date as string) > latest) fail("date");
  }
  if (input.side !== "left" && input.side !== "right") fail("side");
  const faces = checkFaces(input.faces, input.route !== undefined);
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > ITEMS_MAX) fail("items");
  const items = (input.items as unknown[]).map(checkItem);
  const card: RunCard = { v: 1, theme: input.theme as string, items, total: checkTotal(input.total, items), date: input.date as string, fields: checkFields(input.fields), side: input.side as Side, faces };
  if (input.route !== undefined) {
    // 길 면을 뺐으면 길 자료(점 · ar · trim 모두 route 안)가 아예 없어야 해요(§63) — 길 모양 검사보다 먼저.
    if (!faces.includes("route")) fail("route.face");
    card.route = checkRoute(input.route, board);
  }
  return card;
}

/** 카드 자료 검사. 통과하면 모르는 이름을 버리고 글을 다듬은 카드, 아니면 까닭(예 "forbidden:lat" · "route.trim" · "too_big"). */
export function checkCard(input: unknown, options: CheckOptions = {}): CheckResult {
  if (!isObj(input)) return { ok: false, reason: "not_object" };
  let json: string | undefined;
  try {
    json = JSON.stringify(input);
  } catch {
    return { ok: false, reason: "not_json" };
  }
  if (typeof json !== "string") return { ok: false, reason: "not_json" };
  if (utf8Bytes(json) > CARD_MAX_BYTES) return { ok: false, reason: "too_big" };
  const forbidden = findForbidden(input, 0);
  if (forbidden) return { ok: false, reason: forbidden };
  try {
    return { ok: true, card: build(input, options.board === true, options.today) };
  } catch (error) {
    if (error instanceof Reject) return { ok: false, reason: error.reason };
    throw error;
  }
}
