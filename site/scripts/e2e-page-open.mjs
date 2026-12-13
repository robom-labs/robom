// 22-P1(REVISION §65-1 · 65-10 3·4): 훈련 · 플랜 · 기록 · 분석의 잠금 풀기를 정적 결과(dist/static)에서 브라우저로 본다.
// 열림(LAUNCH_PHASE "open")이면 본문에 "사전 체험" · "프리미엄" · "남은 n/3" · 자물쇠 그림 · 흐린 칸 · 잠긴 카드가 0 이고,
// 대회 속도 훈련의 페이스 숫자 · 분석 전체 기간 · 예상 기록이 보이는지 본다. 옛 길(paid)로 빌드하면 이 스크립트는 건너뛴다(옛 시험이 본다).
// 머리줄 · 메뉴 · 내 정보 · 설정의 프리미엄 글은 22-W0 몫이라 여기서는 각 화면의 본문(main)과 이 묶음의 칸만 잰다.
// `npm run test:e2e` 가 프리렌더와 scripts/e2e.mjs 다음에 돌린다.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { PREMIUM_VISIBLE } from "../lib/site.ts";

if (PREMIUM_VISIBLE) {
  console.log("open: 건너뜀(프리미엄이 보이는 빌드 · 옛 잠금은 다른 시험이 봐요)");
  process.exit(0);
}

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_OPEN_PORT ?? 4221);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");

/** 잠금 흔적: 자물쇠 그림(IconLock 의 몸통 사각형) · 흐린 칸 · 잠긴 카드 · 잠금 칩 · 사전 체험 버튼 · 견주기 줄 */
const LOCK_SELECTORS = [
  'svg rect[x="5"][y="10.5"][width="14"][height="10"]',
  ".ui-locked", ".ui-locked-value", ".ui-pchip", ".ins-locked", ".ins-blur", ".ins-tasting", ".ins-unlock",
  "[data-locked]", ".tr-lock", ".tr-locked-t", ".tr-pglk", ".lg-wlock", ".lg-hrlock", ".lgd-deep", ".plan-quota", ".plan-adj-cmp", ".plan-adj-more", ".pn-swap-more",
];
const WORDS = /사전 체험|프리미엄|곧 오픈|오픈하면 알림|남은 \d+\s*\/\s*\d+|\d+개까지 무료|무료 맞춤 플랜/;

async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const button = document.querySelector("main button"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  return response;
}
/** 본문(scope) 안 잠금 흔적 수 · 금지 낱말(글자 · aria-label · alt · title). */
async function audit(page, name, scope = "main") {
  const found = await page.evaluate(({ scope, selectors }) => {
    const roots = [...document.querySelectorAll(scope)];
    const hits = selectors.map((sel) => [sel, roots.reduce((n, root) => n + root.querySelectorAll(sel).length + (root.matches(sel) ? 1 : 0), 0)]).filter(([, n]) => n > 0);
    const text = roots.map((root) => [root.innerText, ...[...root.querySelectorAll("[aria-label],[alt],[title]")].map((el) => `${el.getAttribute("aria-label") ?? ""} ${el.getAttribute("alt") ?? ""} ${el.getAttribute("title") ?? ""}`)].join("\n")).join("\n");
    return { hits, text, roots: roots.length };
  }, { scope, selectors: LOCK_SELECTORS });
  assert.ok(found.roots > 0, `${name}: ${scope} 있음`);
  assert.deepEqual(found.hits, [], `${name}: 잠금 흔적 ${JSON.stringify(found.hits)}`);
  const word = found.text.match(WORDS);
  assert.equal(word, null, `${name}: 금지 낱말 "${word?.[0]}"`);
  return found.text;
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

try {
  for (const [width, height] of [[390, 844], [1440, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const tab = (name) => page.locator(`.tr-tabs .ui-seg button:has-text("${name}")`).click();

    // ── 훈련: 러닝(카드 40 · 잠긴 카드 0 · 대회 속도 훈련 페이스 숫자 보임) · 헬스(긴 프로그램 줄 없음) · 식단 ──
    assert.equal((await open(page, "/train/"))?.status(), 200);
    await audit(page, `${width} /train 러닝`);
    await page.locator('.tr-card:has(.tr-card-pick:text-is("레이스 페이스런")) .tr-card-pick').click();
    const sheet = page.locator("dialog.tr-sheet[open]");
    await sheet.waitFor();
    assert.match(await sheet.locator(".tr-steps").innerText(), /\d:\d\d/, `${width}: 대회 속도 훈련 페이스 숫자`);
    assert.match(await sheet.locator(".ui-btn--primary").innerText(), /내 플랜에 넣기/, `${width}: 플랜에 넣기 버튼`);
    await audit(page, `${width} /train 자세히 보기`, "dialog.tr-sheet[open]");
    await sheet.locator('button[aria-label="설명 닫기"]').click();
    await tab("헬스");
    await page.locator(".tr-pgs").waitFor();
    await audit(page, `${width} /train 헬스`);
    await tab("식단");
    await audit(page, `${width} /train 식단`);

    // ── 플랜: 진행 중 플랜 3장 · 자동 조정 · 대회 맞춤 값 보임 ──
    assert.equal((await open(page, "/plan/"))?.status(), 200);
    await audit(page, `${width} /plan`);
    assert.equal(await page.locator(".plan-pcard").count(), 3, `${width}: 진행 중 플랜 여러 개`);
    await page.locator(".plan-pcard").nth(1).click();
    await page.locator(".plan-race-weeks").waitFor();
    await audit(page, `${width} /plan 대회 맞춤`);
    assert.match(await page.locator(".plan-race-foot").innerText(), /지금 예상 \d/, `${width}: 대회 예상 기록 보임`);
    await page.locator('.plan-gfilters .ui-chip:has-text("헬스")').click();
    assert.equal(await page.locator(".plan-gcard").count(), 6, `${width}: 주차표가 있는 헬스 6개만`);
    await audit(page, `${width} /plan 헬스 고르기`);

    // ── 맞춤 플랜 만들기 · 저장 창 ──
    assert.equal((await open(page, "/plan/new/"))?.status(), 200);
    await audit(page, `${width} /plan/new`);
    await page.locator('.pn-acts button:has-text("저장하기")').click();
    await page.locator("dialog[open]").waitFor();
    await audit(page, `${width} /plan/new 저장 창`, "dialog[open]");
    await page.keyboard.press("Escape");

    // ── 기록 › 분석: 12주 모두 · 흐림 0 · 분석 더 보기까지 ──
    assert.equal((await open(page, "/log/#analysis"))?.status(), 200);
    await page.locator(".lg-weeks").waitFor();
    assert.equal(await page.locator("button.lg-wcol").count(), 12, `${width}: 주간 거리 12주 모두 누를 수 있음`);
    await page.locator(".ins-more-btn").click();
    await audit(page, `${width} /log 분석`);
    assert.ok(await page.locator(".ins-pred li").count() >= 3, `${width}: 예측 여러 거리`);

    // ── 기록 상세: 더 깊이 칸 없음 · 자세 점수 바로 보임 ──
    assert.equal((await open(page, "/log/2026-12-03-tempo/"))?.status(), 200);
    await audit(page, `${width} /log 상세`, ".lgd-cols, .ins-fs, .ins-cp");

    // ── 오늘: 준비도 칩 · 한 줄(이 묶음 칸만) ──
    assert.equal((await open(page, "/today/"))?.status(), 200);
    if (await page.locator(".ins-rd, .ins-rdl").count()) await audit(page, `${width} /today 준비도`, ".ins-rd, .ins-rdl");

    assert.deepEqual(errors, [], `${width}: 쪽 오류`);
    await context.close();
  }
  console.log(`open (${browserType.name()}): 390·1440 · 훈련(러닝·자세히·헬스·식단) · 플랜(대회 맞춤·헬스 6) · 만들기 저장 창 · 분석 12주 · 기록 상세 · 오늘 준비도 — 잠금 흔적 0`);
} finally {
  await browser.close();
  await server?.close();
}
