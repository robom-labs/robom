// ㉒ 22-W0(REVISION §65-3 · §65-10 ① ②): "전부 무료 오픈" 스위치(lib/site.ts LAUNCH_PHASE)를 빌드 결과(dist/static)에서 본다.
//   open(기본): 모든 쪽의 보이는 곳(글 · alt · aria · title · 탭 제목 · 검색 설명)에 프리미엄 낱말 · 값 0, 사이트맵 0, /premium/ · /refund/ 로 가는 링크 0,
//               /premium/ · /refund/ 는 noindex + 곧바로 넘김(손님 → / · 회원 → /today/ · 환불 → /help/), 넘기기 전 화면 = 로봄 러너 + [오늘로 가기] 하나.
//   notice: open 과 같음(한도가 open 과 같아 가림). paid(NEXT_PUBLIC_LAUNCH_PHASE=paid 로 빌드): 옛 프리미엄 화면 · 머리줄 버튼이 그대로 나옴.
// 예외(§65-A ①): /admin/. 다른 묶음이 고칠 쪽(OPEN_PENDING)은 찾은 것을 보여 주되 막지 않는다 — 그 묶음이 들어오면 줄을 지운다(줄기만).
// 22-P1(§65-1): 훈련 · 플랜 · 기록 · 분석 · 오늘 · 내 정보는 이제 막는 쪽이에요. 브라우저로도 눌러 열어 잠금 흔적(자물쇠 · 흐림 · 잠긴 카드 · 남은 n/3) 0 을 봐요(3번).
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { findForbidden, premiumLinks, visibleParts } from "./lib/open-scan.mjs";
import { launchPhase, premiumRoutes, premiumVisible, sitemapPremiumVisible } from "./site-routes.mjs";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(siteRoot, "dist", "static");
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_OPEN_PORT ?? 4217);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const SESSION_KEY = (await readFile(new URL("../lib/auth/config.ts", import.meta.url), "utf8")).match(/SESSION_STORAGE_KEY = "([^"]+)"/)[1];

/** 늘 예외(§65-A ①): 운영 화면. */
const EXEMPT = [/^\/admin\//];
/** 다른 묶음이 고칠 쪽(9-8 표). 들어오면 줄을 지운다. 여기 없는 쪽에서 하나라도 찾으면 실패. */
const OPEN_PENDING = [
  { routes: /^\/races\//, owner: "22-D1 대회 알림(RacesBrowser · race-detail/live)" },
  { routes: /^\/meet\//, owner: "22-M1 모임 · 톡 막대(parts · MeetBoard · ChatBoard · meet-preview)" },
  { routes: /^\/(terms|privacy)\/|^\/welcome\/terms\//, owner: "22-L1 약관 · 방침(data/legal.ts)" },
];
const pendingOf = (route) => OPEN_PENDING.find((item) => item.routes.test(route));

// ── 22-P1 잠금 풀기: 브라우저로 눌러 열어 보는 눈(open 만) ──
/** 잠금 흔적: 자물쇠 그림(IconLock 의 몸통 사각형) · 흐린 칸 · 잠긴 카드 · 잠금 칩 · 사전 체험 버튼 · 견주기 줄 */
const LOCK_SELECTORS = [
  'svg rect[x="5"][y="10.5"][width="14"][height="10"]',
  ".ui-locked", ".ui-locked-value", ".ui-pchip", ".ins-locked", ".ins-blur", ".ins-tasting", ".ins-unlock",
  "[data-locked]", ".tr-lock", ".tr-locked-t", ".tr-pglk", ".lg-wlock", ".lg-hrlock", ".lgd-deep", ".plan-quota", ".plan-adj-cmp", ".plan-adj-more", ".pn-swap-more",
];
/** 막는 글: 프리미엄 낱말 + 한도 글 "남은 n/3" · "n개까지 무료"(대회까지 남은 주 같은 보통 글은 괜찮아요). */
const LOCK_WORDS = /사전 체험|프리미엄|곧 오픈|오픈하면 알림|남은 \d+\s*\/\s*\d+|\d+개까지 무료|무료 맞춤 플랜/;

async function openPage(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const button = document.querySelector("main button"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  return response;
}
/** 본문(scope) 안 잠금 흔적 수 · 막는 글(글자 · aria-label · alt · title). */
async function auditLocks(page, name, scope = "main") {
  const found = await page.evaluate(({ scope, selectors }) => {
    const roots = [...document.querySelectorAll(scope)];
    const hits = selectors.map((sel) => [sel, roots.reduce((n, root) => n + root.querySelectorAll(sel).length + (root.matches(sel) ? 1 : 0), 0)]).filter(([, n]) => n > 0);
    const text = roots.map((root) => [root.innerText, ...[...root.querySelectorAll("[aria-label],[alt],[title]")].map((el) => `${el.getAttribute("aria-label") ?? ""} ${el.getAttribute("alt") ?? ""} ${el.getAttribute("title") ?? ""}`)].join("\n")).join("\n");
    return { hits, text, roots: roots.length };
  }, { scope, selectors: LOCK_SELECTORS });
  assert.ok(found.roots > 0, `${name}: ${scope} 있음`);
  assert.deepEqual(found.hits, [], `${name}: 잠금 흔적 ${JSON.stringify(found.hits)}`);
  const word = found.text.match(LOCK_WORDS);
  assert.equal(word, null, `${name}: 막는 글 "${word?.[0]}"`);
}

/** 훈련 · 플랜 · 만들기 · 기록 › 분석 · 기록 상세 · 오늘 준비도를 390 · 1440 에서 눌러 열어 잠금 흔적 0 · 열린 값이 보이는지. */
async function checkUnlocked(browser) {
  for (const [width, height] of [[390, 844], [1440, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const tab = (name) => page.locator(`.tr-tabs .ui-seg button:has-text("${name}")`).click();

    // 훈련: 러닝(잠긴 카드 0 · 대회 속도 훈련 페이스 숫자 보임) · 헬스(긴 프로그램 줄 없음) · 식단
    assert.equal((await openPage(page, "/train/"))?.status(), 200);
    await auditLocks(page, `${width} /train 러닝`);
    await page.locator('.tr-card:has(.tr-card-pick:text-is("레이스 페이스런")) .tr-card-pick').click();
    const sheet = page.locator("dialog.tr-sheet[open]");
    await sheet.waitFor();
    assert.match(await sheet.locator(".tr-steps").innerText(), /\d:\d\d/, `${width}: 대회 속도 훈련 페이스 숫자`);
    assert.match(await sheet.locator(".ui-btn--primary").innerText(), /내 플랜에 넣기/, `${width}: 플랜에 넣기 버튼`);
    await auditLocks(page, `${width} /train 자세히 보기`, "dialog.tr-sheet[open]");
    await sheet.locator('button[aria-label="설명 닫기"]').click();
    await tab("헬스");
    await page.locator(".tr-pgs").waitFor();
    await auditLocks(page, `${width} /train 헬스`);
    await tab("식단");
    await auditLocks(page, `${width} /train 식단`);

    // 플랜: 진행 중 플랜 3장 · 대회 맞춤 값 · 헬스 고르기(주차표 있는 6개)
    assert.equal((await openPage(page, "/plan/"))?.status(), 200);
    await auditLocks(page, `${width} /plan`);
    assert.equal(await page.locator(".plan-pcard").count(), 3, `${width}: 진행 중 플랜 여러 개`);
    await page.locator(".plan-pcard").nth(1).click();
    await page.locator(".plan-race-weeks").waitFor();
    await auditLocks(page, `${width} /plan 대회 맞춤`);
    assert.match(await page.locator(".plan-race-foot").innerText(), /지금 예상 \d/, `${width}: 대회 예상 기록 보임`);
    await page.locator('.plan-gfilters .ui-chip:has-text("헬스")').click();
    assert.equal(await page.locator(".plan-gcard").count(), 6, `${width}: 주차표가 있는 헬스 6개만`);
    await auditLocks(page, `${width} /plan 헬스 고르기`);

    // 맞춤 플랜 만들기 · 저장 창
    assert.equal((await openPage(page, "/plan/new/"))?.status(), 200);
    await auditLocks(page, `${width} /plan/new`);
    await page.locator('.pn-acts button:has-text("저장하기")').click();
    await page.locator("dialog[open]").waitFor();
    await auditLocks(page, `${width} /plan/new 저장 창`, "dialog[open]");
    await page.keyboard.press("Escape");

    // 기록 › 분석: 12주 모두 · 흐림 0 · 분석 더 보기까지
    assert.equal((await openPage(page, "/log/#analysis"))?.status(), 200);
    await page.locator(".lg-weeks").waitFor();
    assert.equal(await page.locator("button.lg-wcol").count(), 12, `${width}: 주간 거리 12주 모두 누를 수 있음`);
    await page.locator(".ins-more-btn").click();
    await auditLocks(page, `${width} /log 분석`);
    assert.ok(await page.locator(".ins-pred li").count() >= 3, `${width}: 예측 여러 거리`);

    // 기록 상세: 더 깊이 칸 없음 · 자세 점수 바로 보임
    assert.equal((await openPage(page, "/log/2026-12-03-tempo/"))?.status(), 200);
    await auditLocks(page, `${width} /log 상세`, ".lgd-cols, .ins-fs, .ins-cp");

    // 오늘: 준비도 칩 · 한 줄(이 묶음 칸만)
    assert.equal((await openPage(page, "/today/"))?.status(), 200);
    if (await page.locator(".ins-rd, .ins-rdl").count()) await auditLocks(page, `${width} /today 준비도`, ".ins-rd, .ins-rdl");

    assert.deepEqual(errors, [], `${width}: 쪽 오류`);
    await context.close();
  }
  console.log("  22-P1: 390·1440 · 훈련(러닝·자세히·헬스·식단) · 플랜(대회 맞춤·헬스 6) · 만들기 저장 창 · 분석 12주 · 기록 상세 · 오늘 준비도 — 잠금 흔적 0");
}

async function builtPages() {
  const found = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) { if (entry.name !== "assets") await walk(full); continue; }
      if (entry.name !== "index.html" && entry.name !== "404.html") continue;
      const html = await readFile(full, "utf8");
      if (!html.includes('<script id="_R_">')) continue; // public/ 안 손으로 만든 HTML 은 사이트 쪽이 아니다
      const rel = relative(staticDir, dirname(full)).split("\\").join("/");
      found.push({ route: entry.name === "404.html" ? "/404.html" : rel ? `/${rel}/` : "/", html });
    }
  }
  await walk(staticDir);
  return found.sort((a, b) => a.route.localeCompare(b.route));
}

console.log(`open e2e: 단계 ${launchPhase} · 프리미엄 ${premiumVisible ? "보임" : "가림"}`);
const pages = await builtPages();
assert.ok(pages.length > 100, `빌드된 쪽이 너무 적음: ${pages.length}`);
const sitemap = await readFile(join(staticDir, "sitemap.xml"), "utf8");
for (const path of premiumRoutes) {
  const inSitemap = sitemap.includes(`https://robom.kr${path}<`);
  if (path === "/premium/") assert.equal(inSitemap, sitemapPremiumVisible, `사이트맵 ${path}`);
  else assert.equal(inSitemap, false, `사이트맵 ${path}(늘 뺌)`);
}

// ── 1. 정적 결과 훑기 ──
if (!premiumVisible) {
  const failures = [];
  const pending = new Map();
  for (const { route, html } of pages) {
    if (EXEMPT.some((re) => re.test(route))) continue;
    const hits = findForbidden(visibleParts(html));
    const links = premiumLinks(html);
    // 22-W0 이 가린 부품은 어느 쪽에도 없어야 한다(다른 묶음 쪽 포함): 머리줄 버튼 · 프리미엄 칩 · 가린 값.
    for (const marker of ['class="sh-pm"', 'class="ui-pchip"', 'aria-label="프리미엄 전용 값"', 'class="ui-locked-value"']) {
      if (html.includes(marker) && !(marker.includes("ui-locked") && pendingOf(route))) failures.push(`${route}: ${marker}`);
    }
    if (!hits.length && !links.length) continue;
    const owner = pendingOf(route);
    if (owner) {
      const row = pending.get(owner.owner) ?? { pages: 0, words: new Map(), links: 0 };
      row.pages += 1;
      row.links += links.length;
      for (const hit of hits) row.words.set(hit.word, (row.words.get(hit.word) ?? 0) + 1);
      pending.set(owner.owner, row);
      continue;
    }
    for (const hit of hits.slice(0, 5)) failures.push(`${route}: "${hit.word}" (${hit.where}) … ${hit.near}`);
    for (const link of links) failures.push(`${route}: ${link} 로 가는 링크`);
  }
  if (pending.size) {
    console.log("다른 묶음 몫(막지 않음 · 그 묶음이 들어오면 OPEN_PENDING 줄을 지움):");
    for (const [owner, row] of pending) console.log(`  ${owner}: ${row.pages}쪽 · ${[...row.words].map(([w, n]) => `${w} ${n}`).join(" · ")}${row.links ? ` · 링크 ${row.links}` : ""}`);
  }
  assert.deepEqual(failures, [], `open: 보이는 곳에 프리미엄 글 · 값 · 링크가 남음\n${failures.join("\n")}`);
  // 넘기는 쪽 자체: noindex · 값 0 · 글 0(로봄 러너 + 오늘로 가기).
  for (const path of premiumRoutes) {
    const html = pages.find((item) => item.route === path)?.html;
    assert.ok(html, `${path} 구움`);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, `${path} noindex`);
    assert.match(html, /location\.replace\(/, `${path} 넘김 스크립트`);
    assert.doesNotMatch(html.replace(/<script\b[\s\S]*?<\/script>/g, ""), /11,900|59,900|99,000|129,000|7일 안 전액 환불/, `${path} 값 글 없음`);
  }
  console.log(`open e2e: 정적 ${pages.length}쪽 훑음 · 막는 쪽 찾은 것 0 · 사이트맵 0 · 링크 0`);
} else {
  // paid: 옛 화면이 그대로(§65-10 ⑧).
  const premium = pages.find((item) => item.route === "/premium/")?.html ?? "";
  for (const text of ["11,900", "59,900", "99,000", "129,000", "결제 후 7일 안 전액 환불"]) assert.ok(premium.includes(text), `paid: /premium/ ${text}`);
  assert.doesNotMatch(premium, /<meta name="robots" content="noindex/, "paid: /premium/ 검색 허용");
  assert.ok(pages.find((item) => item.route === "/races/")?.html.includes('class="sh-pm"'), "paid: 머리줄 프리미엄 버튼");
  console.log("open e2e(paid): /premium/ 값 · 환불 · 머리줄 버튼 그대로");
}

// ── 2. 브라우저: 넘김(open) 또는 옛 화면(paid) · 3. 잠금 풀기(open) ──
const server = externalBase ? null : await startStaticServer({ port });
const browser = await engine.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
try {
  if (!premiumVisible) {
    for (const [path, member, want] of [["/premium/", false, "/"], ["/premium/", true, "/today/"], ["/refund/", false, "/help/"], ["/refund/", true, "/help/"]]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
      if (member) await context.addInitScript(([key]) => { try { window.localStorage.setItem(key, "{}"); } catch { /* 저장 막힘 */ } }, [SESSION_KEY]);
      const page = await context.newPage();
      const started = Date.now();
      await page.goto(`${baseUrl}${path}`, { waitUntil: "commit" });
      await page.waitForURL(`${baseUrl}${want}`, { timeout: 5000 });
      const ms = Date.now() - started;
      console.log(`  ${path} (${member ? "회원" : "손님"}) → ${want} ${ms}ms`);
      await context.close();
    }
    // 넘기기 전 화면(스크립트가 꺼진 브라우저 · 글자 맞춤 검사와 같은 눈): 로봄 러너 + [오늘로 가기] 하나, 글 없음.
    for (const [width, height] of [[1440, 1000], [390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
      await context.addInitScript({ content: "window.__robomStay = true;" });
      const page = await context.newPage();
      for (const path of premiumRoutes) {
        const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
        assert.equal(response?.status(), 200, `${path} 200`);
        await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
        assert.equal(page.url(), `${baseUrl}${path}`, `${path}: 멈춤 표시가 있으면 넘기지 않음`);
        assert.equal(await page.title(), "로봄", `${path} 탭 제목`);
        const main = page.locator("main#main");
        assert.equal(await main.locator("h1 img[alt='로봄']").count(), 1, `${path} 로봄 러너`);
        assert.equal(await main.locator("a").count(), 1, `${path} 누를 것 하나`);
        assert.equal(await main.locator("a").getAttribute("href"), "/today/", `${path} 오늘로 가기`);
        assert.equal((await main.innerText()).trim(), "오늘로 가기", `${path} 글 없음`);
        assert.equal(await page.locator("body").evaluate((body) => body.scrollWidth <= document.documentElement.clientWidth + 1), true, `${path} ${width} 가로 넘침`);
        await page.addScriptTag({ content: axeSource });
        const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 3).map((node) => node.target) })));
        assert.deepEqual(violations, [], `${path} ${width} 접근성: ${JSON.stringify(violations)}`);
      }
      await context.close();
    }
    // ── 3. 22-P1 잠금 풀기(브라우저로 눌러 열어 봄) ──
    await checkUnlocked(browser);
  } else {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/premium/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    assert.equal(page.url(), `${baseUrl}/premium/`, "paid: /premium/ 에 머묾");
    assert.match(await page.locator("main").innerText(), /59,900/, "paid: 값 보임");
    await context.close();
  }
} finally {
  await browser.close();
  server?.close();
}
console.log(`open e2e(${launchPhase}): 통과`);
