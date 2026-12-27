// "자료로만 있는 곳"(v2 6+7 2차 · D2, scripts/build-data-places.mjs): 공공(data/d2-places) · OSM(data/osm-places) 가벼운 카드 자료.
// - 파일마다 라이선스 칸(공공 = 공공데이터포털 이용허락범위 제한 없음, OSM = ODbL 1.0 · "© OpenStreetMap 기여자"), 둘이 섞이지 않음.
// - 검수한 코스(places.json)와 id 가 겹치지 않고, 검수 필요 · 공공누리 4유형 · 출처 모름은 없음. 서울 두드림길 없음.
// - 카드 점은 우리나라 안 · 시·도 파일과 같은 시·도. "다른 자료"는 있는 검수 장소에만 붙음.
// - 선(lines/<칸>.json): 코스 선 시험(place-courses)과 같은 규칙 — 점 4~399개 · 우리나라 안 · 소수 6자리 · 이웃 점 60m 이하 ·
//   km = 하버사인 합(끊긴 선은 조각 합 ≤ km) · 카드 점에서 300m 안을 지나거나 선 범위 안. 방향(direction)은 없음(공식 차례 없음).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

const json = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const index = await json("data/data-places-index.json");
const { places: reviewed } = await json("data/places.json");
const reviewedIds = new Set(reviewed.map((place) => place.id));
const SLUGS = { 서울: "seoul", 부산: "busan", 대구: "daegu", 인천: "incheon", 대전: "daejeon", 울산: "ulsan", 세종: "sejong", 경기: "gyeonggi", 강원: "gangwon", 충북: "chungbuk", 충남: "chungnam", 전북: "jeonbuk", 전남광주: "jeonnam-gwangju", 경북: "gyeongbuk", 경남: "gyeongnam", 제주: "jeju" };
const KINDS = new Set(["강변", "하천", "공원", "호수", "해변", "숲길", "둘레길", "성곽길", "언덕", "운동장"]);
const DIRS = { public: "data/d2-places", osm: "data/osm-places" };
const SRC = { public: new Set(["bf", "nf", "os", "pk"]), osm: new Set(["tr", "rt", "op", "hg"]) };

const R = 6_371_008.8;
const rad = (deg) => (deg * Math.PI) / 180;
function haversine(a, b) {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const inKorea = (lat, lng) => lat > 33 && lat < 38.7 && lng > 124.5 && lng < 131;
const six = (value) => Math.abs(value * 1e6 - Math.round(value * 1e6)) < 1e-3;

const files = [];
for (const [tier, dir] of Object.entries(DIRS)) {
  for (const [sido, slug] of Object.entries(SLUGS)) {
    const path = `${dir}/${slug}.json`;
    if (existsSync(new URL(`../${path}`, import.meta.url))) files.push({ tier, sido, path, data: await json(path) });
  }
}
const cards = new Map(files.flatMap(({ tier, data }) => data.places.map((place) => [place.id, { tier, place }])));

test("자료 목록: 시·도마다 수 = 파일 카드 수, 범위가 카드를 다 담음", () => {
  assert.match(index.asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(index.cell, 0.2);
  assert.ok(Object.keys(index.sido).length > 0);
  for (const [sido, entry] of Object.entries(index.sido)) {
    assert.ok(SLUGS[sido], sido);
    for (const tier of ["public", "osm"]) {
      const file = files.find((item) => item.tier === tier && item.sido === sido);
      assert.equal(entry[tier], file?.data.places.length ?? 0, `${sido} ${tier}`);
      for (const place of file?.data.places ?? []) {
        const [s, w, n, e] = entry.bbox;
        assert.ok(place.lat >= s && place.lat <= n && place.lng >= w && place.lng <= e, `${place.id} 범위 안`);
      }
    }
    const kinds = Object.values(entry.kinds).reduce((a, b) => a + b, 0);
    assert.equal(kinds, entry.public + entry.osm, `${sido} 종류 합`);
  }
});

test("라이선스: 공공 = 이용허락범위 제한 없음, OSM = ODbL · © OpenStreetMap 기여자 — 파일마다 · 출처마다, 섞이지 않음", () => {
  for (const { tier, path, data, sido } of files) {
    assert.equal(data.sido, sido, path);
    if (tier === "osm") {
      assert.equal(data.licence, "ODbL 1.0", path);
      assert.equal(data.attribution, "© OpenStreetMap 기여자", path);
      assert.equal(data.copyright, "https://www.openstreetmap.org/copyright", path);
      assert.match(data.licenceUrl, /^https:\/\/opendatacommons\.org\/licenses\/odbl\//, path);
    } else {
      assert.equal(data.licence, "이용허락범위 제한 없음(공공데이터포털)", path);
      assert.doesNotMatch(JSON.stringify(data), /OpenStreetMap|ODbL/, `${path}: 공공 파일에 OSM 없음`);
    }
    for (const [key, source] of Object.entries(data.sources)) {
      assert.ok(SRC[tier].has(key), `${path}: 출처 ${key}`);
      assert.ok(source.licence && source.url && source.dataset, `${path}: ${key} 라이선스·주소·자료 이름`);
      assert.doesNotMatch(source.licence, /4유형|제4유형|출처 모름/, `${path}: ${key}`);
      assert.match(source.licence, tier === "osm" ? /^ODbL/ : /제한 없음/, `${path}: ${key}`);
      assert.doesNotMatch(`${source.dataset} ${source.org ?? ""}`, /두드림/, `${path}: 서울 두드림길 금지`);
    }
  }
});

test("카드마다: 모양 · 우리나라 안 · 같은 시·도 · 검수 장소와 id 안 겹침 · 출처 열쇠 있음", () => {
  assert.ok(cards.size > 0);
  const seen = new Set();
  for (const { tier, data, path, sido } of files) {
    for (const place of data.places) {
      const at = `${path} ${place.id}`;
      assert.ok(!seen.has(place.id), `${at}: 한 번만`);
      seen.add(place.id);
      assert.match(place.id, /^d2-/, at);
      assert.ok(!reviewedIds.has(place.id), `${at}: 검수 장소와 다름`);
      assert.equal(place.sido, sido, at);
      assert.ok(KINDS.has(place.kind), `${at}: 종류 ${place.kind}`);
      assert.ok(place.name && place.name.trim() === place.name, `${at}: 이름`);
      assert.ok(inKorea(place.lat, place.lng) && six(place.lat) && six(place.lng), `${at}: 좌표`);
      assert.ok(data.sources[place.src], `${at}: 출처 ${place.src}`);
      assert.ok(SRC[tier].has(place.src), `${at}: ${tier} 출처`);
      assert.equal(place.direction, undefined, `${at}: 방향 없음(지어내지 않음)`);
      if (place.km !== undefined) assert.ok(place.km > 0 && place.km < 120, `${at}: km ${place.km}`);
      assert.doesNotMatch(JSON.stringify(place), /검수 필요/, `${at}: 검수 필요는 넣지 않음`);
    }
    for (const [id, list] of Object.entries(data.attach)) {
      assert.ok(reviewedIds.has(id), `${path}: 다른 자료가 붙는 곳 ${id}`);
      assert.equal(reviewed.find((place) => place.id === id).sido, sido, `${path}: ${id} 시·도`);
      for (const item of list) {
        assert.ok(data.sources[item.src] && item.name && KINDS.has(item.kind), `${path}: ${id} ← ${item.id}`);
        assert.ok(!cards.has(item.id), `${item.id}: 붙은 자료는 카드로 또 만들지 않음`);
      }
    }
  }
});

test("선(lines/<칸>.json): 코스 선과 같은 규칙 · 카드와 1:1 · 공공/OSM 칸 따로", async () => {
  let lines = 0;
  for (const [tier, dir] of Object.entries(DIRS)) {
    const url = new URL(`../${dir}/lines/`, import.meta.url);
    if (!existsSync(url)) continue;
    for (const name of await readdir(url)) {
      const data = await json(`${dir}/lines/${name}`);
      assert.equal(`${data.cell}.json`, name);
      assert.equal(data.licence, tier === "osm" ? "ODbL 1.0" : "이용허락범위 제한 없음(공공데이터포털)", name);
      if (tier === "osm") assert.equal(data.attribution, "© OpenStreetMap 기여자", name);
      const [ci, cj] = data.cell.split("_").map(Number);
      for (const [id, line] of Object.entries(data.lines)) {
        lines += 1;
        const at = `${dir}/lines/${name} ${id}`;
        const card = cards.get(id);
        assert.ok(card && card.tier === tier && card.place.line === true, `${at}: 카드에 선 표시`);
        assert.equal(Math.floor(card.place.lat / 0.2), ci, `${at}: 칸`);
        assert.equal(Math.floor(card.place.lng / 0.2), cj, `${at}: 칸`);
        assert.equal(line.direction, undefined, `${at}: 방향 없음`);
        // 선이 지난 OSM way id(길 차례): 한강 다리~다리 구간은 꼭, 다른 선은 있을 때만 모양 검사.
        if (id.startsWith("d2-osm-hg-")) assert.ok(tier === "osm" && Array.isArray(line.osmWays), `${at}: 한강 구간 OSM 길 번호`);
        if (line.osmWays !== undefined) {
          assert.ok(line.osmWays.length > 0 && line.osmWays.every((way) => Number.isInteger(way) && way > 0), `${at}: OSM 길 번호`);
          assert.ok(!line.pieces && !line.cut, `${at}: OSM 길 번호는 한 조각 선에만`);
        }
        const pieces = [line.path, ...(line.pieces ?? [])];
        assert.ok(line.path.length >= 4, `${at}: 점 ${line.path.length}개`);
        let total = 0, near = Infinity;
        for (const path of pieces) {
          assert.ok(path.length >= 2 && path.length < 400, `${at}: 점 ${path.length}개`);
          for (const [lat, lng] of path) assert.ok(inKorea(lat, lng) && six(lat) && six(lng), `${at}: 좌표 ${lat},${lng}`);
          for (let i = 1; i < path.length; i += 1) {
            const step = haversine(path[i - 1], path[i]);
            assert.ok(step <= 60, `${at}: 점 사이 ${Math.round(step)}m`);
            total += step;
          }
          for (const point of path) near = Math.min(near, haversine([card.place.lat, card.place.lng], point));
        }
        const km = card.place.km ?? card.place.edgeKm; // 길이를 비운 공원은 경계 길이와 맞춘다
        if (line.cut) assert.ok(total / 1000 <= km + 0.01, `${at}: 조각 합 ${total} ≤ km`);
        else assert.ok(Math.abs(total / 1000 - km) < 0.01, `${at}: km ${km} ≠ ${(total / 1000).toFixed(3)}`);
        // 카드 점이 선 위(300m 안)이거나, 공원 둘레처럼 선이 카드 점을 감쌈.
        const lats = pieces.flat().map(([lat]) => lat), lngs = pieces.flat().map(([, lng]) => lng);
        const inside = card.place.lat >= Math.min(...lats) && card.place.lat <= Math.max(...lats) && card.place.lng >= Math.min(...lngs) && card.place.lng <= Math.max(...lngs);
        assert.ok(near <= 300 || inside, `${at}: 카드 점에서 ${Math.round(near)}m`);
      }
    }
  }
  assert.equal(lines, [...cards.values()].filter(({ place }) => place.line).length, "선 표시 = 선 수");
});

test("공원 한 바퀴는 근거가 있을 때만: 경계 옆 길 80% 이상, 아니면 길이를 비우고 화면에 0km도 빈칸도 없음", async () => {
  const share = JSON.parse(await readFile(new URL("../data/osm-park-paths.json", import.meta.url), "utf8")).share;
  const cards = [];
  for (const name of await readdir(new URL("../data/osm-places/", import.meta.url))) {
    if (!name.endsWith(".json")) continue;
    const file = JSON.parse(await readFile(new URL(`../data/osm-places/${name}`, import.meta.url), "utf8"));
    cards.push(...file.places, ...Object.values(file.attach).flat().map((card) => ({ ...card, sido: file.sido, city: "" })));
  }
  const parks = cards.filter((card) => card.edge), blank = parks.filter((card) => card.km === undefined);
  for (const card of parks) {
    assert.ok(share[card.id] >= 0, `${card.id}: 잰 값`);
    if (card.loop) assert.ok(card.km > 0 && share[card.id] >= 0.8 && card.edgeKm === undefined, `${card.id}: 근거 없는 한 바퀴`);
    if (share[card.id] < 0.8) assert.equal(card.km, undefined, `${card.id}: 길이를 비움`);
  }
  assert.ok(blank.length > 1000 && blank.every((card) => card.edgeKm > 0 && !card.loop));
  const walk = cards.find((card) => card.id === "d2-osm-rt-r6911589");
  assert.deepEqual([walk.km, walk.loop], [0.22, undefined], "면목천로공원 도보로는 갔다 오는 길의 한쪽");

  // 화면: 고른 카드 세 꼴과 "다른 자료" 줄을 그려 본다. 목록 카드 두 곳은 큰 화면 안이라 글로 본다.
  register("./support/ts-resolve.mjs", import.meta.url);
  register("./support/tsx-load.mjs", import.meta.url);
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { DataDetail, DataOthers } = await import("../app/places/DataPanel.tsx");
  const source = { text: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" };
  const empty = /<(span|dd|dt|b|p|div)[^>]*><\/\1>|undefined|NaN|\b0(\.0)?\s?(km|m|mi)\b|한 바퀴|편도|왕복/;
  const known = parks.find((card) => card.loop);
  for (const variant of ["panel", "sheet", "inline"]) {
    const draw = (place) => renderToStaticMarkup(createElement(DataDetail, { place: { ...place, tier: "osm" }, source, km: null, onClose() {}, variant }));
    assert.match(draw(known), /길이<\/dt>.*한 바퀴/, "길이를 알면 나온다");
    for (const place of blank.slice(0, 40)) { const html = draw(place); assert.doesNotMatch(html, empty, `${place.id} ${variant}`); assert.doesNotMatch(html, /길이<\/dt>/); }
  }
  const others = renderToStaticMarkup(createElement(DataOthers, { items: blank.slice(0, 5).map((card) => ({ ...card, tier: "osm", source })) }));
  assert.doesNotMatch(others, empty);
  const list = await readFile(new URL("../app/places/PlacesBrowser.tsx", import.meta.url), "utf8");
  assert.equal(list.split("CourseLenText len={{").length - 1, list.match(/lace\.km \? <CourseLenText len=\{\{/g)?.length, "목록 카드는 길이를 알 때만 적는다");
});
