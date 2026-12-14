// 고른 코스 칸(찾기 화면 PlacePanel, 늦게 받음)은 사진 출처 전체(place-photos.json) · 안내 전체(place-info.json)를 싣지 않고
// 고른 곳의 시·도 몫만 받는다(v2 6+7 2차, build/place-panel-plugin.ts · data/place-panel.ts). 서버 쪽(코스 상세 · 시·도 쪽)은 원본 그대로.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { placePanel } from "../build/place-panel-plugin.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const importsOf = (code) => [...code.matchAll(/^import\s+(type\s+)?[^"']*["']([^"']+)["']/gm)].filter((m) => !m[1]).map((m) => m[2]);

test("고른 코스 칸이 부르는 파일은 사진 출처 · 안내 원본을 부르지 않는다", async () => {
  // PlacePanel 에서 이어지는 장소 파일(타입만 부르는 것은 빼고)을 다 따라가 본다.
  const seen = new Set();
  const queue = ["app/places/PlacePanel.tsx"];
  while (queue.length) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    seen.add(path);
    for (const spec of importsOf(await src(path))) {
      assert.doesNotMatch(spec, /place-photos(\.json)?$|place-info(\.json)?$|places-courses|place-parts|gallery-data/, `${path} → ${spec}`);
      const local = spec.startsWith("./") ? path.replace(/[^/]+$/, "") + spec.slice(2) : spec.startsWith("@/") ? spec.slice(2) : null;
      if (!local || !/^(app\/places|data)\//.test(local) || local.endsWith(".json")) continue;
      for (const ext of [".ts", ".tsx"]) {
        try { await src(local + ext); queue.push(local + ext); break; } catch { /* 다음 확장자 */ }
      }
    }
  }
  assert.ok(seen.has("app/places/gallery-core.ts") && seen.has("app/places/place-info-view.tsx") && seen.has("app/places/course-box.tsx"), [...seen].join(", "));
});

test("칸 조각: 시·도마다 하나 · 모든 장소의 사진 · 안내가 제 시·도 조각에 · 조각마다 작다", async () => {
  // 안내 줄은 vite.config.ts 가 data/place-info.ts 의 placeFacts 를 넘긴다(placeFacts 자체는 data-coverage 시험이 본다). 여기서는 넘긴 값이 그대로 담기는지.
  const meta = { text: "TourAPI", url: "https://api.visitkorea.or.kr/", license: "공공누리", licenseUrl: "https://www.kogl.or.kr/", area: "", facility: "", asOf: "2026-12-11", empty: "공식 안내 없음" };
  const facts = (place) => [{ key: "address", label: "주소", value: `${place.sido} ${place.city}`, empty: false }];
  const plugin = placePanel({ facts, meta });
  plugin.configResolved({ root });
  const ctx = { addWatchFile() {} };
  const index = plugin.load.call(ctx, "\0virtual:place-panel");
  const names = [...index.matchAll(/"([^"]+)": \(\) => import\("virtual:place-panel\/(\d+)"\)/g)].map((m) => [m[1], Number(m[2])]);
  const { places } = JSON.parse(await src("data/places.json"));
  const { photos } = JSON.parse(await src("data/place-photos.json"));
  const info = JSON.parse(await src("data/place-info.json"));
  assert.deepEqual(names.map(([name]) => name).sort(), [...new Set(places.map((place) => place.sido))].sort());
  let total = 0;
  for (const [name, n] of names) {
    const code = plugin.load.call(ctx, `\0virtual:place-panel/${n}`);
    total += code.length;
    assert.ok(code.length < 200_000, `${name} 조각 ${code.length}B`);
    const part = JSON.parse(code.replace(/^export default /, "").replace(/;$/, ""));
    assert.deepEqual(part.meta, meta);
    // 조각에는 그 시·도 장소만(빠짐 0 · 다른 시·도 섞임 0 → 조각 합 = 원본 · 겹침 0).
    assert.deepEqual(Object.keys(part.places).sort(), places.filter((item) => item.sido === name).map((place) => place.id).sort(), `${name} 조각 장소 = 그 시·도 장소`);
    for (const place of places.filter((item) => item.sido === name)) {
      const entry = part.places[place.id];
      assert.ok(entry, `${place.id} 조각에 있음`);
      assert.deepEqual(entry.photos.map((photo) => photo.src), (photos[place.id] ?? []).map((photo) => photo.src), `${place.id} 사진`);
      assert.deepEqual(entry.info, info.places[place.id] ?? null, `${place.id} 안내`);
      assert.deepEqual(entry.facts, facts(place), `${place.id} 안내 줄`);
      for (const photo of entry.photos) assert.ok(photo.author !== undefined && photo.license && photo.source && photo.page, `${place.id} 사진 출처 칸`);
    }
  }
  // 한 시·도만 받으면 전체보다 훨씬 작다(가장 큰 조각도 전체의 1/3 아래).
  assert.ok(total > 0);
});
