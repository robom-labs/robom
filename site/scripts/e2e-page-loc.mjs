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
const ROUTES = ["/", "/today/", "/places/", "/races/", "/meet/", "/welcome/profile/", "/settings/", "/plan/", "/login/", "/train/", "/tools/", "/no-such-page/"];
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
    await context.addInitScript((answer) => {
      window.__locCalls = [];
      const real = navigator.geolocation;
      const geo = {
        getCurrentPosition(ok, fail) {
          window.__locCalls.push(location.pathname);
          if (answer === "denied") setTimeout(() => fail?.({ code: 1, PERMISSION_DENIED: 1 }), 50);
          else setTimeout(() => ok?.({ coords: { latitude: 37.4954, longitude: 126.8874, accuracy: 30 }, timestamp: Date.now() }), 50);
        },
        watchPosition() { window.__locCalls.push(`watch ${location.pathname}`); return 0; },
        clearWatch() {},
      };
      if (real) Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    }, mode);
    const page = await context.newPage();
    const per = {};
    for (const path of ROUTES) {
      await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.readyState === "complete");
      await page.waitForTimeout(900);
      const calls = await page.evaluate(() => window.__locCalls.length);
      per[path] = calls;
      total += calls;
    }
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
