// 새 화면(/m/)의 나중 묶음(ui-src/real-a.js 의 LATE)을 정적 결과(dist/static)에서 브라우저로 본다.
// 1) 휴대폰: 나중 묶음 없이도 오늘 화면이 뜨고, 받기 전에 누른 탭 · 가운데 단추 · 주소(#train …)가 받은 뒤 이어진다
// 2) 못 받으면 「다시」가 보이고, 받을 수 있게 된 뒤 누르면 보던 화면이 열린다
// 3) PC: 넓은 틀로 바로 열린다
// 4) 동네를 안 고른 손님: 서울 날씨라고 적힌 오늘 화면과 고르는 단추, 닫힌 피드라는 말은 어디에도 없다
// 콘솔 오류 0. BASE_URL 을 주면 그 주소를 본다.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

import { newUiOn } from "./site-routes.mjs";

const { NEW_UI_FEED_ON } = await import("../lib/site.ts");
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_NEW_UI_PORT ?? 4196);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const LATE = /\/m\/js\/(?:late|wide|real)-/;
const WAIT = /불러오는 중/, LOST = /인터넷 연결을 봐 주세요/;

const server = externalBase ? null : await startStaticServer({ port, newUi: true });
const browser = await (process.env.BROWSER === "webkit" ? webkit : chromium).launch();

/** gate.mode: "hold" 붙잡음 · "fail" 못 받음 · "" 보통 */
async function visit(width, height, hash, mode, run, region = "서울 마포구") {
  const phone = width < 600, gate = { mode, held: [] }, errors = [];
  const context = await browser.newContext({ viewport: { width, height }, screen: { width, height }, isMobile: phone, hasTouch: phone, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  await context.route((url) => !baseUrl.includes(url.host), (route) => route.abort());
  await stubKmaWeather(context);
  await context.route(LATE, (route) => {
    if (gate.mode === "fail") return route.fulfill({ status: 503, body: "" });
    if (gate.mode === "hold") return void gate.held.push(route);
    return route.continue();
  });
  if (region) await context.addInitScript((name) => localStorage.setItem("robom:region:v1", name), region);
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/Failed to load resource|ERR_/.test(message.text())) errors.push(message.text()); });
  const open = async () => { gate.mode = ""; for (const route of gate.held.splice(0)) await route.continue(); };
  const text = () => page.locator("#app").innerText();
  await page.goto(`${baseUrl}/m/${hash}`);
  await run({ page, gate, open, text });
  assert.deepEqual(errors, [], `${width} ${hash} 콘솔 오류`);
  await context.close();
}
const until = (page, find, what) => page.waitForFunction(find, null, { timeout: 15000 }).catch(() => { throw new Error(`안 됨: ${what}`); });

await visit(390, 844, "", "hold", async ({ page, open, text }) => {
  await page.locator("#sky2 h1").waitFor();
  assert.equal(await page.evaluate("LATE.on"), 0, "나중 묶음을 받기 전");
  await page.locator('#bar [data-a^="tab|train"]').click();
  assert.match(await text(), WAIT);
  await open();
  await until(page, "LATE.on === 1 && !cur().wait", "받은 뒤 훈련이 이어짐");
  assert.doesNotMatch(await text(), WAIT);
  assert.equal(await page.evaluate("tab"), "train");
  await page.locator('#bar [data-a^="tab|today"]').click();
  await page.locator("#sky2 h1").waitFor();
});

await visit(390, 844, "", "hold", async ({ page, open }) => {
  await page.locator("#sky2 h1").waitFor();
  await page.locator('#bar [data-a^="hub"]').first().click();
  await open();
  await page.locator("#hubx").waitFor();
});

for (const [hash, tab] of [["#train", "train"], ["#race", "find"], ["#course", "find"], ["#meet", "meet"], ["#me", "today"]]) {
  await visit(390, 844, hash, "hold", async ({ page, open, text }) => {
    await until(page, "!!cur()?.wait", `${hash} 기다림`);
    assert.match(await text(), WAIT);
    await open();
    await until(page, "LATE.on === 1 && !cur().wait", hash);
    assert.deepEqual(await page.evaluate("[tab, location.hash]"), [tab, hash]);
  });
}

await visit(390, 844, "", "fail", async ({ page, gate, text }) => {
  await page.locator("#sky2 h1").waitFor();
  await page.locator('#bar [data-a^="tab|meet"]').click();
  await page.locator('[data-a="lagain"]').waitFor();
  assert.match(await text(), LOST);
  gate.mode = "";
  await page.locator('[data-a="lagain"]').click();
  await until(page, 'typeof LATE !== "undefined" && LATE.on === 1 && tab === "meet" && !cur().wait', "다시 누르면 모임이 열림");
  assert.equal(await page.locator('[data-a="lagain"]').count(), 0, "못 받음 화면이 닫힘"); // 모임 자료(가짜 서버 없음)의 「인터넷 연결」 글과는 다른 것
});

await visit(1440, 900, "#train", "", async ({ page, text }) => {
  await until(page, "LATE.on === 1 && !!window.WIDE?.on", "PC 넓은 틀");
  assert.doesNotMatch(await text(), WAIT);
});

for (const [width, height] of [[390, 844], [1440, 900]]) await visit(width, height, "", "", async ({ page, text }) => {
  await page.locator('.npl [data-a="place"]').waitFor();
  assert.equal((await page.locator("#tb .tbl").innerText()).trim(), "서울");
  // 위쪽의 동네는 틀과 함께, 본문의 동네는 그다음에 그려진다. 느린 기계에서는 그 사이에 읽을 수 있어 나올 때까지 기다린다.
  await until(page, '/서울, /.test(document.querySelector("#app").innerText)', "오늘 본문의 동네");
  assert.match(await text(), /서울, /);
  await until(page, "LATE.on === 1", "나중 묶음");
  if (!NEW_UI_FEED_ON) for (const hash of ["train", "race", "course", "meet", "me"]) {
    await page.evaluate((next) => { location.hash = next; }, hash);
    await page.waitForTimeout(400);
    assert.doesNotMatch((await text()).replaceAll("스피드", ""), /피드/, `${hash}: 닫힌 피드`);
  }
}, null);

// 5) 스위치를 켠 빌드: 첫 화면 주소에 오면 새 화면으로, 깊은 주소와 로봄 앱 안은 그대로
if (newUiOn) for (const [path, userAgent, want] of [["/", null, "/m/#today"], ["/races/", null, "/m/#race"], ["/meet/?utm_source=a", null, "/m/#meet"], ["/races/?region=x", null, "/races/?region=x"], ["/today/", "Mozilla/5.0 (Linux; Android 17) Chrome/140 Mobile RobomApp/1.0", "/today/"]]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...(userAgent ? { userAgent } : {}) });
  await context.route((url) => !baseUrl.includes(url.host), (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${baseUrl}${path}`, { waitUntil: "commit" });
  await page.waitForTimeout(1500);
  const at = new URL(page.url());
  assert.equal(at.pathname + at.search + at.hash, want, `${path} 넘김`);
  await context.close();
}

await browser.close();
server?.close();
console.log("새 화면 나중 묶음: 휴대폰 받기 전 누르기 · 주소 다섯 · 못 받음과 다시 · PC · 동네 없는 손님 통과");
