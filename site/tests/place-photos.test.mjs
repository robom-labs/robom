// 장소 사진(MASTER_PLAN §15-21): 목표는 모든 장소(§54 뒤 462곳) 사진 3~4장. 아직 쓸 수 있는 사진을 못 찾은 곳은 SHORT 에 적어 둔다
// (REPORT.md 의 '3장 못 채운 곳'과 같은 목록). 사진을 채우면 SHORT 에서 빼야 시험이 통과한다 — 목록이 늘어나면 안 된다.
// 화면은 모든 곳이 3~4장: 진짜 사진이 먼저, 모자란 자리는 로봄이 그린 그림(코스 그림 → 장소 한눈에 → 어디쯤, data/place-slides.ts). data/place-photos.json 의 사진마다 파일(큰 사진·작은 사진)이 있고,
// 라이선스가 허용 목록 안이며(출처마다 맞는 라이선스), 지은이·원본 주소가 있다. 공공누리 제3유형은 자르지 않고 보인다(fit: contain).
// 그리고 사진 출처 쪽(/places/photo-credits/)이 사진 전부의 지은이·라이선스·원본을 보여 준다(CC BY·BY-SA 출처 표시).
// 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드를 함께 돌린다).
import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

const CC = ["CC0 1.0", "Public Domain", "CC BY 2.0", "CC BY 2.5", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 2.5", "CC BY-SA 3.0", "CC BY-SA 3.0 de", "CC BY-SA 4.0"];
const KOGL = ["KOGL Type 1", "KOGL Type 3"];
// 출처마다: 쓸 수 있는 라이선스 · 라이선스 주소 · 원본 주소.
const SOURCES = {
  wikimedia: { licenses: CC, licenseUrl: /^https:\/\/(creativecommons\.org|commons\.wikimedia\.org)\//, page: /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/ },
  flickr: { licenses: CC, licenseUrl: /^https:\/\/creativecommons\.org\//, page: /^https:\/\/(www\.)?flickr\.com\/photos\// },
  kto: { licenses: KOGL, licenseUrl: /^https:\/\/www\.kogl\.or\.kr\/info\/licenseType[13]\.do$/, page: /^https:\/\/tong\.visitkorea\.or\.kr\// },
  "kto-gallery": { licenses: ["KOGL Type 1"], licenseUrl: /^https:\/\/www\.kogl\.or\.kr\/info\/licenseType1\.do$/, page: /^https:\/\/tong\.visitkorea\.or\.kr\// },
  // 공공기관 누리집: 사진이 걸린 쪽에 공공누리 제1유형 표시가 있는 것만. 네이버·카카오·다음·구글·인스타그램은 안 됨.
  public: { licenses: ["KOGL Type 1"], licenseUrl: /^https:\/\/www\.kogl\.or\.kr\/info\/licenseType1\.do$/, page: /^https:\/\/(?![^/]*\b(naver|kakao|daum|google|instagram)\.)[^/]+\.(go\.kr|or\.kr|re\.kr|kr)\// },
};
const { photos, checkedAt } = JSON.parse(await readFile(new URL("../data/place-photos.json", import.meta.url), "utf8"));
const { places } = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8"));
const placeIds = new Set(places.map((place) => place.id));
const all = Object.entries(photos).flatMap(([id, list]) => list.map((photo, index) => ({ id, index, photo })));
const publicFile = (src) => new URL(`../public${src}`, import.meta.url);

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `place-photos-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);
async function page(path) {
  const { default: worker } = await workerModule;
  const response = await worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 200, path);
  return (await response.text()).replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "").replace(/<!-- -->/g, "").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
}

// 2026-12-08 기준 3장을 못 채운 곳(허락된 라이선스의 사진을 아직 못 찾음). 늘리지 말고 줄이기만.
const SHORT = new Set(["asiad-aux-stadium-track", "yeongsangang-gwangju", "dongtan-lake", "uijeongbu-jungnangcheon", "cheonan-stadium", "samcheon", "jeongeupcheon", "suncheon-dongcheon", "gwangyang-seocheon", "namak-park", "pohang-hyeongsangang", "gimcheon-sports-town", "gohyeoncheon", "beomeo-park-loop", "gwanjeo-sports-park-track", "ganjeolgot-sports-park", "beomseo-sports-park", "onyang-sports-park", "ulsan-sports-complex-aux-track", "jeonwolsan-dulle-gil", "jochiwon-sports-park-track", "namyangju-sports-center-track", "goseong-gw-stadium-track", "goesan-stadium-track", "jecheon-stadium-track", "yesan-stadium-track", "geonjisan-masil-gil", "mangma-stadium", "sangju-civic-aux-track", "andong-civic-stadium", "yecheon-stadium", "uljin-stadium-track", "seochang-stadium-track", "ungsang-sports-park-track"]);

test("장소 사진: 못 채운 곳(SHORT) 밖은 모두 3~4장 · 파일이 있고 · 라이선스는 출처별 허용 목록 · 지은이와 원본 주소가 있다", async () => {
  for (const place of places) {
    const list = photos[place.id] ?? [];
    if (SHORT.has(place.id)) assert.ok(list.length < 3, `${place.id}: 사진 ${list.length}장 — 3장을 채웠으면 SHORT 에서 빼기`);
    else assert.ok(list.length >= 3 && list.length <= 4, `${place.id}: 사진 ${list.length}장(3~4장이어야)`);
  }
  assert.ok(SHORT.size <= 34, `3장 못 채운 곳 ${SHORT.size}곳(늘면 안 됨)`);
  for (const id of SHORT) assert.ok(placeIds.has(id), `SHORT ${id}: 있는 장소`);
  assert.ok(all.length >= (places.length - SHORT.size) * 3, `사진 ${all.length}장`);
  assert.match(checkedAt, /^\d{4}-\d{2}-\d{2}$/);
  for (const { id, index, photo } of all) {
    const at = `${id} #${index + 1}`;
    assert.ok(placeIds.has(id), `${at}: 있는 장소`);
    assert.match(photo.src, new RegExp(`^/places/photos/${id}-${index + 1}\\.webp$`), `${at}: 사이트 안 주소`);
    await access(publicFile(photo.src));
    assert.ok((await stat(publicFile(photo.src))).size < 300_000, `${at}: 파일 크기`);
    assert.ok(Number.isInteger(photo.w) && Number.isInteger(photo.h) && photo.w > 0 && photo.w <= 800 && photo.h > 0, `${at}: 너비·높이`);
    // 가로 800px 로 줄인 사진(넓은 파노라마는 세로가 낮을 수 있음)이거나, 짧은 변이 400px 이상.
    assert.ok(photo.w === 800 || Math.min(photo.w, photo.h) >= 400, `${at}: 너무 작은 사진 ${photo.w}x${photo.h}`);
    assert.match(photo.thumb, new RegExp(`^/places/photos/${id}-${index + 1}-t\\.webp$`), `${at}: 작은 사진`);
    await access(publicFile(photo.thumb));
    assert.ok((await stat(publicFile(photo.thumb))).size < 30_000, `${at}: 작은 사진 크기`);
    const rule = SOURCES[photo.source];
    assert.ok(rule, `${at}: 출처 ${photo.source}`);
    assert.ok(rule.licenses.includes(photo.license), `${at}: 라이선스 ${photo.license}(${photo.source})`);
    assert.match(photo.licenseUrl, rule.licenseUrl, `${at}: 라이선스 주소`);
    assert.match(photo.page, rule.page, `${at}: 원본 쪽`);
    assert.equal(photo.fit, photo.license === "KOGL Type 3" ? "contain" : undefined, `${at}: 제3유형(변경 금지)만 자르지 않고 통째로`);
    assert.equal(typeof photo.author, "string", `${at}: 지은이`);
    assert.ok(photo.author.trim().length > 0 && photo.author.length <= 40 && !/[<>]/.test(photo.author), `${at}: 지은이 "${photo.author}"`);
  }
  assert.equal(new Set(all.map(({ photo }) => photo.page)).size, all.length, "같은 사진 두 번 없음");
});

test("사진 출처 쪽: 사진마다 지은이 · 라이선스 · 원본 링크", async () => {
  const html = await page("/places/photo-credits/");
  assert.match(html, /<h1[^>]*>장소 사진 출처<\/h1>/);
  for (const { id, photo } of all) {
    assert.ok(html.includes(`href="${photo.page}"`), `${id}: 원본 링크 ${photo.page}`);
    assert.ok(html.includes(`href="${photo.licenseUrl}"`), `${id}: 라이선스 링크`);
    assert.ok(html.includes(photo.author), `${id}: 지은이 ${photo.author}`);
  }
});

// v2 6+7 1차(2-1 B-3): 시·도 쪽은 작은 카드(사진 1장)로 바뀌고 큰 사진 줄은 코스 상세 쪽에만 있다 → 큰 사진 줄 시험은 상세 쪽에서 본다.
const { SIDO } = await import("../data/regions.ts");
const detailPath = (place) => `/places/${SIDO.find((sido) => sido.name === place.sido).slug}/${place.id}/`;
const GALLERY = /<div class="pl-gal" data-photos="(\d+)" data-slides="(\d+)" data-kinds="([^"]+)"/;

test("코스 상세 쪽: 모든 곳에 큰 사진 · 작은 사진 줄 · 출처 한 줄 · 네이버 지도 사진·리뷰 링크 (서울)", async () => {
  const seoul = places.filter((place) => place.sido === "서울");
  const seen = { cc: false, kto: false };
  for (const place of seoul) {
    const html = await page(detailPath(place));
    assert.ok(html.includes(`href="https://map.naver.com/p/search/${encodeURIComponent(place.name)}"`), `${place.id}: 네이버 지도 링크`);
    const list = photos[place.id];
    assert.ok(html.includes(`src="${list[0].src}"`), `${place.id}: 큰 사진`);
    assert.ok(html.includes(`alt="${place.name} 사진"`), `${place.id}: 대체 글`);
    for (const photo of list) assert.ok(html.includes(`src="${photo.thumb}"`), `${place.id}: 작은 사진 줄 ${photo.thumb}`);
    assert.ok(html.includes(`aria-label="${place.name} 사진 고르기"`), `${place.id}: 작은 사진 줄`);
    if (/사진 © [^<]+ · CC BY-SA 4\.0 · 위키미디어 공용/.test(html)) seen.cc = true;
    if (/사진 한국관광공사 · 공공누리 제1유형/.test(html)) seen.kto = true;
  }
  assert.ok(seen.cc, "CC BY-SA 출처 줄");
  assert.ok(seen.kto, "공공누리 출처 줄");
});

test("시·도 장소 쪽: 모든 곳에 작은 카드(사진 1장 또는 코스·종류 그림) · 20곳씩 · 사진 출처 모아 보기", async () => {
  for (const sido of SIDO) {
    const html = await page(`/places/${sido.slug}/`);
    const mine = places.filter((place) => place.sido === sido.name);
    const cards = [...html.matchAll(/<li class="pl-r-item"( hidden="")?><article class="pl-r-card" id="([^"]+)">([\s\S]*?)<\/article>/g)];
    assert.equal(cards.length, mine.length, `${sido.slug}: 카드 ${cards.length}/${mine.length}`);
    assert.equal(cards.filter((m) => !m[1]).length, Math.min(20, mine.length), `${sido.slug}: 처음 보이는 카드 20곳`);
    for (const [, , id, body] of cards) {
      assert.ok((body.match(/class="pl-thumb/g) ?? []).length === 1, `${id}: 작은 그림 한 장`);
      assert.doesNotMatch(body, /class="pl-gal/, `${id}: 넘기는 사진 줄 없음`);
      const thumb = photos[id]?.[0]?.thumb;
      if (thumb) assert.ok(body.includes(`src="${thumb}"`) && body.includes('loading="lazy"'), `${id}: 사진 첫 장(늦게 받기)`);
    }
    if (mine.length > 20) assert.match(html, />\d+곳 더 보기</, `${sido.slug}: 더 보기`);
    assert.match(html, /href="\/places\/photo-credits\/"/);
  }
});

test("모든 장소: 큰 그림 3~4장 · 진짜 사진이 먼저 · 모자란 자리만 로봄이 그린 그림(코스 그림 → 장소 한눈에 → 어디쯤)", async () => {
  const courses = JSON.parse(await readFile(new URL("../data/places-courses.json", import.meta.url), "utf8")).courses;
  let tiles = 0;
  for (const place of places) {
    const html = await page(detailPath(place));
    const m = html.match(GALLERY);
    assert.ok(m, `${place.id}: 코스 상세 쪽에 큰 그림 줄`);
    const got = { photos: Number(m[1]), slides: Number(m[2]), kinds: m[3].split(",") };
    const real = Math.min((photos[place.id] ?? []).length, 4);
    assert.ok(got.slides >= 3 && got.slides <= 4, `${place.id}: 큰 그림 ${got.slides}장(3~4장이어야)`);
    assert.equal(got.slides, got.kinds.length, `${place.id}: 장 수`);
    assert.equal(got.photos, real, `${place.id}: 진짜 사진 ${real}장`);
    assert.deepEqual(got.kinds.slice(0, real), Array(real).fill("photo"), `${place.id}: 진짜 사진이 먼저`);
    const fill = got.kinds.slice(real);
    if (real >= 3) assert.equal(fill.length, 0, `${place.id}: 사진이 3장 이상이면 그림 없음`);
    const want = [...(courses[place.id] ? ["course"] : []), "info", "where"].slice(0, Math.max(0, 3 - real));
    assert.deepEqual(fill, want, `${place.id}: 그림 차례`);
    if (fill.length) tiles++;
    if (real === 0 && fill[0] === "course") {
      assert.match(html, /코스 그림[\s\S]*?로봄이 그린 코스 그림 · 지도 자료 (OpenStreetMap|두루누비\(한국관광공사\))/, `${place.id}: 코스 그림 표 · 출처 줄`);
    }
  }
  assert.ok(tiles <= SHORT.size, `그림을 쓰는 곳 ${tiles}곳(사진이 모자란 곳만)`);
});
