// 장소 더 찾기 96곳(MASTER_PLAN §15-17, robom-site-work/places-more) + §54 204곳(robom-site-work/courses-more): 자료 모양과 장소 카드의 코스 길이·차 조심 줄(§54 카드 한 틀), 철 따라 실내.
// 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드를 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `places-more-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);
async function page(path) {
  const { default: worker } = await workerModule;
  const response = await worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 200, path);
  // React 가 글 사이에 넣는 <!-- --> 표시는 빼고 본다.
  return (await response.text()).replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "").replace(/<!-- -->/g, "");
}
const { places, count, asOf } = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8"));
const byId = new Map(places.map((place) => [place.id, place]));
const SHARED_ROAD = ["taejongdae-loop-road", "gobok-nature-park", "hwangnyeongsan"];
const todayKr = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

test("장소 자료: 기존 162곳 + 새 96곳 + §54 새 204곳(서울 83 · 다른 지역 121) + 대개편 D2 새 65곳 + 74곳 = 601곳, 목포 보조경기장은 뺌, 새 곳은 공식 출처와 확인 날짜", () => {
  assert.equal(count, 601);
  assert.equal(places.length, 601);
  assert.ok(places.filter((place) => place.sido === "서울").length >= 100, "서울 100곳 넘게(§54)");
  assert.ok(!byId.has("mokpo-stadium-sub-track"), "목포 보조경기장(공식 페이지 404) 뺌");
  const checked = places.filter((place) => place.checkedAt);
  assert.equal(checked.length, 96 + 204 + 65 + 74);
  for (const place of checked) {
    assert.match(place.sourceUrl, /^https?:\/\//, `${place.id}: 공식 출처`);
    assert.match(place.checkedAt, /^\d{4}-\d{2}-\d{2}$/, `${place.id}: 확인 날짜`);
    assert.ok(place.checkedAt <= asOf, `${place.id}: 확인 날짜는 자료 기준일 이전`);
  }
  // 새 칸은 비면 빼고 적는다(null 없음), 지어낸 평점·후기 없음.
  for (const place of places) for (const [key, value] of Object.entries(place)) if (key !== "course") assert.notEqual(value, null, `${place.id}.${key}`);
  assert.deepEqual(places.filter((place) => place.sharedRoad).map((place) => place.id).sort(), [...SHARED_ROAD].sort());
});

test("실내: 김제시민운동장 겨울 비닐하우스 트랙은 운영 기간 안에만 실내, 밖에서는 운동장", async () => {
  const indoor = places.filter((place) => place.kind === "실내");
  assert.deepEqual(indoor.map((place) => place.id), ["gimje-civic-stadium"]);
  const gimje = byId.get("gimje-civic-stadium");
  assert.deepEqual(gimje.indoorSeason, { from: "2026-12-01", to: "2027-02-28" });
  const inSeason = todayKr >= gimje.indoorSeason.from && todayKr <= gimje.indoorSeason.to;
  const html = await page("/places/jeonbuk/");
  const card = html.slice(html.indexOf('id="gimje-civic-stadium"'));
  const meta = card.slice(0, card.indexOf("</li>"));
  assert.match(meta, new RegExp(`</span>${inSeason ? "실내" : "트랙"}</span>`), "그날 기준 종류(운동장은 칩 이름 트랙으로)");
  assert.match(meta, /class="pl-card-len">[^<]+</, "코스 길이 줄");
  const source = await readFile(new URL("../data/places.ts", import.meta.url), "utf8");
  assert.match(source, /PLACE_KINDS = \[[^\]]*"실내"[^\]]*\]/, "종류 칩에 실내");
});

test("장소 카드: 차와 같이 쓰는 길 경고는 한 줄 설명 맨 앞(§54 카드 한 틀)", async () => {
  const busan = await page("/places/busan/");
  for (const id of ["taejongdae-loop-road", "hwangnyeongsan"]) {
    const card = busan.slice(busan.indexOf(`id="${id}"`));
    assert.match(card.slice(0, card.indexOf("</li>")), /class="pl-card-say">[^<]*차와 같이 쓰는 길 조심/, id);
  }
  const sejong = await page("/places/sejong/");
  const gobok = sejong.slice(sejong.indexOf('id="gobok-nature-park"'));
  const gobokCard = gobok.slice(0, gobok.indexOf("</li>"));
  assert.match(gobokCard, /차와 같이 쓰는 길 조심/);
  assert.doesNotMatch(gobokCard, /유료/, "무료인 곳은 유료 표시 없음");
  // 경고는 그 세 곳에만.
  let warnings = 0;
  for (const slug of ["seoul", "busan", "sejong", "gyeonggi", "jeonbuk"]) warnings += (await page(`/places/${slug}/`)).split("차와 같이 쓰는 길 조심").length - 1;
  assert.equal(warnings, 3);
});

test("편의 시설: 공식 출처·확인 날짜가 있는 장소만, 있다고 확인한 것만(화장실 14 · 급수대 2 · 조명 10)", () => {
  const withAmenity = places.filter((place) => place.amenities);
  for (const place of withAmenity) {
    assert.ok(place.sourceUrl && place.checkedAt, `${place.id}: 출처·확인 날짜`);
    for (const value of Object.values(place.amenities)) assert.equal(value, true, `${place.id}: 있다고 확인한 것만`);
  }
  const count = (key) => places.filter((place) => place.amenities?.[key]).length;
  assert.deepEqual([count("toilet"), count("water"), count("light")], [14, 2, 10]);
});
