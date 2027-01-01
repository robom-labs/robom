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
const { NEW_UI_ROUTES, newUiScript, NEW_UI_RUN_KEY, NEW_UI_GYM_KEY, NEW_UI_STICKER_KEY, NEW_UI_THEME_KEY, NEW_UI_STORE_KEY, newUiTarget } = await import("../lib/new-ui.ts");

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
function byScript(path, userAgent, stay = false, wide = false, pcOn = false) {
  const url = new URL(path, "https://robom.kr");
  let to = null;
  const location = { pathname: url.pathname, search: url.search, hash: url.hash, replace: (next) => { to = next; } };
  vm.runInNewContext(newUiScript(pcOn), { screen: wide ? { width: 1440, height: 900 } : { width: 390, height: 844 }, matchMedia: () => ({ matches: !wide }), location, navigator: { userAgent }, window: { __robomStay: stay } });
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
  for (const tag of ["NaPm=ct%3Dabc", "kakao_from=1", "srsltid=x", "n_media=27758", "from=anything", "whatever"]) assert.equal(both(`/?${tag}`), "/m/#today", `첫 화면은 꼬리표가 붙어도 새 화면: ${tag}`);
  for (const tag of ["NaPm=x", "kakao_from=1", "ref=naver"]) assert.equal(both(`/races/?${tag}`), "/m/#race", tag);
  for (const key of ["code=a&state=b", "error=x&error_description=y", "access_token=x"]) assert.equal(both(`/?${key}`), null, `로그인 값은 그대로: ${key}`);
});

test("PC 와 태블릿은 따로 켠다: 꺼져 있으면 옛 화면 그대로", () => {
  const at = new URL("https://robom.kr/races/"), pad = { width: 820, height: 1180 };
  for (const [wide, pcOn, want] of [[true, false, null], [true, true, "/m/#race"], [false, false, "/m/#race"], [false, true, "/m/#race"]]) {
    assert.equal(newUiTarget(at, PHONE, wide, pcOn), want);
    assert.equal(byScript("/races/", PHONE, false, wide, pcOn), want);
  }
  let to = null;
  vm.runInNewContext(newUiScript(false), { screen: pad, matchMedia: () => ({ matches: true }), navigator: { userAgent: PHONE }, window: {}, location: { pathname: "/", search: "", hash: "", replace: (next) => { to = next; } } });
  assert.equal(to, null, "손가락으로 누르는 태블릿도 넓은 기기");
  assert.match(readFileSync(`${SITE}ui-src/index.html`, "utf8"), /matchMedia\("\(pointer:coarse\)"\)\.matches\?Math\.min\(screen\.width,screen\.height\)<600\?"phone"/, "새 화면의 KIND 와 같은 규칙");
});

test("옛 기능 화면(설정 · 기록 · 게시판 · 톡방 · 플랜 만들기)도 새 화면의 같은 자리로(378)", () => {
  const at = (path) => new URL(path, "https://robom.kr"), PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36";
  const want = { "/settings/": ["me", "set"], "/log/": ["me", "rec"], "/log/new/": ["me", "rec"], "/board/": ["meet", "gather"], "/board/write/": ["meet", "gather"], "/meet/chat/": ["meet", "talk"], "/plan/new/": ["train", "train"] };
  for (const [path, [phone, wide]] of Object.entries(want)) {
    assert.equal(both(path), `/m/#${phone}`, path);
    assert.equal(newUiTarget(at(path), PC, true, true), `/m/#${wide}`, path);
    assert.equal(byScript(path, PC, false, true, true), `/m/#${wide}`, path);
    assert.equal(newUiTarget(at(path), PC, true, false), null, `${path}: PC 스위치가 꺼지면 옛 화면`);
  }
  assert.equal(byScript("/meet/chat/?room=a", PC, false, true, true), "/m/#room=a", "방 하나를 연 주소는 그 방으로");
  assert.equal(both("/plan/?run=today"), "/m/#start", "오늘의 훈련 시작은 ▶ 화면으로");
});

test("깊은 주소 · 로그인 값 · 가입 단계는 그대로", () => {
  for (const path of ["/races/abc/", "/places/seoul/", "/?code=abc&state=1", "/#access_token=x", "/auth/callback/", "/welcome/terms/", "/login/", "/m/", "/constructor/"]) {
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
  const base = /const NEW_UI_DEFAULT: boolean = true;/.test(readFileSync(`${SITE}lib/site.ts`, "utf8")); // 켬 상태는 이 시험 안에서만 빌드 값(on)으로 준다
  for (const [value, on] of [["on", true], ["off", false], [null, base]]) {
    const [site, routes, list] = read(value);
    assert.equal(site, on);
    assert.equal(routes, on);
    assert.deepEqual(list.sort(), Object.keys(NEW_UI_ROUTES).sort());
  }
});

test("새 화면이 쓰는 저장 키는 방침에 적은 것뿐이고, 로그아웃하면 고른 테마만 남기고 함께 지워진다", () => {
  const { js } = JSON.parse(readFileSync(`${SITE}ui/order.json`, "utf8"));
  const files = [...js.map((n) => `ui/js/${n}.js`), "ui-src/real-a.js", "ui-src/real-a-late.js"];
  const keys = new Set(files.flatMap((f) => {
    const text = readFileSync(`${SITE}${f}`, "utf8");
    // 이름으로 부르는 키는 같은 파일의 그 이름을 찾아 글자로 바꾼다. 못 찾으면 이름이 그대로 남아 아래에서 걸린다.
    return [...text.matchAll(/(?:local|session)Storage\.(?:get|set|remove)Item\(\s*([^,)]+)/g)].map(([, arg]) =>
      /^["']/.test(arg) ? arg.slice(1, -1) : text.match(new RegExp(`\\b${arg}\\s*=\\s*"([^"]+)"`))?.[1] ?? arg);
  }));
  assert.deepEqual([...keys].sort(), [NEW_UI_STORE_KEY, NEW_UI_RUN_KEY, NEW_UI_GYM_KEY, NEW_UI_STICKER_KEY, NEW_UI_THEME_KEY].sort());
  const policy = readFileSync(`${SITE}data/legal.ts`, "utf8");
  const person = readFileSync(`${SITE}lib/auth/session.ts`, "utf8").match(/PERSON_KEYS[^=]*= \[([\s\S]*?)\]/)?.[1] ?? "";
  const swept = [...person.matchAll(/"(robom:[^"]+)"/g)].map((m) => m[1]);
  for (const key of keys) {
    assert.ok(policy.includes(key), `방침 8번 표에 없음: ${key}`);
    assert.equal(swept.some((p) => key === p || (p.endsWith(":") && key.startsWith(p))), key !== NEW_UI_THEME_KEY, `로그아웃 때 지우는 것이 다름: ${key}`);
  }
});

test("처음 받는 묶음에는 오늘 화면과 틀만, 한도는 235KB", async () => {
  const { FIRST_JS, WIDE_JS } = await import("../scripts/ui-swaps.mjs");
  const { js } = JSON.parse(readFileSync(`${SITE}ui/order.json`, "utf8"));
  assert.deepEqual(FIRST_JS.filter((n) => !js.includes(n) || WIDE_JS.includes(n)), []);
  for (const n of ["train", "strength", "run", "warm", "explore", "meet", "me", "go17"]) assert.equal(FIRST_JS.includes(n), false, n);
  const limit = readFileSync(`${SITE}scripts/build-ui.mjs`, "utf8").match(/const LIMIT = (\d+) \* 1024;/);
  assert.ok(limit && Number(limit[1]) <= 235);
});

test("고른 테마는 첫 그림보다 먼저 읽는다: 글 묶음 밖의 한 줄이 화면 틀 바로 뒤에", () => {
  const html = readFileSync(`${SITE}ui-src/index.html`, "utf8"), line = html.match(/<script>(try\{var t=.*?)<\/script>/)[1];
  assert.ok(html.indexOf(line) > html.indexOf('id="app"'));
  const run = (store) => { const app = { dataset: { th: "band" } }; new Function("localStorage", "document", line)({ getItem: (k) => store[k] ?? null }, { getElementById: () => app }); return app.dataset.th; };
  assert.equal(run({}), "band");
  assert.equal(run({ [NEW_UI_THEME_KEY]: "poster!" }), "poster", "직접 고른 포스터");
  assert.equal(run({ [NEW_UI_STORE_KEY]: '{"th":"neon"}' }), "neon");
  assert.equal(run({ [NEW_UI_THEME_KEY]: "track", [NEW_UI_STORE_KEY]: '{"th":"neon"}' }), "track");
  for (const old of ["poster", "white", "black", "<b>"]) assert.equal(run({ [NEW_UI_THEME_KEY]: old }), "band", old);
  assert.equal(run({ [NEW_UI_STORE_KEY]: "{" }), "band");
});

test("새 화면을 끄는 비상 스위치: 배포가 끔만 넘기고, 끔은 코드의 켬보다 세다", () => {
  const flow = readFileSync(new URL("../../.github/workflows/deploy-site-pages.yml", import.meta.url), "utf8"), site = readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");
  assert.ok(flow.includes("NEXT_PUBLIC_NEW_UI: ${{ vars.ROBOM_NEW_UI_OFF == '1' && 'off' || '' }}"));
  assert.ok(!/NEXT_PUBLIC_NEW_UI[^\n]*'on'/.test(flow));
  assert.match(site, /NEXT_PUBLIC_NEW_UI !== "off" && NEW_UI_DEFAULT/);
});

test("새 화면을 끈 배포의 /m/: 앱까지 옛 화면의 같은 자리로 넘기고, 되돌아오지 않는다", async () => {
  const { OLD_PLACE, offPage } = await import("../scripts/new-ui-off.mjs"), { NEW_UI_ROUTES } = await import("../lib/new-ui.ts");
  for (const [place, old] of Object.entries(OLD_PLACE)) assert.equal(NEW_UI_ROUTES[old], place);
  assert.deepEqual(new Set(Object.values(NEW_UI_ROUTES)), new Set(Object.keys(OLD_PLACE)));
  const code = offPage.match(/<script>([\s\S]*?)<\/script>/)[1];
  const go = (hash) => { let to = ""; new Function("location", code)({ hash, replace: (url) => { to = url; } }); return to; };
  assert.deepEqual(["", "#train", "#race", "#room=c-1", "#meetup=1", "#<x>", "#constructor"].map(go), ["/today/", "/train/", "/races/", "/meet/chat/room/?room=c-1", "/meet/", "/today/", "/today/"]);
  assert.match(readFileSync(new URL("../scripts/prerender-static.mjs", import.meta.url), "utf8"), /NEXT_PUBLIC_NEW_UI === "off"\) await writeFile\(resolve\(staticDir, "m", "index\.html"\), offPage\)/);
});

test("휴대폰만 연 배포의 /m/: PC 는 옛 화면으로, 휴대폰과 로봄 앱 안은 그대로", async () => {
  const { phoneOnly } = await import("../scripts/new-ui-off.mjs");
  const code = phoneOnly(readFileSync(`${SITE}ui-src/index.html`, "utf8")).match(/<script>(window\.KIND=[\s\S]*?)<\/script>/)[1];
  const go = (coarse, side, extra = {}) => { let to = null; const window = { ...extra }; vm.runInNewContext(`with(window){${code}}`, { window: new Proxy(window, { has: (o, k) => k in o || k === "KIND" }), matchMedia: () => ({ matches: coarse }), screen: { width: side, height: 1200 }, Math, JSON, Object, location: { hash: "#race", replace: (url) => { to = url; } } }); return to; };
  assert.equal(go(false, 900), "/races/");
  assert.equal(go(true, 820), "/races/");
  assert.equal(go(true, 390), null);
  assert.equal(go(true, 820, { ReactNativeWebView: {} }), null);
});

// 새 화면을 켜는 것은 여는 날의 PR 하나에서만: 그 PR 이 lib/site.ts 의 NEW_UI_DEFAULT 와 아래 OPEN_DAY 를 함께 바꾼다.
// 다른 가지에서 켜진 값이 섞여 들어오면(다른 줄기 위에 만든 작은 고침 따위) 여기서 멈춘다.
test("여는 날의 PR 이 아니면 새 화면 기본값은 꺼짐", () => {
  const OPEN_DAY = true;
  const site = readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");
  assert.equal(/const NEW_UI_DEFAULT: boolean = (true|false);/.exec(site)?.[1], String(OPEN_DAY));
});

test("먼저 부르는 날씨 파일은 화면이 부를 서울의 파일과 같은 이름", async () => {
  const [{ kmaForecastPath, toKmaGrid }, { kmaMidPath, KMA_MID_TEMP_PATH, midRegId }, { AIR_PATH }] = await Promise.all(["kma-grid", "kma-mid", "air"].map((name) => import(`../lib/weather/${name}.ts`)));
  const seoul = /const SEOUL = \{ key: "([^"]+)", sido: "([^"]+)", city: "([^"]+)", region: \{ lat: ([\d.]+), lng: ([\d.]+) \}, at: \[([\d.]+), ([\d.]+)\] \};/.exec(readFileSync(new URL("../ui-src/real-a.js", import.meta.url), "utf8"));
  const early = JSON.parse(/const EARLY_WEATHER = (\[.*\]);/.exec(readFileSync(new URL("../scripts/build-ui.mjs", import.meta.url), "utf8"))[1]);
  assert.deepEqual(early, [kmaForecastPath(toKmaGrid(+seoul[4], +seoul[5])), kmaMidPath(midRegId(seoul[2], seoul[3])), KMA_MID_TEMP_PATH, AIR_PATH]);
  // 대기질은 자리(at)로 가까운 측정소를 고른다: 없으면 동네를 안 고른 손님에게 미세먼지 칸이 통째로 빠진다
  assert.deepEqual([seoul[6], seoul[7]], [seoul[4], seoul[5]]);
});

test("옛 화면 시험은 넘기는 줄 없이 본다: 휴대폰만 넘길 때도, 모두 넘길 때도 한 줄을 통째로 뺀다", async () => {
  const { NEW_UI_HOP } = await import("../scripts/serve-static.mjs"), { newUiScript: script } = await import("../lib/new-ui.ts");
  for (const pc of [false, true]) assert.equal(`<head><script>${script(pc)}</script><title>a</title><script>b()</script>`.replace(NEW_UI_HOP, ""), "<head><title>a</title><script>b()</script>");
});
