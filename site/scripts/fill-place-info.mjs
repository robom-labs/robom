// 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·전화·누리집)를 한국관광공사 TourAPI(국문 관광정보 KorService2)에서 받아
// data/place-info.json 에 채운다. 모든 장소가 이 파일에 한 줄씩 있다: 찾은 곳은 found:true + 값, 못 찾은 곳은 found:false(화면은 같은 칸에 "안내 없음").
// - 새 장소(places.json 에 있고 place-info.json 에 없는 곳)만 찾는다. 이미 있는 줄은 그대로 둔다(사람이 고친 짝 맞추기가 지켜진다).
//   --refresh 면 이미 짝지은 곳(contentId)의 값을 다시 받는다. --retry-missing 이면 found:false 인 곳도 다시 찾는다.
// - 짝 맞추기는 엄격하다: 이름이 같고(띄어쓰기·괄호 무시) 장소 좌표에서 가까운(직선 길은 8km, 나머지 3km) 관광지·레포츠 항목만.
//   이름이 같은 항목이 없으면 found:false 로 둔다(지어내지 않는다). 사람이 본 짝은 data/corrections/place-info-match.json 이 먼저.
// - 열쇠: 환경 변수 DATA_GO_KR_SERVICE_KEY(공공데이터포털). 값은 찍지 않는다. 열쇠가 없으면 아무것도 바꾸지 않고 끝낸다.
// - 출처 표시: 한국관광공사 TourAPI · 공공누리 제1유형. 사실(주소·시간·요금 등)만 옮기고 소개 글은 옮기지 않는다.
// - 관리 기관 공식 안내: data/corrections/place-info-official.json(줄마다 근거 주소)의 값을 TourAPI 에 없는 칸에만 넣는다(official[칸] = 근거 주소).
//   이 단계와 아래 두 단계는 열쇠 없이도 돈다.
// - 일대(area): --boundary <행정동 경계 GeoJSON(통계청 SGIS · vuski/admdongkor, CC BY 4.0)> 이면 장소 좌표가 든 행정동을 "시·도 시·군·구 동"으로 적는다.
//   주소가 없는 곳은 화면에 "… 일대"로 보인다(정확한 주소인 척하지 않는다). 경계 파일이 없으면 이미 적힌 값을 그대로 둔다.
// - 가까운 공중화장실·주차장: --toilets <전국공중화장실표준데이터 CSV> --parking <전국주차장정보표준데이터 CSV>(공공데이터포털, 공공누리 제1유형)
//   이면 장소 좌표에서 1km 안의 가장 가까운 곳을 이름·거리로 적는다(nearToilet · nearParking). 1km 안에 없으면 비워 둔다(화면은 "1km 안 … 자료 없음").
//   CSV 는 포털 표준데이터 화면의 CSV 내려받기와 같은 자료(data.go.kr 15012892 · 15012896). 출처 글에 자료 기준(데이터기준일자 해 범위)을 붙인다(facilityAsOf).
//   공중화장실 표준데이터는 2025년 2월부터 좌표가 빠져 좌표 있는 마지막 자료(2017~2020년 기준)를 쓴다 — 출처 글에 그대로 보인다.
// 사용: node scripts/fill-place-info.mjs [--candidates <areaBasedList2 덤프.json>] [--cache <폴더>] [--refresh] [--retry-missing] [--dry]
//        [--boundary <geojson>] [--toilets <csv>] [--parking <csv>] [--local-only]
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const API = "https://apis.data.go.kr/B551011/KorService2";
export const PLACE_INFO_SOURCE = "한국관광공사 TourAPI";
export const PLACE_INFO_LICENSE = "공공누리 제1유형";
export const AREA_SOURCE = "통계청 SGIS 행정동 경계 · vuski/admdongkor CC BY 4.0";
export const FACILITY_SOURCE = "공공데이터포털 공중화장실·주차장 표준데이터 · 이용허락범위 제한 없음";
/** 출처 글에 자료 기준(데이터기준일자의 해 범위)을 붙인다: "공공데이터포털 전국공중화장실표준데이터(자료 기준 2017~2020년)·…" */
export function facilitySourceText(asOf) {
  const part = (label, range) => (range ? `${label}(자료 기준 ${range.from === range.to ? range.from : `${range.from}~${range.to}`}년)` : null);
  const parts = [part("전국공중화장실표준데이터", asOf?.toilet), part("전국주차장정보표준데이터", asOf?.parking)].filter(Boolean);
  return parts.length ? `공공데이터포털 ${parts.join("·")} · 이용허락범위 제한 없음` : FACILITY_SOURCE;
}
/** 줄들의 데이터기준일자 → 해 범위 {from, to}(없으면 null). */
export function yearRange(points) {
  const years = points.map((point) => /^(\d{4})/.exec(point.asOf ?? "")?.[1]).filter(Boolean).sort();
  return years.length ? { from: years[0], to: years.at(-1) } : null;
}
const LINEAR = new Set(["강변", "하천", "숲길", "둘레길", "성곽길", "해변", "언덕"]);
const GENERIC = ["둘레길", "둘레", "순환산책로", "산책로", "순환도로", "육상트랙", "러닝트랙", "트랙", "주경기장", "보조경기장", "둔치", "올레길", "자락길", "해안도로", "해안산책로", "성곽길", "마실길", "숲길", "호숫가"];

const norm = (text) => String(text ?? "").replace(/[\s·\-()~,.]/g, "");

/** 장소 이름에서 비교할 이름들(괄호 안 이름, 흔한 꼬리말 뺀 이름, 해변↔해수욕장). */
export function nameKeys(name) {
  const base = name.replace(/\(.*?\)/g, "").trim();
  const keys = new Set([norm(base), ...[...name.matchAll(/\((.*?)\)/g)].map((match) => norm(match[1]))]);
  for (const key of [...keys]) {
    let core = key;
    for (const word of GENERIC) core = core.replace(word, "");
    keys.add(core);
    keys.add(core.replace(/해변$/, "해수욕장"));
    keys.add(key.replace(/해변$/, "해수욕장"));
  }
  return [...keys].filter((key) => key.length >= 2);
}

export function metersBetween(lat1, lng1, lat2, lng2) {
  const rad = Math.PI / 180;
  const x = (lng2 - lng1) * rad * Math.cos(((lat1 + lat2) / 2) * rad);
  const y = (lat2 - lat1) * rad;
  return 6371000 * Math.hypot(x, y);
}

/** 이름이 같은 항목 중 가장 가까운 것. 없으면 null. */
export function pickMatch(place, candidates) {
  const keys = new Set(nameKeys(place.name));
  const limit = LINEAR.has(place.kind) ? 8000 : 3000;
  let best = null;
  for (const item of candidates) {
    if (!item.mapx || !item.mapy || !["12", "28"].includes(String(item.contenttypeid))) continue;
    if (!keys.has(norm(item.title))) continue;
    const meters = metersBetween(place.lat, place.lng, Number(item.mapy), Number(item.mapx));
    if (meters > limit) continue;
    if (!best || meters < best.meters) best = { item, meters };
  }
  return best;
}

/** TourAPI 글의 태그·줄바꿈을 한 줄 글로. */
export function clean(text) {
  const value = String(text ?? "")
    .replace(/<br\s*\/?>/gi, " · ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\]\s*-\s*/g, "] ")
    .replace(/\s*\[/g, " [")
    .replace(/\s*※\s*/g, " · ※ ")
    .replace(/\s*\n+\s*/g, " · ")
    .replace(/\)\s*-\s*/g, ") · ")
    .replace(/·\s*-\s*/g, "· ")
    .replace(/([^\s·])요금\s*\(/g, "$1 · 요금 (")
    .replace(/\s*·?\s*※\s*자세한\s*(사항|내용)은[^·]*$/, "")
    .replace(/\s{2,}/g, " ")
    .replace(/(\s*·\s*)+/g, " · ")
    .replace(/^\s*·\s*|\s*·\s*$/g, "")
    .trim();
  return value && !/^(-|없음 확인 필요|미정|해당없음)$/.test(value) ? value : null;
}

/** 누리집 칸은 <a href="…">…</a> 로 온다 → 첫 https 주소. */
function homepageOf(value) {
  const found = String(value ?? "").match(/https?:\/\/[A-Za-z0-9._~:/?#@!$&+,;=%-]+/);
  return found ? found[0].split(/(?=https?:\/\/)/)[0].replace(/[).,]+$/, "") : null;
}

function addressOf(common) {
  const value = clean([common.addr1, common.addr2].filter(Boolean).join(" "));
  return value ? value.replace(/\s*\([^)]*동\)$/, "") : null;
}

const infoText = (rows, pattern) => {
  const row = rows.find((item) => pattern.test(item.infoname ?? ""));
  return row ? clean(row.infotext) : null;
};

/** 받은 세 묶음(공통·소개·반복)을 화면용 한 줄로. */
export function buildEntry({ common, intro, info, checked }) {
  const rows = Array.isArray(info) ? info : [];
  const entry = {
    found: true,
    contentId: String(common.contentid),
    title: clean(common.title),
    address: addressOf(common),
    tel: clean(intro?.infocenter) ?? clean(common.tel),
    homepage: homepageOf(common.homepage),
    hours: clean(intro?.usetime),
    closed: clean(intro?.restdate),
    fee: infoText(rows, /입장료|이용요금|요금/) ,
    parking: clean(intro?.parking),
    toilet: infoText(rows, /화장실/),
    checked,
  };
  return Object.fromEntries(Object.entries(entry).filter(([, value]) => value != null && value !== ""));
}


// ── 열쇠 없이 하는 단계: 관리 기관 공식 안내 · 행정동 일대 · 가까운 화장실·주차장 ──
export const OFFICIAL_FIELDS = ["address", "hours", "closed", "fee", "parking", "toilet", "tel"];
export const NEAR_LIMIT_METERS = 1000;

/** 관리 기관 공식 안내 줄을 넣는다. TourAPI 값이 있는 칸은 그대로(official 표시가 없는 값), 없거나 공식 안내로 넣었던 칸만 바꾼다. */
export function applyOfficial(entry, rows) {
  const next = { ...entry };
  const official = {};
  for (const row of rows) {
    if (!OFFICIAL_FIELDS.includes(row.field) || !row.value || !row.source_url) throw new Error(`공식 안내 줄이 이상함: ${JSON.stringify(row)}`);
    const fromTour = next[row.field] && !entry.official?.[row.field];
    if (fromTour) continue;
    next[row.field] = row.value;
    official[row.field] = row.source_url;
  }
  for (const [field] of Object.entries(entry.official ?? {})) if (!official[field]) delete next[field];
  if (Object.keys(official).length) next.official = official;
  else delete next.official;
  return next;
}

function inRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** 점이 (Multi)Polygon 안에 있나(구멍 빼고). */
export function inGeometry(lng, lat, geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
  return polygons.some(([outer, ...holes]) => inRing(lng, lat, outer) && !holes.some((hole) => inRing(lng, lat, hole)));
}

/** 행정동 이름을 "시·도 시·군·구 동"으로. 시·도는 사이트에서 쓰는 짧은 이름, "성남시분당구" → "성남시 분당구". */
export function areaLabel(place, props) {
  const dong = String(props.adm_nm ?? "").trim().split(/\s+/).pop();
  let sgg = String(props.sggnm ?? "").replace(/^(.+?[시군])(.+[구])$/, "$1 $2");
  // 경계 파일(2026-04)은 인천 구 개편(2026-07-01: 중구·동구·서구 → 제물포구·영종구·서해구·검단구) 전이다 → 장소의 새 구 이름을 쓴다.
  if (place.sido === "인천" && ["중구", "동구", "서구"].includes(sgg) && place.city !== sgg) sgg = place.city;
  const parts = [place.sido];
  if (sgg && !/^세종/.test(sgg)) parts.push(sgg);
  if (dong) parts.push(dong);
  return parts.join(" ");
}

/** 경계 파일로 장소마다 일대 이름. 못 찾으면 그 장소는 빠진다. */
export function areasFor(places, geojson) {
  const features = geojson.features.map((feature) => {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    const polygons = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    for (const polygon of polygons) for (const [x, y] of polygon[0]) {
      box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
    }
    return { feature, box };
  });
  const out = {};
  for (const place of places) {
    let hit = features.find(({ feature, box }) => place.lng >= box[0] && place.lng <= box[2] && place.lat >= box[1] && place.lat <= box[3] && inGeometry(place.lng, place.lat, feature.geometry));
    // 바닷가 점이 경계선 바깥(물 위)에 찍힌 곳: 경계 꼭짓점이 1km 안에 있는 가장 가까운 동.
    if (!hit) {
      let best = null;
      for (const item of features) {
        const [x0, y0, x1, y1] = item.box;
        if (place.lng < x0 - 0.02 || place.lng > x1 + 0.02 || place.lat < y0 - 0.02 || place.lat > y1 + 0.02) continue;
        const polygons = item.feature.geometry.type === "Polygon" ? [item.feature.geometry.coordinates] : item.feature.geometry.coordinates;
        for (const polygon of polygons) for (const [x, y] of polygon[0]) {
          const meters = metersBetween(place.lat, place.lng, y, x);
          if (meters <= 1000 && (!best || meters < best.meters)) best = { item, meters };
        }
      }
      hit = best?.item;
    }
    if (hit) out[place.id] = areaLabel(place, hit.feature.properties);
  }
  return out;
}

/** 따옴표를 아는 CSV 읽기 → 머리줄 이름으로 된 줄들. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((value) => value !== "")) rows.push(row);
  const [head = [], ...body] = rows;
  const keys = head.map((key) => key.replace(/^\uFEFF/, "").trim());
  return body.map((values) => Object.fromEntries(keys.map((key, index) => [key, (values[index] ?? "").trim()])));
}

const pick = (row, names) => names.map((name) => row[name]).find((value) => value != null && value !== "");

/** 표준데이터 줄 → {name, lat, lng}. 머리줄 이름은 파일(CSV)과 OpenAPI 둘 다 받는다. */
export function facilityPoints(rows, kind) {
  const nameKeys = kind === "toilet" ? ["화장실명", "toiletNm"] : ["주차장명", "prkplceNm"];
  return rows.map((row) => ({
    name: pick(row, nameKeys)?.replace(/\s+/g, " "),
    asOf: pick(row, ["데이터기준일자", "referenceDate"]),
    lat: Number(pick(row, ["WGS84위도", "위도", "latitude"])),
    lng: Number(pick(row, ["WGS84경도", "경도", "longitude"])),
  })).filter((point) => point.name && Number.isFinite(point.lat) && Number.isFinite(point.lng) && point.lat > 32 && point.lat < 39.5 && point.lng > 124 && point.lng < 132);
}

/** 가장 가까운 곳(limit 안). 거리는 10m 단위로 둥글린다. */
export function nearestOf(points, lat, lng, limit = NEAR_LIMIT_METERS) {
  let best = null;
  for (const point of points) {
    if (Math.abs(point.lat - lat) > 0.02 || Math.abs(point.lng - lng) > 0.025) continue;
    const meters = metersBetween(lat, lng, point.lat, point.lng);
    if (meters <= limit && (!best || meters < best.meters)) best = { name: point.name, meters };
  }
  return best && { name: best.name, meters: Math.max(10, Math.round(best.meters / 10) * 10) };
}

async function readCsvFile(path) {
  const bytes = await readFile(path);
  // \uC62C\uBC14\uB978 UTF-8 \uC774\uBA74 \uADF8\uB300\uB85C(\uC790\uB8CC \uC548\uC5D0 \uC6D0\uB798 \uAE68\uC9C4 \uAE00\uC790 "\uFFFD" \uAC00 \uD55C\uB450 \uAC1C \uC788\uC5B4\uB3C4), UTF-8 \uC774 \uC544\uB2C8\uBA74 \uD3EC\uD138 \uAE30\uBCF8\uC778 EUC-KR(CP949).
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { text = new TextDecoder("euc-kr").decode(bytes); }
  return parseCsv(text);
}

// ── 아래는 실제로 받는 부분 ──
const flag = (name) => process.argv.includes(name);
const arg = (name) => {
  const index = process.argv.indexOf(name);
  return index > 0 ? process.argv[index + 1] : null;
};

async function main() {
  const KEY = process.env.DATA_GO_KR_SERVICE_KEY ?? "";
  const dry = flag("--dry");
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  const dataUrl = (name) => new URL(`../data/${name}`, import.meta.url);
  const { places } = JSON.parse(await readFile(dataUrl("places.json"), "utf8"));
  const infoPath = dataUrl("place-info.json");
  const doc = existsSync(infoPath) ? JSON.parse(await readFile(infoPath, "utf8")) : { places: {} };
  const cacheDir = arg("--cache");
  if (cacheDir) await mkdir(cacheDir, { recursive: true });
  // 사람이 본 짝(이름이 조금 달라 저절로 안 맞는 곳): data/corrections/place-info-match.json
  const manual = JSON.parse(await readFile(dataUrl("corrections/place-info-match.json"), "utf8")).match;
  const candidatesFile = arg("--candidates");
  const dump = candidatesFile ? Object.values(JSON.parse(await readFile(candidatesFile, "utf8"))).flat() : null;
  const tourApi = Boolean(KEY) && !flag("--local-only");
  if (!tourApi && !dry) console.log("fill-place-info: TourAPI 건너뜀(열쇠 없음 또는 --local-only) → 공식 안내·일대·화장실·주차장만");
  let calls = 0;
  let stopped = false;
  async function call(op, params) {
    const cacheFile = cacheDir ? `${cacheDir}/${op}-${Object.values(params).join("-").replace(/[^\w가-힣.-]/g, "_")}.json` : null;
    if (cacheFile && existsSync(cacheFile)) return JSON.parse(await readFile(cacheFile, "utf8"));
    if (dry) return [];
    const query = new URLSearchParams({ serviceKey: KEY, MobileOS: "ETC", MobileApp: "robom", _type: "json", numOfRows: "50", pageNo: "1", ...params });
    for (let attempt = 1; ; attempt += 1) {
      try {
        calls += 1;
        const response = await fetch(`${API}/${op}?${query}`, { signal: AbortSignal.timeout(30_000) });
        const text = await response.text();
        if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS|resultCode>22</.test(text)) throw Object.assign(new Error("하루 호출 한도"), { quota: true });
        const body = JSON.parse(text).response;
        if (body?.header?.resultCode !== "0000") throw new Error(`결과 ${body?.header?.resultCode} ${body?.header?.resultMsg}`);
        const items = body.body?.items?.item ?? [];
        const list = Array.isArray(items) ? items : [items];
        if (cacheFile) await writeFile(cacheFile, JSON.stringify(list));
        await new Promise((resolve) => setTimeout(resolve, 120));
        return list;
      } catch (error) {
        if (error.quota || attempt >= 3) throw new Error(`${op}: ${String(error?.message ?? error).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 120)}`, { cause: error.quota ? "quota" : undefined });
        await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
      }
    }
  }

  async function candidatesFor(place) {
    if (dump) return dump;
    const found = [];
    for (const keyword of nameKeys(place.name).slice(0, 2)) found.push(...await call("searchKeyword2", { keyword }));
    found.push(...await call("locationBasedList2", { mapX: String(place.lng), mapY: String(place.lat), radius: "1500", numOfRows: "100" }));
    return found;
  }

  const out = { ...doc.places };
  let added = 0;
  let missing = 0;
  for (const place of places) {
    const now = out[place.id];
    const redo = (flag("--refresh") && now?.found) || (flag("--retry-missing") && now && !now.found);
    if ((now && !redo) || (!tourApi && !dry)) continue;
    try {
      let contentId = now?.found ? now.contentId : manual[place.id] ?? null;
      let title = null;
      if (!contentId) {
        const match = pickMatch(place, await candidatesFor(place));
        if (!match) {
          out[place.id] = { found: false, checked: today };
          missing += 1;
          continue;
        }
        contentId = String(match.item.contentid);
        title = match.item.title;
        if (dry) {
          console.log(`${place.id}\t${place.name}\t→ ${contentId} ${title} (${Math.round(match.meters)}m)`);
          continue;
        }
      }
      const [common] = await call("detailCommon2", { contentId });
      if (!common) throw new Error(`detailCommon2 ${contentId} 비어 있음`);
      const typeId = String(common.contenttypeid);
      const [intro] = await call("detailIntro2", { contentId, contentTypeId: typeId });
      const info = await call("detailInfo2", { contentId, contentTypeId: typeId });
      out[place.id] = buildEntry({ common, intro, info, checked: today });
      added += 1;
    } catch (error) {
      console.error(`${place.id}: ${error.message}`);
      if (error.cause === "quota") { stopped = true; break; }
    }
  }
  if (dry) return;
  // 열쇠 없이 하는 단계
  const officialRows = JSON.parse(await readFile(dataUrl("corrections/place-info-official.json"), "utf8"));
  const boundaryFile = arg("--boundary");
  const areas = boundaryFile ? areasFor(places, JSON.parse(await readFile(boundaryFile, "utf8"))) : {};
  const toilets = arg("--toilets") ? facilityPoints(await readCsvFile(arg("--toilets")), "toilet") : null;
  const parkings = arg("--parking") ? facilityPoints(await readCsvFile(arg("--parking")), "parking") : null;
  const near = { toilet: 0, parking: 0 };
  // 자료 기준(해 범위)과 받은 날: 새로 받은 자료면 새 값, 아니면 앞서 적은 값.
  const facilityAsOf = {
    toilet: toilets ? { ...yearRange(toilets), downloaded: today } : doc.facilityAsOf?.toilet,
    parking: parkings ? { ...yearRange(parkings), downloaded: today } : doc.facilityAsOf?.parking,
  };
  for (const place of places) {
    if (!out[place.id]) out[place.id] = { found: false, checked: today };
    const before = doc.places[place.id] ?? {};
    const entry = applyOfficial(out[place.id], officialRows.filter((row) => row.id === place.id));
    // TourAPI 를 다시 받아 줄을 새로 만들었어도 앞서 적은 일대·가까운 곳은 지킨다(이번에 새로 셌으면 새 값).
    const area = areas[place.id] ?? before.area;
    if (area) entry.area = area;
    if (!toilets && before.nearToilet) entry.nearToilet = before.nearToilet;
    if (!parkings && before.nearParking) entry.nearParking = before.nearParking;
    if (toilets) {
      const hit = nearestOf(toilets, place.lat, place.lng);
      if (hit) { entry.nearToilet = hit; near.toilet += 1; } else delete entry.nearToilet;
    }
    if (parkings) {
      const hit = nearestOf(parkings, place.lat, place.lng);
      if (hit) { entry.nearParking = hit; near.parking += 1; } else delete entry.nearParking;
    }
    out[place.id] = entry;
  }
  const unknownIds = officialRows.filter((row) => !places.some((place) => place.id === row.id)).map((row) => row.id);
  if (unknownIds.length) console.warn(`공식 안내 줄의 장소가 places.json 에 없음: ${[...new Set(unknownIds)].join(", ")}`);
  const noArea = places.filter((place) => !out[place.id].area).map((place) => place.id);
  if (noArea.length) console.warn(`일대 이름 없는 장소 ${noArea.length}곳 — --boundary <행정동 경계 GeoJSON> 로 다시 돌리기: ${noArea.slice(0, 8).join(", ")}`);
  if (toilets) console.log(`가까운 공중화장실(1km 안): ${near.toilet}/${places.length}`);
  if (parkings) console.log(`가까운 주차장(1km 안): ${near.parking}/${places.length}`);
  const ordered = Object.fromEntries(places.filter((place) => out[place.id]).map((place) => [place.id, out[place.id]]));
  const next = {
    asOf: today,
    source: PLACE_INFO_SOURCE,
    sourceUrl: "https://api.visitkorea.or.kr/",
    license: PLACE_INFO_LICENSE,
    licenseUrl: "https://www.kogl.or.kr/info/licenseType1.do",
    areaSource: AREA_SOURCE,
    facilitySource: toilets || parkings || doc.facilitySource ? facilitySourceText(facilityAsOf) : undefined,
    facilityAsOf: toilets || parkings || doc.facilityAsOf ? facilityAsOf : undefined,
    count: Object.keys(ordered).length,
    places: ordered,
  };
  await writeFile(infoPath, `${JSON.stringify(next, null, 1)}\n`);
  console.log(`place-info: 새로 채움 ${added} · 못 찾음 ${missing} · 전체 ${next.count}/${places.length} · API 호출 ${calls}${stopped ? " · 한도 때문에 멈춤(내일 다시)" : ""}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
