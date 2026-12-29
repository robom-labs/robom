// 모임(/meet/)·톡방 목록(/meet/chat/)·방 창(/meet/chat/room/)을 정적 결과(dist/static)에서 브라우저로 확인한다(§55).
// 시안 2판 MeetA~D(정모 목록 · 상세 참석 · 만들기 · 피드 · 모임 찾기 · 모임 쪽) · 내 정모, 톡방 목록 → 따로 뜨는 방 창(폰은 같은 탭), 이모티콘 두 번 = 1개, 참석 버튼 색 규칙, 나쁜 말 막기, 전화번호 가림,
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

const noOverflow = async (page) => { // 넘치면 어느 칸이 오른쪽 끝을 넘는지 함께 찍는다(리눅스 CI 에서만 넘칠 때 원인 찾기)
  const [ok, who] = await page.evaluate(() => { const d = document.documentElement; const W = d.clientWidth; if (d.scrollWidth <= W + 1) return [true, []];
    return [false, [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > W + 1).slice(0, 8).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join(".")} ${Math.round(e.getBoundingClientRect().left)}~${Math.round(e.getBoundingClientRect().right)} ${getComputedStyle(e).position}`)]; });
  if (!ok) console.error(`가로 넘침 ${page.url()} ${page.viewportSize().width}: ${who.join(" | ")}`);
  return ok;
};
/** 시안 2판 MeetC: 방 머리의 단추가 보이면(넓은 창) 그것, 아니면 ⋯ → 아래 판 줄. */
async function viaMore(page, direct, label) {
  const button = page.locator(direct).filter({ visible: true });
  if (await button.count()) return button.first().click();
  await page.locator(".t3k-dots").filter({ visible: true }).first().click();
  await page.locator(`.t3k-sheet-row:has-text("${label}")`).click();
}

async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
// ready: 붙었는지(hydration) 볼 단추. 만 19세 잠김 화면은 본문에 단추가 없어 윗줄 단추로 본다.
/** 방 정보(참여자) 열기: 시안 2판 MeetC 는 머리줄 ⋯ → 「참여자」, 몰래 모드 머리줄은 「정보」 단추. */
async function openInfo(page) {
  const dots = page.locator(".t3k-dots").first();
  if (await dots.isVisible()) { await dots.click(); await page.locator('.t3k-sheet-row:has-text("참여자")').click(); }
  else await page.locator(".mc-infobtn").first().click();
}
async function open(page, path, { ready = "main button" } = {}) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction((selector) => { const button = document.querySelector(selector); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); }, ready);
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
  return response;
}
const visiblePrimaries = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden").map((el) => el.textContent.trim() || (el.getAttribute("aria-label") ?? "")));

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
  // ── 모임 = 시안 2판 MeetA(정모 목록) · MeetB(만들기) · MeetD(피드 · 모임 찾기 · 모임 쪽) ──
  for (const [width, height] of [[1440, 1000], [1024, 768], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/");
      assert.equal(await noOverflow(page), true, `${width}: 모임 가로 스크롤`);
      assert.equal(await page.locator(".sh-preview").isVisible(), true, `${width}: 미리 보기 띠`);
      assert.deepEqual((await page.locator(".mt-tabs button, .mt-tabs a").allInnerTexts()).map((t) => t.replace(/\d+/g, "").trim()).filter((t) => t !== "게시판"), ["정모", "톡", "피드"], `${width}: 탭 정모 · 톡 · (게시판 스위치) · 피드`);
      const rows = page.locator(".m3-list .m3-row");
      assert.ok((await rows.count()) >= 4, `${width}: 정모 줄 ${await rows.count()}`);
      const listText = await page.locator(".m3-list").innerText();
      assert.doesNotMatch(listText, /\b(1[3-9]|2[0-3]):[0-5]\d\b/, `${width}: 24시 표기 0`);
      assert.match(listText, /(오전|오후)\s*\d{1,2}:\d{2}/, `${width}: 오전/오후 시각`);
      assert.match(listText, /이번 주/, `${width}: 이번 주 묶음`);
      if (width === 1440 || width === 390) await axe(page, `정모 목록 ${width}`);
      // 정모 상세: PC 넓은 폭은 목록 옆에 늘 펼침(PcD) · 그 밖은 온 화면(MeetA) → [참석] ↔ [참석 빼기]
      if (width >= 1180) {
        assert.equal(await page.locator(".m3-page[data-inline]").count(), 1, `${width}: 목록 옆 상세`);
      } else {
        await rows.first().click();
        const detail = page.locator('.m3-page[role="dialog"]');
        await detail.waitFor();
        const go = detail.locator(".m3-go");
        const before = (await go.innerText()).trim();
        await go.click();
        assert.notEqual((await go.innerText()).trim(), before, `${width}: 참석 누르면 바뀜`);
        await go.click();
        assert.equal((await go.innerText()).trim(), before, `${width}: 다시 누르면 처음대로`);
        await detail.locator(".m3-back").click();
        await detail.waitFor({ state: "detached" });
      }
      // 정모 만들기(MeetB): 판이 열리고 닫힘
      await page.locator(".m3-make").first().click();
      const make = page.locator("dialog.ui-modal[open] .mk-form");
      await make.waitFor();
      await make.locator(".mk-card").first().click(); // 날짜 칸 → 아래 판
      await page.locator(".mk-sheet").waitFor();
      if (width === 390) await axe(page, "정모 만들기 390");
      await page.locator(".mk-x").click();
      await page.locator(".mk-sheet").waitFor({ state: "detached" });
      await page.keyboard.press("Escape");
      await make.waitFor({ state: "detached" });
      await page.screenshot({ path: resolve(outputDir, `meet-list-${width}.png`) });
    });
  }

  // ── 피드(MeetD): 카드 · 좋아요 · 피드에 올리기(한마디 · 공개) · 내 글 ⋯ 고치기/지우기 + 되돌리기 ──
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/");
      await page.locator('.mt-tabs button:has-text("피드")').click();
      const cards = page.locator(".f3-list > .f3-card");
      await cards.first().waitFor();
      const total = await cards.count();
      assert.ok(total >= 4, `${width}: 피드 카드 ${total}`);
      assert.match(await cards.first().locator(".f3-km").innerText(), /\d/, `${width}: 큰 거리 숫자`);
      assert.equal(await cards.first().locator("svg.f3-route").count(), 1, `${width}: 작은 길 그림`);
      const like = cards.first().locator(".f3-like");
      const n0 = Number((await like.innerText()).replace(/\D/g, "") || 0);
      await like.click();
      assert.equal(await like.getAttribute("aria-pressed"), "true", `${width}: 좋아요 켬`);
      assert.equal(Number((await like.innerText()).replace(/\D/g, "")), n0 + 1, `${width}: 좋아요 +1`);
      await like.click();
      await page.locator('.m3-make:has-text("피드에 올리기")').click();
      const write = page.locator('.f3-write[role="dialog"]');
      await write.waitFor();
      await write.locator("#f3-text").fill("한강 바람 좋았어요");
      await write.locator('[role="radio"]:has-text("모임")').click();
      assert.equal(await write.locator('[role="radio"][aria-checked="true"]').innerText(), "모임", `${width}: 공개 모임`);
      if (width === 390) await axe(page, "피드에 올리기 390");
      await write.locator(".f3-go").click();
      await write.waitFor({ state: "detached" });
      assert.equal(await cards.count(), total + 1, `${width}: 올린 글 한 장 더`);
      assert.match(await cards.first().locator(".f3-text").innerText(), /한강 바람 좋았어요/, `${width}: 내 글이 맨 위`);
      assert.match(await cards.first().locator(".f3-who small").innerText(), /모임/, `${width}: 공개 모임 표시`);
      await cards.first().locator('button[aria-label="내 글 더 보기"]').click();
      await page.locator('.f3-pop [role="menuitem"]:has-text("고치기")').click();
      await write.waitFor();
      assert.equal(await write.locator("#f3-text").inputValue(), "한강 바람 좋았어요", `${width}: 고치기 = 쓴 글 그대로`);
      await write.locator("#f3-text").fill("바람 잔잔");
      await write.locator(".f3-go").click();
      assert.match(await cards.first().locator(".f3-text").innerText(), /바람 잔잔/, `${width}: 고친 글`);
      await cards.first().locator('button[aria-label="내 글 더 보기"]').click();
      await page.locator('.f3-pop [role="menuitem"]:has-text("지우기")').click();
      assert.equal(await cards.count(), total, `${width}: 지움`);
      await page.locator('.f3-toast button:has-text("되돌리기")').click();
      assert.equal(await cards.count(), total + 1, `${width}: 되돌림`);
      assert.equal(await noOverflow(page), true, `${width}: 피드 가로 스크롤`);
    });
  }

  // ── 모임 찾기 · 모임 쪽(MeetD) ──
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/?find=1");
      const find = page.locator('.m3-page[aria-label="모임 찾기"]');
      await find.waitFor();
      const items = find.locator(".cr-list li");
      assert.equal(await items.count(), 3, `${width}: 가까운 모임 셋`);
      assert.equal(await find.locator(".cr-map").count(), 1, `${width}: 모임 지도`);
      const first = items.filter({ has: page.locator('.cr-join[aria-pressed="false"]') }).first();
      const name = (await first.locator(".cr-name b").innerText()).trim();
      const out = items.filter({ hasText: name }).first(); // 누른 뒤에도 같은 줄(눌림 조건으로 다시 찾지 않게)
      await out.locator(".cr-join").click();
      assert.equal(await out.locator(".cr-join").getAttribute("aria-pressed"), "true", `${width}: 들어감`);
      assert.match(await page.locator(".cr-toast").innerText(), new RegExp(`${name}에 들어갔어요`), `${width}: 들어갔어요 알림`);
      await page.locator('.cr-toast button:has-text("되돌리기")').click();
      assert.equal(await out.locator(".cr-join").getAttribute("aria-pressed"), "false", `${width}: 되돌리면 처음대로`);
      if (width === 390) await axe(page, "모임 찾기 390");
      // 들어간 모임 쪽: ⋯ 알림 끄기 · 모임 나가기(묻고)
      // 모임 찾기에는 안 든 모임만 있어요 → 방금 그 모임에 다시 들어가 그 쪽을 열어요.
      await out.locator(".cr-join").click();
      const inside = out;
      const room = (await inside.locator(".cr-name b").innerText()).trim();
      await inside.locator(".cr-name").click();
      const crew = page.locator(`.m3-page[aria-label="${room}"]`);
      await crew.waitFor();
      assert.equal((await crew.locator(".cr-h").innerText()).trim(), room, `${width}: 모임 이름`);
      assert.ok((await crew.locator(".cr-people > *").count()) >= 3, `${width}: 사람들 사진`);
      await crew.locator('button[aria-label="모임 더 보기"]').click();
      await crew.locator('[role="menuitem"]:has-text("알림 끄기")').click();
      assert.equal(await page.evaluate(() => (localStorage.getItem("robom.talk.quiet.v1") ?? "").length > 2), true, `${width}: 알림 끈 방 기억`);
      await crew.locator('button[aria-label="모임 더 보기"]').click();
      await crew.locator('[role="menuitem"]:has-text("모임 나가기")').click();
      const ask = page.locator('[role="alertdialog"]');
      assert.match(await ask.innerText(), /모임에서 나갈까요/);
      await ask.locator('button:has-text("나가기")').click();
      assert.equal(await crew.locator('.m3-go:has-text("들어가기")').count(), 1, `${width}: 나가면 들어가기`);
      if (width === 390) await axe(page, "모임 쪽 390");
      assert.equal(await noOverflow(page), true, `${width}: 모임 찾기 가로 스크롤`);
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


  // ── 내 위치(§55): 고른 동네가 부산 수영구면 피드 · 톡 찾기 모두 부산 먼저 ──
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await withPage(width, height, async (page) => {
      await page.context().addInitScript(() => { try { localStorage.setItem("robom:region:v1", "부산 수영구"); } catch {} });
      await open(page, "/meet/");
      await page.locator('.mt-tabs button:has-text("피드")').click();
      await page.waitForFunction(() => /광안/.test(document.querySelector(".f3-list > .f3-card")?.textContent ?? ""));
      await open(page, "/meet/chat/");
      await page.locator("#mc-find").fill("러너");
      assert.match(await page.locator(".t3k").innerText(), /광안리 새벽 러너/, `${width}: 찾은 방에 부산 방`);
      assert.equal(await noOverflow(page), true, `${width}: 부산 기준 가로 스크롤`);
    });
  }

  // ── 톡(시안 2판 MeetC): 정모 · 톡 · 게시판 · 피드 탭, 검색 + 방 만들기, 내 방 줄(사진 · 마지막 말 · 시각 · 안 읽은 수). 방을 누르면 PC 는 아래 톡 창, 폰은 같은 탭. ──
  for (const [width, height] of [[1440, 1000], [1024, 768], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/chat/");
      const phone = width < 768;
      assert.equal(await noOverflow(page), true, `${width}: 톡 목록 가로 스크롤`);
      assert.equal((await page.locator('.mt-tabs a[aria-current="page"]').innerText()).replace(/\d+/g, "").trim(), "톡", `${width}: 톡 탭 켜짐`);
      assert.equal((await page.locator(".mt-tabs .mt-badge").innerText()).trim(), "16", `${width}: 톡 탭 안 읽은 16`);
      assert.equal(await page.locator(".t3k-list .t3k-row").count() >= 2, true, `${width}: 내 톡방 줄`);
      assert.equal(await page.locator(".mc-info, .mc-chat").count(), 0, `${width}: 목록에는 대화 칸 없음`);
      const mapo = page.locator(".t3k-row", { hasText: "마포 한강 러너" });
      assert.equal((await mapo.locator(".t3k-badge").innerText()).trim(), "12");
      if (!phone) {
        let popup = false;
        page.on("popup", () => { popup = true; });
        await mapo.locator(".t3k-row-in").click();
        const win = page.locator('.tk-dock .tk-win[data-room="mapo-hangang"]');
        await win.waitFor();
        assert.equal(popup, false, `${width}: 따로 뜨는 창 없음`);
        await win.locator('button[aria-label="마포 한강 러너 닫기"]').click();
        await win.waitFor({ state: "detached" });
        assert.equal(await mapo.locator(".t3k-badge").count(), 0, `${width}: 연 방은 읽음`);
      } else {
        await Promise.all([page.waitForURL(/\/meet\/chat\/room\/\?room=mapo-hangang$/), mapo.locator(".t3k-row-in").click()]);
        await open(page, "/meet/chat/");
      }
      await page.locator("#mc-find").fill("광안리");
      assert.equal(await page.locator(".t3k-row", { hasText: "광안리 새벽 러너" }).count(), 1, `${width}: 검색`);
      await page.locator("#mc-find").fill("");
      if (width === 1440 || width === 390) await axe(page, `톡 목록 ${width}`);
      // 방 만들기(+): 안전 규칙만 · 만들면 내 방에 들어옴
      await page.locator('.t3k-new[aria-label="방 만들기"]').click();
      const crew = page.locator("dialog.ui-modal[open]");
      assert.equal(await crew.locator(".mc-conds").count(), 0, `${width}: 크루방 만들기 조건 꺼짐`);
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
      assert.equal(await page.locator(".t3k-list .t3k-row", { hasText: "망원 토요 새벽런" }).count(), 1, `${width}: 목록에 새 방`);
      assert.equal(await noOverflow(page), true, `${width}: 톡 목록 가로 스크롤(누른 뒤)`);
      await page.screenshot({ path: resolve(outputDir, `chat-list-${width}.png`), fullPage: true });
    });
  }

  // ── 방 창(§55): 공통 틀 없이 꽉 찬 대화, 화면 전체 스크롤(마지막 말부터) · 머리줄은 위 · 입력줄은 아래에 붙음. ──
  const atBottom = (page) => page.evaluate(() => { const box = document.scrollingElement; return box.scrollHeight - box.scrollTop - box.clientHeight < 4; });
  for (const [width, height] of [[420, 760], [1440, 1000], [834, 1112], [390, 844], [360, 800]]) {
    await withPage(width, height, async (page) => {
      const room = (id, query = "") => open(page, `/meet/chat/room/?room=${id}${query}`, { ready: ".t3k-dots, .mc-infobtn" });
      await room("mapo-hangang");
      await page.waitForFunction(() => document.querySelector("#mc-room-name")?.textContent === "마포 한강 러너");
      const vis = (sel) => page.locator(sel).first().isVisible();
      assert.equal(await noOverflow(page), true, `${width}: 방 창 가로 스크롤`);
      assert.equal(await page.locator(".sh-side, .sh-tabs, .sh-top").count(), 0, `${width}: 공통 틀 없음`);
      assert.deepEqual(await visiblePrimaries(page), ["보내기"], `${width}: 산호 주 버튼은 보내기 하나`);
      assert.equal(await page.locator(".mc-pin .mt-att").evaluate((el) => { const probe = document.createElement("i"); probe.style.color = "var(--card)"; el.after(probe); const card = getComputedStyle(probe).color; probe.remove(); return getComputedStyle(el).backgroundColor === card; }), true, `${width}: 다음 정모 띠 참석은 테두리`);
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
        await openInfo(page);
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
        // 시안 2판 MeetC: 머리 ⋯ → 아래 판 [대화 검색]
await viaMore(page, ".mc-findbtn", "대화 검색");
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
        const stealthSet = async () => { await viaMore(page, ".mc-stealthbtn", "몰래 모드"); const dlg = page.locator("dialog.ui-modal[open]"); await dlg.waitFor(); return dlg; };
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
      await openInfo(page);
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
      if (!(await vis(".mc-info"))) await openInfo(page);
      await page.screenshot({ path: resolve(outputDir, `room-${width}.png`), fullPage: false });

      // 나가기 확인 → 같은 탭이면 톡방 목록으로, 그 방이 빠지고 1개 참여.
      await page.locator('.mc-info button:has-text("나가기")').click();
      const leave = page.locator('.t3k-ask-wrap [role="alertdialog"]'); // 시안 2판 MeetC: 묻는 판 「방에서 나갈까요」
      assert.match(await leave.locator("h2").innerText(), /방에서 나갈까요/);
      await Promise.all([page.waitForURL(/\/meet\/chat\/$/), leave.locator('.m3-ask-yes').click()]);
      // 목록은 미리 그린 HTML(처음 2개)로 먼저 뜨고, 붙은 뒤 이 브라우저에 둔 "들어간 방"으로 바뀐다.
      await page.waitForFunction(() => document.querySelectorAll(".t3k-list .t3k-row").length === 1, null, { timeout: 10_000 });
      assert.equal(await page.locator(".t3k-list .t3k-row", { hasText: "마포 한강 러너" }).count(), 0, `${width}: 나간 방`);
      // 시안 2판 MeetC: 목록에 한도 막대 없음(한도는 넘칠 때 창으로, 아래 한도 창 시험).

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
