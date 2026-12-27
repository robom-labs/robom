// "자료로만 있는 곳"(가벼운 카드) 자료를 만든다(v2 6+7 2차 · D2): courses-more/v2-d2/out/*.json(공공 · OSM 후보) → 시·도마다 작은 정적 파일.
//   node scripts/build-data-places.mjs [--in <D2 out 폴더>] [--only 서울,경기,인천]
// - 공공 자료(공공데이터포털, 이용허락범위 제한 없음)는 data/d2-places/<시·도>.json, OSM(ODbL)은 data/osm-places/<시·도>.json — 서로 섞지 않고,
//   검수한 코스(data/places.json · places-courses.json)와도 합치지 않는다(OSM 은 "모음 데이터베이스"로 따로 둔다, findings 2-1).
// - 선은 따로 lines/<칸>.json(0.2도 격자 — 지도를 가까이 당기거나 카드를 고를 때 그 칸만 받음). 점 간격 60m 넘는 곳은 선을 끊어 조각으로(직선으로 잇지 않음).
// - 묶음이 보류(held)이거나 "검수 필요" 표시가 붙은 것은 넣지 않는다. 검수한 곳 200m 안(attachTo)은 새 카드 대신 그 카드의 "다른 자료" 줄로.
// - 달리는 방향은 넣지 않는다(공식 차례가 없음 — 지어내지 않음).
// - "한 바퀴"는 근거가 있을 때만(12/27): 1) 둘레의 절반 이상을 되짚는 선은 갔다 오는 길 — 한쪽만 남긴다. 2) 10~50% 되짚으면 그대로 두고 이름을 찍는다(사람이 보고 고침).
//   3) 공원 경계선은 옆 15m 안에 길이 80% 이상 있을 때만(data/osm-park-paths.json, scripts/measure-park-paths.py), 폭이 평균 30m 아래로 가는 곳(양쪽 경계가 같은 길)도 아님. 아니면 길이를 비우고 경계 길이는 edgeKm 로만 남긴다(화면에 안 씀).
// - --only 로 시·도를 더해 간다(작은 PR 로 나눠 넣기). 이미 넣은 시·도(data/data-places-index.json)는 매번 같이 다시 만든다.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const IN = resolve(arg("--in") ?? "/Volumes/러닝봄작업/robom-site-work/courses-more/v2-d2/out");
const ONLY = arg("--only")?.split(",").map((name) => name.trim()).filter(Boolean) ?? [];

const SIDO = [
  ["서울", "seoul"], ["부산", "busan"], ["대구", "daegu"], ["인천", "incheon"], ["대전", "daejeon"], ["울산", "ulsan"], ["세종", "sejong"],
  ["경기", "gyeonggi"], ["강원", "gangwon"], ["충북", "chungbuk"], ["충남", "chungnam"], ["전북", "jeonbuk"], ["전남광주", "jeonnam-gwangju"],
  ["경북", "gyeongbuk"], ["경남", "gyeongnam"], ["제주", "jeju"],
];
const SLUG = new Map(SIDO);
/** 선 칸: 0.2도 격자(지도에 보이는 칸만 받는다). 선은 카드 점이 든 칸에 둔다. */
const CELL = 0.2;
const cellOf = (lat, lng) => `${Math.floor(lat / CELL)}_${Math.floor(lng / CELL)}`;
const INDEX_PATH = join(root, "data/data-places-index.json");
// 넣을 시·도 = 이미 넣은 시·도(목록) + --only. 매번 D2 자료에서 다시 만든다(같은 입력 → 같은 파일).
const included = new Set([...(existsSync(INDEX_PATH) ? Object.keys(JSON.parse(readFileSync(INDEX_PATH, "utf8")).sido) : []), ...ONLY]);

// 출처 묶음: 파일 이름 → 짧은 열쇠(src) · OSM 인지.
const SOURCES = [
  { file: "barrierfree", src: "bf", osm: false },
  { file: "forest_national", src: "nf", osm: false },
  { file: "forest_osam", src: "os", osm: false },
  { file: "parks_std", src: "pk", osm: false },
  { file: "osm_tracks", src: "tr", osm: true },
  { file: "osm_routes", src: "rt", osm: true },
  { file: "osm_parks", src: "op", osm: true },
  { file: "osm_hangang", src: "hg", osm: true },
];
const KINDS = new Set(["강변", "하천", "공원", "호수", "해변", "숲길", "둘레길", "성곽길", "언덕", "운동장"]);
// 국가숲길의 "트레일"(평균 경사 15% 넘음)은 숲길 칩으로 센다(종류 이름만 — 값은 그대로).
const KIND_OF = { 트레일: "숲길" };

const OSM_LICENCE = {
  licence: "ODbL 1.0",
  licenceUrl: "https://opendatacommons.org/licenses/odbl/1-0/",
  attribution: "© OpenStreetMap 기여자",
  copyright: "https://www.openstreetmap.org/copyright",
};
const PUBLIC_LICENCE = { licence: "이용허락범위 제한 없음(공공데이터포털)", licenceUrl: "https://www.data.go.kr/ugs/selectPortalPolicyView.do" };

const R = 6_371_008.8;
const rad = (deg) => (deg * Math.PI) / 180;
function haversine(a, b) {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const lengthM = (path) => { let m = 0; for (let i = 1; i < path.length; i += 1) m += haversine(path[i - 1], path[i]); return m; };
const r6 = (value) => Math.round(value * 1e6) / 1e6;
const inKorea = ([lat, lng]) => lat > 33 && lat < 38.7 && lng > 124.5 && lng < 131;

/** 점 간격 60m 넘는 곳에서 선을 끊는다(조각을 직선으로 잇지 않음). 점 2개 아래 조각은 버린다. */
function splitAtGaps(path) {
  const out = [];
  let piece = [path[0]];
  let cut = false;
  for (let i = 1; i < path.length; i += 1) {
    if (haversine(path[i - 1], path[i]) > 60) { cut = true; if (piece.length >= 2) out.push(piece); piece = [path[i]]; }
    else piece.push(path[i]);
  }
  if (piece.length >= 2) out.push(piece);
  return { pieces: out, cut };
}

// ── "한 바퀴"의 근거(맨 위 규칙 1~3)
const PARK_PATHS = JSON.parse(readFileSync(join(root, "data/osm-park-paths.json"), "utf8")).share;
const PATH_SHARE = 0.8, BACK_ALL = 0.5, BACK_SOME = 0.1, THIN_M = 30;
/** 되짚는 몫(0~1): 선을 10m마다 짚어, 선을 따라 60m 넘게 떨어진 다른 자리가 12m 안에 있는 점의 몫. */
function backShare(path) {
  const kx = 111_320 * Math.cos(rad(path[0][0])), ky = 111_200, near = 12;
  const points = [];
  let s = 0;
  for (let i = 1; i < path.length; i += 1) {
    const [ay, ax] = [path[i - 1][0] * ky, path[i - 1][1] * kx], [by, bx] = [path[i][0] * ky, path[i][1] * kx];
    const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 10));
    for (let j = 0; j < n; j += 1) points.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n, s + (d * j) / n]);
    s += d;
  }
  const grid = new Map();
  const key = (x, y) => `${Math.floor(x / near)}_${Math.floor(y / near)}`;
  for (const p of points) { const k = key(p[0], p[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const back = points.filter(([x, y, at]) => {
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const [u, v, to] of grid.get(key(x + i * near, y + j * near)) ?? []) {
      const gap = Math.abs(at - to);
      if (Math.hypot(x - u, y - v) < near && Math.min(gap, s - gap) > 60) return true;
    }
    return false;
  });
  return back.length / points.length;
}
/** 갔다 오는 길의 한쪽: 선에서 서로 가장 먼 두 점 사이. */
function oneWay(path) {
  let best = 0, ends = [0, path.length - 1];
  for (let i = 0; i < path.length; i += 1) for (let j = i + 1; j < path.length; j += 1) { const d = haversine(path[i], path[j]); if (d > best) { best = d; ends = [i, j]; } }
  return path.slice(ends[0], ends[1] + 1);
}
/** 경계 안쪽의 평균 폭(m) = 넓이 × 2 / 둘레. */
function meanWidth(path) {
  const kx = 111_320 * Math.cos(rad(path[0][0])), ky = 111_200;
  let area = 0;
  path.forEach(([lat, lng], i) => { const [la, ln] = path[(i + 1) % path.length]; area += (lng - path[0][1]) * kx * (la - path[0][0]) * ky - (ln - path[0][1]) * kx * (lat - path[0][0]) * ky; });
  return Math.abs(area) / (lengthM(path) + haversine(path.at(-1), path[0]));
}
const noLap = (record) => ({ ...record, loop: false, km: undefined, edgeKm: record.km });
const lookAt = [];
/** 근거를 따져 고친 기록: 길이를 비우거나(edgeKm) 한쪽만 남긴다. 운동장 트랙은 그대로. */
function checkedLoop(record) {
  if (!record.loop || record.kind === "운동장" || !record.path?.length) return record;
  if (record.polygon && !(PARK_PATHS[record.id] >= PATH_SHARE)) return noLap(record);
  if (record.extraPaths?.length) return record;
  const back = backShare(record.path);
  if (back >= BACK_ALL) { const path = oneWay(record.path); return { ...record, loop: false, path, km: lengthM(path) / 1000 }; }
  if (record.polygon && meanWidth(record.path) <= THIN_M) return noLap(record);
  if (back >= BACK_SOME) lookAt.push(`${record.id} ${record.name} ${Math.round(back * 100)}%`);
  return record;
}

const reviewed = JSON.parse(readFileSync(join(root, "data/places.json"), "utf8")).places;
const reviewedById = new Map(reviewed.map((place) => [place.id, place]));

// "검수 필요"였다가 다시 본 뒤 살린 기록(선의 모든 점이 OSM 길 4m 안 · 끊김 0 · OSM 위에 그려 눈으로 확인). 하나씩 id 로만 더한다.
//   d2-osm-hg-n-14 동호대교~성수대교(북단): 중랑천을 한강 자전거길 다리(OSM way 750018658)로 건너 돌아감 — 고리 없음.
const REVIEWED_OK = new Set(["d2-osm-hg-n-14"]);
const needsReview = (record) => !REVIEWED_OK.has(record.id) && (record.flags ?? []).some((flag) => flag.includes("검수 필요"));
const summary = JSON.parse(readFileSync(join(IN, "summary.json"), "utf8"));
const held = new Set(summary.sources.filter((item) => item.held).map((item) => item.source));

const outDirs = { false: join(root, "data/d2-places"), true: join(root, "data/osm-places") };
const files = new Map(); // `${osm}:${sido}` → { places, attach, sources }
const fileOf = (osm, sido) => {
  const key = `${osm}:${sido}`;
  if (!files.has(key)) files.set(key, { osm, sido, places: [], attach: {}, sources: {} });
  return files.get(key);
};
const cells = { false: new Map(), true: new Map() }; // 칸 → { 카드 id: 선 }
const counts = {};
const count = (src, what) => { counts[src] ??= { new: 0, attached: 0, skippedReview: 0, skippedHeld: 0, skippedOther: 0, lineCut: 0 }; counts[src][what] += 1; };

// 한강 강변 다리~다리 구간(OSM): "검수 필요"(돌아가는 구간)는 뺀다. 강 따라 한 구간은 지도에 한 번만 그린다(12/12 4회차):
//   검수한 한강 구간 카드("한강 강북/강남 A~B 구간")의 선은 D2 다리 점에서 다리 점까지 다시 잘랐다(courses-more/v2-d2/scripts/s6_hangang_bridges.py).
//   1) D2 가 붙인 곳(200m 안, attachTo)의 선이 이 구간을 덮으면(점 95% 가 10m 안 — 같은 길) → 그 카드의 "다른 자료" 줄(지금과 같음).
//   2) 아니면, 검수한 한강 구간 카드의 두 다리 사이에 든 구간 → 그 카드의 "다른 자료" 줄(선은 검수 카드 선이 그림).
//   3) 아니면 자료 카드(선은 옅게, 방향 없음) — 붙은 곳의 선이 다른 길을 그려 지도에서 빠지던 구간(예: 강남 월드컵대교~성산대교)도 여기.
const reviewedCourses = JSON.parse(readFileSync(join(root, "data/places-courses.json"), "utf8")).courses;
function pointToPathM(p, path) {
  const kx = 111_320 * Math.cos(rad(p[0])), ky = 110_540;
  let best = Infinity;
  for (let i = 1; i < path.length; i += 1) {
    const ax = (path[i - 1][1] - p[1]) * kx, ay = (path[i - 1][0] - p[0]) * ky, bx = (path[i][1] - p[1]) * kx, by = (path[i][0] - p[0]) * ky;
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
const covers = (path, section) => path?.length > 1 && section.filter((p) => pointToPathM(p, path) <= 10).length >= 0.95 * section.length;
function hangangAttach(records) {
  const order = {}; // 강변 → 다리 차례(서→동, D2 구간이 이어진 차례)
  for (const r of records) {
    const list = (order[r.bank] ??= [r.from]);
    if (list[list.length - 1] !== r.from) throw new Error(`한강 구간 차례가 끊김: ${r.id}`);
    list.push(r.to);
  }
  const BANK = { 강북: "북단", 강남: "남단" };
  const spans = [];
  for (const place of reviewed) {
    const m = /^한강 (강북|강남) (.+)~(.+) 구간$/.exec(place.name);
    if (!m) continue;
    const list = order[BANK[m[1]]] ?? [];
    const [a, b] = [list.indexOf(m[2]), list.indexOf(m[3])];
    if (a < 0 || b < 0) throw new Error(`${place.id}: 다리 이름이 D2 구간에 없음`);
    spans.push({ id: place.id, bank: BANK[m[1]], lo: Math.min(a, b), hi: Math.max(a, b) });
  }
  const out = new Map();
  for (const r of records) {
    if (r.attachTo && covers(reviewedCourses[r.attachTo]?.path, r.path)) { out.set(r.id, r.attachTo); continue; }
    const k = order[r.bank].indexOf(r.from);
    const span = spans.find((s) => s.bank === r.bank && s.lo <= k && k + 1 <= s.hi);
    out.set(r.id, span?.id);
  }
  return out;
}

for (const source of SOURCES) {
  const path = join(IN, `${source.file}.json`);
  if (!existsSync(path)) continue;
  const data = JSON.parse(readFileSync(path, "utf8"));
  const hgAttach = source.file === "osm_hangang" ? hangangAttach(data.records) : undefined;
  for (const given of data.records) {
    const record = checkedLoop(given);
    const attachTo = hgAttach ? hgAttach.get(record.id) : record.attachTo;
    const target = attachTo ? reviewedById.get(attachTo) : undefined;
    const sido = target ? target.sido : record.sido;
    if (!included.has(sido)) continue;
    if (held.has(source.file)) { count(source.src, "skippedHeld"); continue; }
    if (needsReview(record)) { count(source.src, "skippedReview"); continue; }
    const kind = KIND_OF[record.kind] ?? record.kind;
    if (!KINDS.has(kind) || !SLUG.has(record.sido) || !inKorea([record.lat, record.lng]) || !record.name) { count(source.src, "skippedOther"); continue; }
    const licence = record.source?.licence ?? "";
    if (source.osm ? !/^ODbL/.test(licence) : !/제한 없음/.test(licence)) { count(source.src, "skippedOther"); continue; }

    const file = fileOf(source.osm, sido);
    const { org, dataset, url, licence: lic, modified } = record.source;
    if (source.file === "parks_std") file.sources[source.src] ??= { dataset, url, licence: lic };
    else file.sources[source.src] ??= { org, dataset, url, licence: lic, modified };

    const card = { id: record.id, name: record.name.trim(), kind, src: source.src };
    if (typeof record.km === "number" && record.km > 0) card.km = Math.round(record.km * 1000) / 1000;
    if (record.loop) card.loop = true;
    if (record.edgeKm > 0) card.edgeKm = Math.round(record.edgeKm * 1000) / 1000;
    if (source.file === "parks_std" && org) card.org = org;
    if ((record.flags ?? []).includes("오래된 자료")) card.old = true;
    if (record.polygon) card.edge = true;

    if (target) {
      // 검수한 곳 200m 안: 그 카드의 "다른 자료" 줄(이름 · 종류 · 길이 · 출처만, 선은 싣지 않음).
      (file.attach[target.id] ??= []).push(card);
      count(source.src, "attached");
      continue;
    }

    Object.assign(card, { sido: record.sido, city: record.city ?? "", lat: r6(record.lat), lng: r6(record.lng) });
    if (record.address) card.addr = record.address.trim();
    if (record.path?.length) {
      const raw = [record.path, ...(record.extraPaths ?? [])].map((piece) => piece.map(([lat, lng]) => [r6(lat), r6(lng)]));
      const pieces = [];
      let cut = false;
      for (const piece of raw) { const split = splitAtGaps(piece); cut ||= split.cut; pieces.push(...split.pieces); }
      const kept = pieces.filter((piece) => piece.length >= 2 && piece.every(inKorea)).sort((a, b) => lengthM(b) - lengthM(a));
      // 점 400개 미만(검수 코스와 같은 규칙) · 가장 긴 조각이 점 4개 이상일 때만 선을 싣는다.
      if (kept.length && kept[0].length >= 4 && kept.every((piece) => piece.length < 400)) {
        const line = { path: kept[0] };
        if (kept.length > 1) line.pieces = kept.slice(1);
        const sum = kept.reduce((m, piece) => m + lengthM(piece), 0) / 1000;
        if (cut) { line.cut = true; count(source.src, "lineCut"); }
        else card[card.edgeKm ? "edgeKm" : "km"] = Math.round(sum * 1000) / 1000;
        // 선이 지난 OSM way id(길 차례 — 한강 다리~다리 구간): 끊기지 않은 한 조각 선에만 싣는다.
        if (record.osmWays?.length && kept.length === 1 && !cut) line.osmWays = record.osmWays;
        const cell = cellOf(card.lat, card.lng);
        if (!cells[source.osm].has(cell)) cells[source.osm].set(cell, {});
        cells[source.osm].get(cell)[record.id] = line;
        card.line = true;
      }
    }
    file.places.push(card);
    count(source.src, "new");
  }
}

const ASOF = summary.asOf ?? new Date().toISOString().slice(0, 10);
const asOf = (() => { for (const s of SOURCES) { const p = join(IN, `${s.file}.json`); if (existsSync(p)) return JSON.parse(readFileSync(p, "utf8")).asOf; } return ASOF; })();

for (const osm of [false, true]) {
  const dir = join(outDirs[osm], "lines");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const head = osm ? { ...OSM_LICENCE } : { ...PUBLIC_LICENCE };
  for (const [cell, list] of [...cells[osm]].sort(([a], [b]) => a.localeCompare(b))) {
    const lines = Object.fromEntries(Object.entries(list).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(join(dir, `${cell}.json`), `${JSON.stringify({ asOf, cell, ...head, lines })}\n`);
  }
}

for (const file of files.values()) {
  const dir = outDirs[file.osm];
  mkdirSync(dir, { recursive: true });
  const slug = SLUG.get(file.sido);
  const head = file.osm ? { ...OSM_LICENCE } : { ...PUBLIC_LICENCE };
  file.places.sort((a, b) => a.id.localeCompare(b.id));
  const attach = Object.fromEntries(Object.entries(file.attach).sort(([a], [b]) => a.localeCompare(b)).map(([id, list]) => [id, list.sort((a, b) => a.id.localeCompare(b.id))]));
  const sources = Object.fromEntries(Object.entries(file.sources).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(join(dir, `${slug}.json`), `${JSON.stringify({ asOf, sido: file.sido, ...head, sources, count: file.places.length, places: file.places, attach })}\n`);
}

// 목록: 시·도마다 카드 수(공공 · OSM)와 범위 — 첫 화면은 이것만 싣는다(시·도 칩 숫자 · 지도에 보이는 시·도 고르기).
const index = { asOf, cell: CELL, sido: {} };
for (const [name, slug] of SIDO) {
  const entry = { public: 0, osm: 0, kinds: {} };
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
  for (const osm of [false, true]) {
    const path = join(outDirs[osm], `${slug}.json`);
    if (!existsSync(path)) continue;
    const data = JSON.parse(readFileSync(path, "utf8"));
    entry[osm ? "osm" : "public"] = data.places.length;
    for (const place of data.places) { entry.kinds[place.kind] = (entry.kinds[place.kind] ?? 0) + 1; s = Math.min(s, place.lat); n = Math.max(n, place.lat); w = Math.min(w, place.lng); e = Math.max(e, place.lng); }
  }
  if (!entry.public && !entry.osm) continue;
  entry.bbox = [r6(s), r6(w), r6(n), r6(e)];
  entry.kinds = Object.fromEntries(Object.entries(entry.kinds).sort(([a], [b]) => a.localeCompare(b)));
  index.sido[name] = entry;
}
writeFileSync(join(root, "data/data-places-index.json"), `${JSON.stringify(index, null, 1)}\n`);
console.log(JSON.stringify(counts));
if (lookAt.length) console.log(`되짚는 곳이 섞인 한 바퀴(사람이 볼 것) ${lookAt.length}곳: ${lookAt.join(" · ")}`);
for (const [name, entry] of Object.entries(index.sido)) console.log(name, entry.public, entry.osm);
