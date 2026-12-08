// 대회 RSS(/races/feed.xml)와 IndexNow(바뀐 주소 알리기)의 계약(SEO_PLAN 5-1).
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { raceFeedXml, rfc822 } from "../scripts/race-feed.mjs";
import { changedUrls, indexNowKey, sitemapEntries } from "../scripts/indexnow.mjs";

const races = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));

test("RSS 는 다가오는 대회만, 확인한 날 새 순으로 50개 이하, 모든 글이 이스케이프된 RSS 2.0 이다", () => {
  const today = races.asOf;
  const xml = raceFeedXml(races, today);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(xml, /<atom:link href="https:\/\/robom\.kr\/races\/feed\.xml" rel="self" type="application\/rss\+xml"\/>/);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => match[1]);
  const upcoming = races.races.filter((race) => race.date && race.date >= today);
  assert.equal(items.length, Math.min(50, upcoming.length));
  assert.ok(items.length > 0, "다가오는 대회가 있다");
  const pubDates = items.map((item) => item.match(/<pubDate>([^<]+)<\/pubDate>/)[1]);
  assert.deepEqual(pubDates.map((value) => Date.parse(value)), [...pubDates].map((value) => Date.parse(value)).sort((a, b) => b - a), "새 순");
  for (const item of items) {
    const id = item.match(/<link>https:\/\/robom\.kr\/races\/([a-z0-9-]+)\/<\/link>/)[1];
    const race = races.races.find((entry) => entry.id === id);
    assert.ok(race && race.date >= today, id);
    assert.ok(item.includes(`<guid isPermaLink="false">https://robom.kr/races/${id}/#${race.checked}</guid>`), `${id}: guid`);
    assert.doesNotMatch(item.replace(/<\/?[a-zA-Z:]+[^>]*>/g, ""), /[<>]|&(?!amp;|lt;|gt;|quot;)/, `${id}: 이스케이프`);
  }
  // 날짜가 지난 대회와 날짜 미정 대회는 없다.
  const later = raceFeedXml(races, "2099-01-01");
  assert.equal([...later.matchAll(/<item>/g)].length, 0);
  assert.equal(rfc822("2026-12-08"), "Tue, 08 Dec 2026 00:00:00 +0900");
});

test("IndexNow 키 파일은 공개 위치에 하나, 이름과 내용이 같다", async () => {
  const key = await indexNowKey();
  assert.match(key, /^[0-9a-f]{32}$/);
  const keyFiles = (await readdir(new URL("../public/", import.meta.url))).filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
  assert.deepEqual(keyFiles, [`${key}.txt`]);
});

test("IndexNow 는 새 주소와 lastmod 가 바뀐 주소만 고르고, 예전 사이트맵을 못 받으면 아무것도 보내지 않는다", async () => {
  const current = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  const entries = [...sitemapEntries(current)];
  assert.ok(entries.length > 200);
  assert.deepEqual(changedUrls(current, current), [], "같으면 없음");
  assert.deepEqual(changedUrls("", current), [], "예전 것을 못 받으면 없음");
  const [firstUrl] = entries.find(([, lastmod]) => lastmod) ?? [];
  const older = current.replace(`<loc>${firstUrl}</loc><lastmod>`, `<loc>${firstUrl}</loc><lastmod>1999-`).replace(/\n {2}<url><loc>[^<]+<\/loc>[^\n]*<\/url>(?=\n<\/urlset>)/, "");
  const changed = changedUrls(older, current);
  assert.ok(changed.includes(firstUrl), "lastmod 바뀐 주소");
  assert.equal(changed.length, 2, `바뀐 것 1 + 새것 1: ${changed.join(",")}`);
});
