// 대회 접수 칸 주소 이름(lib/race-host.ts, 대개편 5 1단계) 단위 시험: 한글 도메인 "xn--…" 를 사람이 읽는 이름으로.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { domainToUnicode } from "node:url";
import { decodePunycode, domainToReadable, readableHost } from "../lib/race-host.ts";

test("퓨니코드 풀기(RFC 3492 예시와 한글)", () => {
  assert.equal(decodePunycode("bcher-kva"), "bücher");
  assert.equal(decodePunycode("3e0b707e"), "한국");
  assert.equal(domainToReadable("xn--3e0b707e.xn--3e0b707e"), "한국.한국");
  assert.equal(domainToReadable("example.com"), "example.com");
});

test("주소 → 사람이 읽는 이름: 앞 http·www 와 길·물음표·포트는 뺀다", () => {
  assert.equal(readableHost("https://www.example.com/path?x=1"), "example.com");
  assert.equal(readableHost("http://example.com:8080/a"), "example.com");
  assert.equal(readableHost(`https://${new URL("https://경주시육상연맹.com").hostname}/apply`), "경주시육상연맹.com");
  assert.equal(readableHost("https://경주시육상연맹.com/apply"), "경주시육상연맹.com");
  assert.equal(readableHost(""), "");
});

test("자료의 모든 대회 접수·공식 주소가 node 의 domainToUnicode 와 같은 이름, xn-- 없음", async () => {
  const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  let checked = 0;
  for (const race of races) {
    for (const url of [race.registrationUrl, race.officialUrl]) {
      if (!url) continue;
      const want = domainToUnicode(new URL(url).hostname).replace(/^www\./, "");
      assert.equal(readableHost(url), want, `${race.id}: ${url}`);
      assert.doesNotMatch(readableHost(url), /xn--/, `${race.id}`);
      checked += 1;
    }
  }
  assert.ok(checked > 100, `본 주소 ${checked}개`);
});
