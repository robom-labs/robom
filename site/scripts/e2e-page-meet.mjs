// 모임(/meet/)·톡방 목록(/meet/chat/)·방 창(/meet/chat/room/)을 정적 결과(dist/static)에서 브라우저로 확인한다(§55).
// 정모 찾기(⑲ 19-M1: 가까운 순 · 거르기 6 · 0개 · 목록 | 지도 · 상세 길찾기 · 정모 열기 1단계 핀) · 내 정모, 톡방 목록 → 따로 뜨는 방 창(폰은 같은 탭), 이모티콘 두 번 = 1개, 참석 버튼 색 규칙, 나쁜 말 막기, 전화번호 가림,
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
import { pressSteady } from "./lib/press-steady.mjs";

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
  // ── 모임 = 정모 찾기(⑲ 19-M1 · REVISION_v24 §62-5 나 · 62-14 ④) ──
  // 가까운 순 카드 · 거르기 6(묶음끼리 겹쳐 걸림) · 요일+시간대+페이스 4번 안 · 0개 = [반경 넓히기][정모 열기] · 목록 | 지도(PC 나란히) · 상세 [길찾기] = 네이버 핀.
  const kmOf = (text) => { const m = /([\d.]+)km/.exec(text); return m ? Number(m[1]) : NaN; };
  for (const [width, height] of [[1440, 1000], [1280, 800], [1024, 768], [834, 1112], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/");
      assert.equal(await noOverflow(page), true, `${width}: 모임 가로 스크롤`);
      assert.equal(await page.locator(".sh-preview").isVisible(), true, `${width}: 미리 보기 띠`);
      assert.equal((await page.locator("h1").innerText()).trim(), "정모", `${width}: 제목 정모`);
      assert.match(await page.locator(".mf-base").innerText(), /마포구/, `${width}: 기준 칩`);
      assert.deepEqual((await page.locator(".mt-tabs button, .mt-tabs a").allInnerTexts()).map((t) => t.trim()), ["정모", "피드"], `${width}: 탭 정모·피드`);
      assert.equal(await page.locator(".mf-chips .mf-fchip").count(), 6, `${width}: 거르기 6`);
      const cards = page.locator(".mf-list .mf-card");
      const total = await cards.count();
      assert.ok(total >= 8, `${width}: 정모 카드 ${total}`);
      // 가까운 순(기준점에서 km 가 늘어남) · 24시 표기 0 · "처음 환영" 0 · 예시 꼬리표
      const kms = (await page.locator(".mf-list .mf-where b").allInnerTexts()).map(kmOf);
      assert.ok(kms.every((km, i) => i === 0 || km >= kms[i - 1]), `${width}: 가까운 순 ${kms}`);
      const listText = await page.locator(".mf-list").innerText();
      assert.doesNotMatch(listText, /\b(1[3-9]|2[0-3]):[0-5]\d\b/, `${width}: 24시 표기 0`);
      assert.match(listText, /(오전|오후)\s*\d{1,2}:\d{2}/, `${width}: 오전/오후 시각`);
      assert.ok(!(await page.locator("main").innerText()).includes("처음 환영"), `${width}: 처음 환영 0`);
      assert.equal(await page.locator(".mf-list .mf-tag--sample").count(), total, `${width}: 예시 꼬리표`);
      assert.deepEqual(await visiblePrimaries(page), ["정모 열기"], `${width}: 산호 주 버튼은 정모 열기 하나`);
      // 날짜순으로 바꾸기(⑳ 20-M1: 지도 아래 시트 머리에도 같은 단추가 있어 목록 머리의 것을 누름 — 둘은 같은 값)
      const sortBtn = page.locator(".mf-listhead .mf-sort");
      await sortBtn.click();
      assert.match(await sortBtn.innerText(), /날짜순/);
      assert.deepEqual((await page.locator(".mf-sort").allInnerTexts()).map((t) => t.trim()), ["날짜순", "날짜순"], `${width}: 목록 · 시트 정렬 단추 같은 값`);
      await sortBtn.click();

      // PC: 목록과 지도 나란히 · 폰/태블릿: 목록 | 지도
      const wide = width >= 1024;
      const map = page.locator(".mf-mapbox .mm-map");
      if (wide) {
        assert.equal(await page.locator(".mf-seg").isVisible(), false, `${width}: PC 는 목록 | 지도 칸 없음`);
        assert.equal(await map.isVisible(), true, `${width}: PC 지도`);
        assert.ok((await map.boundingBox()).x > (await page.locator(".mf-list").boundingBox()).x, `${width}: 지도는 목록 오른쪽`);
      } else {
        assert.equal(await map.isVisible(), false, `${width}: 목록 보기에선 지도 숨김`);
        await page.locator('.mf-seg button:has-text("지도")').click();
        await map.waitFor();
        assert.equal(await page.locator(".mf-list").isVisible(), false, `${width}: 지도 보기에선 목록 숨김`);
      }
      // ⑳ 20-M1: 멀리서 묶음을 누르면 그 자리로 확대 — 알약(정모 하나)이 보일 때까지
      await page.locator(".mm-hit").first().waitFor();
      for (let i = 0; i < 4 && !(await page.locator('.mm-hit[data-kind="meet"]').count()); i += 1) await page.locator('.mm-hit[data-kind="group"]').first().click();
      const pin = page.locator('.mm-hit[data-kind="meet"]').first();
      await pin.click();
      if (!wide) {
        // ⑳ 20-M1: 핀 → 아래 시트가 반으로 · 그 카드가 맨 위(코랄 테두리)
        await page.locator('.mf-sheet[data-stage="half"] .mf-card').first().waitFor();
        assert.equal(await page.locator(".mf-sheet .mf-card").first().getAttribute("data-on"), "true", `${width}: 시트 맨 위 = 고른 정모`);
        await page.locator('.mf-seg button:has-text("목록")').click();
      }
      assert.equal(await page.locator('.mf-list .mf-card[data-on="true"]').count(), 1, `${width}: 핀 → 그 카드 고름`);

      // 요일 + 시간대 + 페이스: 4번 안(칩 1 · 주말 1 · 오전 1 · 페이스 1) — 시트 안에서 바로 걸림
      await page.locator('.mf-chips .mf-fchip:has-text("요일")').click();
      const sheet = page.locator("dialog.mt-sheet[open]");
      await sheet.waitFor();
      await sheet.locator('.mf-opts--days .mf-opt:has-text("주말")').click();
      await sheet.locator('.mf-opts--times .mf-opt:has-text("오전")').click();
      const mine = sheet.locator(".mf-opts--paces .mf-opt--wide");
      if (await mine.count()) await mine.click(); else await sheet.locator('.mf-opts--paces .mf-opt:has-text("6:30~7:30")').click();
      const shown = Number((await sheet.locator(".ui-btn--primary").innerText()).match(/\d+/)[0]);
      if (width === 390 || width === 1440) await axe(page, `거르기 시트 ${width}`);
      await sheet.locator(".ui-btn--primary").click();
      await sheet.waitFor({ state: "detached" }).catch(() => sheet.waitFor({ state: "hidden" }));
      assert.match(await page.locator(".mf-sum").innerText(), /주말 · 오전/, `${width}: 요약 줄`);
      assert.equal(await page.locator(".mf-list .mf-card").count(), shown, `${width}: 시트 개수 = 목록 개수`);
      for (const card of await page.locator(".mf-list .mf-card").all()) {
        assert.equal(await card.locator(".mf-date").getAttribute("data-weekend"), "true", `${width}: 주말만`);
        assert.match(await card.locator(".mf-date-time").innerText(), /오전/, `${width}: 오전만`);
      }
      // 맞는 정모 0개 → [반경 넓히기][정모 열기]
      await page.locator('.mf-chips .mf-fchip:has-text("반경")').click();
      await sheet.waitFor();
      await sheet.locator('.mf-opts--radius .mf-opt:has-text("5km")').click();
      await sheet.locator('.mf-opts--days .mf-opt:has-text("주말")').click();
      await sheet.locator('.mf-opts--days .mf-opt:has-text("월")').click();
      await sheet.locator('.mf-opts--times .mf-opt:has-text("오전")').click();
      await sheet.locator('.mf-opts--times .mf-opt:has-text("밤")').click();
      await sheet.locator(".ui-btn--primary").click();
      const empty = page.locator(".mf-list .mf-empty");
      await empty.waitFor();
      assert.deepEqual((await empty.locator("button").allInnerTexts()).map((t) => t.trim()), ["반경 넓히기", "정모 열기"], `${width}: 0개 단추 둘`);
      await empty.locator('button:has-text("반경 넓히기")').click();
      assert.match(await page.locator('.mf-chips .mf-fchip:has-text("km")').innerText(), /10km/, `${width}: 반경 5 → 10km`);
      await page.locator(".mf-sum .mf-reset").click();
      assert.equal(await page.locator(".mf-list .mf-card").count(), total, `${width}: 처음대로`);

      // 상세: 장소 · 눈에 띄는 것 · [길찾기] = 네이버 지도 길찾기(핀 자리) · 참석
      await page.locator(".mf-list .mf-card", { hasText: "목요일 저녁 5K" }).locator(".mf-main").click();
      const detail = page.locator("dialog.mt-sheet[open]");
      await detail.waitFor();
      assert.match(await detail.innerText(), /목요일 저녁 5K[\s\S]*평화의공원 난지연못 앞/);
      assert.match(await detail.locator(".mt-maplink--way").getAttribute("href"), /^https:\/\/map\.naver\.com\/p\/directions\/-\/[\d.]+,[\d.]+,/, `${width}: 길찾기 = 네이버 핀`);
      await detail.locator(".ui-btn--primary").click();
      assert.equal(await detail.locator(".mt-att--on").count(), 1, `${width}: 시트 참석함`);
      if (width === 390 || width === 1440) await axe(page, `정모 상세 ${width}`);
      await detail.locator('button[aria-label="닫기"]').click();
      assert.equal(await page.locator("dialog.mt-sheet[open]").count(), 0, `${width}: 시트 닫기`);

      if (width === 1440 || width === 390) {
        // 정모 열기 1단계(장소): 가운데 핀 · 장소 이름 꼭(2~20자 · 없으면 [다음] 못 누름 + 이유 한 줄) · 눈에 띄는 것(30자) · 공공장소만
        await page.locator('.ui-head-actions button:has-text("정모 열기")').click();
        const create = page.locator("dialog.ui-modal[open]");
        await create.locator(".mc1 .pp-map").waitFor();
        assert.match(await create.locator(".mc1-chips").innerText(), /공공장소만/);
        const name = create.getByLabel("장소 이름", { exact: true });
        await name.fill("");
        assert.equal(await create.locator(".mc1-next").isDisabled(), true, "이름 없으면 [다음] 못 누름");
        assert.match(await create.locator("#mc1-name-why").innerText(), /장소 이름 2~20자/);
        await name.fill("망원나들목 앞");
        await create.getByLabel("눈에 띄는 것", { exact: true }).fill("파란 벤치");
        assert.equal(await create.getByLabel("눈에 띄는 것", { exact: true }).getAttribute("maxlength"), "30");
        await create.locator(".mc1-next").click();
        // 2단계: 2주 날짜 타일 · 시각 칩 · 05~22시 · 인원 4~30
        assert.equal(await create.locator(".mt-tile").count(), 14, "날짜 타일 2주");
        await create.locator('input[type="time"]').fill("23:00");
        assert.equal(await create.locator(".ui-btn--primary").isDisabled(), true, "22시 넘으면 못 엶");
        await create.locator('input[type="time"]').fill("");
        await create.locator('.mt-chiprow button:has-text("오후 7")').click();
        await create.locator('.mt-tile[aria-label="12월 9일 수요일"]').click();
        await create.locator('button[aria-label="인원 줄이기"]').click({ clickCount: 10 });
        assert.match(await create.locator(".mt-stepper").innerText(), /4명/, "인원 최소 4");
        assert.match(await create.locator(".mt-create-sum").innerText(), /수 오후 7:00\s*12월 9일 · 3일 뒤/);
        assert.match(await create.locator(".mt-create-sum").innerText(), /망원나들목 앞 · 파란 벤치/);
        if (width === 1440) await axe(page, "정모 열기 1440");
        await create.locator(".ui-btn--primary").click();
        const made = page.locator("dialog.mt-sheet[open]");
        await made.waitFor();
        assert.match(await made.innerText(), /망원나들목 앞 · 파란 벤치/, "연 정모 상세");
        await made.locator('button[aria-label="닫기"]').click();
        assert.equal(await page.locator(".mf-list .mf-card", { hasText: "1/4명" }).count(), 1, "새 정모 카드 1/4명");
      }
      // 피드 탭.
      await page.locator('.mt-tabs button:has-text("피드")').click();
      assert.equal(await page.locator(".mt-feedlist li").count(), 8, `${width}: 피드`);
      assert.match(await page.locator(".mt-feedlist li").first().innerText(), /망원|마포|연남|합정/, `${width}: 피드도 내 동네 글 먼저`);
      await page.locator('.mt-tabs button:has-text("정모")').click();
      if (width === 390 || width === 1440) await axe(page, `모임 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 모임 가로 스크롤(누른 뒤)`);
      await page.screenshot({ path: resolve(outputDir, `meet-${width}.png`), fullPage: true });
    });
  }

  // ── 내 정모(/meet/?mine=1): 참석 · 연 정모만 날짜순 ──
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/?mine=1");
      // 붙는 것(단추에 React 표시)과 ?mine 을 읽은 그림은 다른 때다 — MeetBoard 가 ?mine 을 읽고 그린 뒤 다는 표시를 기다린다.
      await page.waitForFunction(() => document.documentElement.dataset.meetView === "mine");
      assert.equal(await page.evaluate(() => document.documentElement.dataset.meetMine), undefined, `${width}: 붙은 뒤 첫 그림 표시 지움`);
      assert.equal((await page.locator("h1").innerText()).trim(), "내 정모", `${width}: 내 정모 제목`);
      assert.equal(await page.locator(".mf-chips").count(), 0, `${width}: 내 정모엔 거르기 없음`);
      assert.deepEqual((await page.locator(".mf-list .mf-title").allInnerTexts()).map((t) => t.trim()), ["일요일 새벽 8K"], `${width}: 참석한 정모만`);
      assert.equal(await noOverflow(page), true, `${width}: 내 정모 가로 스크롤`);
    });
  }

  // ── 내 위치(§55): 고른 동네가 부산 수영구면 정모·피드·톡방 모두 부산 먼저 ──
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await withPage(width, height, async (page) => {
      await page.context().addInitScript(() => { try { localStorage.setItem("robom:region:v1", "부산 수영구"); } catch {} });
      await open(page, "/meet/");
      await page.waitForFunction(() => /수영구/.test(document.querySelector(".mf-base")?.textContent ?? ""));
      assert.match(await page.locator(".mf-list .mf-card").first().innerText(), /부산|광안리|수영/, `${width}: 부산 정모가 맨 앞`);
      await page.locator('.mt-tabs button:has-text("피드")').click();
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
        // ⑱-19: 따로 뜨는 창 대신 화면 아래 톡 창(자세한 시험은 e2e-page-talk). 다음 시험을 가리지 않게 닫는다.
        let popup = false;
        page.on("popup", () => { popup = true; });
        await row.click();
        const win = page.locator('.tk-dock .tk-win[data-room="mapo-hangang"]');
        await win.waitFor();
        assert.equal(popup, false, `${width}: 따로 뜨는 창 없음`);
        await win.locator('button[aria-label="마포 한강 러너 닫기"]').click();
        await win.waitFor({ state: "detached" });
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
      // [보내기]는 사람처럼 눌러 본다(lib/press-steady): 입력 칸이 blur 돼도 누르는 동안 단추가 그대로 · click 이 단추에.
      await pressSteady(page, page.locator(".mc-send"), { field: input, text: "메일 run.club@example.com 이나 open.kakao.com/o/abc123 으로", label: `${width}: 방 창 보내기` });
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
      // 프리미엄은 통째로 숨김(PREMIUM_VISIBLE=false): 한도 숫자만 있고 프리미엄 글 · 알림 받기 버튼은 없어요.
      assert.equal(await limit.locator(".mc-limit-pm").innerText(), "톡방 3/3", `${width}: 한도 창 숫자`);
      assert.doesNotMatch(await limit.innerText(), /프리미엄|오픈하면 알림 받기/, `${width}: 한도 창에 프리미엄 글 없음`);
      await limit.locator('button[aria-label="닫기"]').click();
      assert.equal(await noOverflow(page), true, `${width}: 방 창 가로 스크롤(누른 뒤)`);
    });
  }
  console.log(`${browserName}: 모임 6개 폭 · 톡방 목록 4개 폭(PC는 따로 뜨는 창) · 방 창 5개 폭(420 창 포함) · 이모티콘 두 번 = 1개 · 넘침 0 · axe 0 · 콘솔 오류 0`);
} finally {
  await browser.close();
  server?.close();
}
