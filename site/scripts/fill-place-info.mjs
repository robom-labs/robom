// 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·전화·누리집)를 한국관광공사 TourAPI(국문 관광정보 KorService2)에서 받아
// data/place-info.json 에 채운다. 모든 장소가 이 파일에 한 줄씩 있다: 찾은 곳은 found:true + 값, 못 찾은 곳은 found:false(화면은 같은 칸에 "안내 없음").
// - 새 장소(places.json 에 있고 place-info.json 에 없는 곳)만 찾는다. 이미 있는 줄은 그대로 둔다(사람이 고친 짝 맞추기가 지켜진다).
//   --refresh 면 이미 짝지은 곳(contentId)의 값을 다시 받는다. --retry-missing 이면 found:false 인 곳도 다시 찾는다.
// - 짝 맞추기는 엄격하다: 이름이 같고(띄어쓰기·괄호 무시) 장소 좌표에서 가까운(직선 길은 8km, 나머지 3km) 관광지·레포츠 항목만.
//   이름이 같은 항목이 없으면 found:false 로 둔다(지어내지 않는다). 사람이 본 짝은 data/corrections/place-info-match.json 이 먼저.
// - 열쇠: 환경 변수 DATA_GO_KR_SERVICE_KEY(공공데이터포털). 값은 찍지 않는다. 열쇠가 없으면 아무것도 바꾸지 않고 끝낸다.
// - 출처 표시: 한국관광공사 TourAPI · 공공누리 제1유형. 사실(주소·시간·요금 등)만 옮기고 소개 글은 옮기지 않는다.
// 사용: node scripts/fill-place-info.mjs [--candidates <areaBasedList2 덤프.json>] [--cache <폴더>] [--refresh] [--retry-missing] [--dry]
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const API = "https://apis.data.go.kr/B551011/KorService2";
export const PLACE_INFO_SOURCE = "한국관광공사 TourAPI";
export const PLACE_INFO_LICENSE = "공공누리 제1유형";
const LINEAR = new Set(["강변", "숲길", "둘레길", "해변", "언덕"]);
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
  if (!KEY && !dry) {
    console.log("fill-place-info: DATA_GO_KR_SERVICE_KEY 없음 → 그대로 둠");
    return;
  }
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
    if (now && !redo) continue;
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
  const ordered = Object.fromEntries(places.filter((place) => out[place.id]).map((place) => [place.id, out[place.id]]));
  const next = {
    asOf: today,
    source: PLACE_INFO_SOURCE,
    sourceUrl: "https://api.visitkorea.or.kr/",
    license: PLACE_INFO_LICENSE,
    licenseUrl: "https://www.kogl.or.kr/info/licenseType1.do",
    count: Object.keys(ordered).length,
    places: ordered,
  };
  await writeFile(infoPath, `${JSON.stringify(next, null, 1)}\n`);
  console.log(`place-info: 새로 채움 ${added} · 못 찾음 ${missing} · 전체 ${next.count}/${places.length} · API 호출 ${calls}${stopped ? " · 한도 때문에 멈춤(내일 다시)" : ""}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
