// 기상청 단기예보를 빌드 때 받아 시·군·구 격자마다 정적 JSON(public/weather-data/kma/<nx>-<ny>.json)으로 만든다.
// 열쇠는 브라우저로 가지 않는다: 이 스크립트만 환경 변수 DATA_GO_KR_SERVICE_KEY(공공데이터포털 Decoding 키)를 읽고, 값은 어디에도 찍지 않는다.
//   GitHub Actions: secrets.DATA_GO_KR_SERVICE_KEY 를 env 로 넘긴 뒤 `node --experimental-strip-types scripts/kma-forecast.mjs`
//   이 맥: set -a; . /Volumes/러닝봄작업/robom-site-work/kma.env; set +a; node --experimental-strip-types scripts/kma-forecast.mjs
// 열쇠가 없으면 아무것도 만들지 않고 0으로 끝난다(사이트는 "날씨 준비 중"을 보여 준다).
// 호출 수: 격자 수 × 2 (어제 23시 발표 = 오늘 0시부터, 가장 최근 발표). 3시간마다 돌려도 하루 약 3,000번(개발 계정 10,000번 안).
// 출처: 기상청 단기예보 조회서비스(공공누리 제1유형) — 화면에는 "기상청 자료"로 표시한다.
import { mkdir, writeFile, readdir, rm } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { REGIONS } from "../data/regions.ts";
import { toKmaGrid } from "../lib/weather/kma-grid.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, process.env.KMA_OUT_DIR ?? "public/weather-data/kma");
const KEY = process.env.DATA_GO_KR_SERVICE_KEY ?? "";
const API = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst";
const BASES = [2, 5, 8, 11, 14, 17, 20, 23];
const CONCURRENCY = 6;
let calls = 0;

if (!KEY) {
  console.log("kma-forecast: DATA_GO_KR_SERVICE_KEY 없음 → 예보 파일을 만들지 않음(사이트는 '날씨 준비 중').");
  process.exit(0);
}

const pad = (n) => String(n).padStart(2, "0");
/** 지금 한국 시각을 UTC 필드로 담은 Date */
const kstNow = () => new Date(Date.now() + 9 * 3_600_000);
const ymd = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;

/** 발표 뒤 약 10분이 지나야 자료가 올라온다 → 가장 최근에 받을 수 있는 발표 시각 */
function latestBase(now = kstNow()) {
  const t = new Date(now.getTime() - 15 * 60_000);
  const hour = [...BASES].reverse().find((b) => b <= t.getUTCHours());
  if (hour === undefined) {
    const y = new Date(t.getTime() - 24 * 3_600_000);
    return { date: ymd(y), time: "2300" };
  }
  return { date: ymd(t), time: `${pad(hour)}00` };
}

async function call(grid, base) {
  const q = new URLSearchParams({ serviceKey: KEY, pageNo: "1", numOfRows: "1500", dataType: "JSON", base_date: base.date, base_time: base.time, nx: String(grid.nx), ny: String(grid.ny) });
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    calls += 1;
    try {
      const response = await fetch(`${API}?${q}`, { signal: AbortSignal.timeout(30_000) });
      const text = await response.text();
      const json = JSON.parse(text); // 열쇠·한도 오류는 XML 로 와서 여기서 실패한다
      const code = json.response?.header?.resultCode;
      if (code === "03") return [];
      if (code !== "00") throw new Error(`resultCode ${code} ${json.response?.header?.resultMsg ?? ""}`);
      return json.response.body.items.item;
    } catch (error) {
      // 주소(열쇠 포함)는 절대 찍지 않는다
      if (attempt === 4) throw new Error(`grid ${grid.nx}-${grid.ny} base ${base.date} ${base.time}: ${String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 120)}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  return [];
}

// ── 계산 (기상청 식) ──
/** 체감온도: 겨울(기온 10°C 이하·바람 1.3m/s 이상)은 기상청 겨울 식, 5~9월은 기상청 여름 식(습구온도 Stull), 그 밖은 기온. */
export function feelsLike(t, rh, ws, month) {
  if (month >= 5 && month <= 9) {
    const tw = t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) + Math.atan(t + rh) - Math.atan(rh - 1.67633) + 0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) - 4.686035;
    return -0.2442 + 0.55399 * tw + 0.45535 * t - 0.0022 * tw * tw + 0.00278 * tw * t + 3.0;
  }
  if (t <= 10 && ws >= 1.3) {
    const v = Math.pow(ws * 3.6, 0.16);
    return 13.12 + 0.6215 * t - 11.37 * v + 0.3965 * v * t;
  }
  return t;
}
const dewPoint = (t, rh) => { const g = Math.log(Math.max(rh, 1) / 100) + (17.62 * t) / (243.12 + t); return (243.12 * g) / (17.62 - g); };
/** 하늘(SKY 1 맑음·3 구름많음·4 흐림)과 강수형태(PTY 0 없음·1 비·2 비/눈·3 눈·4 소나기)를 WMO 코드로(화면 하늘 그림이 WMO 코드를 쓴다). */
function wmo(sky, pty, pcp) {
  if (pty === 3) return 71;
  if (pty === 4) return 80;
  if (pty === 1 || pty === 2) return pcp >= 3 ? 63 : 61;
  return sky >= 4 ? 3 : sky === 3 ? 2 : 0;
}
/** "강수없음", "1mm 미만", "1.0mm", "30.0~50.0mm", "50.0mm 이상" → mm */
function mm(v) {
  if (!v || v === "강수없음") return 0;
  if (v.includes("미만")) return 0.5;
  const n = parseFloat(v.replace(/[^0-9.~]/g, "").split("~")[0]);
  return Number.isFinite(n) ? n : 0;
}
/** "적설없음", "1cm 미만", "1.0cm", "5.0cm 이상" → cm (기상청 SNO) */
function cm(v) {
  if (!v || v === "적설없음") return 0;
  if (v.includes("미만")) return 0.5;
  const n = parseFloat(v.replace(/[^0-9.~]/g, "").split("~")[0]);
  return Number.isFinite(n) ? n : 0;
}
/** 해 뜨고 지는 시각(한국 시간, 시 단위 소수) — NOAA 근사식 */
function sunHours(lat, lng, y, m, d) {
  const rad = Math.PI / 180;
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000) - Math.floor(Date.UTC(y, 0, 0) / 86_400_000);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  const noon = 720 - 4 * lng - eq; // UTC 분
  return { rise: (noon - 4 * ha) / 60 + 9, set: (noon + 4 * ha) / 60 + 9 };
}

function toHours(items, point) {
  const at = new Map();
  for (const it of items) {
    const key = `${it.fcstDate}${it.fcstTime}`;
    if (!at.has(key)) at.set(key, {});
    at.get(key)[it.category] = it.fcstValue;
  }
  const hours = [];
  for (const [key, v] of [...at.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (v.TMP === undefined || v.REH === undefined || v.WSD === undefined) continue;
    const y = Number(key.slice(0, 4)), m = Number(key.slice(4, 6)), d = Number(key.slice(6, 8)), h = Number(key.slice(8, 10));
    const temp = Number(v.TMP), humidity = Number(v.REH), wind = Number(v.WSD), rain = mm(v.PCP), snow = cm(v.SNO);
    const sun = sunHours(point.lat, point.lng, y, m, d);
    hours.push({
      time: `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}T${key.slice(8, 10)}:00`, hour: h,
      temp, feel: Math.round(feelsLike(temp, humidity, wind, m) * 10) / 10, humidity, dew: Math.round(dewPoint(temp, humidity) * 10) / 10,
      pop: Number(v.POP ?? 0), rain, ...(snow > 0 ? { snow } : {}), wind, ...(Number.isFinite(Number(v.VEC)) ? { vec: Math.round(Number(v.VEC)) } : {}), uv: 0, code: wmo(Number(v.SKY ?? 1), Number(v.PTY ?? 0), rain), pm25: null,
      light: h + 0.5 >= sun.rise && h + 0.5 <= sun.set,
    });
  }
  return hours;
}

// 시·군·구 → 격자(같은 격자는 한 번만 받는다). 격자 좌표는 그 격자를 처음 쓴 시·군·구 좌표.
const grids = new Map();
for (const region of REGIONS) {
  const grid = toKmaGrid(region.lat, region.lng);
  const id = `${grid.nx}-${grid.ny}`;
  if (!grids.has(id)) grids.set(id, { ...grid, lat: region.lat, lng: region.lng, regions: [] });
  grids.get(id).regions.push(region.key);
}

const latest = latestBase();
const yesterday = { date: ymd(new Date(kstNow().getTime() - 24 * 3_600_000)), time: "2300" };
await mkdir(outDir, { recursive: true });
for (const file of await readdir(outDir)) if (file.endsWith(".json")) await rm(resolve(outDir, file));

let ok = 0;
const failed = [];
const queue = [...grids.entries()];
async function worker() {
  while (queue.length) {
    const [id, grid] = queue.shift();
    try {
      const early = await call(grid, yesterday);
      const fresh = latest.date === yesterday.date && latest.time === yesterday.time ? [] : await call(grid, latest);
      // 같은 시각은 최근 발표가 이긴다
      const merged = new Map(toHours(early, grid).map((h) => [h.time, h]));
      for (const h of toHours(fresh, grid)) merged.set(h.time, h);
      const hours = [...merged.values()].sort((a, b) => a.time.localeCompare(b.time));
      if (!hours.length) throw new Error(`grid ${id}: 빈 예보`);
      const base = fresh.length ? latest : yesterday;
      const doc = { v: 1, provider: "kma", base: `${base.date.slice(0, 4)}-${base.date.slice(4, 6)}-${base.date.slice(6, 8)}T${base.time.slice(0, 2)}:00+09:00`, fetchedAt: Date.now(), grid: { nx: grid.nx, ny: grid.ny }, hours };
      await writeFile(resolve(outDir, `${id}.json`), JSON.stringify(doc));
      ok += 1;
    } catch (error) {
      failed.push(String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***"));
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
await writeFile(resolve(outDir, "index.json"), JSON.stringify({ v: 1, base: latest, generatedAt: Date.now(), grids: ok, credit: "기상청 자료" }));
console.log(`kma-forecast: 격자 ${grids.size}개 중 ${ok}개 저장, 호출 약 ${calls}번, 실패 ${failed.length}개 → ${outDir}`);
for (const line of failed.slice(0, 10)) console.log(`  실패: ${line}`);

// ── 중기예보(육상): 4~10일 뒤 하루 비 올 확률(양 없음) → public/weather-data/kma-mid/<regId>.json ──
// 공공데이터포털 "기상청_중기예보 조회서비스"(15059468, 같은 열쇠). 하루 두 번(06·18시) 발표, 구역 10개 = 호출 10번.
// 화면은 4~10일 뒤 "비 60%" + "양은 3일 전부터"(lib/weather/kma-mid.ts · rain-text.ts rainForDay).
const MID_API = "https://apis.data.go.kr/1360000/MidFcstInfoService/getMidLandFcst";
const MID_REGIONS = ["11B00000", "11D10000", "11D20000", "11C20000", "11C10000", "11F20000", "11F10000", "11H10000", "11H20000", "11G00000"];
const midDir = resolve(outDir, "..", "kma-mid");
/** 가장 최근 중기 발표 시각(06·18시, 발표 뒤 30분 여유) */
function latestMid(now = kstNow()) {
  const t = new Date(now.getTime() - 30 * 60_000);
  const h = t.getUTCHours();
  if (h >= 18) return `${ymd(t)}1800`;
  if (h >= 6) return `${ymd(t)}0600`;
  return `${ymd(new Date(t.getTime() - 24 * 3_600_000))}1800`;
}
const addDays = (yyyymmdd, n) => { const d = new Date(Date.UTC(+yyyymmdd.slice(0, 4), +yyyymmdd.slice(4, 6) - 1, +yyyymmdd.slice(6, 8) + n)); return d.toISOString().slice(0, 10); };
async function callMid(regId, tmFc) {
  const q = new URLSearchParams({ serviceKey: KEY, pageNo: "1", numOfRows: "10", dataType: "JSON", regId, tmFc });
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    calls += 1;
    try {
      const response = await fetch(`${MID_API}?${q}`, { signal: AbortSignal.timeout(30_000) });
      const json = JSON.parse(await response.text());
      const code = json.response?.header?.resultCode;
      if (code !== "00") throw new Error(`resultCode ${code} ${json.response?.header?.resultMsg ?? ""}`);
      return json.response.body.items.item[0] ?? null;
    } catch (error) {
      if (attempt === 3 || /resultCode 03/.test(String(error?.message))) throw new Error(`mid ${regId} ${tmFc}: ${String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 120)}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  return null;
}
/** rnSt4Am·rnSt4Pm … rnSt7Pm(오전·오후) · rnSt8 … rnSt10(하루) → 날짜마다 높은 쪽 확률 */
export function midDays(item, tmFc) {
  const days = [];
  for (let n = 3; n <= 10; n += 1) {
    const values = [item[`rnSt${n}Am`], item[`rnSt${n}Pm`], item[`rnSt${n}`]].filter((v) => v !== undefined && v !== null && v !== "").map(Number).filter(Number.isFinite);
    // 오전 · 오후로 온 날(4~7일 뒤)은 나눠서도 둔다. 하늘 글은 기상청 글 그대로("맑음" · "구름많음" · "흐리고 비" …).
    const half = (part) => { const raw = item[`rnSt${n}${part}`]; return raw === undefined || raw === null || raw === "" || !Number.isFinite(Number(raw)) ? null : { pop: Number(raw), ...(item[`wf${n}${part}`] ? { sky: String(item[`wf${n}${part}`]) } : {}) }; };
    const am = half("Am"), pm = half("Pm"), all = half("");
    if (values.length) days.push({ date: addDays(tmFc.slice(0, 8), n), pop: Math.max(...values), ...(am && pm ? { am, pm } : {}), ...(all?.sky ? { sky: all.sky } : {}) });
  }
  return days;
}
await mkdir(midDir, { recursive: true });
for (const file of await readdir(midDir)) if (file.endsWith(".json")) await rm(resolve(midDir, file));
/** 바로 앞 발표(06시 → 전날 18시, 18시 → 같은 날 06시) */
export function previousMid(tmFc) {
  if (tmFc.endsWith("1800")) return `${tmFc.slice(0, 8)}0600`;
  const d = new Date(Date.UTC(+tmFc.slice(0, 4), +tmFc.slice(4, 6) - 1, +tmFc.slice(6, 8) - 1));
  return `${d.toISOString().slice(0, 10).replace(/-/g, "")}1800`;
}
// 06시 발표가 한낮까지 NO_DATA(resultCode 03)로 오는 날이 있다(12/8 배포에서 10개 구역 모두 0개). 그때는 바로 앞 발표를 쓴다.
const midTimes = [latestMid(), previousMid(latestMid())];
let tmFc = midTimes[0];
let midOk = 0;
for (const regId of MID_REGIONS) {
  try {
    let item = null;
    let used = midTimes[0];
    for (const candidate of midTimes) {
      try { item = await callMid(regId, candidate); used = candidate; break; }
      catch (error) { if (candidate === midTimes.at(-1) || !/resultCode 03/.test(String(error?.message ?? error))) throw error; }
    }
    tmFc = used;
    const days = item ? midDays(item, used) : [];
    if (!days.length) throw new Error(`mid ${regId}: 빈 예보`);
    await writeFile(resolve(midDir, `${regId}.json`), JSON.stringify({ v: 1, provider: "kma-mid", regId, tmFc: used, fetchedAt: Date.now(), days }));
    midOk += 1;
  } catch (error) {
    failed.push(String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***"));
  }
}
console.log(`kma-forecast: 중기예보 구역 ${MID_REGIONS.length}개 중 ${midOk}개 저장(발표 ${tmFc}) → ${midDir}`);
for (const line of failed.filter((item) => item.startsWith("mid ")).slice(0, 5)) console.log(`  실패: ${line}`);
// 절반 넘게 실패하면 빌드를 멈춘다(지난 배포가 그대로 남는다).
if (ok < grids.size / 2) process.exit(1);
