// 새 화면(/m/)의 나중 묶음(ui-src/real-a.js 의 LATE)을 정적 결과(dist/static)에서 브라우저로 본다.
// 1) 휴대폰: 나중 묶음 없이도 오늘 화면이 뜨고, 받기 전에 누른 탭 · 가운데 단추 · 주소(#train …)가 받은 뒤 이어진다
// 2) 못 받으면 「다시」가 보이고, 받을 수 있게 된 뒤 누르면 보던 화면이 열린다
// 3) PC: 넓은 틀로 바로 열린다
// 4) 동네를 안 고른 손님: 서울 날씨라고 적힌 오늘 화면과 고르는 단추, 닫힌 피드라는 말은 어디에도 없다
// 5) 휴대폰에서 시작을 실제로 누름: 러닝 화면, 시간, 멈춤, 저장
// 6) 곧바로 누른 「대회 코스」 · 7) 로그아웃 뒤 앞사람 것 0(두 탭, 다른 계정)
// 콘솔 오류 0. BASE_URL 을 주면 그 주소를 본다.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

import { newUiOn, newUiPcOn } from "./site-routes.mjs";

const { NEW_UI_FEED_ON, WEB_RUN_TRACK_ON } = await import("../lib/site.ts");
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_NEW_UI_PORT ?? 4196);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const LATE = /\/m\/js\/(?:late|wide|real)-/;
const WAIT = /불러오는 중/, LOST = /인터넷 연결 없음/;

const server = externalBase ? null : await startStaticServer({ port, newUi: true });
const browser = await (process.env.BROWSER === "webkit" ? webkit : chromium).launch();

/** gate.mode: "hold" 붙잡음 · "fail" 못 받음 · "" 보통 */
async function visit(width, height, hash, mode, run, region = "서울 마포구", human = false) {
  const phone = width < 600, gate = { mode, held: [] }, errors = [];
  const context = await browser.newContext({ viewport: { width, height }, screen: { width, height }, isMobile: phone, hasTouch: phone, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  if (!phone && !newUiPcOn) await context.addInitScript({ content: "window.__robomStay = true;" }); // PC 를 아직 안 연 배포에서도 넓은 틀을 본다
  await context.route((url) => !baseUrl.includes(url.host), (route) => route.abort());
  await stubKmaWeather(context);
  await context.route(LATE, (route) => {
    if (gate.mode === "fail") return route.fulfill({ status: 503, body: "" });
    if (gate.mode === "hold") return void gate.held.push(route);
    return route.continue();
  });
  if (human) await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
    window.__geoAsked = 0;
    for (const name of ["getCurrentPosition", "watchPosition"]) { const ask = navigator.geolocation[name].bind(navigator.geolocation); navigator.geolocation[name] = (...args) => { window.__geoAsked += 1; return ask(...args); }; }
  });
  if (region) await context.addInitScript((name) => localStorage.setItem("robom:region:v1", name), region);
  const page = await context.newPage();
  // 멎었을 때 도는 줄을 얻으려면 멎기 전에 이어 두어야 한다(chromium 만).
  const cdp = process.env.BROWSER === "webkit" ? null : await context.newCDPSession(page);
  await cdp?.send("Debugger.enable");
  const stackOf = async () => {
    if (!cdp) return "";
    const paused = new Promise((next) => cdp.once("Debugger.paused", next));
    void cdp.send("Debugger.pause").catch(() => {});
    const at = await Promise.race([paused, new Promise((next) => setTimeout(next, 5000))]);
    return at ? at.callFrames.slice(0, 10).map((f) => `${f.functionName || "?"}@${f.url.split("/").pop()}:${f.location.lineNumber + 1}:${f.location.columnNumber}`).join(" < ") : "도는 줄을 못 얻음";
  };
  // 사파리(webkit)는 화면을 새로 열 때 끊긴 받기를 이렇게 적는다. 우리 주소끼리는 출처 막기가 없으므로 끊긴 것뿐이다. 다른 주소의 것은 그대로 오류로 센다.
  const cut = (line) => line.endsWith("due to access control checks.") && line.includes(`/${new URL(baseUrl).host}/`);
  page.on("pageerror", (error) => { if (!cut(error.message)) errors.push(error.message); });
  page.on("console", (message) => { if (message.type() === "error" && !/Failed to load resource|ERR_/.test(message.text()) && !cut(message.text())) errors.push(message.text()); });
  const open = async () => { gate.mode = ""; for (const route of gate.held.splice(0)) await route.continue(); };
  const text = () => page.locator("#app").innerText();
  await page.goto(`${baseUrl}/m/${hash}`);
  // 화면이 30초 넘게 답이 없으면 멎은 것이다. 끝없이 기다리지 않고 그때 돌던 자리를 적고 멈춘다.
  let done = false;
  const stuck = (async () => {
    while (!done) {
      const live = await Promise.race([page.evaluate("1").catch(() => 1), new Promise((next) => setTimeout(next, 30_000))]);
      if (!live && !done) throw new Error(`${width} ${hash} 화면이 멎음 · ${await stackOf()}`);
      await new Promise((next) => setTimeout(next, 1000));
    }
  })();
  try { await Promise.race([run({ page, gate, open, text }), stuck.then(() => new Promise(() => {}))]); } finally { done = true; }
  assert.deepEqual(errors, [], `${width} ${hash} 콘솔 오류`);
  await context.close();
}
const until = (page, find, what) => page.waitForFunction(find, null, { timeout: 15000 }).catch(async () => { throw new Error(`안 됨: ${what} · ${await page.evaluate("JSON.stringify({ n: cur().n, e: Run.e, cd: Run.cd, p: Run.p, on: Run.o?.n, late: LATE.fin, off: Math.round(performance.now() - NTX.t) })").catch((error) => error.message)}`); });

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

if (!newUiPcOn) await visit(1440, 900, "#train", "", async ({ page, text }) => {
  await until(page, "LATE.on === 1 && !!window.WIDE?.on", "PC 넓은 틀");
  assert.doesNotMatch(await text(), WAIT);
});
// PC 와 태블릿의 새 화면(ui-pc/): 화면 열이 다 열리고, 옛 주소와 뒤로 가기가 맞고, 닫힌 피드와 지어낸 사람은 없고, 손님에게는 로그인이 보인다.
else for (const [width, height] of [[1440, 900], [820, 1180]]) await visit(width, height, "", "", async ({ page }) => {
  const pc = () => page.locator("#pc").innerText(), at = () => page.evaluate("pc_.cur()");
  await until(page, "window.pc_ready === true", `PC 새 화면 ${width}`);
  for (const [hash, name] of [["train", "train"], ["gym", "gym"], ["find", "race"], ["course", "course"], ["myrace", "myrace"], ["meet", "gather"], ["talk", "talk"], ["me", "rec"], ["badge", "badge"], ["set", "set"], ["today", "today"]]) {
    await page.evaluate((next) => { location.hash = next; }, hash);
    await page.waitForTimeout(500);
    assert.equal(await at(), name, `${width} #${hash}`);
    assert.doesNotMatch((await pc()).replaceAll("스피드", ""), /피드|준비 중|undefined|NaN/, `${width} ${hash}`);
    assert.ok(await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), `${width} ${hash}: 옆으로 안 넘침`);
  }
  // 달력은 진짜 달력처럼: 일부터 토까지 요일 줄, 고른 일곱 칸. 설정과 프로필은 서로 다른 화면(392)
  await page.evaluate("pc_.show('train')");
  await page.waitForTimeout(400);
  const cal = await page.evaluate(`[...document.querySelectorAll("#pc .c7_w.hd > span")].slice(0, 7).map((e) => [e.textContent, Math.round(e.getBoundingClientRect().width)])`);
  assert.equal(cal.map((c) => c[0]).join(""), "일월화수목금토", `${width} 요일 줄`);
  assert.ok(Math.max(...cal.map((c) => c[1])) - Math.min(...cal.map((c) => c[1])) <= 1, `${width} 고른 칸`);
  await page.locator("#pc .x_st").click();
  assert.equal(await at(), "set", `${width} 톱니바퀴는 설정`);
  await page.evaluate("pc_.show('prof')");
  await page.waitForTimeout(500);
  assert.ok(await page.locator("#pc .pf_h").isVisible() && !(await page.locator("#pc .sv").count()), `${width} 프로필은 설정과 다름`);
  await page.locator('#pc [data-do="go|train"]').first().click();
  await page.locator('#pc [data-do="go|gym"]').first().click();
  await page.goBack();
  await until(page, 'pc_.cur() === "train"', "뒤로 가기");
  assert.ok(await page.locator('#pc [data-do="login"]').first().isVisible(), "손님에게 로그인");
});

for (const [width, height] of [[390, 844], ...(newUiPcOn ? [] : [[1440, 900]])]) await visit(width, height, "", "", async ({ page, text }) => {
  await page.locator('.npl [data-a="place"]').waitFor();
  assert.equal((await page.locator("#tb .tbl").innerText()).trim(), "서울");
  // 위쪽의 동네는 틀과 함께, 본문의 동네는 그다음에 그려진다. 느린 기계에서는 그 사이에 읽을 수 있어 나올 때까지 기다린다.
  await until(page, '/서울, /.test(document.querySelector("#app").innerText)', "오늘 본문의 동네");
  assert.match(await text(), /서울, /);
  await until(page, "LATE.fin === 1 && REAL.up", "나중 묶음");
  if (!NEW_UI_FEED_ON) for (const hash of ["train", "race", "course", "meet", "me"]) {
    await page.evaluate((next) => { location.hash = next; }, hash);
    await page.waitForTimeout(400);
    assert.doesNotMatch((await text()).replaceAll("스피드", ""), /피드/, `${hash}: 닫힌 피드`);
  }
}, null);

// 5) 휴대폰에서 시작: ▶ → 자유 러닝, 오늘 훈련을 실제로 눌러 러닝 화면이 뜨고, 1분 넘게 시간이 가고, 멈추면 멈춘 채, 끝내고 저장하면 다시 열어도 기록이 남는다.
//    글이나 오류 수만 보면 늦게 받는 묶음이 멈춘 판도 통과한다. 사람처럼 자동화 표시를 지운다. 거리 재기가 꺼진 동안에는 위치를 한 번도 묻지 않는다.
const hold = async (page, name, ms) => {
  const box = await page.locator(`[data-h="${name}"]`).filter({ visible: true }).first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); await page.waitForTimeout(900);
};
for (const [what, tab] of [["자유 러닝", "f"], ["오늘 훈련", "t"]]) await visit(390, 844, "", "", async ({ page }) => {
  await until(page, "LATE.fin === 1 && REAL.up", "나중 묶음");
  if (tab === "t") await page.evaluate("(dput(TODAY, { u: 'e2e', k: 'run', id: '이지런', n: '이지런', m: 30, src: 'u' }, 1), Plan.save(), re())");
  // 시작 칸은 열린 뒤 0.4초 동안 [시작]을 안 받는다(▶ 를 두 번 눌러 곧바로 시작되는 것을 막음, st222.js A.s2go). 사람처럼 칸이 다 열린 뒤에 누른다.
  // 화면이 바뀐 뒤 첫 그림이 나오고 0.5초까지도 두 번 눌림으로 본다(ui.js NTX). 첫 그림이 늦는 기계에서는 정한 시간만 기다리면 그 안에 눌린다. 끝난 것을 보고 누른다.
  const settled = () => page.evaluate("new Promise((done) => requestAnimationFrame(() => setTimeout(function look() { performance.now() > NTX.t ? done() : setTimeout(look, 30); }, 30)))");
  await page.locator('#bar [data-a^="hub"]').first().click(); await settled();
  await page.locator(`#hubx [data-a="s2g|${tab}"]`).click(); await settled();
  await page.locator('#hubx [data-a^="s2go"]').click(); await settled();
  await page.locator('[data-a="wskip"]').filter({ visible: true }).first().click(); // 준비운동 건너뛰기
  await until(page, 'cur().n === "live" && Run.e >= 1', `${what}: 러닝 화면과 시간`);
  // 시계가 막 바뀐 때의 [실제 시각, 달린 초]. 화면이 늦게 그려져도 값은 실제 지난 시간과 같아야 한다.
  const clock = () => page.evaluate("new Promise((done) => { const e = Run.e; (function look() { Run.e !== e ? done([Date.now() / 1000, Run.e]) : setTimeout(look, 5); })(); })");
  const same = (a, b, when) => assert.ok(Math.abs(b[1] - a[1] - (b[0] - a[0])) < 0.5, `${what}: ${when} 실제 ${b[0] - a[0]}초, 시계 ${b[1] - a[1]}초`);
  const from = await clock();
  await page.waitForTimeout(65_000);
  const to = await clock();
  assert.ok(to[1] - from[1] > 60, `${what}: 65초 넘게 감`);
  same(from, to, "65초 동안");
  // 휴대폰을 잠근 것처럼 화면을 통째로 멈춘다. 돌아오면 그만큼 더해져야 한다.
  await page.evaluate("(() => { const t = Date.now(); while (Date.now() - t < 9000); })()");
  same(to, await clock(), "9초 멈춘 뒤");
  await hold(page, "pause", 60); // 누르면 바로 멈춘다(말씀 553)
  const stopped = await page.evaluate("Run.e");
  await page.waitForTimeout(2000);
  assert.equal(await page.evaluate("Run.e"), stopped, `${what}: 멈춘 채`);
  await page.locator('[data-a="rend2"]').filter({ visible: true }).first().click(); await page.waitForTimeout(900);
  assert.equal(await page.evaluate("cur().n"), "live", `${what}: 한 번 누른 것으로는 안 끝남`);
  await page.locator('[data-a="rend2"]').filter({ visible: true }).first().click(); await page.waitForTimeout(1200);
  // 첫 달리기라 받은 배지가 먼저 나온다(말씀 547)
  await until(page, 'cur().n === "bnew"', `${what}: 받은 배지`);
  await page.locator('[data-a^="bk5"]').filter({ visible: true }).first().click(); await settled();
  await page.locator('[data-a^="rsv"]').filter({ visible: true }).first().click();
  await until(page, 'JSON.parse(localStorage.getItem("robom:log:v1") || "{}").runs?.length === 1', `${what}: 기록 저장`);
  if (!WEB_RUN_TRACK_ON) assert.equal(await page.evaluate("window.__geoAsked"), 0, `${what}: 위치를 묻지 않음`);
}, "서울 마포구", true);

// 6) 첫 화면에서 곧바로 「대회 코스」를 눌러도 늦게 누른 때와 같은 대회 수(자료가 오기 전의 빈 목록이 굳지 않고, 지도가 아니라 목록부터 열린다)
{
  // 달마다의 개수와 보이는 카드의 이름을 견준다. 빈 글끼리 견주면 늘 같으므로 개수가 하나는 있어야 한다.
  const count = async (page) => {
    await page.waitForTimeout(3000);
    const text = (await page.locator("#app").innerText()).replace(/\s+/g, " ");
    const months = text.match(/\d+월 \d+개/g) ?? [];
    assert.ok(months.length, `대회 목록: 달마다의 개수가 보임 · ${text.slice(0, 200)}`);
    return `${months.join(", ")} · ${text.slice(text.indexOf("목록 달력 지도"))}`;
  };
  let early = "", late = "";
  await visit(390, 844, "", "hold", async ({ page, open }) => { await page.locator('#bar [data-a^="tab|find"]').click(); await page.waitForTimeout(500); await open(); await until(page, "LATE.fin === 1 && REAL.up", "나중 묶음"); early = await count(page); });
  await visit(390, 844, "", "", async ({ page }) => { await until(page, "LATE.fin === 1 && REAL.up && RACES.length > 0", "대회 자료"); await page.waitForTimeout(1500); await page.locator('#bar [data-a^="tab|find"]').click(); late = await count(page); });
  assert.equal(early, late, "일찍 누른 대회 수");
}

// 6-2) 느린 휴대폰: 나중 묶음의 앞 토막만 돈 틈에 ▶ 를 눌러도, 저장한 오늘 훈련이 다 읽힌 시작 칸이 열린다
await visit(390, 844, "", "", async ({ page }) => {
  await until(page, "LATE.fin === 1 && REAL.up", "나중 묶음");
  await page.evaluate("(dput(TODAY, { u: 'e2e', k: 'run', id: '이지런', n: '이지런', m: 30, src: 'u' }, 1), Plan.save())");
  await page.context().addInitScript(() => {
    const append = Element.prototype.append;
    Element.prototype.append = function (...nodes) { return nodes[0]?.tagName === "SCRIPT" && /\/real-/.test(nodes[0].src) ? void setTimeout(() => append.apply(this, nodes), 2500) : append.apply(this, nodes); };
  });
  await page.reload();
  await until(page, "typeof LATE !== 'undefined' && LATE.on === 1", "앞 토막");
  assert.equal(await page.evaluate("LATE.fin"), 0, "뒤 토막이 돌기 전");
  await page.locator('#bar [data-a^="hub"]').first().click();
  await until(page, "LATE.fin === 1 && !!document.querySelector('#hubx .s2go')", "틈에 누른 ▶");
  await page.waitForTimeout(600);
  await page.locator('#hubx [data-a="s2g|t"]').click();
  await until(page, "document.querySelector('#hubx .s2go').hidden === false && /이지런/.test(document.querySelector('#hubx').innerText)", "오늘 훈련의 시작");
});

// 6-3) 느린 휴대폰: 그림이 화면마다 틈을 다 써서 한가한 때가 안 와도 뒤에서 받을 것(내 기록, 모임)을 받는다
await visit(390, 844, "", "", async ({ page }) => {
  await page.context().addInitScript(() => {
    const busy = () => { const from = performance.now(); while (performance.now() - from < 20); requestAnimationFrame(busy); };
    requestAnimationFrame(busy);
  });
  await page.reload();
  await until(page, "typeof BX !== 'undefined' && !!BX.on", "한가한 때가 없는 기기의 뒤 묶음");
});

// 6-3b) 휴대폰 내 프로필: 사이트는 휴대폰에 알림을 못 보내므로 「알림」 칸이 없다(누르면 멈추던 「알림 종류」도). 대회 찾기의 「곧 열리는 대회」에는 날짜가 정해진 것만
await visit(390, 844, "#me", "", async ({ page }) => {
  await until(page, "LATE.fin === 1 && document.querySelectorAll('#view .s6 button').length > 3", "내 프로필의 칸");
  assert.equal(await page.evaluate("[...document.querySelectorAll('#view .s6 button')].filter((b) => /bell/.test(b.dataset.a)).length"), 0, "사이트에는 알림 칸이 없음");
});

// 6-4) 휴대폰 훈련: 목표는 지금 기록에 닿으면 멈추고(「없음」이 되지 않음), 하루 창에서 날을 오가며 넣고 「이대로 추가」로 끝낸다. 30분 넘게 떠났다 오면 오늘부터
await visit(390, 844, "#train", "", async ({ page }) => {
  await until(page, "LATE.fin === 1 && REAL.up && !!document.querySelector('#view .lv12')", "첫 수준");
  await page.locator("#view .lv12 button", { hasText: "5K" }).click();
  await page.locator("#view .btn", { hasText: "완료" }).click();
  await until(page, "!!T9.on9() && !document.querySelector('#view .lv12')", "첫 계획");
  await page.evaluate("A.rc12()");
  await page.waitForTimeout(700); // 창이 뜨는 동안의 누름은 흘려보낸다
  const goal = page.locator("#layer .rv12 b"), press = (name) => page.evaluate(`document.querySelector('#layer .rv12 .ib[aria-label="${name}"]').click()`);
  // 느린 기기에서는 창이 늦게 그려져 첫 누름이 흘려보내질 수 있다: 「목표」가 골라질 때까지 사람처럼 다시 누른다
  const aim = page.locator("#layer .sg12 button", { hasText: "목표" });
  for (let i = 0; i < 6 && (await aim.getAttribute("aria-pressed")) !== "true"; i++) { await aim.click(); await page.waitForTimeout(300); }
  assert.equal(await aim.getAttribute("aria-pressed"), "true", "「목표」가 골라짐");
  assert.equal((await goal.innerText()).trim(), "없음");
  await press("빠르게");
  const near = (await goal.innerText()).trim();
  for (let i = 0; i < 30; i++) await press("느리게");
  assert.equal((await goal.innerText()).trim(), near, "느리게를 눌러도 목표가 지워지지 않음");
  await page.locator("#layer .qk12 button").nth(1).click();
  assert.equal(await page.locator("#layer .qk12 .on").count(), 1, "고른 시간 하나");
  await page.locator("#layer .btn", { hasText: "완료" }).click();
  // 다음 주 첫날과 둘째 날: 어느 요일에 돌려도 지난 날이 아니다
  await page.evaluate("(() => { const k = iso(dadd(T0, 7 - T0.getDay())); T9.W9.i = T9.wkN(T9.on9()) + 1; A.d12(k); })()");
  await page.waitForTimeout(700);
  const end = page.locator("#dy12 .btn");
  await page.locator('#dy12 .dt12 [data-g="x"]').click().catch(() => {});
  await page.evaluate("A.close(); A.d12(T9.DK())");
  await page.waitForTimeout(700);
  assert.equal((await end.innerText()).trim(), "완료");
  await page.locator('#dy12 .dt12 [data-g="t"]').click();
  assert.match(await end.innerText(), /이대로 (추가|변경)/);
  await page.locator("#dy12 .wd12 button").nth(1).click();
  assert.equal(await page.locator("#dy12 .wd12 .on").count(), 1, "날을 옮겨도 창이 그대로");
  assert.equal((await end.innerText()).trim(), "완료");
  await end.click();
  assert.equal(await page.locator("#dy12").count(), 0);
  await page.evaluate("(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); S.vt = Date.now() - 40 * 6e4; document.dispatchEvent(new Event('visibilitychange')); })()");
  assert.equal(await page.evaluate("tab"), "today", "40분 뒤에는 오늘(날씨)부터");
});

// 7) 로그아웃: 취소하면 저장이 그대로 되고, 나가면 이 화면과 다른 탭 어디에서도 앞사람 것이 되살아나지 않는다(열쇠 목록이 아니라 남은 글을 본다).
await visit(390, 844, "", "", async ({ page }) => {
  const MARK = "앞사람표시", ready = (at) => until(at, "LATE.fin === 1 && REAL.up && BX.on", "준비");
  const stored = (at) => at.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith("robom")))));
  const plans = (at) => at.evaluate("Object.values(Plan.d).flat().length");
  const member = `BX.who = { status: "member", id: "e2e", nickname: "${MARK}", region: "" }; S.nm = "${MARK}"; S.races = ["${MARK}"]; S.mt5 = { dr: { r: "${MARK} 쓰다 만 톡" } }; save(); 0`;
  const clean = async (at, what) => { assert.equal((await stored(at)).includes(MARK), false, `${what}: 앞사람 것이 저장에 남음`); assert.equal(await plans(at), 0, `${what}: 앞사람 계획이 화면에 남음`); };
  await ready(page);
  await page.evaluate("(dput(TODAY, { u: 'e2e', k: 'run', id: '이지런', n: '이지런', m: 30, src: 'u' }, 1), Plan.save())");
  await page.evaluate(member);
  await page.evaluate('A.pv("로그아웃")');
  await page.locator("#layer .btn", { hasText: "아니요" }).click();
  await page.evaluate(`S.nm = "${MARK} 둘"; save()`);
  assert.ok((await stored(page)).includes(`${MARK} 둘`), "취소한 뒤에도 저장됨");
  const other = await page.context().newPage();
  await other.goto(`${baseUrl}/m/`); await ready(other);
  assert.equal(await plans(other), 1, "다른 탭의 계획");
  await page.evaluate('A.pv("로그아웃")');
  await page.waitForTimeout(600);
  await Promise.all([page.waitForEvent("load"), page.locator("#layer .btn", { hasText: "로그아웃" }).click()]);
  await ready(page); await clean(page, "나간 화면");
  await other.waitForTimeout(1500); await ready(other); await clean(other, "다른 탭");
  await other.close({ runBeforeUnload: true });
  await page.reload(); await ready(page); await clean(page, "다른 탭을 닫은 뒤");
  // 로그아웃 없이 다른 계정으로 바뀜
  await page.evaluate(member);
  await Promise.all([page.waitForEvent("load"), page.evaluate("RB.b.auth.forget(false)").catch(() => 0)]);
  await ready(page); await clean(page, "다른 계정");
});

// 7-2) 로그아웃 없이 다른 계정으로 들어왔다 돌아오기: 기록 수 · 거리 합 · 훈련이 그대로이고, 다른 계정과 다른 탭에는 비치지 않는다.
await visit(390, 844, "", "", async ({ page }) => {
  const MARK = "앞사람표시", ready = (at) => until(at, "typeof LATE !== 'undefined' && LATE.fin === 1 && REAL.up && typeof BX !== 'undefined' && BX.on && BX.who.status", "준비");
  await page.context().addInitScript(() => { window.__robomAuthMock = { signedIn: false, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } }; });
  await page.reload(); await ready(page);
  const as = async (id, provider) => {
    await page.evaluate(([userId, by]) => { const key = "robom-auth-mock:v1"; localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), signedIn: !!userId, userId: userId ?? "", provider: by })); }, [id, provider]);
    await page.reload(); await page.waitForTimeout(1200); await ready(page);
  };
  const look = (at) => at.evaluate((mark) => { const runs = JSON.parse(localStorage.getItem("robom:log:v1") ?? '{"runs":[]}').runs; return { runs: runs.length, km: runs.reduce((sum, run) => sum + run.km, 0), plan: window.eval("Object.values(Plan.d).flat().length"), seen: Object.entries(localStorage).some(([key, value]) => !key.startsWith("robom:kept:") && value.includes(mark)) }; }, MARK);
  const FIRST = "11111111-1111-4111-8111-111111111111", SECOND = "22222222-2222-4222-8222-222222222222", mine = { runs: 2, km: 15.5, plan: 1, seen: true }, none = { runs: 0, km: 0, plan: 0, seen: false };
  await as(FIRST, "kakao");
  await page.evaluate("(dput(TODAY, { u: 'e2e', k: 'run', id: '이지런', n: '이지런', m: 30, src: 'u' }, 1), Plan.save())");
  await page.evaluate((mark) => { window.eval(`S.nm = "${mark}"; S.mt5 = { dr: { r: "${mark} 쓰다 만 톡" } }; save(); 0`); localStorage.setItem("robom:log:v1", JSON.stringify({ v: 1, runs: [{ id: "r1", date: "2026-12-20", km: 5, sec: 1800, from: "typed" }, { id: "r2", date: "2026-12-22", km: 10.5, sec: 3900, from: "typed" }] })); }, MARK);
  await page.reload(); await ready(page);
  const other = await page.context().newPage();
  await other.goto(`${baseUrl}/m/`); await ready(other);
  assert.deepEqual([await look(page), await look(other)], [mine, mine], "처음 계정");
  await as(null, "kakao"); assert.deepEqual(await look(page), mine, "로그인이 풀려도 그대로");
  await as(SECOND, "google"); await other.waitForTimeout(2000); await ready(other);
  assert.deepEqual([await look(page), await look(other)], [none, none], "다른 계정에는 안 보임");
  await as(FIRST, "kakao"); await other.waitForTimeout(2000); await ready(other);
  assert.deepEqual([await look(page), await look(other)], [mine, mine], "돌아오면 그대로");
  await other.close();
});

// PC 에서 대회 주소로 바로 들어왔는데 대회 자료가 늦게 옴: 멈추거나 「대회 없음」으로 남지 않고 채워진다
if (newUiPcOn) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await context.route((url) => !baseUrl.includes(url.host), (route) => route.abort());
  await context.route(/races[^/]*\.json/, async (route) => { await new Promise((done) => setTimeout(done, 2500)); await route.continue(); });
  await page.goto(`${baseUrl}/m/#race`, { waitUntil: "commit" });
  await page.waitForFunction(() => window.pc_ready === true, null, { timeout: 20000 });
  assert.doesNotMatch(await page.locator('#pc [data-pn="race.big"]').innerText(), /대회 없음/, "기다리는 동안");
  await page.locator('#pc .x_row [aria-pressed="true"]').waitFor({ timeout: 10000 });
  assert.ok(await page.locator("#pc [data-list] > *").count() > 0, "대회 목록이 채워짐");
  assert.deepEqual(errors, []);
  await context.close();
}

// 8) 스위치를 켠 빌드: 첫 화면 주소에 오면 새 화면으로, 깊은 주소와 로봄 앱 안은 그대로
if (newUiOn) for (const [path, userAgent, want, wide] of [["/", null, "/m/#today"], ["/races/", null, "/m/#race"], ["/meet/?utm_source=a", null, "/m/#meet"], ["/races/?region=x", null, "/m/#race"], ["/meet/chat/", null, "/m/#meet"], ["/settings/", null, "/m/#me"], ["/log/", null, "/m/#me"], ["/board/", null, "/m/#meet"], ["/plan/?run=today", null, /^\/m\/#(start|today)$/], ["/settings/", null, newUiPcOn ? "/m/#set" : "/settings/", 1], ["/login/?next=%2Fraces%2F", null, "/login/?next=%2Fraces%2F"], ["/meet/chat/", null, newUiPcOn ? "/m/#talk" : "/meet/chat/", 1], ["/today/", "Mozilla/5.0 (Linux; Android 17) Chrome/140 Mobile RobomApp/1.0", "/today/"], ["/races/", null, newUiPcOn ? "/m/#race" : "/races/", 1], ["/m/#race", null, newUiPcOn ? "/m/#race" : "/races/", 1]]) {
  const context = await browser.newContext({ ...(wide ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), ...(userAgent ? { userAgent } : {}) });
  await context.route((url) => !baseUrl.includes(url.host), (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${baseUrl}${path}`, { waitUntil: "commit" });
  await page.waitForTimeout(1500);
  const at = new URL(page.url());
  if (want instanceof RegExp) assert.match(at.pathname + at.search + at.hash, want, `${path} 넘김`); // 시작 화면은 오늘 위에 열리며 주소가 today 로 바뀐다
  else assert.equal(at.pathname + at.search + at.hash, want, `${path} 넘김`);
  await context.close();
}

await browser.close();
server?.close();
console.log("새 화면 나중 묶음: 휴대폰 받기 전 누르기 · 주소 다섯 · 못 받음과 다시 · PC · 동네 없는 손님 통과");
