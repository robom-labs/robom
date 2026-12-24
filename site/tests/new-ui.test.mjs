// 새 화면(/m/) 넘기기: 사람은 첫 화면 여덟 곳에서 넘어가고, 로봇 · 깊은 주소 · 로그인 값 · 가입 단계는 그대로인지.
// 규칙은 두 벌(lib/new-ui 의 함수와 <head> 스크립트)이라 같은 표로 둘 다 돌려 본다. 빌드 없이 돈다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

register("./support/ts-resolve.mjs", import.meta.url);
const SITE = fileURLToPath(new URL("..", import.meta.url));
const { NEW_UI_ROUTES, NEW_UI_SCRIPT, NEW_UI_STORE_KEY, newUiTarget } = await import("../lib/new-ui.ts");

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
function byScript(path, userAgent, stay = false) {
  const url = new URL(path, "https://robom.kr");
  let to = null;
  const location = { pathname: url.pathname, search: url.search, hash: url.hash, replace: (next) => { to = next; } };
  vm.runInNewContext(NEW_UI_SCRIPT, { location, navigator: { userAgent }, window: { __robomStay: stay } });
  return to;
}
function both(path, userAgent = PHONE) {
  const url = new URL(path, "https://robom.kr");
  const to = newUiTarget(url, userAgent);
  assert.equal(byScript(path, userAgent), to, `${path}: 스크립트와 함수가 다름`);
  return to;
}

test("첫 화면 여덟 곳에 온 사람은 새 화면의 같은 자리로", () => {
  assert.deepEqual(Object.keys(NEW_UI_ROUTES).sort(), ["/", "/me/", "/meet/", "/places/", "/plan/", "/races/", "/today/", "/train/"]);
  for (const [path, place] of Object.entries(NEW_UI_ROUTES)) assert.equal(both(path), `/m/#${place}`);
  assert.equal(both("/races"), "/m/#race");
  assert.equal(both("/?utm_source=blog&fbclid=x"), "/m/#today");
});

test("깊은 주소 · 로그인 값 · 가입 단계는 그대로", () => {
  for (const path of ["/races/abc/", "/places/seoul/", "/plan/new/", "/plan/?run=today", "/races/?q=x", "/?code=abc&state=1", "/#access_token=x", "/me/#badges", "/auth/callback/", "/welcome/terms/", "/login/", "/settings/", "/m/", "/constructor/"]) {
    assert.equal(both(path), null, path);
  }
});

test("검색 로봇은 그대로, 앱 안 브라우저와 CUBOT 휴대폰은 사람", () => {
  for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)", "Mozilla/5.0 (compatible; Daumoa/4.0)", "Mozilla/5.0 (compatible; bingbot/2.0)", "facebookexternalhit/1.1; kakaotalk-scrap/1.0"]) {
    assert.equal(both("/races/", ua), null, ua);
  }
  for (const ua of [`${PHONE} KAKAOTALK 25.1.0`, `${PHONE} DaumApps/8.0`, "Mozilla/5.0 (Linux; Android 13; CUBOT P80) Chrome/120 Mobile", `${PHONE} RobomApp/2.0`]) assert.equal(both("/races/", ua), "/m/#race", ua);
  assert.equal(both("/races/", `${PHONE} RobomApp/1.0`), null, "옛 로봄 앱(105판까지)은 옛 화면");
  assert.equal(byScript("/races/", PHONE, true), null, "시험용 붙잡기");
});

test("스위치 하나: 빌드 값 on · off, 없으면 lib/site.ts 의 기본값 — 정적 만들기도 같은 값을 본다", () => {
  const read = (value) => {
    const env = { ...process.env };
    delete env.NEXT_PUBLIC_NEW_UI;
    if (value) env.NEXT_PUBLIC_NEW_UI = value;
    const code = `const { NEW_UI_ON } = await import(${JSON.stringify(pathToFileURL(`${SITE}lib/site.ts`).href)}); const { newUiOn, newUiRoutes } = await import(${JSON.stringify(pathToFileURL(`${SITE}scripts/site-routes.mjs`).href)}); console.log(JSON.stringify([NEW_UI_ON, newUiOn, newUiRoutes]));`;
    return JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { env, encoding: "utf8" }));
  };
  const base = /const NEW_UI_DEFAULT: boolean = true;/.test(readFileSync(`${SITE}lib/site.ts`, "utf8"));
  for (const [value, on] of [["on", true], ["off", false], [null, base]]) {
    const [site, routes, list] = read(value);
    assert.equal(site, on);
    assert.equal(routes, on);
    assert.deepEqual(list.sort(), Object.keys(NEW_UI_ROUTES).sort());
  }
});

test("새 화면이 쓰는 저장 키는 방침에 적은 것뿐", () => {
  const { js } = JSON.parse(readFileSync(`${SITE}ui/order.json`, "utf8"));
  const files = [...js.map((n) => `ui/js/${n}.js`), "ui-src/real-a.js", "ui-src/real-a-late.js"];
  const keys = new Set(files.flatMap((f) => [...readFileSync(`${SITE}${f}`, "utf8").matchAll(/(?:local|session)Storage\.(?:get|set|remove)Item\(\s*([^,)]+)/g)].map((m) => m[1])));
  assert.deepEqual([...keys], [JSON.stringify(NEW_UI_STORE_KEY)]);
});

test("처음 받는 묶음에는 오늘 화면과 틀만, 한도는 235KB", async () => {
  const { FIRST_JS, WIDE_JS } = await import("../scripts/ui-swaps.mjs");
  const { js } = JSON.parse(readFileSync(`${SITE}ui/order.json`, "utf8"));
  assert.deepEqual(FIRST_JS.filter((n) => !js.includes(n) || WIDE_JS.includes(n)), []);
  for (const n of ["train", "strength", "run", "warm", "explore", "meet", "me", "go17"]) assert.equal(FIRST_JS.includes(n), false, n);
  const limit = readFileSync(`${SITE}scripts/build-ui.mjs`, "utf8").match(/const LIMIT = (\d+) \* 1024;/);
  assert.ok(limit && Number(limit[1]) <= 235);
});
