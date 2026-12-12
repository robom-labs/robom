// 위치 물음 세기(대개편 0-B "누르기 전 위치 요청 0번" → ⑲ 62-1 합격선 "화면을 열 때 0번(허락이 이미 있을 때만 조용히 1번) · 탭 하나에서 30분에 1번 이하").
// 브라우저 위치 함수(getCurrentPosition·watchPosition)를 감싸 쪽마다 몇 번 불렀는지 센다. 아무것도 누르지 않고
// 손님·회원 × 위치 권한(묻기·허락·거절) × 12쪽을 돈다: 묻기·거절 = 모두 0번, 허락이 이미 있는 탭 = 탭 전체에서 딱 1번(첫 쪽에서만).
// 결과는 LOC_REPORT(기본 없음)에 JSON 으로 남길 수 있다. BROWSER=webkit 로 웹킷.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_LOC_PORT ?? 4197);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const ROUTES = ["/", "/today/", "/places/", "/races/", "/meet/", "/welcome/profile/", "/settings/", "/plan/", "/login/", "/train/", "/tools/", "/no-such-page/"];
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
const GURO = { latitude: 37.4954, longitude: 126.8874 };

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const report = {};
let total = 0;
const problems = [];

for (const mode of ["prompt", "granted", "denied"]) {
  for (const who of ["guest", "member"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce",
      ...(mode === "granted" && browserType === chromium ? { geolocation: GURO, permissions: ["geolocation"] } : {}),
    });
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
    await stubKmaWeather(context);
    if (who === "member") await context.addInitScript((seed) => { window.__robomAuthMock = seed; }, MEMBER);
    // 쪽이 스스로 다른 쪽으로 옮겨 가도(로그인 → 오늘 등) 세도록, 센 것은 이 탭의 sessionStorage 에 쌓는다.
    await context.addInitScript((answer) => {
      const note = (what) => { try { const list = JSON.parse(sessionStorage.getItem("__locCalls") || "[]"); list.push(what); sessionStorage.setItem("__locCalls", JSON.stringify(list)); } catch { /* 없음 */ } };
      const real = navigator.geolocation;
      const geo = {
        getCurrentPosition(ok, fail) {
          note(location.pathname);
          if (answer === "denied") setTimeout(() => fail?.({ code: 1, PERMISSION_DENIED: 1 }), 50);
          else setTimeout(() => ok?.({ coords: { latitude: 37.4954, longitude: 126.8874, accuracy: 30 }, timestamp: Date.now() }), 50);
        },
        watchPosition() { note(`watch ${location.pathname}`); return 0; },
        clearWatch() {},
      };
      if (real) Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    }, mode);
    const page = await context.newPage();
    const per = {};
    const counted = async () => {
      for (let tries = 0; ; tries += 1) {
        try { return await page.evaluate(() => JSON.parse(sessionStorage.getItem("__locCalls") || "[]").length); }
        catch (error) { if (tries >= 5) throw error; await page.waitForLoadState("load").catch(() => {}); await page.waitForTimeout(300); }
      }
    };
    let seen = 0;
    for (const path of ROUTES) {
      await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
      await page.waitForTimeout(1200); // 하이드레이션·옮겨 가기까지
      await page.waitForLoadState("load");
      const now = await counted();
      per[path] = now - seen;
      seen = now;
    }
    // 허락이 이미 있는 탭(chromium 만 권한을 미리 줄 수 있음) = 조용히 딱 1번 · 그 뒤 쪽은 0번. 나머지 = 0번.
    const silent = mode === "granted" && browserType === chromium;
    const want = silent ? 1 : 0;
    if (seen !== want) problems.push(`${mode}-${who}: ${seen}번(기대 ${want})`);
    const after = Object.values(per).slice(1).reduce((a, b) => a + b, 0);
    if (silent && Object.values(per)[0] !== 1) problems.push(`${mode}-${who}: 첫 쪽이 아닌 곳에서 물음 ${JSON.stringify(per)}`);
    if (after > 0) problems.push(`${mode}-${who}: 두 번째 쪽부터 물음 ${JSON.stringify(per)}`);
    total += silent ? 0 : seen;
    report[`${browserType.name()}-${mode}-${who}`] = per;
    await context.close();
  }
}

await browser.close();
await server?.close?.();
if (process.env.LOC_REPORT) await writeFile(process.env.LOC_REPORT, JSON.stringify(report, null, 2));
for (const [name, per] of Object.entries(report)) console.log(`${name}: ${Object.values(per).reduce((a, b) => a + b, 0)}번`);
assert.deepEqual(problems, [], `위치 요청 규칙 어김: ${JSON.stringify(report)}`);
assert.equal(total, 0, `허락이 없는데 누르기 전 위치 요청이 있었음: ${JSON.stringify(report)}`);
console.log(`${browserType.name()}: 묻기·거절 = 누르기 전 위치 요청 0번 · 허락이 이미 있는 탭 = 조용히 1번 (${ROUTES.length}쪽 × 권한 3 × 손님·회원)`);
process.exit(0);
