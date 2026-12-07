// 장소 사진(MASTER_PLAN §15-21): data/place-photos.json 의 사진마다 파일이 있고, 라이선스가 허용 목록 안이며, 지은이·원본 주소가 있다.
// 그리고 사진 출처 쪽(/places/photo-credits/)이 사진 전부의 지은이·라이선스·원본을 보여 준다(CC BY·BY-SA 출처 표시).
// 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드를 함께 돌린다).
import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

const ALLOWED = ["CC0 1.0", "Public Domain", "CC BY 2.0", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 3.0", "CC BY-SA 3.0 de", "CC BY-SA 4.0"];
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

test("장소 사진: 파일이 있고 · 라이선스는 허용 목록 · 지은이와 원본 주소가 있다", async () => {
  assert.ok(all.length >= 150, `사진 ${all.length}장`);
  assert.match(checkedAt, /^\d{4}-\d{2}-\d{2}$/);
  for (const { id, index, photo } of all) {
    const at = `${id} #${index + 1}`;
    assert.ok(placeIds.has(id), `${at}: 있는 장소`);
    assert.ok(photos[id].length >= 1 && photos[id].length <= 4, `${id}: 사진 1~4장`);
    assert.match(photo.src, new RegExp(`^/places/photos/${id}-${index + 1}\\.webp$`), `${at}: 사이트 안 주소`);
    await access(publicFile(photo.src));
    assert.ok((await stat(publicFile(photo.src))).size < 300_000, `${at}: 파일 크기`);
    assert.ok(Number.isInteger(photo.w) && Number.isInteger(photo.h) && photo.w > 0 && photo.w <= 800 && photo.h > 0, `${at}: 너비·높이`);
    assert.ok(ALLOWED.includes(photo.license), `${at}: 라이선스 ${photo.license}`);
    assert.match(photo.licenseUrl, /^https:\/\/(creativecommons\.org|commons\.wikimedia\.org)\//, `${at}: 라이선스 주소`);
    assert.equal(typeof photo.author, "string", `${at}: 지은이`);
    assert.ok(photo.author.trim().length > 0 && photo.author.length <= 40 && !/[<>]/.test(photo.author), `${at}: 지은이 "${photo.author}"`);
    assert.match(photo.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, `${at}: 원본 쪽`);
    if (index === 0) {
      assert.match(photo.thumb, new RegExp(`^/places/photos/${id}-t\\.webp$`), `${id}: 썸네일`);
      await access(publicFile(photo.thumb));
    } else assert.equal(photo.thumb, undefined, `${at}: 썸네일은 첫 장만`);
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

test("시·도 장소 쪽: 사진 있는 곳은 사진 · 출처 한 줄, 모든 곳에 네이버 지도 사진·리뷰 링크", async () => {
  const html = await page("/places/seoul/");
  const seoul = places.filter((place) => place.sido === "서울");
  for (const place of seoul) {
    assert.ok(html.includes(`href="https://map.naver.com/p/search/${encodeURIComponent(place.name)}"`), `${place.id}: 네이버 지도 링크`);
    const first = photos[place.id]?.[0];
    if (first) {
      assert.ok(html.includes(`src="${first.src}"`), `${place.id}: 사진`);
      assert.ok(html.includes(`alt="${place.name} 사진"`), `${place.id}: 대체 글`);
    }
  }
  assert.match(html, /사진 © [^<]+ · CC BY-SA 4\.0 · 위키미디어 공용/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /href="\/places\/photo-credits\/"/);
});
