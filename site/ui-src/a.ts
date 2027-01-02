// 새 화면이 쓰는 날씨 · 동네 · 지도 · 대회 찜. 모두 사이트가 이미 쓰는 lib 그대로(저장 키 · 위치 동의 규칙도 같음).
// 화면(real-a.js)에는 값만 준다: 그림은 화면이 그린다. 위치는 브라우저 안에서만 쓰고 어디로도 보내지 않는다.
import { NATION_KEY, distanceKm, findRegion } from "@/data/regions";
import { fillFor, searchPlaces, type Row } from "@/components/region/region-model";
import { LOCATION_TERMS_HREF } from "@/lib/auth/consents";
import { dongListStatus, loadDongList, loadDongShapes, peekDongList, subscribeDongData, type DongPick } from "@/lib/dong-data";
import { basePointOf, readHereNow, readWhereNow } from "@/lib/here";
import { LOC_AUTO_FLAG, locAutoCheck, locAutoSnapshot, subscribeLocAuto } from "@/lib/loc-auto-site";
import { acceptLocTerms, hasLocTerms } from "@/lib/loc-terms";
import { HERE_TTL_MS, autoLocateOnce, dropHere, findMyRegion, readHome, readLocation, readRegionView, setHome, setView, subscribeLocation } from "@/lib/region-store";
import { RENDER_DAY } from "@/lib/render-day";
import { MEET_NAVER_NAME_ON, UI_ERRORS_ON, WEB_LOCATE_ENABLED, WEB_RUN_TRACK_ON } from "@/lib/site";
import { sunHours } from "@/lib/today-sky";
import { WeatherUnavailableError, fetchWeather } from "@/lib/weather";
import { AIR_GRADES, airHere, fetchAir, type AirHere } from "@/lib/weather/air";
import { fetchKmaMid, fetchKmaMidTemps, midRegId } from "@/lib/weather/kma-mid";
import { snows, type HourLevel } from "@/lib/weather/kma-level";
import { readPhoto } from "./b-photo";
import { offer } from "./rb";

// ── 동네 ──
type PlaceNow = { key: string; name: string; sido: string; city: string; region: { lat: number; lng: number }; at: [number, number]; /** 동네 가운데(남에게 보이는 자리의 처음 값. 지금 위치가 아님) */ mid: [number, number]; level: string; fromHere: boolean; /** 실제 자리가 고른 동네와 다른 시군구 */ away: boolean; /** 기기가 알려 준 내 자리(지도의 파란 점). 모르면 null: 구청을 대신 쓰지 않는다(말씀 535). 고른 동네와 달라도 점과 거리는 이 자리다(536) */ me: [number, number] | null; /** 그 자리가 어긋날 수 있는 거리(m) */ acc: number; /** 그 자리를 쓰는 끝 시각 */ till: number };

let held: PlaceNow | null = null;

/** 지금 보는 동네(내 동네 → 지금 위치). 안 골랐거나 전국으로 보는 중이면 null. 이름은 동 → 시 · 군 · 구. */
function placeNow(): PlaceNow | null {
  const loc = readLocation();
  if (loc.status === "asking") return held; // 다시 재는 동안 화면은 그대로
  return (held = placeRead(loc.at ?? 0));
}
function placeRead(at: number): PlaceNow | null {
  const where = readWhereNow();
  const point = where.view === "nation" ? null : readHereNow().point;
  const base = point ? { lat: point.lat, lng: point.lng, level: "here" } : basePointOf(where, null);
  if (!where.shown || !base || where.shown.region.key === NATION_KEY) return null;
  const { region, dong } = where.shown;
  const mid = basePointOf({ ...where, fromHere: false }, null) ?? region;
  if (dong) void loadDongShapes(region.key);
  return { key: region.key, name: dong?.name ?? region.city, sido: region.sido, city: region.city, region: { lat: region.lat, lng: region.lng }, at: [base.lat, base.lng], mid: [mid.lat, mid.lng], level: base.level, fromHere: where.fromHere, away: Boolean(point) && readHereNow().region?.key !== region.key, me: point && [point.lat, point.lng], acc: point?.acc ?? 0, till: at + HERE_TTL_MS };
}

const askServer = async () => {
  const [{ getLiveDb }, { LIVE_TABLE }] = await Promise.all([import("@/lib/live/mode"), import("@/lib/live/api")]);
  const db = await getLiveDb();
  if (!db) return false;
  const { data, error } = await db.query<{ key: string; enabled: boolean }>(LIVE_TABLE.featureFlags, { select: "key,enabled", filters: [{ col: "key", op: "eq", value: LOC_AUTO_FLAG }], limit: 1 });
  return !error && (data ?? []).some((row) => row.key === LOC_AUTO_FLAG && row.enabled === true);
};

/** 동네가 바뀌면 알려 준다. 스위치 loc.auto 가 켜져 있고 약관 기록과 허락이 다 있으면 조용히 한 번 찾는다(사이트의 동네 칩과 같음). */
function placeWatch(onChange: () => void) {
  subscribeLocation(onChange);
  subscribeDongData(onChange);
  subscribeLocAuto(() => { if (locAutoSnapshot()) void autoLocateOnce(); onChange(); });
  window.setTimeout(() => locAutoCheck(askServer), 1500);
}

type PlaceRow = { id: string; name: string; sub: string; fill?: string; key: string; dong: DongPick | null; km: number | null };
const rowOf = (row: Row): PlaceRow => {
  const { region } = row;
  if (row.kind === "dong") return { id: `d${row.dong.id}`, name: row.dong.name, sub: `${region.sido} ${row.dong.gu}`, key: region.key, dong: { id: row.dong.id, name: row.dong.name }, km: row.km };
  if (row.kind === "all") return { id: `a${region.key}`, name: `${region.city} 전체`, sub: region.sido, key: region.key, dong: null, km: null };
  return { id: `g${region.key}`, name: region.label, sub: row.via ?? "", key: region.key, dong: null, km: row.km, ...(dongListStatus() === "ready" ? { fill: fillFor(region) } : {}) };
};

/** 동네 찾기. 동 목록은 스위치 loc.auto 가 켜졌을 때만(꺼짐이면 시 · 군 · 구까지). */
async function placeFind(query: string, limit = 20): Promise<PlaceRow[]> {
  if (locAutoSnapshot()) await loadDongList();
  const now = placeNow();
  return searchPlaces(query, locAutoSnapshot() ? peekDongList() : null, now ? { lat: now.at[0], lng: now.at[1] } : null).rows.slice(0, limit).map(rowOf);
}

function placeSet(key: string, dong: DongPick | null) {
  if (readHereNow().region?.key !== key) dropHere();
  setHome(key, dong);
  setView("home");
}

/** 사람이 [내 위치]를 눌렀을 때만. 늘 새로 잰다(말씀 535).
 *  pick = 동네 고르기의 「현재 위치」: 잰 곳이 내 동네가 된다. 지도의 단추는 손으로 고른 동네를 그대로 두고 점과 거리만 실제 자리로 한다(536). 동네가 없거나 위치로 정한 사람은 따라 바뀐다. */
async function placeLocate(pick?: boolean): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (locAutoSnapshot() && !hasLocTerms()) acceptLocTerms();
  const found = await findMyRegion({ fresh: true });
  if (!found.ok) return { ok: false, reason: found.reason };
  if (pick || !readHome() || readRegionView() === "here") setHome(found.region.key, found.dong, "here");
  return { ok: true };
}

// ── 대기질 · 자외선 ──
let airFile: { at: number; file: ReturnType<typeof fetchAir> } | null = null;
/** 미세먼지 · 초미세먼지(가까운 측정소 값과 오늘 · 내일 등급)와 자외선. 고르는 일은 기기 안에서만. 없으면 null. */
async function air(place: Pick<PlaceNow, "key" | "at" | "mid" | "away">): Promise<AirHere | null> {
  if (!airFile || Date.now() - airFile.at > 10 * 60_000) airFile = { at: Date.now(), file: fetchAir() };
  const file = await airFile.file;
  if (!file) { airFile = null; return null; }
  const [lat, lng] = place.away ? place.mid : place.at; // 날씨와 같은 동네의 것
  return airHere(file, { key: place.key, lat, lng });
}

// ── 날씨 ──
export type UiHour = { date: string; h: number; t: number; mm: number | null; sn: number | null; pp: number; w: number | null; lv?: HourLevel; vec: number | null; hu: number; cloud: number };
export type UiMid = { date: string; pop: number; am?: { pop: number; sky?: string }; pm?: { pop: number; sky?: string }; sky?: string; lo?: number; hi?: number };
const one = (v: number) => Math.round(v * 10) / 10;

/** 고른 동네(시 · 군 · 구)의 시간별 예보와 4~10일 뒤 중기예보. none = 그 동네 예보 파일이 아직 없음. */
async function weather(place: Pick<PlaceNow, "key" | "sido" | "city" | "region">): Promise<{ ok: true; at: number; hours: UiHour[]; mid: UiMid[] } | { ok: false; none: boolean }> {
  try {
    const regId = midRegId(place.sido, place.city);
    const [now, mid, temps] = await Promise.all([fetchWeather({ key: place.key, ...place.region }), regId ? fetchKmaMid(regId) : null, fetchKmaMidTemps(place.key)]);
    const hours = now.hours.map((h) => ({
      date: h.time.slice(0, 10), h: h.hour, t: Math.round(h.temp), sn: h.grade?.snow ? null : one(h.snow ?? 0), mm: snows(h) ? 0 : h.rain == null ? null : one(h.rain), pp: Math.round(h.pop), w: h.wind == null ? null : Math.round(h.wind), ...(h.grade ? { lv: h.grade } : {}),
      vec: typeof h.vec === "number" ? h.vec : null, hu: Math.round(h.humidity), cloud: h.code >= 3 ? 2 : h.code >= 2 ? 1 : 0,
    }));
    return { ok: true, at: now.fetchedAt, hours, mid: (mid?.days ?? []).map((d) => ({ ...d, lo: temps[d.date]?.[0], hi: temps[d.date]?.[1] })) };
  } catch (error) {
    return { ok: false, none: error instanceof WeatherUnavailableError };
  }
}

/** 그날 그 동네의 해 뜨고 지는 시각(시 단위 소수, 한국 시각). */
const sun = (at: readonly [number, number], iso: string) => sunHours(at[0], at[1], iso);

// ── 네이버 지도(필요할 때만) ──
const NAVER_KEY = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID ?? "";
type NaverMaps = { Map: new (el: HTMLElement, options: Record<string, unknown>) => { setCenter(c: unknown): void; setZoom(z: number): void }; LatLng: new (lat: number, lng: number) => unknown };
let loading: Promise<NaverMaps> | null = null;
let refused = !NAVER_KEY;
const refusedCalls: (() => void)[] = [];

/** 지도 스크립트를 한 번만 싣는다(components/WebMap.tsx 와 같은 열쇠 · 같은 규칙). 열쇠가 없거나 거절되면 reject. */
function naver(again = false): Promise<NaverMaps> {
  const page = window as unknown as { naver?: { maps?: NaverMaps }; navermap_authFailure?: () => void };
  if (again && refused && NAVER_KEY) { refused = false; delete page.naver; }
  if (refused) return Promise.reject(new Error("naver map refused"));
  if (page.naver?.maps) return Promise.resolve(page.naver.maps);
  return (loading ??= new Promise<NaverMaps>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => { loading = null; script.remove(); reject(new Error("naver map unavailable")); };
    const timer = window.setTimeout(fail, 12_000);
    page.navermap_authFailure = () => { refused = true; window.clearTimeout(timer); fail(); refusedCalls.forEach((call) => call()); };
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(NAVER_KEY)}${MEET_NAVER_NAME_ON ? "&submodules=geocoder" : ""}`; // 주소 찾기는 정모 자리의 건물 이름을 찾을 때만
    script.async = true;
    script.onload = () => { window.clearTimeout(timer); if (page.naver?.maps) resolve(page.naver.maps); else fail(); };
    script.onerror = () => { window.clearTimeout(timer); fail(); };
    document.head.append(script);
  }));
}

// ── 대회 찜 · 알림(로그인 전, 이 기기): 사이트와 같은 키 ──
const ALERTS_KEY = "robom:race-alerts:v1";
const readIds = () => { try { return (window.localStorage.getItem(ALERTS_KEY) ?? "").split(",").filter(Boolean); } catch { return []; } };
const writeIds = (ids: readonly string[]) => { try { window.localStorage.setItem(ALERTS_KEY, ids.join(",")); window.dispatchEvent(new StorageEvent("storage", { key: ALERTS_KEY })); } catch { /* 이 화면에서만 */ } };

// ── QR(PC 「휴대폰으로」 창) ──
const QUIET = 4; // 둘레 빈칸(칸 수). 카메라가 읽는 데 필요한 너비.
let qrLib: typeof import("qrcode") | null = null;
let qrNo = 0;
const qrBody = (text: string, lib: typeof import("qrcode")) => {
  // 짧은 주소는 M, 길면 칸이 덜 촘촘한 L.
  const { modules } = lib.create(text, { errorCorrectionLevel: text.length > 120 ? "L" : "M" });
  const side = modules.size + QUIET * 2;
  let path = "";
  for (let row = 0; row < modules.size; row += 1) for (let column = 0; column < modules.size; column += 1) if (modules.get(row, column)) path += `M${column + QUIET} ${row + QUIET}h1v1h-1z`;
  return { side, inner: `<path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#000" d="${path}"/>` };
};
/** 글 → QR svg 글. 그리개는 처음 부를 때 받는다: 그때는 빈 svg 를 먼저 주고, 받는 대로 화면의 그 자리를 채운다. */
function qrSvg(text: string | Promise<string>): string {
  const wrap = (side: number, inner: string, id = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="188" height="188" shape-rendering="crispEdges"${id}>${inner}</svg>`;
  if (qrLib && typeof text === "string") { const { side, inner } = qrBody(text, qrLib); return wrap(side, inner); }
  const id = `qr${(qrNo += 1)}`;
  void Promise.all([text, import("qrcode")]).then(([value, lib]) => {
    qrLib = "create" in lib ? lib : (lib as unknown as { default: typeof import("qrcode") }).default;
    const at = document.querySelector(`svg[data-qr="${id}"]`);
    if (!at) return;
    const { side, inner } = qrBody(value, qrLib);
    at.setAttribute("viewBox", `0 0 ${side} ${side}`);
    at.innerHTML = inner;
  }).catch(() => { document.querySelector(`svg[data-qr="${id}"]`)?.closest("span")?.remove(); });
  return wrap(1, "", ` data-qr="${id}"`);
}

offer({
  qrSvg,
  webRun: WEB_RUN_TRACK_ON, // 웹에서 달리며 거리를 재는지(lib/site.ts). 꺼져 있으면 웹에서는 쓸 수 없는 설정 줄을 숨긴다
  kind: (window as unknown as { KIND?: "phone" | "tablet" | "pc" }).KIND ?? "pc", // 기기 종류(index.html 이 정하고, 앱이 바꿀 수 있다)
  place: { now: placeNow, watch: placeWatch, find: placeFind, set: placeSet, locate: placeLocate, /** 누르면 바로 재도 되는지. 아니면(위치 약관을 아직 안 본 사람) 약관이 적힌 「현재 위치」 단추를 먼저 보인다. */ ready: () => !locAutoSnapshot() || hasLocTerms(), canLocate: () => WEB_LOCATE_ENABLED && "geolocation" in navigator, terms: LOCATION_TERMS_HREF, findRegion },
  weather, air, airGrades: AIR_GRADES, sun,
  naver: { load: naver, ok: () => !refused, onRefused: (call: () => void) => { refusedCalls.push(call); } },
  raceAlerts: { read: readIds, write: writeIds },
  distanceKm,
  photo: readPhoto,
});

// 화면 오류 알림(lib/site.ts UI_ERRORS_ON). 꺼져 있으면 묶음에도 들어가지 않는다.
if (UI_ERRORS_ON) void import("@/lib/live/ui-errors").then(({ watchUiErrors }) => watchUiErrors(() => ({
  screen: (window as unknown as { UIAT?: () => string }).UIAT?.() ?? "", build: process.env.NEXT_PUBLIC_BUILD_SHA?.slice(0, 7) || RENDER_DAY,
  device: "ReactNativeWebView" in window ? "app" : (window as unknown as { KIND?: string }).KIND ?? "pc",
})));
