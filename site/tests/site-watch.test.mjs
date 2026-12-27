// robom.kr 감시(ops/scripts/site-watch.mjs): 괜찮으면 조용하고, 비었거나 오래됐거나 안 열리면 까닭을 말한다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const { CHECKS, watch } = await import("../../ops/scripts/site-watch.mjs");
const NOW = Date.parse("2026-12-27T12:00:00+09:00");
const good = {
  "/": "<title>로봄 | 오늘</title></html>",
  "/m/": '<title>로봄</title><link href="css/a.css"><script src="js/a.js"></script></html>',
  "/m/css/a.css": "a{}".repeat(100), "/m/js/a.js": "let a;".repeat(100),
  "/weather-data/kma/60-127.json": JSON.stringify({ fetchedAt: NOW - 3_600_000, hours: Array(48).fill({}) }),
  "/races/": Array.from({ length: 120 }, (_, i) => `<a href="/races/r-${i}/">`).join(""),
  "/login/": "<title>로그인 | 로봄</title>카카오",
};
const run = (change = {}, env = {}) => {
  const pages = { ...good, ...change }, asked = {};
  const get = async (url) => {
    const path = new URL(url).pathname; asked[path] = (asked[path] ?? 0) + 1;
    const page = typeof pages[path] === "function" ? pages[path](asked[path]) : pages[path];
    return { status: page == null ? 404 : 200, text: async () => page ?? "" };
  };
  return watch({ now: NOW, env, get, wait: async () => {} });
};

test("다섯 곳이 모두 괜찮으면 아무것도 말하지 않는다", async () => {
  assert.deepEqual(CHECKS.map((check) => check.path), ["/", "/m/", "/weather-data/kma/60-127.json", "/races/", "/login/"]);
  assert.deepEqual(await run(), []);
});

test("한 번 안 됐다가 바로 되면 괜찮은 것", async () => assert.deepEqual(await run({ "/": (n) => { if (n === 1) throw new Error("x"); return good["/"]; } }), []));

test("안 열림, 빈 화면, 빠진 파일, 오래된 날씨, 적은 대회, 사라진 로그인을 안다", async () => {
  const bad = await run({ "/": null, "/m/js/a.js": null, "/weather-data/kma/60-127.json": JSON.stringify({ fetchedAt: NOW - 13 * 3_600_000, hours: Array(48).fill({}) }), "/races/": "", "/login/": "<title>로그인</title>" });
  assert.deepEqual(bad, ["첫 화면(/): 404", "새 화면(/m/js/a.js): 404", "오늘 날씨 자료(/weather-data/kma/60-127.json): 13시간 전 것", "대회 자료(/races/): 대회 0개뿐", "로그인(/login/): 「카카오」 없음"]);
  assert.deepEqual(await run({ "/m/": "<title>로봄</title></html>" }), ["새 화면(/m/): 부르는 파일이 없음"]);
});

test("로그인을 일부러 꺼 둔 동안은 단추를 찾지 않는다", async () => assert.deepEqual(await run({ "/login/": "<title>로그인</title>" }, { ROBOM_LOGIN_OFF: "1" }), []));

test("예약: 30분마다, 두 번 이어 안 될 때만 이슈 하나, 꺼지지 않게", () => {
  const flow = readFileSync(new URL("../../.github/workflows/site-watch.yml", import.meta.url), "utf8");
  assert.match(flow, /cron: "7,37 \* \* \* \*"/);
  assert.match(flow, /workflows\/site-watch\.yml\/enable/);
  assert.match(flow, /select\(\.name == "down" and \.conclusion == "success"\)/);
  assert.equal(new Set(flow.match(/\[ops\] robom\.kr 이 안 열려요/g)).size, 1);
});
