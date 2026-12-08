// 사이트맵 lastmod 는 자료에서 정해진다: 대회 하나를 고치면 그 대회 쪽 날짜만 바뀌고, 같은 자료면 같은 파일이 나온다(SEO_PLAN 5-1).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { sitemapRoutes } from "../scripts/site-routes.mjs";
import { lastmodOf, loadSitemapData, sitemapXml } from "../scripts/sitemap-lastmod.mjs";

test("사이트맵 파일은 지금 자료로 만든 것과 같다(빌드 날과 무관)", async () => {
  const data = await loadSitemapData();
  const current = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  assert.equal(current, sitemapXml(sitemapRoutes, data));
  assert.equal(sitemapXml(sitemapRoutes, data), sitemapXml(sitemapRoutes, await loadSitemapData()), "두 번 만들어도 같음");
});

test("대회 하나의 확인한 날을 바꾸면 그 대회 쪽 lastmod 만 바뀐다", async () => {
  const data = await loadSitemapData();
  const before = new Map(sitemapRoutes.map((path) => [path, lastmodOf(path, data)]));
  const [first] = data.races.races;
  const changed = structuredClone(data);
  changed.races.races[0].checked = "2099-01-02";
  const after = new Map(sitemapRoutes.map((path) => [path, lastmodOf(path, changed)]));
  const diff = sitemapRoutes.filter((path) => before.get(path) !== after.get(path));
  assert.deepEqual(diff, [`/races/${first.id}/`]);
  assert.equal(after.get(`/races/${first.id}/`), "2099-01-02");
});

test("장소 하나의 안내 확인일이 바뀌면 그 장소가 속한 시·도와 전국 장소 쪽만 바뀐다", async () => {
  const data = await loadSitemapData();
  const place = data.places.places.find((item) => item.sido === "부산");
  const changed = structuredClone(data);
  changed.info.places[place.id] = { ...(changed.info.places[place.id] ?? {}), checked: "2099-03-04" };
  const diff = sitemapRoutes.filter((path) => lastmodOf(path, data) !== lastmodOf(path, changed));
  assert.ok(diff.includes("/places/busan/") && diff.includes("/places/"), diff.join(","));
  assert.ok(diff.every((path) => path.startsWith("/places/")), diff.join(","));
  assert.ok(!diff.includes("/places/seoul/"));
});
