// 러닝 도구(/tools/**, 대개편 11b)를 실제 정적 결과(dist/static)에서 브라우저로 연다.
// 1) 모음 쪽 12칸 → 도구 쪽마다 200 · 제목 · axe 0 · 가로 넘침 0(1440·390)
// 2) 페이스 계산기: 하프 1:45:00 → 4:59, 새로 고쳐도 기억, 주소에 값(공유) · 받은 주소로 열면 그 값 · 분 75 → 빨간 한 줄(말없이 안 바꿈)
// 3) 마일 설정이면 /mi · 4) 기록 예측·훈련 페이스·심박·구간표·물젤·러닝머신·더위·트랙·케이던스·칼로리 대표값(tools-spec 검산)
// 5) 몸무게·나이는 주소에 없음 · 6) [공유] 누르면 실제로 복사된 뒤에만 "복사했어요" · 7) 회원(가짜 로그인)도 로그인 안내 없이 같은 화면
// 먼저 `npm run build && node scripts/prerender-static.mjs`. BROWSER=webkit 로 웹킷. E2E_TOOLS_PORT 로 포트.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const isWebkit = process.env.BROWSER === "webkit";
const engine = isWebkit ? webkit : chromium;
const port = Number(process.env.E2E_TOOLS_PORT ?? 4197);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const toolsSource = await readFile(new URL("../components/tools/tools.ts", import.meta.url), "utf8");
const TOOL_PAGES = [...toolsSource.matchAll(/href: "(\/tools\/[a-z-]+\/)"/g)].map((match) => match[1]);
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await engine.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];

async function contextFor({ width = 390, height = 844, seed, display } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
  if (seed) await context.addInitScript((value) => { window.__robomAuthMock = value; }, seed);
  if (display) await context.addInitScript((value) => { try { localStorage.setItem("robom:display:v1", value); } catch { /* 없음 */ } }, JSON.stringify(display));
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED|Load failed/i.test(text)) return;
    errors.push(`${page.url()}: ${text}`);
  });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  return { context, page };
}

/** 쪽을 열고 화면이 살아날 때까지(하이드레이션 + 도구가 기억·주소를 읽은 뒤). */
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200, `${path} 200`);
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
  if (path.startsWith("/tools/") && path !== "/tools/") await page.waitForFunction(() => { const box = document.querySelector(".tl-tool input"); return Boolean(box) && Object.keys(box).some((key) => key.startsWith("__react")); });
  await page.waitForTimeout(150);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
const result = (page) => page.locator(".tl-result").first().innerText();
/** 이름표(aria-label)로 칸을 찾아 넣는다. */
async function fill(page, label, value) {
  const box = page.getByLabel(label, { exact: true }).first();
  await box.fill(value);
}
async function radio(page, group, name) {
  await page.getByRole("radiogroup", { name: group }).getByRole("radio", { name, exact: true }).click();
}

try {
  // 1) 모음 쪽 + 도구 쪽 전부(1440·390): 200 · h1 · 넘침 0 · axe 0 · 쪽마다 검색 설명
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    const { context, page } = await contextFor({ width, height });
    await open(page, "/tools/");
    const cards = await page.locator(".tl-grid a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    assert.ok(cards.length >= 12, `${width} 모음 칸 ${cards.length}`);
    for (const href of TOOL_PAGES) assert.ok(cards.includes(href), `${width} 모음 → ${href}`);
    assert.equal(await noOverflow(page), true, `/tools/ ${width} 넘침`);
    await axe(page, `/tools/ ${width}`);
    for (const path of TOOL_PAGES) {
      await open(page, path);
      assert.ok((await page.locator("h1").innerText()).trim().length > 1, `${path} 제목`);
      assert.ok((await page.locator('meta[name="description"]').getAttribute("content")).length > 40, `${path} 검색 설명`);
      assert.equal(await page.locator(".tl-how summary").count(), 1, `${path} 어떻게 계산했나요`);
      assert.equal(await page.locator(".tl-wait").count(), 0, `${path} 기본값으로 바로 결과`);
      assert.equal(await page.locator("text=플랜에 반영").count(), 0, `${path} 가짜 [플랜에 반영] 없음`);
      assert.equal(await noOverflow(page), true, `${path} ${width} 넘침`);
      await axe(page, `${path} ${width}`);
    }
    await context.close();
  }

  // 2) 페이스 계산기: 계산 · 기억 · 주소 · 받은 주소 · 틀린 값
  {
    const { context, page } = await contextFor();
    await open(page, "/tools/pace/");
    await radio(page, "거리", "하프");
    await fill(page, "기록 시간", "1");
    await fill(page, "기록 분", "45");
    await fill(page, "기록 초", "0");
    assert.match(await result(page), /4:59/, "하프 1:45:00 → 4:59");
    await page.waitForFunction(() => location.search.includes("t=1:45:00"));
    assert.match(page.url(), /d=half/, "주소에 거리");
    await page.goto(`${baseUrl}/tools/pace/`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('[aria-label="기록 분"]')?.value === "45");
    assert.match(await result(page), /4:59/, "새로 고쳐도 하프 1:45:00 기억");
    assert.equal(await page.getByRole("radio", { name: "하프", exact: true }).getAttribute("aria-checked"), "true", "하프 기억");
    // 거리를 바꿔도 넣은 값(페이스)은 지킨다(12/9: 5K 로 바꾸면 기본 25:00 으로 돌아가던 것)
    await radio(page, "거리", "10K");
    assert.match(await result(page), /4:59/, "10K 로 바꿔도 같은 페이스");
    // 분 75 → 말없이 바꾸지 않고 빨간 한 줄 + 결과는 기다림
    await fill(page, "기록 분", "75");
    assert.match(await page.locator(".tl-msg[role=alert]").first().innerText(), /0~59/);
    assert.equal(await page.locator('[aria-label="기록 분"]').inputValue(), "75", "75 를 그대로 둠");
    await page.locator(".tl-wait").waitFor();
    // 페이스 → 기록
    await radio(page, "무엇을 알고 싶나요", "페이스 → 기록");
    await radio(page, "거리", "풀");
    await fill(page, "페이스 분", "5");
    await fill(page, "페이스 초", "0");
    assert.match(await result(page), /3:30:59/, "풀 5:00 → 3:30:59");
    await context.close();

    // 받은 주소로 열기(새 브라우저 · 기억 없음)
    const fresh = await contextFor({ width: 1440, height: 1000 });
    await open(fresh.page, "/tools/pace/?d=10k&m=time&t=50:00");
    assert.match(await result(fresh.page), /5:00/, "공유 주소 10K 50:00 → 5:00");
    assert.match(await result(fresh.page), /12\.0/, "시속 12.0");
    await fresh.context.close();
  }

  // 3) 마일 설정: 10K 50:00 → 8:03/mi, 표의 거리·구간표도 마일
  {
    const { context, page } = await contextFor({ display: { unit: "mile", pace: "per", weekStart: "mon", clock: "ampm", coach: "bom", outfit: "fit" } });
    await open(page, "/tools/pace/?d=10k&m=time&t=50:00");
    const text = await result(page);
    assert.match(text, /8:03/, "마일 페이스");
    assert.match(text, /\/mi/, "/mi 단위");
    assert.match(text, /mph/, "시속 mph");
    await open(page, "/tools/splits/?d=10k&t=50:00&s=0");
    assert.match(await page.locator(".tl-table").first().innerText(), /1mi[\s\S]*8:03/, "구간표 1마일마다");
    await context.close();
  }

  // 4) 도구마다 대표값(tools-spec 검산)
  {
    const { context, page } = await contextFor({ width: 1440, height: 1000 });
    const checks = [
      ["/tools/predict/?d=10k&t=50:00&x=half", /1:50:19~1:50:52/],
      ["/tools/predict/?d=10k&t=50:00&x=full", /3:49:34~3:50:01/],
      ["/tools/vdot/?d=10k&t=50:00", /40\.0/],
      ["/tools/splits/?d=half&t=2:00:00&s=0", /5:41/],
      ["/tools/fuel/?t=4:00:00&g=25&r=45", /6\s*개/],
      ["/tools/treadmill/?v=12", /5:00/],
      ["/tools/heat/?p=5:00&c=28&h=50", /5:12~5:24/],
      ["/tools/heat/?p=5:00&c=33&h=50", /쉬어 가요/],
      ["/tools/convert/?p=4:00", /1:36/],
      ["/tools/cadence/?p=6:00&c=165", /1\.01/],
    ];
    for (const [path, pattern] of checks) {
      await open(page, path);
      assert.match(await result(page), pattern, path);
    }
    await open(page, "/tools/vdot/?d=10k&t=50:00");
    assert.match(await page.locator(".tl-table").innerText(), /5:06[\s\S]*4:40[\s\S]*4:25/, "역치·인터벌·반복");
    // 심박: 40세 · 안정 60 → 2구간 132~144 · 나이·심박은 주소에 없음
    await open(page, "/tools/heart-rate/");
    await fill(page, "나이", "40");
    await fill(page, "안정 심박", "60");
    assert.match(await result(page), /132~144/);
    assert.equal(new URL(page.url()).search, "", "심박 쪽 주소에 값 없음");
    assert.equal(await page.locator(".tl-share").count(), 0, "심박은 공유 버튼 없음");
    // 칼로리: 60kg · 10K · 1:00:00 → 663, 몸무게는 주소에 없음
    await open(page, "/tools/calorie/?d=10k&t=1:00:00");
    await fill(page, "몸무게", "60");
    assert.match(await result(page), /663/);
    await page.waitForTimeout(200);
    assert.doesNotMatch(page.url(), /kg=/, "몸무게는 주소에 없음");
    // 이어지는 도구: 기록 예측 → 구간표(값을 들고 감)
    await open(page, "/tools/predict/?d=10k&t=50:00&x=half");
    await page.getByRole("link", { name: /이 기록으로 구간표 만들기/ }).click();
    await page.waitForURL(/\/tools\/splits\/?\?d=half&t=1:50:52/);
    await context.close();
  }

  // 5) [공유]: 실제로 복사된 뒤에만 "복사했어요"(크로미움은 클립보드 허락, 웹킷은 막히면 주소 칸)
  {
    const { context, page } = await contextFor({ width: 1440, height: 1000 });
    if (!isWebkit) await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseUrl });
    await open(page, "/tools/splits/?d=full&t=4:00:00&s=1");
    await page.getByRole("button", { name: "공유" }).click();
    const note = page.locator(".tl-share-note");
    await note.waitFor({ state: "visible" });
    if (!isWebkit) {
      assert.match(await note.innerText(), /복사했어요/);
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      assert.match(copied, /\/tools\/splits\/?\?d=full&t=4:00:00&s=1$/, "복사한 주소");
    } else {
      const text = await note.innerText();
      if (/복사했어요/.test(text)) assert.ok(true);
      else assert.match(await page.locator(".tl-share-url").inputValue(), /\/tools\/splits\/?\?d=full&t=4:00:00&s=1$/, "복사가 막히면 주소를 보여 줌");
    }
    await context.close();
  }

  // 6) 회원(가짜 로그인): 로그인 안내 없이 같은 도구, 예시 러너 글 없음
  {
    const { context, page } = await contextFor({ seed: MEMBER });
    await open(page, "/tools/predict/?d=10k&t=50:00&x=half");
    await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready").catch(() => {});
    assert.equal(await page.locator(".mb-login-first").count(), 0, "회원 로그인 안내 없음");
    assert.match(await result(page), /1:50:19~1:50:52/);
    assert.doesNotMatch(await page.locator("main").innerText(), /피리|352개/, "예시 러너 없음");
    await context.close();
  }

  assert.deepEqual(errors, [], "console errors");
  console.log(`tools e2e(${isWebkit ? "webkit" : "chromium"}): 모음 + 도구 ${TOOL_PAGES.length}쪽 × 1440·390 axe 0 · 넘침 0 · 기억·공유·마일·오류·회원 — 통과`);
} finally {
  await browser.close();
  server?.close();
}
