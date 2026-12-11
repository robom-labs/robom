// 훈련(/train/) 쪽을 실제 배포 결과(dist/static)에서 브라우저로 눌러 본다(REVISION §50, 보드 PcTrain25Run·Gym·Diet).
// PC(1440·1280): 카드 40 → 오른쪽 자세히 보기(따라옴), 거르기(목적·별 여러 개·장소)·정렬·결과 수, 프리미엄 3개(숫자 없음) · 태블릿(834)·휴대폰(390): 시트·거르기 접기.
// 헬스(몸 지도 확대·동작 자세히 틀·프로그램 주차)·식단(일~토 칸·달리기 시각 규칙·장보기), 가로 넘침·접근성(axe)·콘솔 오류·화면에 보이는 코랄 주 버튼 1개.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_TRAIN_PORT ?? 4197);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const outputDir = process.env.SHOTS_DIR || fileURLToPath(new URL("../screenshots/train/", import.meta.url));
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const visiblePrimary = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("dialog:not([open])"); }).map((el) => el.textContent.trim()));
async function axe(page, name) {
  // 칩·버튼 색 바뀜(0.12초)이 끝난 뒤에 잰다(바뀌는 중간 색을 대비 위반으로 읽지 않게).
  await page.waitForTimeout(300);
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const button = document.querySelector(".tr-card-pick"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  return response;
}
// v2 틀 1차: 탭마다 진짜 주소(/train/run|gym|diet/). 탭 = 링크 → 새 쪽이 다 그려질 때까지 기다린다.
const TAB_PATH = { 러닝: "/train/run/", 근력: "/train/gym/", 식단: "/train/diet/" };
async function tab(page, name) {
  await page.locator(`.tr-tabs a:has-text("${name}")`).click();
  await page.waitForURL(`**${TAB_PATH[name]}`, { waitUntil: "load" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector('.tr-tabs a[aria-current="page"]'); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
}
const shownCount = async (page) => Number(await page.locator(".tr-count .num").innerText());
const watchErrors = (page) => {
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text()} @ ${message.location().url || "inline"}`); });
  // 고르기·탭 바꾸기가 쪽 자료(.rsc)를 다시 받으려 하면 안 된다(정적 배포에는 없다).
  page.on("response", (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => { if (!/ERR_ABORTED|cancel/i.test(request.failure()?.errorText ?? "")) errors.push(`request failed: ${request.url()}`); });
  return errors;
};

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

try {
  // ── PC ──
  for (const [width, height] of [[1440, 1000], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.equal(await page.locator(".tr-card").count(), 40, `${width}: 카드 40`);
    // 카드 그림은 모두 높이 44px(같은 바닥선).
    const heights = await page.locator(".tr-card .tr-mini").evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().height)))]);
    assert.deepEqual(heights, [44], `${width}: 그림 높이 ${heights}`);
    // 오른쪽 좁은 칸은 없다(§57). 카드는 넓게, 누르면 가운데 큰 창.
    assert.equal(await page.locator(".tr-panel").count(), 0, `${width}: 오른쪽 칸 없음`);
    const cols = await page.locator(".tr-cards").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.ok(cols >= 3, `${width}: 카드 ${cols}줄`);
    assert.deepEqual(await visiblePrimary(page), [], `${width}: 닫힌 목록에 코랄 없음`);
    const sheet = page.locator("dialog.tr-sheet[open]");
    await page.locator('.tr-card:has(.tr-card-pick:text-is("파틀렉")) .tr-card-pick').click();
    await sheet.waitFor();
    assert.equal(await sheet.locator("h2").innerText(), "파틀렉", `${width}: 고른 훈련`);
    assert.doesNotMatch(page.url(), /\.rsc/, `${width}: 고르기는 쪽 이동이 아니다`);
    const box = await sheet.boundingBox();
    assert.ok(box && box.width >= 900 && Math.abs(box.x + box.width / 2 - width / 2) < 4 && box.y >= 20, `${width}: 가운데 큰 창 ${JSON.stringify(box)}`);
    for (const label of ["시간", "거리", "장소", "난이도"]) assert.equal(await sheet.locator(`dt:text-is("${label}")`).count(), 1, `${width}: 요약 ${label}`);
    for (const label of ["예시 세션", "이렇게 해요", "왜 좋아요", "조심할 점", "이런 분께", "비슷한 훈련"]) assert.equal(await sheet.locator("h3", { hasText: label }).count(), 1, `${width}: ${label}`);
    assert.equal(await sheet.locator(".tr-scene").isVisible(), true, `${width}: 큰 그림`);
    assert.equal(await sheet.locator(".tr-flow li[data-main]").count(), 1, `${width}: 예시 세션 본 훈련`);
    assert.match(await sheet.locator(".tr-flow").innerText(), /빠르게 2분 \+ 편하게 2분\s*× \d+/, `${width}: 예시 세션`);
    assert.match(await sheet.innerText(), /10K 52:10 기준/);
    assert.deepEqual(await visiblePrimary(page), ["내 플랜에 넣기"], `${width}: 창의 코랄 주 버튼 1개`);
    // 버튼 줄은 창 맨 아래에 늘 보인다.
    const acts = await sheet.locator(".tr-detail-acts").boundingBox();
    assert.ok(acts && Math.abs(acts.y + acts.height - (box.y + box.height)) <= 2, `${width}: 버튼 줄이 창 맨 아래`);
    // 시간 고르기 → 요약 칸의 시간이 바뀐다
    const quick = sheet.locator('.tr-time-quick button[aria-pressed="false"]').first();
    const label = await quick.innerText();
    await quick.click();
    assert.equal(await sheet.locator(".tr-sum dd").first().innerText(), label, `${width}: 시간 바꾸기`);
    // 내 플랜에 넣기 → 넣음
    await sheet.locator(".ui-btn--primary").click();
    assert.match(await sheet.locator(".ui-btn--primary").innerText(), /내 플랜에 넣음/);
    if (width === 1440) {
      await axe(page, "훈련 자세히 보기 창 1440");
      await page.screenshot({ path: resolve(outputDir, `train-detail-${width}.png`) });
    }
    // 비슷한 훈련 → 창 내용이 바뀐다, Esc 로 닫으면 목록으로
    await sheet.locator(".tr-sim button").first().click();
    assert.notEqual(await sheet.locator("h2").innerText(), "파틀렉", `${width}: 비슷한 훈련으로`);
    if (width === 1280) await page.screenshot({ path: resolve(outputDir, `train-detail-${width}.png`) });
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog.tr-sheet[open]").count(), 0, `${width}: Esc 로 닫기`);
    // 거르기: 목적 회복 → 개수 = 카드 수
    assert.equal(await shownCount(page), 40);
    await page.locator('[aria-label="목적"] button:has-text("회복")').click();
    const recN = await shownCount(page);
    assert.ok(recN > 0 && recN < 40, `${width}: 회복 ${recN}`);
    assert.equal(await page.locator(".tr-card").count(), recN);
    for (const text of await page.locator(".tr-card .tr-pur").allInnerTexts()) assert.equal(text, "회복");
    await page.locator(".tr-clear").click();
    // 별 여러 개: ★4 + ★5 = 14 + 7
    await page.locator('[aria-label="별 4개 · 힘들게"]').click();
    await page.locator('[aria-label="별 5개 · 아주 힘들게"]').click();
    assert.equal(await shownCount(page), 21, `${width}: 별 4·5`);
    await page.locator('[aria-label="장소"] button:has-text("러닝머신")').click();
    assert.equal(await shownCount(page), 0);
    assert.match(await page.locator(".tr-empty").innerText(), /조건 하나를 빼 볼까요/);
    await page.locator(".tr-empty button").click();
    assert.equal(await shownCount(page), 21, `${width}: 장소 조건 빼기`);
    await page.locator(".tr-clear").click();
    assert.equal(await shownCount(page), 40, `${width}: 조건 지우기`);
    // 정렬: 짧은 순 → 첫 카드가 가장 짧다
    await page.locator('.ui-seg[aria-label="정렬"] button:has-text("짧은 순")').click();
    assert.match(await page.locator(".tr-card .tr-card-foot b").first().innerText(), /^(15|20)분$/, `${width}: 짧은 순`);
    await page.locator('.ui-seg[aria-label="정렬"] button:has-text("기본순")').click();
    // 프리미엄 3개: 자물쇠, 본 훈련 페이스 숫자는 화면에 없다
    assert.equal(await page.locator(".tr-card[data-locked]").count(), 3);
    await page.locator('.tr-card:has(.tr-card-pick:text-is("레이스 페이스런")) .tr-card-pick').click();
    await sheet.waitFor();
    assert.match(await sheet.locator(".ui-btn--primary").innerText(), /내 대회 페이스로 열기/);
    assert.match(await sheet.locator(".tr-steps").innerText(), /프리미엄/);
    assert.doesNotMatch(await sheet.innerText(), /5:00\/km/, `${width}: 잠긴 페이스 숫자 없음`);
    await sheet.locator('button[aria-label="설명 닫기"]').click();
    assert.equal(await page.locator("dialog.tr-sheet[open]").count(), 0, `${width}: 닫기 단추`);
    // 찾기 주소(#id)로 들어오면 그 훈련이 열린다.
    await page.goto("about:blank");
    await open(page, "/train/run/#yasso-800");
    await sheet.waitFor();
    assert.equal(await sheet.locator("h2").innerText(), "야소 800", `${width}: #id 로 열기`);
    await page.keyboard.press("Escape");
    if (width === 1440) {
      // 옛 주소: /train/#gym → /train/gym/ · /train/#yasso-800 → /train/run/#yasso-800(정적 배포라 쪽 안 한 줄이 넘긴다).
      await page.goto(`${baseUrl}/train/#gym`, { waitUntil: "commit" });
      await page.waitForURL("**/train/gym/", { waitUntil: "load" });
      await page.goto(`${baseUrl}/train/#yasso-800`, { waitUntil: "commit" });
      await page.waitForURL("**/train/run/#yasso-800", { waitUntil: "load" });
      await open(page, "/train/run/");
      await axe(page, "훈련 1440");
      await page.screenshot({ path: resolve(outputDir, `train-run-${width}.png`), fullPage: true });
      // ── 헬스: 몸 지도 → 확대 → 전신, 동작 자세히 틀, 프로그램 주차 ──
      await tab(page, "근력");
      await page.waitForSelector(".tr-stage .tr-full");
      await page.waitForFunction(() => { const img = document.querySelector(".tr-stage .tr-full"); return img.complete && img.naturalWidth > 0; });
      assert.ok(await page.locator(".tr-dot").count() >= 5, "몸 지도 점");
      await page.locator('.tr-dot[aria-label="종아리 보기"]').click();
      await page.waitForSelector(".tr-zimg img");
      assert.equal(await page.locator("#tr-part-title").innerText(), "종아리");
      await page.locator('.tr-zc button[aria-label="더 크게"]').click();
      assert.match(await page.locator(".tr-zimg").getAttribute("style"), /scale\(1\.5\)/);
      await page.locator(".tr-inset").click();
      await page.waitForSelector(".tr-stage .tr-full");
      assert.match(await page.locator(".tr-movelist").innerText(), /카프레이즈/);
      assert.equal(await page.locator(".tr-mtb tr").count(), 7, "동작 자세히: 같은 틀 7줄");
      assert.equal(await page.locator(".tr-ph").count(), 0, "사진 준비 중 칸 없음");
      await page.locator('.tr-pchips button:has-text("허벅지 앞")').click();
      await page.locator(".tr-movelist button").filter({ has: page.locator(".tr-mv-t b", { hasText: /^스쿼트/ }) }).click();
      await page.waitForFunction(() => [...document.querySelectorAll(".tr-seq img")].length === 3 && [...document.querySelectorAll(".tr-seq img")].every((img) => img.complete && img.naturalWidth > 0));
      await page.locator(".tr-glow-btn").click();
      assert.equal(await page.locator(".tr-shot-glow").count(), 3, "근육 빛 판");
      await page.locator('.tr-pgs button:has-text("러너 종아리 강화")').click();
      assert.equal(await page.locator(".tr-wk button").count(), 4, "4주 프로그램");
      await page.locator('.tr-wk button:has-text("3주")').click();
      assert.match(await page.locator(".tr-ab").innerText(), /3주 · A/);
      assert.deepEqual(await visiblePrimary(page), ["휴대폰으로 따라 하기"], "근력: 코랄 1개");
      await axe(page, "근력 1440");
      await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
      // ── 식단: 일~토 칸, 달리기 시각을 바꾸면 시간표가 다시 계산된다 ──
      await tab(page, "식단");
      assert.equal(await page.locator(".tr-dweek li").count(), 7, "일~토 7칸");
      assert.match(await page.locator('.tr-dweek button[aria-pressed="true"]').innerText(), /오늘/);
      assert.match(await page.locator(".tr-tl").innerText(), /롱런 90분/);
      assert.match(await page.locator(".tr-tl").innerText(), /꿀물·젤/, "75분 넘는 달리기: 달리는 중 간식");
      const before = await page.locator(".tr-tl").innerText();
      await page.locator('[aria-label="달리기 시각"] button:has-text("오전 7:00")').click();
      const after = await page.locator(".tr-tl").innerText();
      assert.notEqual(after, before, "시각을 바꾸면 시간표가 바뀐다");
      assert.match(after, /아침밥은 끝난 뒤에 먹어요/, "아침 달리기: 전 간식");
      await page.locator(".tr-dweek button").nth(3).click();
      assert.ok(await page.locator(".tr-tl li").count() >= 4);
      assert.ok(await page.locator(".tr-shop li").count() >= 8, "장보기 목록");
      await axe(page, "식단 1440");
      await page.screenshot({ path: resolve(outputDir, `train-diet-${width}.png`), fullPage: true });
    }
    assert.equal(await noOverflow(page), true, `${width}: 끝 가로 스크롤`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 태블릿·휴대폰: 시트 ──
  for (const [width, height] of [[834, 1112], [768, 1024], [390, 844], [360, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.equal(await page.locator(".tr-panel").count(), 0, `${width}: 오른쪽 칸 없음`);
    assert.deepEqual(await visiblePrimary(page), [], `${width}: 코랄은 시트에만`);
    if (width < 768) {
      assert.equal(await page.locator(".tr-fbody").isVisible(), false, `${width}: 거르기 접힘`);
      await page.locator(".tr-ftoggle").click();
      assert.equal(await page.locator(".tr-fbody").isVisible(), true, `${width}: 거르기 펼침`);
      for (const box of await page.locator(".tr-frow .ui-chip").evaluateAll((els) => els.slice(0, 6).map((el) => el.getBoundingClientRect().height))) assert.ok(box >= 44, `${width}: 칩 높이 ${box}`);
      await page.locator(".tr-ftoggle").click();
    }
    await page.locator(".tr-card-pick").nth(2).click();
    const sheet = page.locator("dialog.tr-sheet[open]");
    await sheet.waitFor();
    const title = await sheet.locator("h2").innerText();
    assert.ok(title.length > 0, `${width}: 시트 제목`);
    assert.deepEqual(await visiblePrimary(page), [await sheet.locator(".ui-btn--primary").innerText()], `${width}: 시트 주 버튼`);
    const box = await sheet.boundingBox();
    if (width < 768) assert.ok(box && Math.round(box.x) === 0 && Math.round(box.y) === 0 && Math.round(box.width) === width && Math.round(box.height) === height, `${width}: 꽉 찬 화면 ${JSON.stringify(box)}`);
    else assert.ok(box && Math.abs(box.x + box.width / 2 - width / 2) < 4 && box.width >= width - 60, `${width}: 가운데 큰 창 ${JSON.stringify(box)}`);
    assert.equal(await sheet.locator(".tr-scene").isVisible(), true, `${width}: 큰 그림`);
    // 버튼 줄은 화면(창) 맨 아래에 늘 보인다.
    const acts = await sheet.locator(".tr-detail-acts").boundingBox();
    assert.ok(acts && Math.abs(acts.y + acts.height - (box.y + box.height)) <= 2, `${width}: 버튼 줄이 맨 아래`);
    if (width === 390) await page.screenshot({ path: resolve(outputDir, `train-detail-${width}.png`) });
    if (width === 390 || width === 834) await axe(page, `훈련 시트 ${width}`);
    // 시트 안 비슷한 훈련 → 내용 바뀜
    await sheet.locator(".tr-sim button").first().click();
    assert.notEqual(await sheet.locator("h2").innerText(), title, `${width}: 비슷한 훈련으로`);
    await sheet.locator('button[aria-label="설명 닫기"]').click();
    assert.equal(await page.locator("dialog.tr-sheet[open]").count(), 0, `${width}: 시트 닫기`);
    if (width === 390 || width === 834) {
      await axe(page, `훈련 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-run-${width}.png`), fullPage: true });
      await tab(page, "근력");
      assert.equal(await noOverflow(page), true, `${width}: 근력 가로 스크롤`);
      await axe(page, `근력 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
      await tab(page, "식단");
      assert.equal(await noOverflow(page), true, `${width}: 식단 가로 스크롤`);
      await axe(page, `식단 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-diet-${width}.png`), fullPage: true });
    }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  console.log(`train (${browserName}): 1440·1280·834·768·390·360 · 자세히 보기 큰 창(PC 가운데·휴대폰 꽉 찬 화면) · 거르기(별 여러 개)·정렬 · 프리미엄 3 · 헬스 몸 지도·동작 틀·주차 · 식단 규칙·장보기 · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
