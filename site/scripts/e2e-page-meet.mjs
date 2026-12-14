// 모임(/meet/)·톡방 목록(/meet/chat/)·방 창(/meet/chat/room/)을 정적 결과(dist/static)에서 브라우저로 확인한다(§55).
// 내 위치 기준 줄 세우기, 톡방 목록 → 따로 뜨는 방 창(폰은 같은 탭), 이모티콘 두 번 = 1개, 참석 버튼 색 규칙, 나쁜 말 막기, 전화번호 가림,
// 거른 말 보기, 신고 6가지 흐름, 나가기 확인, 가로 넘침·접근성(axe)·콘솔 오류를 본다.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browserType = browserName === "webkit" ? webkit : chromium;
const outputDir = fileURLToPath(new URL(`../screenshots/meet/${browserName}/`, import.meta.url));
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_MEET_PORT ?? 4194);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const ADMIN_ORDER = ["부산", "대구", "인천", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남광주", "경북", "경남", "제주"];

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
// ready: 붙었는지(hydration) 볼 단추. 만 19세 잠김 화면은 본문에 단추가 없어 윗줄 단추로 본다.
async function open(page, path, { ready = "main button" } = {}) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction((selector) => { const button = document.querySelector(selector); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); }, ready);
  return response;
}
const visiblePrimaries = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden").map((el) => el.textContent.trim()));

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, run) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(s4-weather 합친 뒤)
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  try { await run(page); } finally { await context.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
}

try {
  // ── 모임 ──
  for (const [width, height] of [[1440, 1000], [1280, 800], [1024, 768], [834, 1112], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/");
      assert.equal(await noOverflow(page), true, `${width}: 모임 가로 스크롤`);
      assert.equal(await page.locator(".sh-preview").isVisible(), true, `${width}: 미리 보기 띠`);
      assert.equal(await page.locator(".mt-l1 .mt-card").count(), 4, `${width}: 내 동네 정모 4개`);
      assert.equal(await page.locator(".mt-l1 .mt-rain").count(), 1, `${width}: 비 칩`);
      // v2 8 1차(3-1 B-11): 0개 시·도 칩은 접음. 보이는 칩은 "전체" 다음 행정 순서 그대로, 칩마다 1개 이상,
      // 보이는 칩 수의 합 = 전체 수(1개 이상인 시·도가 하나도 빠지지 않음), 고르지 않은 0개 칩은 없음.
      const chipTexts = (await page.locator('.mt-l3 [aria-label="시·도 고르기"] .mt-fchip').allInnerTexts()).map((text) => text.trim());
      const sido = chipTexts.map((text) => text.replace(/\s*\d+$/, "").trim());
      const counts = chipTexts.map((text) => Number(text.match(/(\d+)$/)?.[1] ?? NaN));
      const order = ["전체", "서울", ...ADMIN_ORDER];
      assert.equal(sido[0], "전체", `${width}: 시·도 칩 맨 앞은 전체`);
      assert.ok(sido.length >= 2 && sido.every((name, index) => order.includes(name) && (index === 0 || order.indexOf(sido[index - 1]) < order.indexOf(name))), `${width}: 시·도 행정 순서 ${sido}`);
      assert.ok(counts.slice(1).every((n) => n >= 1), `${width}: 보이는 시·도 칩은 1개 이상 ${chipTexts}`);
      assert.equal(counts.slice(1).reduce((sum, n) => sum + n, 0), counts[0], `${width}: 접힌 칩 말고는 빠진 시·도 없음(합 = 전체)`);
      assert.equal(await page.locator('.mt-l3 .mt-fchip[data-zero]:not([aria-pressed="true"])').count(), 0, `${width}: 0개 시·도 접힘`);
      // 맨 위 내 위치 줄(§55) · 탭은 정모·피드(장소는 러닝 코스로, 톡방은 머리줄 버튼).
      assert.match(await page.locator(".mt-where").innerText(), /서울 마포구\s*기준/, `${width}: 내 위치 줄`);
      assert.ok((await page.locator(".mt-where").boundingBox()).y < (await page.locator("h1").boundingBox()).y, `${width}: 내 위치 줄이 제목 위`);
      assert.deepEqual((await page.locator(".mt-tabs button, .mt-tabs a").allInnerTexts()).map((t) => t.replace(/\s*\d+$/, "").trim()), ["정모", "피드"], `${width}: 탭 정모·피드`);
      assert.equal(await page.locator(".mt-chatbtn .mt-badge").innerText(), "16", `${width}: 톡방 버튼 안 읽은 톡`);
      const wide = width >= 1100;
      assert.equal(await page.locator(".mt-pick").isVisible(), wide, `${width}: 고른 정모 칸`);
      // 폰 순서: 내 동네 정모 → 내 톡방 → 가까운 곳.
      const y = async (sel) => (await page.locator(sel).boundingBox()).y;
      if (!wide) assert.ok(await y(".mt-l1") < await y(".mt-rooms") && await y(".mt-rooms") < await y(".mt-l2"), `${width}: 내 톡방은 내 동네 정모 바로 뒤`);
      // 모임 규칙 표는 폰에서 맨 앞이 아니라 뒤로(§55).
      if (width < 1100) assert.ok(await y(".mt-rules") > await y(".mt-me"), `${width}: 규칙은 뒤`);

      const thursday = page.locator(".mt-card", { hasText: "목요일 저녁 5K" });
      if (wide) {
        assert.deepEqual(await visiblePrimaries(page), ["참석해요"], `${width}: 산호 주 버튼은 참석해요 하나`);
        await thursday.locator(".mt-pickbtn").click();
        assert.equal(await page.locator(".mt-pick .mt-pick-title").innerText(), "목요일 저녁 5K", `${width}: 고른 정모 바뀜`);
        // §15-18 정모 시각 예보 칩(코랄): 목요일 정모는 5일 뒤(중기예보) → 확률만 + "양은 3일 전부터"
        assert.equal(await page.locator(".mt-pick .mt-rain").evaluate((chip) => chip.firstChild?.nextSibling?.textContent ?? ""), "비 60%");
        assert.equal(await page.locator(".mt-pick .mt-rain .mt-rain-note").innerText(), "양은 3일 전부터");
        await page.locator(".mt-pick .ui-btn--primary").click();
        assert.equal((await page.locator(".mt-pick .mt-att--on").innerText()).trim(), "참석함", `${width}: 고른 칸 참석함`);
        assert.equal(await thursday.locator(".mt-att--on").count(), 1, `${width}: 카드도 참석함`);
        assert.match(await thursday.locator(".mt-going").innerText(), /참석 8 \/ 12명/, `${width}: 참석 수 하나 늘어남`);
        // 버튼 색은 짧게 바뀌므로(transition) 다 바뀔 때까지 기다린다.
        await page.waitForFunction(() => getComputedStyle(document.querySelector(".mt-pick .mt-att--on")).backgroundColor === "rgb(220, 246, 231)", null, { timeout: 3000 }).catch(() => {});
        assert.equal(await page.locator(".mt-pick .mt-att--on").evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(220, 246, 231)", `${width}: 참석함은 초록`);
      } else {
        assert.deepEqual(await visiblePrimaries(page), [], `${width}: 시트를 열기 전 산호 버튼 없음`);
        await thursday.locator(".mt-pickbtn").click();
        const sheet = page.locator("dialog.mt-sheet[open]");
        await sheet.waitFor();
        assert.match(await sheet.innerText(), /목요일 저녁 5K/);
        await sheet.locator(".ui-btn--primary").click();
        assert.equal(await sheet.locator(".mt-att--on").count(), 1, `${width}: 시트 참석함`);
        if (width === 390) await axe(page, `모임 시트 ${width}`);
        await sheet.locator('button[aria-label="닫기"]').click();
        assert.equal(await page.locator("dialog.mt-sheet[open]").count(), 0, `${width}: 시트 닫기`);
        assert.equal(await thursday.locator(".mt-att--on").count(), 1, `${width}: 카드도 참석함`);
      }
      if (width === 1440) {
        // 정모 열기: 2주 날짜 타일 · 시각 칩 · 05~22시 · 인원 4~30 → 모집 중 카드.
        await page.locator('.ui-head-actions button:has-text("정모 열기")').click();
        const create = page.locator("dialog.ui-modal[open]");
        assert.equal(await create.locator(".mt-tile").count(), 14, "날짜 타일 2주");
        await create.locator('input[type="time"]').fill("23:00");
        assert.equal(await create.locator(".ui-btn--primary").isDisabled(), true, "22시 넘으면 못 엶");
        await create.locator('input[type="time"]').fill("");
        await create.locator('.mt-chiprow button:has-text("저녁 7")').click();
        await create.locator('.mt-tile[aria-label="12월 9일 수요일"]').click();
        await create.locator('button[aria-label="인원 줄이기"]').click({ clickCount: 10 });
        assert.match(await create.locator(".mt-stepper").innerText(), /4명/, "인원 최소 4");
        assert.match(await create.locator(".mt-create-sum").innerText(), /수 저녁 7:00\s*12월 9일 · 3일 뒤/);
        await axe(page, "정모 열기 1440");
        await create.locator(".ui-btn--primary").click();
        assert.match(await page.locator(".mt-l1 .mt-card").first().innerText(), /모집 중 1\/4/, "새 정모 모집 중");
        assert.equal(await page.locator(".mt-pick .mt-pick-title").innerText().then((t) => t.length > 0), true);
      }
      // 목록 카드의 참석은 흰 바탕 산호 테두리.
      const outline = page.locator(".mt-card", { hasText: "경의선숲길 처음 5K" }).locator(".mt-att");
      assert.equal(await outline.evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(255, 255, 255)", `${width}: 목록 참석은 흰 바탕`);
      // 거르기와 0개 지역.
      await page.locator('.mt-filters button:has-text("초보 환영")').click();
      assert.equal(await page.locator(".mt-l1 .mt-card").count(), width === 1440 ? 2 : 1, `${width}: 초보 환영 거르기`);
      // v2 8 1차(3-1 B-11): 0개 지역(충남) 칩은 접혀서 누를 칩이 없음 — 빈 칸 대신 칩 자체가 안 보임.
      assert.equal(await page.locator('.mt-l3 .mt-fchip:has-text("충남")').count(), 0, `${width}: 0개 충남 칩 접힘`);
      await page.locator('.mt-l3 .mt-fchip:has-text("제주")').click();
      assert.equal(await page.locator(".mt-l3 .mt-row").count(), 2, `${width}: 제주 정모`);
      // 피드 = 진짜 주소 /meet/feed/(v2 틀 1차). 위 탭은 두 주소를 잇는 링크.
      assert.equal(await page.locator('.mt-tabs a[href="/meet/feed/"]').count(), 1, `${width}: 피드 탭 = 링크`);
      await open(page, "/meet/feed/");
      assert.equal(await page.locator('.mt-tabs a[aria-current="page"]').innerText(), "피드", `${width}: 피드 주소에서 피드 탭 켜짐`);
      // 피드 글은 화면이 뜬 뒤 브라우저에서 그린다(정적 HTML 엔 빈 틀 .mt-feed-skel) — 진짜 글이 다 그려진 뒤 센다.
      await page.waitForFunction(() => document.querySelectorAll(".mt-feedlist .mt-feed-text:not(.mt-feed-skel)").length === 8);
      assert.equal(await page.locator(".mt-feed-skel").count(), 0, `${width}: 빈 틀 없음`);
      assert.equal(await page.locator(".mt-feedlist li").count(), 8, `${width}: 피드`);
      assert.match(await page.locator(".mt-feedlist li").first().innerText(), /망원|마포|연남|합정/, `${width}: 피드도 내 동네 글 먼저`);
      await open(page, "/meet/");
      if (width === 390 || width === 1440) await axe(page, `모임 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 모임 가로 스크롤(누른 뒤)`);
      await page.screenshot({ path: resolve(outputDir, `meet-${width}.png`), fullPage: true });
    });
  }

  // ── 내 위치(§55): 고른 동네가 부산 수영구면 정모·피드·톡방 모두 부산 먼저 ──
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await withPage(width, height, async (page) => {
      await page.context().addInitScript(() => { try { localStorage.setItem("robom:region:v1", "부산 수영구"); } catch {} });
      await open(page, "/meet/");
      await page.waitForFunction(() => /부산 수영구/.test(document.querySelector(".mt-where")?.textContent ?? ""));
      assert.match(await page.locator(".mt-where").innerText(), /부산 수영구\s*기준[\s\S]*내 위치 · 고른 동네/, `${width}: 고른 동네 기준`);
      assert.match(await page.locator(".mt-l1").innerText(), /부산 수영구|광안리/, `${width}: 부산 정모가 내 동네 칸`);
      assert.doesNotMatch(await page.locator(".mt-l1").innerText(), /망원나들목/, `${width}: 마포 정모는 내 동네 칸에 없음`);
      await open(page, "/meet/feed/");
      await page.locator(".mt-feedlist .mt-feed-text:not(.mt-feed-skel)").first().waitFor();
      assert.match(await page.locator(".mt-feedlist li").first().innerText(), /광안/, `${width}: 피드 부산 글 먼저`);
      await open(page, "/meet/chat/");
      await page.locator('.mc-tabs button:has-text("방 찾기")').click();
      assert.match(await page.locator(".mc-sec-head", { hasText: "내 주변" }).innerText(), /부산 수영구 기준/);
      assert.match(await page.locator(".mc-sec", { hasText: "내 주변" }).locator(".mc-orow-name").first().innerText(), /광안리 새벽 러너/, `${width}: 내 주변 방 부산 먼저`);
      assert.equal(await noOverflow(page), true, `${width}: 부산 기준 가로 스크롤`);
    });
  }

  // ── 톡방 목록(§55, 카톡 채팅 목록처럼): 내 톡방 · 방 찾기 · 방 만들기. 방을 누르면 PC는 따로 뜨는 창, 폰은 같은 탭. ──
  for (const [width, height] of [[1440, 1000], [1024, 768], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/chat/");
      const phone = width < 768;
      assert.equal(await noOverflow(page), true, `${width}: 톡방 목록 가로 스크롤`);
      assert.match(await page.locator(".mt-where").innerText(), /서울 마포구\s*기준/, `${width}: 맨 위 내 위치 줄`);
      assert.deepEqual(await visiblePrimaries(page), ["방 만들기"], `${width}: 산호 주 버튼은 방 만들기 하나`);
      // v2 8 1차(3-1 C): 머리 설명 줄 지움 — 안 읽은 수는 "내 톡방" 탭 배지.
      assert.equal(await page.locator(".mc-head .ui-head-meta").count(), 0, `${width}: 톡방 머리 설명 줄 없음`);
      assert.equal(await page.locator('.mc-tabs .mt-badge[aria-label="안 읽은 톡 16"]').count(), 1, `${width}: 내 톡방 탭 안 읽은 톡 16`);
      assert.equal(await page.locator(".mc-mine .mc-chatrow").count(), 2, `${width}: 내 톡방 2개`);
      assert.equal(await page.locator(".mc-info, .mc-chat").count(), 0, `${width}: 목록에는 대화 칸 없음`);
      assert.equal((await page.locator(".mc-chatrow", { hasText: "마포 한강 러너" }).locator(".mc-unread").innerText()).trim(), "12");
      const row = page.locator(".mc-chatrow", { hasText: "마포 한강 러너" }).locator(".mc-roombtn");
      if (!phone) {
        const [popup] = await Promise.all([page.waitForEvent("popup"), row.click()]);
        await popup.waitForLoadState("domcontentloaded");
        assert.match(popup.url(), /\/meet\/chat\/room\/\?room=mapo-hangang$/, `${width}: 따로 뜨는 창`);
        const size = await popup.evaluate(() => [window.innerWidth, window.innerHeight]);
        assert.ok(size[0] <= 440, `${width}: 창 폭 ${size}`);
        await popup.close();
        assert.equal(await page.locator(".mc-chatrow", { hasText: "마포 한강 러너" }).locator(".mc-unread").count(), 0, `${width}: 연 방은 읽음`);
      } else {
        await Promise.all([page.waitForURL(/\/meet\/chat\/room\/\?room=mapo-hangang$/), row.click()]);
        await open(page, "/meet/chat/");
      }
      // 방 찾기: 내 주변(가까운 순) · 검색 · 전국 시·도 칩(행정 순서, 서울 포함).
      await page.locator('.mc-tabs button:has-text("방 찾기")').click();
      const near = page.locator(".mc-sec", { hasText: "내 주변" });
      assert.match(await near.locator(".mc-sec-head").innerText(), /서울 마포구 기준 · 가까운 순/);
      assert.equal(await near.locator(".mc-orow").first().locator(".mc-orow-name").innerText().then((t) => t.startsWith("로봄 마포 러너")), true, `${width}: 내 동네 방이 맨 위`);
      const sido = (await page.locator('.mc-sido .mt-fchip').allInnerTexts()).map((text) => text.replace(/\s*\d+$/, "").trim());
      // v2 8 1차(3-1 B-5): 0개 시·도는 접음(고른 칩만 남김) · 남은 칩은 행정 순서.
      const order = ["서울", ...ADMIN_ORDER];
      assert.ok(sido.length >= 2 && sido.every((name, index) => order.includes(name) && (index === 0 || order.indexOf(sido[index - 1]) < order.indexOf(name))), `${width}: 시·도 행정 순서 ${sido}`);
      const zeroChips = await page.locator('.mc-sido .mt-fchip[data-zero]:not([aria-pressed="true"])').count();
      assert.equal(zeroChips, 0, `${width}: 0개 시·도 접힘`);
      await page.locator("#mc-find").fill("광안리");
      assert.equal(await page.locator(".mc-orow", { hasText: "광안리 새벽 러너" }).count(), 1, `${width}: 검색`);
      await page.locator("#mc-find").fill("");
      if (width === 1440 || width === 390) await axe(page, `톡방 목록 ${width}`);
      // 방 만들기(조건 꺼짐, 안전 규칙만) → 내 톡방에 모집 중 1/3명 · 운영 1/1.
      await page.locator('.ui-head-actions button:has-text("방 만들기")').click();
      const crew = page.locator("dialog.ui-modal[open]");
      assert.equal(await crew.locator(".mc-conds").count(), 0, `${width}: 크루방 만들기 조건 꺼짐`);
      // 방이 열리는 인원은 서버 스위치 값(못 읽음 = 옛 3명). "1:1 대화 없음 · 3명 이상 방만" 줄은 지움(3-1 C).
      assert.match(await crew.locator(".mc-crew-rules").innerText(), /만 19세 이상[\s\S]*3명이면 열림/);
      assert.doesNotMatch(await crew.locator(".mc-crew-rules").innerText(), /1:1/);
      await crew.locator("input").fill("망원 토요 새벽런");
      if (!phone) {
        const [popup] = await Promise.all([page.waitForEvent("popup"), crew.locator(".ui-btn--primary").click()]);
        await popup.locator(".mc-compose--recruit").waitFor();
        assert.match(await popup.locator(".mc-compose--recruit").innerText(), /모집 중 1\/3명/, `${width}: 새 방 창 모집 중`);
        await popup.close();
      } else {
        await Promise.all([page.waitForURL(/\/meet\/chat\/room\//), crew.locator(".ui-btn--primary").click()]);
        await page.locator(".mc-compose--recruit").waitFor();
        await open(page, "/meet/chat/");
      }
      await page.locator('.mc-tabs button:has-text("내 톡방")').click();
      assert.match(await page.locator(".mc-chatrow", { hasText: "망원 토요 새벽런" }).innerText(), /모집 중 1\/3명/, `${width}: 목록에 새 방`);
      assert.match(await page.locator(".mt-limit-run").innerText(), /운영 1 \/ 1개/);
      assert.equal(await noOverflow(page), true, `${width}: 톡방 목록 가로 스크롤(누른 뒤)`);
      await page.screenshot({ path: resolve(outputDir, `chat-list-${width}.png`), fullPage: true });
    });
  }

  // ── 방 창(§55): 공통 틀 없이 꽉 찬 대화, 화면 전체 스크롤(마지막 말부터) · 머리줄은 위 · 입력줄은 아래에 붙음. ──
  const atBottom = (page) => page.evaluate(() => { const box = document.scrollingElement; return box.scrollHeight - box.scrollTop - box.clientHeight < 4; });
  for (const [width, height] of [[420, 760], [1440, 1000], [834, 1112], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      const room = (id, query = "") => open(page, `/meet/chat/room/?room=${id}${query}`, { ready: ".mc-infobtn" });
      await room("mapo-hangang");
      await page.waitForFunction(() => document.querySelector("#mc-room-name")?.textContent === "마포 한강 러너");
      const vis = (sel) => page.locator(sel).first().isVisible();
      assert.equal(await noOverflow(page), true, `${width}: 방 창 가로 스크롤`);
      assert.equal(await page.locator(".sh-side, .sh-tabs, .sh-top").count(), 0, `${width}: 공통 틀 없음`);
      assert.deepEqual(await visiblePrimaries(page), ["보내기"], `${width}: 산호 주 버튼은 보내기 하나`);
      assert.equal(await page.locator(".mc-pin .mt-att").evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(255, 255, 255)", `${width}: 다음 정모 띠 참석은 테두리`);
      assert.ok(await atBottom(page), `${width}: 마지막 말부터`);
      assert.equal(await page.locator(".mc-chat-head").evaluate((el) => getComputedStyle(el).position), "sticky", `${width}: 머리줄 붙음`);
      const form = await page.locator(".mc-form").boundingBox();
      assert.ok(form.y + form.height <= height + 1, `${width}: 입력줄이 화면 안`);
      assert.ok((await page.locator(".mc-chat-head").boundingBox()).y >= -1, `${width}: 머리줄이 화면 안`);
      assert.equal(await vis(".mc-info"), false, `${width}: 방 정보는 서랍(닫힘)`);
      if (width === 1440) {
        // 미리 보기 화면 상태는 주소로만(12/7 결정 A): 제재 중이면 입력 막힘, 만 19세 미만이면 잠김.
        await room("mapo-hangang", "&state=sanction");
        await page.waitForSelector(".mc-compose .mt-sanction");
        assert.equal(await page.locator("#mc-input").count(), 0, `${width}: 제재 중 입력 막힘`);
        assert.match(await page.locator(".mc-compose .mt-sanction").innerText(), /글쓰기 3일 정지/);
        await open(page, "/meet/chat/room/?room=mapo-hangang&state=teen", { ready: "body" });
        await page.waitForSelector(".mt-lock h2");
        assert.equal(await page.locator(".mt-lock h2").innerText(), "만 19세부터");
        await room("mapo-hangang");
      }

      // 나쁜 말은 보낼 수 없다.
      const input = page.locator("#mc-input");
      await input.fill("아 ㅅ ㅂ 또 늦었네");
      assert.match(await page.locator(".mc-blocked").innerText(), /이 말은 보낼 수 없어요/);
      assert.equal(await page.locator(".mc-send").isDisabled(), true, `${width}: 보내기 막힘`);
      await input.press("Enter");
      assert.equal(await page.locator(".mc-msg--mine", { hasText: "늦었네" }).count(), 0, `${width}: 막힌 말은 안 보내짐`);
      // 전화번호는 자동으로 가린다. 보내면 맨 아래로.
      const before = await page.locator(".mc-msg--mine").count();
      await input.fill("늦으면 010-2345-6789 로 문자 주세요");
      assert.equal(await page.locator(".mc-blocked").count(), 0);
      await input.press("Enter");
      await page.locator(".mc-msg--mine").nth(before).waitFor();
      const mine = page.locator(".mc-msg--mine").last();
      assert.match(await mine.innerText(), /010-\*\*\*\*-\*\*\*\*/);
      assert.doesNotMatch(await mine.innerText(), /2345|6789/);
      assert.match(await mine.innerText(), /연락처 가림 · 전화번호/);
      assert.match(await page.locator(".mc-warn").innerText(), /연락처는 톡방 안에서만 · 전화번호 가림/);
      assert.ok(await atBottom(page), `${width}: 보낸 뒤 맨 아래`);
      // 이메일·오픈채팅 링크도 가린다.
      await input.fill("메일 run.club@example.com 이나 open.kakao.com/o/abc123 으로");
      await input.press("Enter");
      await page.waitForFunction(() => /이메일 가림/.test(document.querySelector(".mc-msg--mine:last-of-type")?.textContent ?? ""));
      assert.doesNotMatch(await page.locator(".mc-msg--mine").last().innerText(), /example|kakao|abc123/);
      assert.match(await page.locator(".mc-warn").innerText(), /이메일·링크 가림/);
      assert.equal(await input.inputValue(), "", `${width}: 보낸 뒤 입력창 비움`);

      // 러닝 이모티콘(카톡처럼): 한 번 = 미리 보기, 같은 그림 한 번 더 · 두 번 누르기 · 미리 보기 누르기 = 딱 1개.
      const stickers = () => page.locator(".mc-msg--mine .mt-sticker").count();
      await page.locator(".mc-emo").click();
      const picker = page.locator(".mt-picker");
      const cell = (n) => picker.locator(".mt-picker-grid button").nth(n);
      if (width === 1440) {
        const setNames = JSON.parse(await readFile(new URL("../data/meet-stickers.json", import.meta.url), "utf8")).sets.map((set) => set.name);
        assert.equal(setNames.length, 12, "세트 12개");
        assert.deepEqual(await picker.locator('[role="tab"]').evaluateAll((tabs) => tabs.map((tab) => tab.getAttribute("aria-label"))), setNames, "세트 탭 이름");
        assert.equal((await picker.locator('[role="tab"][aria-selected="true"]').innerText()).trim(), setNames[0], "고른 탭만 이름");
        assert.equal(Math.round((await cell(0).boundingBox()).width), 88, "판 칸 88px");
        assert.equal(await picker.locator(".mt-picker-grid button").count(), 16, "4×4");
        await axe(page, "이모티콘 판 1440");
      }
      await cell(0).click();
      assert.equal(await page.locator(".mc-stpick").isVisible(), true, `${width}: 한 번 = 미리 보기`);
      assert.equal(await stickers(), 0, `${width}: 한 번으로는 안 보냄`);
      await cell(0).click();
      assert.equal(await stickers(), 1, `${width}: 한 번 더 = 1개`);
      assert.equal(await page.locator(".mt-picker, .mc-stpick").count(), 0, `${width}: 보내면 판·미리 보기 닫힘`);
      assert.ok(await atBottom(page), `${width}: 이모티콘 보낸 뒤 맨 아래`);
      await page.locator(".mc-emo").click();
      await cell(1).dblclick();
      assert.equal(await stickers(), 2, `${width}: 두 번 누르기 = 딱 1개`);
      await page.locator(".mc-emo").click();
      await cell(2).click();
      await page.locator(".mc-stpick-art").click();
      assert.equal(await stickers(), 3, `${width}: 미리 보기 누르기 = 1개`);
      if (width === 1440) {
        assert.equal(Math.round((await page.locator(".mc-msg--mine .mt-sticker").last().boundingBox()).width), 160, "보낸 이모티콘 PC 160px");
        assert.equal(await page.locator(".mc-msg--mine img.mt-sticker").last().getAttribute("alt") !== "", true, "이모티콘 alt");
      }
      await page.locator(".mc-emo").click();
      assert.equal(Math.round((await picker.locator(".mt-picker-recent-row button").first().boundingBox()).width), 72, `${width}: 최근 줄 72px`);
      assert.match(await picker.locator(".mt-picker-note").innerText(), /연속 3개까지/);
      assert.equal(await cell(0).isDisabled(), true);
      await page.locator(".mc-emo").click();

      if (width === 1440) {
        // 방장 도구(합정 새벽 크루 · 피리가 방장): 공지 고정 · 내보내기(사유 필수) · 말 막기 → 방 알림 한 줄.
        await room("hapjeong-dawn");
        await page.waitForFunction(() => document.querySelector("#mc-room-name")?.textContent === "합정 새벽 크루");
        const other = page.locator(".mc-msg:not(.mc-msg--mine)", { hasText: "국물" });
        await other.hover();
        await other.locator('button[aria-label="공지 고정"]').click();
        assert.match(await page.locator(".mc-notice").innerText(), /따뜻한 국물/);
        await page.locator(".mc-infobtn").click();
        await page.locator('.mc-members button[aria-label="성산거북 관리"]').click();
        const manage = page.locator("dialog.ui-modal[open]");
        await manage.locator('button:has-text("내보내기")').click();
        assert.equal(await manage.locator(".ui-btn--primary").isDisabled(), true, "사유 고르기 전 내보내기 막힘");
        await manage.locator(".mc-reason", { hasText: "광고" }).click();
        await manage.locator('.ui-btn--primary:has-text("내보내기")').click();
        assert.match(await page.locator(".mc-sys").last().innerText(), /피리님이 성산거북님을 내보냈어요 · 사유 광고 · 방장만 보임/);
        assert.equal(await page.locator('.mc-members button[aria-label="성산거북 관리"]').count(), 0);
        await page.locator('.mc-members button[aria-label="도화동곰 관리"]').click();
        await page.locator('dialog.ui-modal[open] button:has-text("말 막기 1시간")').click();
        assert.match(await page.locator(".mc-sys").last().innerText(), /도화동곰님 말 막기 1시간/);
        await room("mapo-hangang");
        await page.waitForFunction(() => document.querySelector("#mc-room-name")?.textContent === "마포 한강 러너");
      }
      if ([1440, 390, 360].includes(width)) {
        // 방 안 대화 검색(카톡 돋보기): 찾은 수 · 위로/아래로 · 닫으면 표시 없음.
        await page.locator(".mc-findbtn").click();
        await page.locator("#mc-find-in").fill("6:00");
        await page.waitForFunction(() => document.querySelectorAll(".mc-list > li[data-hit]").length >= 2);
        assert.match(await page.locator(".mc-rfind-n").innerText(), /^1\/\d+$/, `${width}: 찾은 수`);
        assert.equal(await page.locator(".mc-list > li[data-cur]").count(), 1, `${width}: 지금 찾은 말 1줄`);
        await page.locator('.mc-rfind-go[aria-label="이전 찾은 말"]').click();
        assert.match(await page.locator(".mc-rfind-n").innerText(), /^2\//, `${width}: 위로 옮김`);
        await page.locator(".mc-rfind-x").click();
        assert.equal(await page.locator(".mc-list > li[data-hit]").count(), 0, `${width}: 검색 닫으면 표시 없음`);

        // 몰래 모드(§55-2): 엑셀 표 테마 → 탭 제목·아이콘이 문서처럼, 글자 진하기, 배경 숨기기, Esc 두 번 가림막, 새로 고쳐도 그대로.
        const title = await page.title();
        const stealthSet = async () => { await page.locator(".mc-stealthbtn").click(); const dlg = page.locator("dialog.ui-modal[open]"); await dlg.waitFor(); return dlg; };
        let set = await stealthSet();
        assert.equal(await set.locator(".ms-theme").count(), 4, `${width}: 테마 4개`);
        await set.locator('.ms-theme[data-theme="excel"]').click();
        await page.waitForSelector('.mc-win[data-stealth="excel"]');
        assert.equal(await page.title(), "상반기 예산안_최종.xlsx - Excel", `${width}: 탭 제목 = 문서 이름`);
        assert.match(await page.locator('link[rel~="icon"]').first().getAttribute("href"), /^data:image\/svg/, `${width}: 탭 아이콘도 문서`);
        await set.locator("#ms-ink").focus();
        for (let i = 0; i < 12; i += 1) await page.keyboard.press("ArrowLeft");
        assert.match(await set.locator(".ms-ink b").innerText(), /40%/);
        await page.waitForFunction(() => getComputedStyle(document.querySelector(".mc-log .mc-list")).opacity === "0.4", null, { timeout: 5_000 }).catch(() => {});
        assert.equal(Number(await page.locator(".mc-log .mc-list").evaluate((el) => getComputedStyle(el).opacity)).toFixed(1), "0.4", `${width}: 글자 진하기 40%`);
        await set.locator(".ms-switch", { hasText: "배경·사진" }).click();
        assert.equal(await page.locator(".mc-win[data-plain]").count(), 1, `${width}: 배경 숨기기`);
        if (width === 1440) await axe(page, "몰래 모드 설정 1440");
        await set.locator('.ms-actions button:has-text("닫기")').click();
        assert.equal(await noOverflow(page), true, `${width}: 엑셀 표 가로 스크롤`);
        assert.equal(await page.locator(".mc-chat-head").count(), 0, `${width}: 톡방 머리줄 대신 문서 머리`);
        assert.equal(await page.locator(".ms-chrome").evaluate((el) => getComputedStyle(el).position), "sticky", `${width}: 문서 머리 붙음`);
        assert.equal(await page.locator(".mc-msg .mt-ava:visible").count(), 0, `${width}: 프로필 그림 없음`);
        await input.fill("엑셀에서도 보내져요");
        await input.press("Enter");
        await page.locator(".mc-msg--mine", { hasText: "엑셀에서도 보내져요" }).waitFor();
        await page.screenshot({ path: resolve(outputDir, `room-stealth-excel-${width}.png`), fullPage: false });
        await page.locator("#mc-input").blur();
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
        await page.locator(".ms-cover").waitFor({ state: "visible" });
        assert.match(await page.locator(".ms-cover").innerText(), /인건비/, `${width}: Esc 두 번 = 가짜 문서`);
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
        await page.locator(".ms-cover").waitFor({ state: "detached" });
        await room("mapo-hangang");
        await page.waitForSelector('.mc-win[data-stealth="excel"][data-plain]');
        assert.equal(await page.title(), "상반기 예산안_최종.xlsx - Excel", `${width}: 새로 고쳐도 그대로`);
        for (const [theme, name] of [["hwp", "주간 업무 보고.hwp - 한글"], ["memo", "회의 메모.txt - 메모장"]]) {
          set = await stealthSet();
          await set.locator(`.ms-theme[data-theme="${theme}"]`).click();
          await page.waitForSelector(`.mc-win[data-stealth="${theme}"]`);
          await set.locator('.ms-actions button:has-text("닫기")').click();
          assert.equal(await page.title(), name, `${width}: ${theme} 탭 제목`);
          assert.equal(await noOverflow(page), true, `${width}: ${theme} 가로 스크롤`);
          await page.screenshot({ path: resolve(outputDir, `room-stealth-${theme}-${width}.png`), fullPage: false });
        }
        // 기본 톡방으로 되돌리면 제목·머리줄·진하기 원래대로.
        set = await stealthSet();
        await set.locator('.ms-theme[data-theme="off"]').click();
        await set.locator("#ms-ink").focus();
        for (let i = 0; i < 12; i += 1) await page.keyboard.press("ArrowRight");
        await set.locator(".ms-switch", { hasText: "배경·사진" }).click();
        await set.locator('.ms-actions button:has-text("닫기")').click();
        await page.waitForSelector(".mc-win:not([data-stealth]):not([data-plain]):not([data-ink])");
        assert.equal(await page.title(), title, `${width}: 제목 되돌림`);
        assert.equal(await page.locator(".mc-chat-head").count(), 1, `${width}: 톡방 머리줄 돌아옴`);
      }
      // 거른 말 보기.
      const filtered = page.locator(".mc-bubble--filtered");
      assert.match(await filtered.innerText(), /거른 말이 있어 가렸어요/);
      await filtered.locator(".mc-peek").click();
      assert.match(await filtered.innerText(), /가리기/);

      // 방 정보 서랍.
      await page.locator(".mc-infobtn").click();
      await page.locator(".mc-info").waitFor({ state: "visible" });
      // v2 8 1차(3-1 C): 공통 규칙 3줄은 들어갈 때 한 번(동의 창, 아래 joinRoom 에서 확인) — 서랍에는 없음. 저장 안 되는 알림 스위치도 없음.
      assert.equal(await page.locator(".mc-info .mc-rule-ic").count(), 0, `${width}: 서랍에 공통 규칙 없음`);
      assert.equal(await page.locator(".mc-info .mc-switch").count(), 0, `${width}: 서랍에 알림 스위치 없음`);
      assert.ok(await page.locator(".mc-info .mc-members .mt-temp").count() >= 4, `${width}: 멤버 온도`);
      if (width === 1440 || width === 390) await axe(page, `방 창 ${width}`);

      // 신고: 6가지 → 다음 → 신고하기 → 신고했어요.
      await page.locator(".mc-info .mc-report").click();
      const modal = page.locator("dialog.ui-modal[open]");
      await modal.waitFor();
      assert.equal(await modal.locator('input[type="radio"]').count(), 6, `${width}: 신고 사유 6가지`);
      assert.equal(await modal.locator(".ui-btn--primary").isDisabled(), true, `${width}: 사유 고르기 전 다음 막힘`);
      await modal.locator(".mc-reason", { hasText: "광고·도배" }).click();
      await modal.locator('button:has-text("다음")').click();
      await modal.locator("#mc-rep-detail").fill("같은 말을 여러 번 올려요");
      await modal.locator('button:has-text("신고하기")').click();
      assert.equal(await modal.locator("h2").innerText(), "신고했어요");
      if (width === 390) await axe(page, "신고 390");
      await modal.locator('button:has-text("확인")').click();
      if (!(await vis(".mc-info"))) await page.locator(".mc-infobtn").click();
      await page.screenshot({ path: resolve(outputDir, `room-${width}.png`), fullPage: false });

      // 나가기 확인 → 같은 탭이면 톡방 목록으로, 그 방이 빠지고 1개 참여.
      await page.locator('.mc-info button:has-text("나가기")').click();
      const leave = page.locator("dialog.ui-modal[open]");
      assert.match(await leave.locator("h2").innerText(), /마포 한강 러너에서 나갈까요\?/);
      await Promise.all([page.waitForURL(/\/meet\/chat\/$/), leave.locator('.ui-btn--primary:has-text("나가기")').click()]);
      // 목록은 미리 그린 HTML(처음 2개)로 먼저 뜨고, 붙은 뒤 이 브라우저에 둔 "들어간 방"으로 바뀐다.
      await page.waitForFunction(() => document.querySelectorAll(".mc-chatrow").length === 1, null, { timeout: 10_000 });
      assert.equal(await page.locator(".mc-chatrow", { hasText: "마포 한강 러너" }).count(), 0, `${width}: 나간 방`);
      // 머리 설명 줄은 지움(3-1 C) — 참여 수는 내 톡방 아래 한도 막대.
      assert.match(await page.locator('section[aria-label="내 톡방"] .mt-limit').innerText(), /톡방 참여[\s\S]*1 \/ 3개/);

      // 방 창에서 들어가기(규칙 동의). 추천 대회방 하나 들어가면 2개, 공식 동네방은 한도에 안 셈, 크루방 하나 더(3개) 뒤 하나 더는 한도 창.
      const joinRoom = async (id) => {
        await room(id);
        await page.locator('.mc-join button:has-text("들어가기")').click();
        const rules = page.locator("dialog.ui-modal[open]");
        assert.equal(await rules.locator("h2").innerText(), "톡방 규칙 3줄", `${width}: ${id} 처음 들어갈 때 규칙`);
        assert.equal(await rules.locator(".mc-rule-ic").count(), 3, `${width}: ${id} 동의 창에 규칙 3줄`);
        await rules.locator('button:has-text("동의하고 들어가기")').click();
        assert.equal(await page.locator("#mc-input").count(), 1, `${width}: ${id} 들어간 뒤 입력창`);
      };
      await joinRoom("ahn-half");
      await joinRoom("robom-seoul");
      await joinRoom("busan-oncheon-room");
      await room("busan-gwangalli-room");
      await page.locator('.mc-join button:has-text("들어가기")').click();
      const limit = page.locator("dialog.ui-modal[open]");
      assert.equal(await limit.locator("h2").innerText(), "톡방 3개가 다 찼어요", `${width}: 한도 창`);
      assert.match(await limit.locator(".mc-limit-pm").innerText(), /톡방 3\/3 · 프리미엄은 30개/, `${width}: 한도 창 프리미엄 30`);
      assert.equal(await limit.locator(".ui-btn--primary").innerText(), "오픈하면 알림 받기", `${width}: 오픈 전 주 버튼`);
      await limit.locator('button[aria-label="닫기"]').click();
      assert.equal(await noOverflow(page), true, `${width}: 방 창 가로 스크롤(누른 뒤)`);
    });
  }
  console.log(`${browserName}: 모임 6개 폭 · 톡방 목록 4개 폭(PC는 따로 뜨는 창) · 방 창 5개 폭(420 창 포함) · 이모티콘 두 번 = 1개 · 넘침 0 · axe 0 · 콘솔 오류 0`);
} finally {
  await browser.close();
  server?.close();
}
