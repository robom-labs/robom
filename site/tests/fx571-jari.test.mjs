// 장소와 대회 자리(571): 정모 장소 핀은 그 공원 안이나 물가 길 위, 대회 코스는 해와 회차만 다른 이름까지 이어지고 지난해 것은 해를 적는다,
// 출발점이 대회장과 떨어진 코스는 출발점으로 길찾기, 자리를 모르는 대회의 핀은 시군구 이름, 인천 대회는 새 구 이름. 빌드 없이 돈다.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { nameIn, open as openTile, tileOf } from "../ui-src/meet-near.js";
import { MOVED, uiMoved, uiRaces } from "../scripts/lib/ui-data.mjs";

const text = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(text(path));
const { places } = json("data/places.json");
const { courses } = json("data/places-courses.json");
const { races } = json("data/races.json");
const venues = json("data/race-venues.json");
const last = json("data/race-last.json");
const byId = new Map(places.map((place) => [place.id, place]));

const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111_200, (a[1] - b[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180));
const toLine = (p, path) => {
  let best = Infinity;
  for (let i = 1; i < path.length; i += 1) for (let t = 0; t <= 1; t += 0.05) best = Math.min(best, metres(p, [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]));
  return best;
};
const inside = ([lat, lng], ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) if (ring[i][0] > lat !== ring[j][0] > lat && lng < ((ring[j][1] - ring[i][1]) * (lat - ring[i][0])) / (ring[j][0] - ring[i][0]) + ring[i][1]) hit = !hit;
  return hit;
};
const lines = {};
for (const name of readdirSync(new URL("../data/osm-places/lines/", import.meta.url))) if (name.endsWith(".json")) Object.assign(lines, json(`data/osm-places/lines/${name}`).lines);

// 정모 장소 → OSM 의 같은 이름 공원 선
const PARKS = {
  "iksan-central-park": "w514518436", gyeongcheonseom: "w580875300", "samcheok-rose-park": "w1011487089", "cheongna-lake": "w471354953", "sangdong-lake": "w221003961",
  "ansan-lake": "w367535807", "gumi-nakdonggang": "w899193999", "sangmu-park": "w488385737", "misa-regatta": "w907615013", "sinjeong-lake-park": "w817548737",
  "giheung-lake": "w1163757335", "yeonji-park": "w410390692", "jungchonsimin-park": "w779008380", "yuldong-park": "w277795948", "ochang-lake": "w471823464",
};
// 공원 선은 없고 가까운 곳 조각(public/geo/near)의 이름 있는 면만 있는 곳
const GREENS = {
  "jeju-stadium": "제주종합경기장", "eunpa-lake": "은파호수공원", "ungcheon-park": "웅천친수공원", "eulsukdo-park": "을숙도 공원", "gongju-geumgang": "금강신관공원", "yeosu-marine-park": "여수해양공원",
  "seokchon-lake": "송파나루공원", gungnamji: "부여 궁남지", "manseok-park": "만석공원", "jangja-lake-park": "장자호수공원", "seoseoul-lake-park": "서서울호수공원", "busan-childrens-grand-park": "부산어린이대공원",
  "sejong-central-park": "세종중앙공원", "gukchae-bosang-park": "국채보상운동기념공원", "haedoji-park": "해돋이공원", "michuhol-park": "미추홀공원", "bucheon-central-park": "중앙공원", "galma-park": "갈마공원",
};
const LAKES = ["hoedongsuwonji", "yeongnangho", "okyeonji-songhae-park", "gangneung-hyangho", "cheonhoji", "cheongchoho", "ajung-lake", "nammaeji", "uirimji", "wonju-maeji-lake-trail", "bangdong-reservoir",
  "bongmu-park-dansanji", "baegun-lake", "tapjeongho", "wolmyeong-lake", "deulseong-eco-park", "seokchon-lake", "gungnamji", "duhyeon-reservoir", "manseok-park", "mageun-reservoir", "seongdangmot", "sebyeongho",
  "jangja-lake-park", "seoul-grand-park-lake", "geonjisan-masil-gil", "wangbeodeunamugullakji", "seoseoul-lake-park"];
test("정모 장소의 핀은 그 공원 안(또는 공원 선에서 20m 안)", () => {
  for (const [id, way] of Object.entries(PARKS)) {
    const at = [byId.get(id).lat, byId.get(id).lng], ring = lines[`d2-osm-pk-${way}`].path;
    assert.ok(inside(at, ring) || toLine(at, ring) <= 20, `${id}: 공원 밖 ${Math.round(toLine(at, ring))}m`);
  }
});

const tiles = new Set(readdirSync(new URL("../public/geo/near/", import.meta.url)).map((name) => name.replace(".json", "")));
const tileAt = (at) => openTile(json(`public/geo/near/${tileOf(tiles, at)}.json`));
const greens = (at) => { const t = tileAt(at), p = [Math.round(at[0] * 1e5) - t.o[0], Math.round(at[1] * 1e5) - t.o[1]]; return t.F.filter((f) => f.k === "g" && inside(p, f.R.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []))).map((f) => f.n); };
test("공원 선이 없는 곳은 가까운 곳 조각의 같은 이름 면 안", () => {
  for (const [id, name] of Object.entries(GREENS)) {
    const at = [byId.get(id).lat, byId.get(id).lng];
    assert.ok(greens(at).includes(name), `${id}: ${greens(at)}`);
  }
});

test("옮긴 핀은 건물 안이나 바로 옆이 아니다: 정모 이름이 도서관이나 안내센터로 바뀌지 않게", () => {
  for (const id of [...Object.keys(PARKS), ...Object.keys(GREENS), ...LAKES, "gyeongpoho", "bomunho", "ilsan-lake", "suseongmot", "ilwol-lake-park"]) {
    const at = [byId.get(id).lat, byId.get(id).lng];
    assert.equal(nameIn(tileAt(at), at).sure, undefined, id);
  }
});

test("코스 선도 그 공원 것이다: 공원에서 300m 안을 지난다", () => {
  for (const [id, way] of Object.entries(PARKS)) {
    const ring = lines[`d2-osm-pk-${way}`].path;
    assert.ok(Math.min(...courses[id].path.map((p) => toLine(p, ring))) <= 300, id);
  }
});

test("전국 얇은 목록의 옛 선을 덮는 아홉 곳: 지금 선이 핀 300m 안을 지나고, 코스 화면이 그것을 쓴다", () => {
  const rows = uiMoved(courses);
  assert.deepEqual(Object.keys(rows).sort(), Object.keys(MOVED).sort());
  for (const [id, [osm, km, loop, path]] of Object.entries(rows)) {
    assert.equal(osm, id === "jeju-stadium" ? "d2-osm-tr-r15015441" : `d2-osm-pk-${PARKS[id]}`);
    assert.ok(lines[osm], `${id}: 자료에 있는 선`);
    assert.ok(toLine([byId.get(id).lat, byId.get(id).lng], path) <= 300, id);
    assert.ok(Math.abs(km - courses[id].km) <= 0.05 && loop === (courses[id].loop ? 1 : 0), id);
  }
  assert.match(text("ui/js/o90.js"), /c\.mv = m\[0\]/);
  assert.match(text("ui/js/cs8.js"), /if \(t8\.has\(L\[i\]\.i\)\) L\.splice\(i, 1\)/, "같은 공원이 두 줄이 되지 않게");
  assert.match(text("ui/js/cs8.js"), /c\.mv \? null : j\.k\[c\.i\]/, "옛 선에서 센 신호와 화장실은 쓰지 않는다");
});

test("호수의 핀은 물 위가 아니라 호수 길 위", () => {
  for (const id of [...LAKES, "gyeongpoho", "bomunho", "ilsan-lake", "suseongmot", "ilwol-lake-park", "sinjeong-lake-park"]) {
    const d = toLine([byId.get(id).lat, byId.get(id).lng], courses[id].path);
    assert.ok(d <= 5, `${id}: 길에서 ${Math.round(d)}m`);
  }
});

// 서버의 정모 장소 표: 씨앗(있는 줄은 그대로) 다음에 자리를 옮기는 파일이 있어야 화면과 같은 자리가 된다.
test("서버 씨앗과 옮김 파일을 차례로 넣으면 모든 정모 장소가 사이트 자료의 자리", () => {
  const dir = new URL("../../supabase/migrations/", import.meta.url), at = new Map();
  for (const name of readdirSync(dir).filter((f) => /meet_places/.test(f)).sort()) {
    const sql = readFileSync(new URL(name, dir), "utf8");
    for (const m of sql.matchAll(/^ {2}\('robom', '([^']+)', '(?:[^']|'')*', '[a-z]+', ([\d.]+), ([\d.]+), /gm)) if (!at.has(m[1])) at.set(m[1], `${+m[2]},${+m[3]}`);
    for (const [, id, a, b, c, d] of sql.matchAll(/^ {4}\('([^']+)', ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)/gm)) {
      assert.equal(at.get(id), `${+a},${+b}`, `${id}: 옮기기 앞 자리`);
      at.set(id, `${+c},${+d}`);
    }
  }
  assert.deepEqual(places.filter((p) => at.get(p.id) !== `${p.lat},${p.lng}`).map((p) => p.id), [], "supabase/scripts/gen_meet_places_moved.mjs 로 새 옮김 파일을 만든다");
});

// 바탕 지도의 물 면(ui/data/m90)과 견준다. 그림 저장소가 없는 곳에서는 건너뛴다.
test("정모 장소의 핀이 물가에서 20m 넘게 물 안인 곳은 다리와 보, 하굿둑뿐", { skip: !existsSync(new URL("../ui/data/m90/base.json", import.meta.url)) && "화면 자료가 없는 곳" }, () => {
  const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", U = 2 ** 23, E = 8192, base = json("ui/data/m90/base.json");
  const dec = (s, k) => { const o = []; let v = 0, h = 0, x = 0, y = 0, q = 0; for (const c of s) { const n = AL.indexOf(c); v |= (n & 31) << h; if (n & 32) { h += 5; continue; } const d = v & 1 ? -((v + 1) >> 1) : v >> 1; v = h = 0; if (q ^= 1) x += d; else { y += d; o.push([x * k, y * k]); } } return o; };
  const polys = (s, k) => (s ? s.split(" ").map((f) => f.split(".").map((r) => dec(r, k))) : []), L = new Set(base.l), W = polys(base.w, base.k), T = {};
  const wet = ({ lat, lng }) => {
    const x = ((lng + 180) / 360) * U, y = ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * U, i = Math.floor(x / E), j = Math.floor(y / E), id = `${i}_${j}`, m = (40_075_017 * Math.cos((lat * Math.PI) / 180)) / U;
    const [P, p] = L.has(id) ? [(T[id] ??= polys(json(`ui/data/m90/${id}.json`).w, 1)), [x - i * E, y - j * E]] : [W, [x - base.o[0] * E, y - base.o[1] * E]];
    const f = P.find((R) => R.filter((r) => inside(p, r)).length % 2);
    if (!f) return 0;
    return m * Math.min(...f.flatMap((r) => r.map((b, n) => { const a = r[(n || r.length) - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]); })));
  };
  assert.deepEqual(places.filter((p) => wet(p) > 20).map((p) => p.id).sort(), ["gangjeong-goryeong-weir", "geumgang-estuary-gunsan", "woryeonggyo"]);
  assert.ok(wet({ lat: 37.509, lng: 127.102 }) > 50, "옛 석촌호수 핀은 물 안으로 센다");
});

// ── 대회 ──
const rows = (list = races, spots = venues) => new Map(uiRaces(list, spots, () => [37.5, 127], last).map((row) => [row.i, row]));
test("올해 장소 이름과 다른 지난 대회 자리에는 대회장 표시를 붙이지 않는다", () => {
  const race = { ...races.find((item) => item.id === "dawn-riverside-international-marathon"), venue: "여의도 한강공원 물빛광장" };
  const spot = (name, basis) => rows([race], { [race.id]: { name, lat: 37.53056, lng: 126.88089, basis } }).get(race.id);
  assert.equal(spot("목동종합운동장", "last-year").px, undefined);
  assert.deepEqual(spot("목동종합운동장", "last-year").p, [37.5, 127], "자리를 모를 때와 같은 시군구 자리");
  assert.equal(spot("여의도한강공원 물빛무대", "last-year").px, 1, "이름이 이어지면 그대로");
  assert.equal(spot("목동종합운동장", "official-2027").px, 1, "올해 안내로 확인한 자리는 그대로");
  const all = rows();
  assert.deepEqual(all.get("dawn-riverside-international-marathon").p, all.get("ahn-jung-geun-peace-marathon").p, "물빛광장에서 열리는 두 대회는 같은 자리");
  assert.deepEqual(all.get("hanam-athletics-federation-cherry-marathon").p, all.get("hanam-mayor-cup-dangjeong-marathon").p, "당정뜰에서 열리는 두 대회는 같은 자리");
});

test("인천 대회는 대회장이 든 새 구 이름으로", () => {
  const all = [...rows().values()].filter((row) => row.s === "인천");
  assert.deepEqual(all.filter((row) => /^(중구|동구|서구)$/.test(row.c)).map((row) => row.n), []);
  assert.equal(rows().get("incheon-night-race").c, "영종구", "씨사이드파크");
  const race = { ...races.find((item) => item.id === "incheon-k-marathon") };
  const city = (old, lat, lng) => rows([{ ...race, city: old }], lat ? { [race.id]: { name: "곳", lat, lng, basis: "official-2027" } } : {}).get(race.id).c;
  assert.equal(city("서구", 37.547717, 126.666664), "서해구");
  assert.equal(city("서구", 37.5933, 126.6737), "검단구");
  assert.equal(city("서구"), "서해구");
  assert.equal(city("중구"), "제물포구");
  assert.equal(city("연수구"), "연수구");
});

// ── 대회 코스 잇기(ui/js/cs8.js) ──
const cs8 = text("ui/js/cs8.js");
const part = cs8.slice(cs8.indexOf("  const ky8 = "), cs8.indexOf("  const c0 = M9.courses"));
const open = (r) => new Function("J", "kmp", `${part}\nreturn { rc8, st8, ky8 };`)({ r }, (a, b) => metres(a, b) / 1000);
const way = (n, y, at) => ({ n, y, km: 10, p: [at[0] * 1e5, at[1] * 1e5, at[0] * 1e5 + 50, at[1] * 1e5] });

test("대회 코스: 해와 회차, 따옴표, 빈칸만 다른 이름까지 잇고, 둘이 겹치면 잇지 않는다", () => {
  const R = { "서울마라톤 겸 동아마라톤": { v: [37.57, 126.98], c: [] }, "산불조심 마라톤": { v: [37, 127], c: [] }, "봄 대회": { c: [] }, "제2회 봄대회": { c: [] } };
  const { rc8 } = open(R), x = (n, more = {}) => ({ n, k: [], d: "2027-03-21", ...more });
  assert.equal(rc8(x("2027 서울마라톤 겸 제97회 동아마라톤")), R["서울마라톤 겸 동아마라톤"]);
  assert.equal(rc8(x("제11회 “산불조심”마라톤")), R["산불조심 마라톤"]);
  assert.equal(rc8(x("2027 봄 대회")), null, "어느 쪽인지 모름");
  assert.equal(rc8(x("봄 대회")), R["봄 대회"], "이름이 그대로면 그것");
  assert.equal(rc8(x("2027 산불조심 마라톤", { own: 1 })), null, "직접 적은 대회는 이름이 그대로일 때만");
  assert.equal(rc8(x("산불조심 하프마라톤")), null);
});

test("대회 코스: 올해 없는 종목의 코스는 빼고, 출발점이 멀면 그 자리와 해", () => {
  const v = [37.5728, 126.97686], far = way("10K", 2026, [37.5153, 127.0728]), near = way("풀", 2027, [37.573, 126.977]), gone = way("30K", 2026, v);
  const { rc8, st8 } = open({ 가: { v, c: [gone, near, far] } }), x = { n: "2027 가", k: ["풀", "10K"], d: "2027-03-21" };
  assert.deepEqual(rc8(x).c, [near, far]);
  assert.equal(st8(x, near), null, "대회장 길찾기 그대로");
  assert.deepEqual(st8(x, far), [37.5153, 127.0728, "2026년 출발"]);
  assert.equal(st8({ ...x, d: "2026-03-15" }, far)[2], "출발");
  assert.equal(st8(x, undefined), null);
});

test("대회 코스 자료가 있으면: 빠짐없이 하나씩 이어지고 자리가 대회장과 맞는다", { skip: !existsSync(new URL("../ui/data/cs8.json", import.meta.url)) && "화면 자료가 없는 곳" }, () => {
  const { r } = json("ui/data/cs8.json"), { rc8 } = open(r), hit = new Map();
  for (const row of uiRaces(races, venues, () => [37.5, 127], last)) {
    const d = rc8({ n: row.n.replace(/"([^"]*)"/g, "“$1”").replace(/"/g, ""), k: [], d: row.d });
    if (!d) continue;
    assert.ok(!hit.has(d), `${row.n}: 한 코스에 대회 둘`);
    hit.set(d, row);
    if (row.px) assert.ok(metres(d.v, row.p) < 200, `${row.n}: 대회장에서 ${Math.round(metres(d.v, row.p))}m`);
  }
  assert.ok(hit.size >= Object.keys(r).length * 0.9, `${hit.size} / ${Object.keys(r).length}`);
});

test("자리를 모르는 대회의 핀은 날짜가 아니라 시군구 이름(휴대폰과 PC)", () => {
  const gu = new Function("CS8", `${/const gu = .*/.exec(text("ui/js/mp10.js"))[0]} return gu;`)({ race: (x) => x.known && { v: [1, 2] } });
  const at = [37.75, 128.87];
  assert.equal(gu({ at, c: "강릉시", s: "강원" }), "강릉시");
  assert.equal(gu({ at, c: "", s: "제주" }), "제주");
  assert.equal(gu({ at, px: 1, c: "강릉시" }), "");
  assert.equal(gu({ at, known: 1, c: "강릉시" }), "");
  assert.equal(gu({ c: "강릉시" }), "");
  assert.match(text("ui/js/mp10.js"), /: gu\(c\) \|\| dt\(c\)/);
  assert.match(text("ui/js/mp10.js"), /\$\{gu\(on2\) \|\| dt\(on2\)\}/);
  assert.match(text("ui-pc/js/pc241_fn.js"), /gu:i=>\{const x=RACES\[\+i\];return x&&x\.at&&!x\.px&&!crs\.atP\(\+i\)\?x\.c\|\|x\.s:''\},lb:i=>race\.gu\(i\)\|\|race\.md\(i\)/);
});
