// 두 번 들어 있던 대회를 하나로 합쳤을 때: 옛 주소는 남은 대회로, 이미 저장한 내 대회 · 알림 · 종목도 남은 대회로 이어진다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";
import { movedRaceRoutes, prerenderRoutes, raceIds, raceRoutes, sitemapRoutes } from "../scripts/site-routes.mjs";

register("./support/ts-resolve.mjs", import.meta.url);
const { MOVED_RACES, raceIdNow, renameRaces } = await import("../lib/race-moved.ts");
const PAIRS = { "yeosu-yeongchwisan-azalea-trail-race": "yeosu-jindallae-trail-race", "jangsu-coolvalley-trail-race": "cool-valley-trail-race" };
const [OLD, OLD2] = Object.keys(PAIRS);
const NEW = PAIRS[OLD];

test("id 바꿈 표: 합친 대회가 모두 있고, 옛 id 는 목록에 없고 새 id 는 있다", async () => {
  for (const [from, to] of Object.entries(PAIRS)) assert.equal(MOVED_RACES[from], to);
  const fixes = JSON.parse(await readFile(new URL("../../race-factory/batches/_fixes.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(MOVED_RACES), fixes.filter((fix) => fix.same_as).map((fix) => fix.id).sort());
  for (const [from, to] of Object.entries(MOVED_RACES)) assert.ok(!raceIds.includes(from) && raceIds.includes(to), `${from} → ${to}`);
  assert.equal(raceIdNow("seoul-marathon"), "seoul-marathon");
  assert.equal(raceIdNow("constructor"), "constructor");
});

test("저장 글: 내 대회 · 알림 · 고른 종목 · 알림 종류", () => {
  assert.equal(renameRaces(OLD), NEW);
  assert.equal(renameRaces(`seoul-marathon,${OLD},${OLD2}`), `seoul-marathon,${NEW},${PAIRS[OLD2]}`);
  assert.equal(renameRaces(`${NEW},seoul-marathon,${OLD}`), `${NEW},seoul-marathon`, "둘 다 켠 사람은 하나만");
  assert.equal(renameRaces(`${OLD}|트레일12K`), `${NEW}|트레일12K`);
  assert.equal(renameRaces(`seoul-marathon|110,${OLD}|011`), `seoul-marathon|110,${NEW}|011`);
  for (const same of ["", "seoul-marathon", "seoul-marathon,,daegu-marathon"]) assert.equal(renameRaces(same), same);
});

test("이 브라우저에 저장된 옛 id 가 남은 대회로 이어지고, 다시 고르면 새 id 로 저장된다", async () => {
  const box = new Map([["robom:race-alerts:kinds:v1", `${OLD}|011`]]);
  globalThis.window = Object.assign(new EventTarget(), { localStorage: { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) } });
  try {
    const { setRaceAlertKinds } = await import("../lib/race-prefs.ts");
    setRaceAlertKinds("seoul-marathon", [true, false, true]);
    assert.equal(box.get("robom:race-alerts:kinds:v1"), `${NEW}|011,seoul-marathon|101`);
    setRaceAlertKinds(NEW, [true, true, false]);
    assert.equal(box.get("robom:race-alerts:kinds:v1"), `seoul-marathon|101,${NEW}|110`, "같은 대회가 두 줄이 되지 않음");
  } finally {
    delete globalThis.window;
  }
});

test("서버에 저장된 목표 대회도 새 id 로 읽는다", async () => {
  const { normalizeQuiz } = await import("../lib/live/api.ts");
  assert.equal(normalizeQuiz({ goals: ["race"], race_id: OLD }).raceId, NEW);
  assert.equal(normalizeQuiz({ goals: ["race"], race_id: "seoul-marathon" }).raceId, "seoul-marathon");
  assert.equal(normalizeQuiz({ goals: [] }).raceId, null);
  const { readRaceAsk } = await import("../lib/train-week/race-link.ts");
  assert.equal(readRaceAsk(`?race=${OLD}`).race, NEW, "훈련으로 가는 옛 주소");
});

test("옛 주소: 굽되 사이트맵에 없고, 열면 남은 대회로 넘기며 canonical 은 새 주소", async () => {
  assert.deepEqual(movedRaceRoutes, Object.keys(MOVED_RACES).map((id) => `/races/${id}/`));
  const { default: worker } = await import("../dist/server/index.js");
  for (const [from, to] of Object.entries(PAIRS)) {
    const path = `/races/${from}/`;
    assert.ok(prerenderRoutes.includes(path) && !sitemapRoutes.includes(path) && !raceRoutes.includes(path), path);
    const html = await (await worker.fetch(new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} })).text();
    assert.match(html, new RegExp(`<link rel="canonical" href="https://robom.kr/races/${to}/"`), path);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, path);
    assert.ok(html.includes(`location.replace("/races/${to}/"+location.search+location.hash)`), path);
    assert.match(html, new RegExp(`<a[^>]*href="/races/${to}/"[^>]*>대회 보기</a>`), path);
  }
});
