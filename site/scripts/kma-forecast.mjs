// 기상청 단기예보를 빌드 때 받아 시·군·구 격자마다 정적 JSON(public/weather-data/kma/<nx>-<ny>.json)으로 만든다.
// 열쇠는 브라우저로 가지 않는다: 이 스크립트만 환경 변수 DATA_GO_KR_SERVICE_KEY(공공데이터포털 Decoding 키)를 읽고, 값은 어디에도 찍지 않는다.
//   GitHub Actions: secrets.DATA_GO_KR_SERVICE_KEY 를 env 로 넘긴 뒤 `node --experimental-strip-types scripts/kma-forecast.mjs`
//   이 맥: set -a; . /Volumes/러닝봄작업/robom-site-work/kma.env; set +a; node --experimental-strip-types scripts/kma-forecast.mjs
// 열쇠가 없으면 아무것도 만들지 않고 0으로 끝난다(사이트는 "날씨 준비 중"을 보여 준다).
// 호출 수: 격자 수 × 2 (어제 23시 발표 = 오늘 0시부터, 가장 최근 발표). 3시간마다 돌려도 하루 약 3,000번(개발 계정 10,000번 안).
// 기상청이 느리거나 멈춰도 배포를 붙잡지 않는다: 요청마다 10초, 받기 전체 5분. 처음부터 답이 안 오면 바로 그만둔다.
//   못 받은 격자는 지금 robom.kr 에 있는 파일을 받은 시각(fetchedAt)까지 그대로 가져온다. 화면은 파일마다 적힌 그 시각으로 6시간이 넘으면 "낡음"을 보인다.
//   새로 받은 것과 가져온 것을 더해도 절반이 안 되면 멈춘다(지난 배포가 그대로 남는다).
// 출처: 기상청 단기예보 조회서비스(공공누리 제1유형) — 화면에는 "기상청 자료"로 표시한다.
import { mkdir, readFile, writeFile, readdir, rm } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { REGIONS } from "../data/regions.ts";
import { toKmaGrid } from "../lib/weather/kma-grid.ts";
import { feelsLike, levelNo, numbersUntil } from "../lib/weather/kma-level.ts";
import { carryDays, carryTemps, midDays, midTemps, midTimes } from "../lib/weather/kma-mid-build.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, process.env.KMA_OUT_DIR ?? "public/weather-data/kma");
const KEY = process.env.DATA_GO_KR_SERVICE_KEY ?? "";
const API = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst";
const BASES = [2, 5, 8, 11, 14, 17, 20, 23];
const CONCURRENCY = 6;
const REQUEST_MS = Number(process.env.KMA_REQUEST_MS ?? 10_000);
const TOTAL_MS = Number(process.env.KMA_TOTAL_MS ?? 300_000);
const SHORT_MS = TOTAL_MS * 0.8; // 나머지는 중기예보 몫
const SITE_DATA = "https://robom.kr/weather-data";
const started = performance.now();
const spent = () => performance.now() - started;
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

/** 시간 한도가 있는 fetch. 답 전체를 읽을 때까지 잰다(조금씩 흘려보내는 느린 답도 끊는다). */
async function timed(url, ms) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(new Error(`${Math.round(ms / 1000)}초 안에 답이 없음`)), ms);
  try {
    const response = await fetch(url, { signal: stop.signal });
    return { status: response.status, ok: response.ok, text: await response.text() };
  } catch (error) {
    throw stop.signal.aborted ? Object.assign(new Error(stop.signal.reason.message), { slow: true }) : error;
  } finally {
    clearTimeout(timer);
  }
}
/** 기상청에 묻는 한 묶음. 시간이 다 되거나, 답을 한 번도 못 받은 채 patience 만큼 실패하면(느린 것은 둘로 침) 더 묻지 않는다. */
function asker(until, patience) {
  const state = { answered: 0, bad: 0, stop: null };
  const giveUp = () => Object.assign(new Error(state.stop), { giveUp: true });
  return {
    state,
    async ask(url) {
      const left = until - spent();
      if (!state.stop && left <= 0) state.stop = "받는 시간 한도를 넘음";
      if (state.stop) throw giveUp();
      try {
        return await timed(url, Math.min(REQUEST_MS, left));
      } catch (error) {
        state.bad += error.slow ? 1 : 0;
        throw error;
      }
    },
    answer() { state.answered += 1; },
    fail() {
      state.bad += 1;
      if (!state.answered && state.bad >= patience) state.stop ??= "기상청이 처음부터 답을 안 줌";
      return state.stop !== null;
    },
    /** 다시 묻기 전에 쉰다. 한도를 넘겨 쉬지 않는다. */
    rest: (ms) => new Promise((done) => setTimeout(done, Math.max(0, Math.min(ms, until - spent())))),
    giveUp,
  };
}
/** 지금 사이트에 올라가 있는 지난 파일. 없거나 못 읽으면 null. 사이트가 잇달아 답이 없으면 더 부르지 않는다. */
let siteDown = 0;
async function live(name) {
  if (siteDown >= CONCURRENCY) return null;
  try {
    const got = await timed(`${SITE_DATA}/${name}.json`, REQUEST_MS);
    siteDown = 0;
    return got.ok ? JSON.parse(got.text) : null;
  } catch {
    siteDown += 1;
    return null;
  }
}

const short = asker(SHORT_MS, 24);
async function call(grid, base) {
  const q = new URLSearchParams({ serviceKey: KEY, pageNo: "1", numOfRows: "1500", dataType: "JSON", base_date: base.date, base_time: base.time, nx: String(grid.nx), ny: String(grid.ny) });
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    if (!short.state.stop) calls += 1;
    try {
      const { text } = await short.ask(`${API}?${q}`);
      const json = JSON.parse(text); // 열쇠·한도 오류는 XML 로 와서 여기서 실패한다
      const code = json.response?.header?.resultCode;
      if (code === "03" || code === "00") short.answer();
      if (code === "03") return [];
      if (code !== "00") throw new Error(`resultCode ${code} ${json.response?.header?.resultMsg ?? ""}`);
      return json.response.body.items.item;
    } catch (error) {
      // 주소(열쇠 포함)는 절대 찍지 않는다
      if (error.giveUp) throw error;
      if (short.fail()) throw short.giveUp();
      if (attempt === 4) throw new Error(`grid ${grid.nx}-${grid.ny} base ${base.date} ${base.time}: ${String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 120)}`);
      await short.rest(Number(process.env.KMA_RETRY_MS ?? 1500) * attempt);
    }
  }
  return [];
}

// ── 계산 (기상청 식) ──
const dewPoint = (t, rh) => { const g = Math.log(Math.max(rh, 1) / 100) + (17.62 * t) / (243.12 + t); return (243.12 * g) / (17.62 - g); };
/** 하늘(SKY 1 맑음·3 구름많음·4 흐림)과 강수형태(PTY 0 없음·1 비·2 비/눈·3 눈·4 소나기)를 WMO 코드로(화면 하늘 그림이 WMO 코드를 쓴다). */
function wmo(sky, pty, heavy) {
  if (pty === 3) return 71;
  if (pty === 4) return 80;
  if (pty === 1 || pty === 2) return heavy ? 63 : 61;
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

/** 발표 하나 → 시간별 줄. 그 발표의 마지막 하루는 비 · 눈 · 바람이 등급 번호라 grade 에만 담고 양 칸은 비운다(rain · wind 는 null). */
function toHours(items, point, base) {
  const until = numbersUntil(`${base.date.slice(0, 4)}-${base.date.slice(4, 6)}-${base.date.slice(6, 8)}`, Number(base.time.slice(0, 2)));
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
    const time = `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}T${key.slice(8, 10)}:00`;
    const far = time > until, rainNo = far && levelNo(v.PCP, 3), snowNo = far && levelNo(v.SNO, 2), windNo = far && levelNo(v.WSD, 3);
    const grade = { ...(rainNo ? { rain: rainNo } : {}), ...(snowNo ? { snow: snowNo } : {}), ...(windNo ? { wind: windNo } : {}) };
    const temp = Number(v.TMP), humidity = Number(v.REH), wind = windNo ? null : Number(v.WSD), rain = rainNo ? null : mm(v.PCP), snow = snowNo ? 0 : cm(v.SNO);
    const sun = sunHours(point.lat, point.lng, y, m, d);
    hours.push({
      time, hour: h,
      temp, feel: Math.round(feelsLike(temp, humidity, wind, m) * 10) / 10, humidity, dew: Math.round(dewPoint(temp, humidity) * 10) / 10,
      pop: Number(v.POP ?? 0), rain, ...(snow > 0 ? { snow } : {}), wind, ...(Number.isFinite(Number(v.VEC)) ? { vec: Math.round(Number(v.VEC)) } : {}), uv: 0, code: wmo(Number(v.SKY ?? 1), Number(v.PTY ?? 0), rainNo ? rainNo > 1 : rain >= 3), pm25: null, ...(far ? { grade } : {}),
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
const missing = []; // 이번에 못 받은 격자
const queue = [...grids.entries()];
async function worker() {
  while (queue.length) {
    const [id, grid] = queue.shift();
    try {
      const early = await call(grid, yesterday);
      const fresh = latest.date === yesterday.date && latest.time === yesterday.time ? [] : await call(grid, latest);
      // 같은 시각은 최근 발표가 이긴다
      const merged = new Map(toHours(early, grid, yesterday).map((h) => [h.time, h]));
      for (const h of toHours(fresh, grid, latest)) merged.set(h.time, h);
      const hours = [...merged.values()].sort((a, b) => a.time.localeCompare(b.time));
      if (!hours.length) throw new Error(`grid ${id}: 빈 예보`);
      const base = fresh.length ? latest : yesterday;
      const doc = { v: 1, provider: "kma", base: `${base.date.slice(0, 4)}-${base.date.slice(4, 6)}-${base.date.slice(6, 8)}T${base.time.slice(0, 2)}:00+09:00`, fetchedAt: Date.now(), grid: { nx: grid.nx, ny: grid.ny }, hours };
      await writeFile(resolve(outDir, `${id}.json`), JSON.stringify(doc));
      ok += 1;
    } catch (error) {
      missing.push(id);
      if (!error?.giveUp) failed.push(String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***"));
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
// 못 받은 격자는 지금 사이트의 파일을 고치지 않고 그대로(발표 시각 base, 받은 시각 fetchedAt 도 옛것).
let kept = 0;
let oldest = Infinity;
const rest = [...missing];
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (rest.length) {
    const id = rest.shift();
    const doc = await live(`kma/${id}`);
    const same = doc?.v === 1 && doc.provider === "kma" && `${doc.grid?.nx}-${doc.grid?.ny}` === id && Array.isArray(doc.hours) && doc.hours.length > 0 && Number.isFinite(doc.fetchedAt) && doc.fetchedAt <= Date.now();
    if (!same) continue;
    await writeFile(resolve(outDir, `${id}.json`), JSON.stringify(doc));
    kept += 1;
    oldest = Math.min(oldest, doc.fetchedAt);
  }
}));
await writeFile(resolve(outDir, "index.json"), JSON.stringify({ v: 1, base: latest, generatedAt: Date.now(), grids: ok + kept, ...(kept ? { kept } : {}), credit: "기상청 자료" }));
console.log(`kma-forecast: 격자 ${grids.size}개 중 새로 받은 것 ${ok}개, 지금 사이트에서 가져온 것 ${kept}개, 호출 약 ${calls}번, ${Math.round(spent() / 1000)}초 → ${outDir}`);
if (short.state.stop) console.log(`::warning::kma-forecast: 단기예보 받기를 멈춤 — ${short.state.stop}`);
if (kept) console.log(`::warning::kma-forecast: 격자 ${kept}개는 지난 예보 그대로(가장 오래된 것 ${new Date(oldest + 9 * 3_600_000).toISOString().slice(0, 16).replace("T", " ")} 받음)`);
for (const line of failed.slice(0, 10)) console.log(`  실패: ${line}`);

// ── 중기예보: 나흘 뒤부터 하루 비 올 확률(양 없음)과 최저 · 최고 기온 → public/weather-data/kma-mid/<regId>.json · ta.json ──
// 공공데이터포털 "기상청_중기예보 조회서비스"(15059468, 같은 열쇠, 개발 계정 하루 10,000번). 하루 한 번 18시 발표(2026-11-26 부터).
// 호출: 육상 구역 10개 = 10번. 기온 구역 약 160개는 새 발표가 나온 뒤 한 번만 받고, 지금 사이트에 같은 발표가 다 있으면 그것을 쓴다(0번).
// 새 발표에 없는 날(발표가 바뀔 때 하루씩 생긴다)은 지금 사이트의 지난 파일에서 그 날짜 줄을 이어받는다. 못 읽어도 그냥 간다.
const MID_API = "https://apis.data.go.kr/1360000/MidFcstInfoService";
const MID_REGIONS = ["11B00000", "11D10000", "11D20000", "11C20000", "11C10000", "11F20000", "11F10000", "11H10000", "11H20000", "11G00000"];
const midDir = resolve(outDir, "..", "kma-mid");
const hideKey = (error) => String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 160);
const times = midTimes(Date.now());
let midCalls = 0;

const mid = asker(TOTAL_MS, short.state.stop ? 6 : 24); // 단기에서 이미 멈췄으면 조금만 더 두드려 본다
/** 답 한 줄. 아직 없는 발표(03)는 null. 승인이 안 된 자료 · 열쇠 오류는 되풀이하지 않는다. */
async function callMid(op, regId, tmFc) {
  const q = new URLSearchParams({ serviceKey: KEY, pageNo: "1", numOfRows: "10", dataType: "JSON", regId, tmFc });
  for (let attempt = 1; ; attempt += 1) {
    if (!mid.state.stop) midCalls += 1;
    try {
      const { status, text } = await mid.ask(`${MID_API}/${op}?${q}`);
      const denied = status === 401 || status === 403 || /<returnReasonCode>\s*(20|22|3[0-3])\s*</.test(text);
      if (denied) throw Object.assign(new Error(`열쇠 · 승인 오류(HTTP ${status})`), { denied });
      const { header, body } = JSON.parse(text).response;
      if (header.resultCode === "03" || header.resultCode === "00") mid.answer();
      if (header.resultCode === "03") return null;
      if (header.resultCode !== "00") throw new Error(`resultCode ${header.resultCode} ${header.resultMsg ?? ""}`);
      return body.items.item[0] ?? null;
    } catch (error) {
      if (error?.giveUp) throw error;
      if (!error?.denied && mid.fail()) throw mid.giveUp();
      if (attempt === 3 || error?.denied) throw Object.assign(new Error(`mid ${op} ${regId} ${tmFc}: ${hideKey(error)}`), { denied: error?.denied });
      await mid.rest(Number(process.env.KMA_RETRY_MS ?? 1500) * attempt);
    }
  }
}
/** 가장 최근 발표, 아직 없으면 그 앞 발표. */
async function latestItem(op, regId) {
  for (const tmFc of times) { const item = await callMid(op, regId, tmFc); if (item) return { item, tmFc }; }
  return null;
}

await mkdir(midDir, { recursive: true });
for (const file of await readdir(midDir)) if (file.endsWith(".json")) await rm(resolve(midDir, file));
let midOk = 0, carried = 0;
for (const regId of MID_REGIONS) {
  const previous = await live(`kma-mid/${regId}`);
  let got = null;
  try { got = await latestItem("getMidLandFcst", regId); } catch (error) { if (!error?.giveUp) failed.push(hideKey(error)); }
  const fresh = got ? midDays(got.item, got.tmFc) : [];
  const days = carryDays(fresh, previous, Date.now());
  if (!days.length) { if (!got) failed.push(`mid ${regId}: 빈 예보`); continue; }
  carried += days.length - fresh.length;
  await writeFile(resolve(midDir, `${regId}.json`), JSON.stringify({ v: 1, provider: "kma-mid", regId, tmFc: got?.tmFc ?? days[0].tmFc, fetchedAt: got ? Date.now() : previous.fetchedAt, days }));
  midOk += 1;
}
console.log(`kma-forecast: 중기예보 구역 ${MID_REGIONS.length}개 중 ${midOk}개 저장(발표 ${times[0]}), 지난 파일에서 이어받은 날 ${carried}개, 호출 ${midCalls}번 → ${midDir}`);

// 기온: 실패해도(승인이 안 됐어도) 배포와 비 확률은 그대로고, 화면은 기온 칸만 비운다.
try {
  const landCalls = midCalls;
  // 기상청 예보구역정보 구역목록(240715, 군위 2023-11-30 변경 반영) 가운데 중기기온이 나오는 구역. 특별시 · 광역시의 구는 그 시, 표에 없는 곳은 같은 시 · 도의 대표 도시.
  const table = JSON.parse(await readFile(resolve(root, "data/kma-temp-zones.json"), "utf8")).zones;
  const zones = Object.fromEntries(Object.entries(table).map(([key, [code]]) => [key, code]));
  const codes = [...new Set(Object.values(zones))];
  const previous = await live("kma-mid/ta");
  const old = previous?.provider === "kma-mid-ta" && previous.temps ? previous : null;
  // 같은 발표가 이미 있는 구역은 다시 부르지 않는다.
  const temps = {}, todo = [];
  for (const code of codes) {
    const mine = Object.entries(old?.temps[code] ?? {}).filter(([, row]) => (row[2] ?? old.tmFc) === times[0]);
    if (mine.length >= 5) temps[code] = Object.fromEntries(mine.map(([date, row]) => [date, [row[0], row[1]]])); else todo.push(code);
  }
  let used = times[0], stop = null, got = 0;
  const one = async (code) => {
    // 첫 구역에서 정해진 발표 시각만 부른다(아직 안 나온 발표를 구역마다 두 번씩 부르지 않게).
    const item = await callMid("getMidTa", code, used);
    if (item) { temps[code] = midTemps(item, used); got += 1; }
  };
  if (todo.length) {
    let first = null; // 승인이 안 됐으면 여기서 한 번 만에 끝난다. 답이 없는 것이면 지난 파일을 이어받는다.
    try { first = await latestItem("getMidTa", todo[0]); } catch (error) { if (error.denied || !old) throw error; failed.push(hideKey(error)); }
    if (first) { used = first.tmFc; temps[todo[0]] = midTemps(first.item, used); got += 1; }
    const rest = first ? todo.slice(1) : [];
    await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
      while (rest.length && !stop) { const code = rest.shift(); try { await one(code); } catch (error) { if (error.denied) stop = error; else if (!error.giveUp) failed.push(hideKey(error)); } }
    }));
  }
  for (const code of codes) {
    const own = Object.fromEntries(Object.entries(temps[code] ?? {}).map(([date, row]) => [date, used !== times[0] && !todo.includes(code) ? [...row, times[0]] : row]));
    temps[code] = carryTemps(own, old, old?.temps[code], Date.now());
    if (!Object.keys(temps[code]).length) delete temps[code];
  }
  if (Object.keys(temps).length) await writeFile(resolve(midDir, "ta.json"), JSON.stringify({ v: 1, provider: "kma-mid-ta", tmFc: used, fetchedAt: todo.length && !got ? old.fetchedAt : Date.now(), zones, temps }));
  console.log(`kma-forecast: 중기기온 구역 ${codes.length}개 중 ${Object.keys(temps).length}개(발표 ${used}, 이미 있던 것 ${codes.length - todo.length}개), 호출 ${midCalls - landCalls}번`);
  if (stop) throw stop;
} catch (error) {
  console.log(`::warning::kma-forecast: 중기기온 못 받음 — 나흘 뒤부터 기온 칸이 빔: ${hideKey(error)}`);
}
for (const line of failed.filter((item) => item.startsWith("mid ")).slice(0, 5)) console.log(`  실패: ${line}`);
if (mid.state.stop) console.log(`::warning::kma-forecast: 중기예보 받기를 멈춤 — ${mid.state.stop}. 지난 발표의 날짜 줄을 이어 씀`);
// 새로 받은 것과 지금 사이트에서 가져온 것을 더해도 절반이 안 되면 빌드를 멈춘다(지난 배포가 그대로 남는다).
if (ok + kept < grids.size / 2) {
  console.log(`::error::kma-forecast: 예보가 있는 격자가 ${ok + kept}/${grids.size}개뿐 — 이번 배포를 멈춤`);
  process.exit(1);
}
