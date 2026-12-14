// 위치 물음 세기(대개편 0-B 끝난 기준 "누르기 전 위치 요청 0번", flow-new "위치 반복 묻기" 재현과 같은 방식).
// 브라우저 위치 함수(getCurrentPosition·watchPosition)를 감싸 쪽마다 몇 번 불렀는지 센다. 아무것도 누르지 않고
// 손님·회원 × 위치 권한(묻기·허락·거절) × 9쪽을 돌아 모두 0이어야 한다. 허락된 브라우저에서도 묻지 않는다(눌러야만).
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
const ROUTES = ["/", "/today/", "/places/", "/races/", "/meet/", "/welcome/profile/", "/settings/", "/plan/", "/login/", "/train/run/", "/tools/", "/no-such-page/"];
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
const GURO = { latitude: 37.4954, longitude: 126.8874 };

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const report = {};
let total = 0;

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
    total += seen;
    report[`${browserType.name()}-${mode}-${who}`] = per;
    await context.close();
  }
}

await browser.close();
await server?.close?.();
if (process.env.LOC_REPORT) await writeFile(process.env.LOC_REPORT, JSON.stringify(report, null, 2));
for (const [name, per] of Object.entries(report)) console.log(`${name}: ${Object.values(per).reduce((a, b) => a + b, 0)}번`);
assert.equal(total, 0, `누르기 전 위치 요청이 있었음: ${JSON.stringify(report)}`);
console.log(`${browserType.name()}: 누르기 전 위치 요청 0번 (${ROUTES.length}쪽 × 권한 3 × 손님·회원)`);
process.exit(0);
