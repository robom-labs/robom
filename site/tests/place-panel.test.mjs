// 고른 코스 칸의 사진 출처·장소 안내를 시·도 조각으로 나눔(build/place-panel-plugin.ts · data/place-panel.ts).
// - 장소가 있는 모든 시·도에 조각이 있고, 조각을 모두 합치면 원본(place-photos.json · place-info.json)과 같다(빠진 곳 · 겹친 곳 없음).
// - 찾기 화면의 고른 코스 칸이 원본 전체(약 1.1MB)를 다시 부르지 않는다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import test from "node:test";
import { panelParts, placePanel } from "../build/place-panel-plugin.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const readJson = async (name) => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), "utf8"));
const src = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const { places } = await readJson("places.json");
const photosAll = (await readJson("place-photos.json")).photos;
const infoAll = await readJson("place-info.json");
const { names, bySido, meta } = panelParts(root);

/** 가상 모듈을 플러그인 그대로 읽는다(빌드 없이). */
function load(id) {
  const plugin = placePanel();
  plugin.configResolved({ root });
  const resolved = plugin.resolveId(id);
  assert.ok(resolved, `${id}: 플러그인이 받는다`);
  return plugin.load.call({ addWatchFile() {} }, resolved);
}
const partOf = (code) => JSON.parse(code.replace(/^export default /, "").replace(/;$/, ""));

test("장소가 있는 모든 시·도에 조각이 있다", () => {
  const sidos = [...new Set(places.map((place) => place.sido))].sort();
  assert.deepEqual(names, sidos);
  const index = load("virtual:place-panel");
  names.forEach((name, i) => assert.ok(index.includes(`${JSON.stringify(name)}: () => import("virtual:place-panel/${i}")`), `${name} 조각 받기`));
  for (let i = 0; i < names.length; i += 1) assert.deepEqual(partOf(load(`virtual:place-panel/${i}`)), bySido.get(names[i]), `${names[i]} 조각 내용`);
  assert.deepEqual(partOf(load(`virtual:place-panel/${names.length}`)), { info: {}, photos: {} }, "없는 번호는 빈 조각");
});

test("조각을 모두 합치면 원본과 같다: 빠진 곳 · 겹친 곳 없음, 그 곳은 제 시·도 조각에", () => {
  const sidoOf = new Map(places.map((place) => [place.id, place.sido]));
  const seenInfo = new Map();
  const seenPhotos = new Map();
  for (const name of names) {
    const part = bySido.get(name);
    for (const id of Object.keys(part.info)) {
      assert.ok(!seenInfo.has(id), `${id}: 안내가 ${seenInfo.get(id)}·${name} 두 조각에`);
      assert.equal(sidoOf.get(id), name, `${id}: 안내가 다른 시·도 조각에`);
      seenInfo.set(id, name);
      assert.deepEqual(part.info[id], infoAll.places[id], `${id}: 안내 값이 원본과 같다`);
    }
    for (const id of Object.keys(part.photos)) {
      assert.ok(!seenPhotos.has(id), `${id}: 사진이 ${seenPhotos.get(id)}·${name} 두 조각에`);
      assert.equal(sidoOf.get(id), name, `${id}: 사진이 다른 시·도 조각에`);
      seenPhotos.set(id, name);
      assert.deepEqual(part.photos[id], photosAll[id], `${id}: 사진 값이 원본과 같다`);
    }
  }
  assert.deepEqual([...seenInfo.keys()].sort(), Object.keys(infoAll.places).sort(), "안내: 합친 것 = 원본 전체");
  assert.deepEqual([...seenPhotos.keys()].sort(), Object.keys(photosAll).filter((id) => photosAll[id].length).sort(), "사진: 합친 것 = 원본 전체");
});

test("안내 출처·기준일은 원본 머리 그대로", () => {
  assert.deepEqual(meta, {
    asOf: infoAll.asOf,
    credits: { info: { text: infoAll.source, license: infoAll.license, url: infoAll.sourceUrl, licenseUrl: infoAll.licenseUrl }, area: infoAll.areaSource ?? "", facility: infoAll.facilitySource ?? "" },
  });
});

test("한 시·도 조각은 원본 전체보다 훨씬 작다(휴대폰이 처음 고를 때 받는 몫)", () => {
  const whole = gzipSync(JSON.stringify({ photosAll, infoAll })).length;
  for (const name of names) {
    const part = gzipSync(JSON.stringify(bySido.get(name))).length;
    // 가장 큰 서울(장소의 약 4할)도 원본 전체의 절반 밑.
    assert.ok(part < whole / 2, `${name}: ${part}B gzip (전체 ${whole}B)`);
  }
});

test("찾기 화면의 고른 코스 칸은 사진 출처·안내 원본을 부르지 않는다(시·도 조각만)", async () => {
  const heavy = /from "(@\/data|\.)\/(place-photos|place-info-data|place-photos\.json|place-info\.json)"/;
  for (const path of ["app/places/PlacePanel.tsx", "app/places/PlacesBrowser.tsx", "app/places/gallery-data.ts", "app/places/place-parts.tsx", "app/places/PlacePhotos.tsx", "data/place-slides.ts", "data/place-info.ts", "data/photo-credit.ts", "data/place-panel.ts"]) {
    assert.doesNotMatch(await src(path), heavy, path);
  }
  const panel = await src("app/places/PlacePanel.tsx");
  assert.match(panel, /use\(loadSidoPanel\(place\.sido\)\)/, "고른 곳의 시·도 조각을 받는다");
});
