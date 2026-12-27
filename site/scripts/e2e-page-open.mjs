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
import { findForbidden, hiddenMarkers, pendingOver, scanOpenPages, visibleParts } from "./lib/open-scan.mjs";
import { launchPhase, premiumRoutes, premiumVisible, sitemapPremiumVisible } from "./site-routes.mjs";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(siteRoot, "dist", "static");
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_OPEN_PORT ?? 4217);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const SESSION_KEY = (await readFile(new URL("../lib/auth/config.ts", import.meta.url), "utf8")).match(/SESSION_STORAGE_KEY = "([^"]+)"/)[1];

/** 헬스 기록 줄(있던 헬스 화면)을 켰는지. 끈 동안은 줄이 없어야 하고, 켜면 헬스 화면 시험이 그대로 돈다. */
const GYM_LOG_ON = (await readFile(new URL("../components/train-week/parts/gym.tsx", import.meta.url), "utf8")).match(/const GYM_LOG_ON: boolean = (true|false);/)[1] === "true";
/** 22-W1 안내 글(§65-4 · lib/free-notice.ts 와 같은 글자). */
const NOTICE_SRC = await readFile(new URL("../lib/free-notice.ts", import.meta.url), "utf8");
const FREE_NOTICE_LEAD = NOTICE_SRC.match(/FREE_NOTICE_LEAD = "([^"]+)"/)[1];
const FREE_NOTICE_SUB = NOTICE_SRC.match(/FREE_NOTICE_SUB = "([^"]+)"/)[1];
/** 늘 예외(§65-A ①): 운영 화면. */
const EXEMPT = [/^\/admin\//];
/** 22-L1: 이용약관은 고친 약관을 알린 날(data/legal.ts TERMS_22_NOTICE_POSTED)까지만 지금 약관 그대로 둬요(§65-5).
 *  알린 뒤에는 /terms/ 도 막고, 바뀌기 전 약관 접힘(data-legal-prev)만 예외로 빼고 훑어요(§65-A ①). */
const TERMS_22_NOTICE_POSTED = (await readFile(new URL("../data/legal.ts", import.meta.url), "utf8")).match(/export const TERMS_22_NOTICE_POSTED: string \| null = (null|"\d{4}-\d{2}-\d{2}");/)?.[1];
assert.ok(TERMS_22_NOTICE_POSTED, "data/legal.ts 의 TERMS_22_NOTICE_POSTED 줄");
const PREV_TERMS_FOLD = /<details\b[^>]*\bdata-legal-prev\b[^>]*>[\s\S]*?<\/details>/g;
const withoutPrevTerms = (route, html) => (route === "/terms/" ? html.replace(PREV_TERMS_FOLD, "") : html);
/**
 * 다른 묶음이 고칠 쪽(9-8 표). 들어오면 줄을 지운다. 여기 없는 쪽에서 하나라도 찾으면 실패.
 * max = #262 CI(run 48983386917 · chromium · webkit 같음)에서 이 시험이 센 개수. 늘면 실패(줄기만 · "<=") — 줄면 숫자도 줄여 적는다.
 * 대회(22-D1)만 대회 자료가 저절로 늘어 쪽 수가 는다: 늘어난 대회 쪽마다 같은 틀 몫(프리미엄 1 · 링크 1)만 더 허용.
 * 22-L1 줄의 max 는 약관 · 방침을 함께 센 숫자 — 알린 뒤에는 /terms/ 가 빠져 같은 숫자로 더 좁게 막는다.
 */
const OPEN_PENDING = [
  { routes: /^\/races\//, owner: "22-D1 대회 알림(RacesBrowser · race-detail/live)",
    max: { pages: 455, words: { "프리미엄": 456, "사전 체험": 1 }, links: 455, perExtraPage: { words: { "프리미엄": 1 }, links: 1 } } },
  { routes: /^\/meet\//, owner: "22-M1 모임 · 톡 막대(parts · MeetBoard · ChatBoard · meet-preview)",
    max: { pages: 2, words: { "프리미엄": 2, "사전 체험": 2 }, links: 0 } },
  ...(TERMS_22_NOTICE_POSTED === "null"
    ? [{ routes: /^\/(terms|privacy)\/|^\/welcome\/terms\//, owner: "22-L1 약관 · 방침(data/legal.ts) — 약관은 알린 날(TERMS_22_NOTICE_POSTED)까지 지금 약관 그대로",
        max: { pages: 2, words: { "프리미엄": 18, "사전 체험": 6, "11,900": 1, "59,900": 1, "99,000": 1, "129,000": 1 }, links: 3 } }]
    : [{ routes: /^\/privacy\/|^\/welcome\/terms\//, owner: "22-L1 처리방침(#268 · data/legal.ts PRIVACY)",
        max: { pages: 2, words: { "프리미엄": 18, "사전 체험": 6, "11,900": 1, "59,900": 1, "99,000": 1, "129,000": 1 }, links: 3 } }]),
];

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

/** 훈련 · 플랜 · 만들기 · 기록 · 기록 상세 · 오늘 준비도를 390 · 1440 에서 눌러 열어 잠금 흔적 0 · 열린 값이 보이는지. */
async function checkUnlocked(browser) {
  for (const [width, height] of [[390, 844], [1440, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const tab = (name) => page.getByRole("tablist", { name: "훈련" }).getByRole("tab", { name, exact: true }).click();

    // 훈련(네 탭 · 12/20 다섯째 판): 러닝(대회 속도 훈련 #id 상세 페이스 숫자 · 담기) · 근력(헬스 기록 줄을 켰으면 펼쳐서) · 프로그램(고르기 · 등록한 뒤) · 내 플랜. 식단은 없어짐.
    await context.addInitScript(() => { try { if (!localStorage.getItem("robom:me:v1")) localStorage.setItem("robom:me:v1", JSON.stringify({ race: { km: 10, sec: 3120 } })); } catch { /* 없음 */ } });
    assert.equal((await openPage(page, "/train/"))?.status(), 200);
    await auditLocks(page, `${width} /train 러닝`);
    await page.goto("about:blank"); // 같은 쪽의 # 만 바꾸면 새로 불러오지 않아서
    assert.equal((await openPage(page, "/train/#race-pace-run"))?.status(), 200);
    if (width < 768) {
      // 휴대폰(시안 2판 TrainC · TrainD): #id → 러닝 상세(큰 고리 · 순서 줄 · [요일에 넣기] [오늘 하기]) · 근력 목록 · 프로그램 고르기
      const detail = page.locator(".t3d").filter({ visible: true }).first();
      await detail.waitFor();
      assert.match(await detail.innerText(), /대회 페이스[\s\S]*\d:\d\d/, `${width}: 대회 속도 훈련 페이스 숫자`);
      assert.equal(await detail.getByRole("button", { name: "오늘 하기", exact: true }).count(), 1, `${width}: 오늘 하기 버튼`);
      await auditLocks(page, `${width} /train 상세`);
      await detail.getByRole("button", { name: "러닝 목록으로" }).click();
      await tab("근력");
      await page.locator('.t3t-list[aria-label="근력 루틴"] li').first().waitFor();
      await auditLocks(page, `${width} /train 근력`);
      assert.equal(await page.getByRole("tab", { name: "식단" }).count(), 0, `${width}: 식단 탭 없음`);
      await tab("프로그램");
      await page.locator('.t3t-list[aria-label="프로그램"] .t3t-row').first().click();
      await page.waitForTimeout(400);
      await auditLocks(page, `${width} /train 프로그램 고르기`);
    } else {
      const detail = page.locator(".tw-det").filter({ visible: true }).first();
      await detail.waitFor();
      assert.match(await detail.innerText(), /대회 페이스[\s\S]*\d:\d\d/, `${width}: 대회 속도 훈련 페이스 숫자`);
      assert.equal(await detail.getByRole("button", { name: /^(폰|오늘)에 담기$/ }).count(), 1, `${width}: 담기 버튼`);
      await auditLocks(page, `${width} /train 상세`);
      await tab("근력");
      await page.locator(".tw-gym .tw-row").first().waitFor();
      await auditLocks(page, `${width} /train 근력`);
      const gymLog = page.locator("main").getByRole("button", { name: /^헬스 기록/ });
      if (GYM_LOG_ON) {
        await gymLog.click();
        await page.locator(".tr-pgs").waitFor();
        await auditLocks(page, `${width} /train 헬스 기록`);
      } else assert.equal(await gymLog.count(), 0, `${width}: 헬스 기록 줄은 숨김`);
      assert.equal(await page.getByRole("tab", { name: "식단" }).count(), 0, `${width}: 식단 탭 없음`);

      // 프로그램: 고르기(거리 넷 모두 눌러 열림) → 등록한 뒤에도 잠금 없음
      await tab("프로그램");
      for (const name of ["5K", "10K", "하프", "풀코스"]) {
        await page.getByRole("group", { name: "목표 거리" }).getByRole("button", { name, exact: true }).click();
        await auditLocks(page, `${width} /train 프로그램 ${name}`);
        assert.equal(await page.locator("main").getByRole("button", { name: "등록", exact: true }).isEnabled(), true, `${width}: ${name} 등록할 수 있음`);
      }
      await page.locator("main").getByRole("button", { name: "등록", exact: true }).click();
      await page.locator("main").getByRole("button", { name: "그만두기", exact: true }).first().waitFor();
      await auditLocks(page, `${width} /train 등록한 프로그램`);

    }

    // 플랜: 내 플랜 2주 달력
    assert.equal((await openPage(page, "/plan/"))?.status(), 200);
    await auditLocks(page, `${width} /plan`);
    await page.evaluate(() => localStorage.removeItem("robom:plan:v2")); // 아래는 플랜이 없는 때부터 본다

    // 옛 플랜 만들기는 훈련 › 프로그램으로 넘기므로(e2e-page-plan 이 봄) 넘김만 멈추고 남겨 둔 화면을 잰다.
    await page.addInitScript({ content: "window.__robomStay = true;" });
    // 맞춤 플랜 만들기 · 저장 창(이 기기에 플랜이 있어야 "지금 플랜과 바꾸기" 창이 떠서 먼저 한 번 저장)
    assert.equal((await openPage(page, "/plan/new/"))?.status(), 200);
    await auditLocks(page, `${width} /plan/new`);
    await page.locator('.pn-acts button:has-text("저장하기")').click();
    await page.waitForURL(/\/plan\/$/);
    assert.equal((await openPage(page, "/plan/new/"))?.status(), 200);
    await page.locator(".pn-quota").waitFor();
    await page.locator('.pn-acts button:has-text("저장하기")').click();
    await page.locator("dialog[open]").waitFor();
    await auditLocks(page, `${width} /plan/new 저장 창`, "dialog[open]");
    await page.keyboard.press("Escape");

    // 기록: 이 기기 기록 화면(옛 기록 › 분석 탭은 ⑱-7 에서 없어짐)
    assert.equal((await openPage(page, "/log/"))?.status(), 200);
    await auditLocks(page, `${width} /log`);

    // 기록 상세: 더 깊이 칸 없음 · 자세 점수 바로 보임
    assert.equal((await openPage(page, "/log/2026-12-03-tempo/"))?.status(), 200);
    await auditLocks(page, `${width} /log 상세`, ".lgd-cols, .ins-fs, .ins-cp");
    await auditLocks(page, `${width} /log 상세 본문`);
    // 오늘(시안 2판 TodayA): 본문 전체. 날씨가 그려진 뒤에 봐요(잠긴 칸 · 흐림 카드가 없어야 함).
    assert.equal((await openPage(page, "/today/"))?.status(), 200);
    await page.locator(".t3-hero").first().waitFor();
    await auditLocks(page, `${width} /today`);

    // 내 정보: 본문 전체. 실력 카드(잠겼을 때 "예상 기록 · 프리미엄 전용" 흐림 카드이던 자리)가 뜬 뒤에 봐요.
    assert.equal((await openPage(page, "/me/#me-passport"))?.status(), 200); // 폰은 [배지]를 펼친 주소로(시안 2판 FrameA — 접힌 채로는 카드가 안 보임)
    await page.locator(".ins-skill").first().waitFor();
    await auditLocks(page, `${width} /me`);

    assert.deepEqual(errors, [], `${width}: 쪽 오류`);
    await context.close();
  }
  console.log("  22-P1: 390·1440 · 훈련(러닝·대회 속도 훈련 상세·근력·프로그램 넷) · 플랜 · 만들기 저장 창 · 기록 · 기록 상세(본문 · 기록 카드 칸) · 오늘 본문 · 내 정보 본문 — 잠금 흔적 0");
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
  const { failures, tally } = scanOpenPages(pages.map(({ route, html }) => ({ route, html: withoutPrevTerms(route, html) })), { exempt: EXEMPT, pending: OPEN_PENDING });
  // 접힘을 뺀 글만 훑으니, 접힘 안의 가린 부품 표시는 따로 본다(22-W0: 어느 쪽에도 없어야 함).
  for (const fold of pages.find((item) => item.route === "/terms/")?.html.match(PREV_TERMS_FOLD) ?? []) {
    for (const marker of hiddenMarkers(fold)) failures.push(`/terms/(바뀌기 전 약관 접힘): ${marker}`);
  }
  if (tally.size) {
    console.log("다른 묶음 몫(적어 둔 개수보다 늘면 실패 · 그 묶음이 들어오면 OPEN_PENDING 줄을 지움):");
    for (const [owner, row] of tally) console.log(`  ${owner}: ${row.pages}쪽 · ${Object.entries(row.words).map(([w, n]) => `${w} ${n}`).join(" · ")}${row.links ? ` · 링크 ${row.links}` : ""}`);
  }
  const grown = OPEN_PENDING.flatMap((row) => tally.has(row.owner) ? pendingOver(row.owner, tally.get(row.owner), row.max) : []);
  assert.deepEqual(grown, [], `open: 다른 묶음 몫의 프리미엄 글 · 값 · 링크가 늘었음(줄기만)\n${grown.join("\n")}`);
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
  // 22-W1(§65-10 ⑤): 안내 글은 내 정보 · 설정에만(글자 그대로) · 계정 · 안내 쪽에 "유료 · 30일 전 · 나중에 바뀔" 0.
  //   러닝 코스 쪽의 "유료"는 주차 · 시설 요금(상품 이야기가 아님)이라 이 눈에서 뺀다 — 약관 · 처리방침은 §65-4 예외.
  const textOf = (html) => visibleParts(html).map((part) => part.text).join(" ");
  const withLead = pages.filter(({ html }) => textOf(html).includes(FREE_NOTICE_LEAD)).map(({ route }) => route);
  assert.deepEqual(withLead, ["/me/", "/settings/"], "안내 글은 내 정보 · 설정에만");
  for (const route of ["/me/", "/settings/"]) assert.ok(textOf(pages.find((item) => item.route === route).html).includes(FREE_NOTICE_SUB), `${route} 아랫줄`);
  const LATER = /유료|30일 전|나중에 .*바뀔/;
  const accountish = pages.filter(({ route }) => /^\/(|today|me|settings|help|support|account\/delete|login|welcome)\/?$/.test(route) || route === "/");
  assert.ok(accountish.length >= 8, `계정 · 안내 쪽 ${accountish.length}`);
  const later = accountish.filter(({ html }) => LATER.test(textOf(html))).map(({ route }) => route);
  assert.deepEqual(later, [], `open: 계정 · 안내 쪽에 유료 · 30일 전 글이 남음\n${later.join("\n")}`);
  // 고객센터 "이용 한도가 있나요?"(약관 제13 · 14조가 가리키는 글): 정모 · 톡방 · 크루방 숫자가 첫 HTML 에 있다.
  const help = textOf(pages.find((item) => item.route === "/help/").html);
  for (const text of ["로봄은 무료인가요?", "이용 한도가 있나요?", "동시에 여는 정모", "들어갈 수 있는 톡방", "운영할 수 있는 크루방", "공식 동네방은 한도 밖"]) assert.ok(help.includes(text), `/help/: ${text}`);
  // 약관 알림 줄(#271 TERMS_22_NOTICE): 알린 뒤에는 첫 화면 · 오늘에만 한 줄 → /terms/ · 알리기 전에는 어디에도 없음 · ㉒ 금지 낱말 0.
  const bandOf = (html) => html.match(/<p class="tn-band"[\s\S]*?<\/p>/)?.[0] ?? null;
  const withBand = pages.filter(({ html }) => bandOf(html)).map(({ route }) => route);
  assert.deepEqual(withBand, TERMS_22_NOTICE_POSTED === "null" ? [] : ["/", "/today/"], "약관 알림 줄 자리");
  for (const route of withBand) {
    const band = bandOf(pages.find((item) => item.route === route).html);
    assert.match(band, /href="\/terms\/"/, `${route} 알림 줄 → /terms/`);
    assert.match(textOf(band), /^\d{4}년 \d{1,2}월 \d{1,2}일부터 로그인한 뒤에 볼 수 있어요$/, `${route} 알림 줄 글`);
    assert.doesNotMatch(textOf(band), /유료|30일|결제|환불|할인/, `${route} 알림 줄 금지 낱말`);
    assert.deepEqual(findForbidden(visibleParts(band)), [], `${route} 알림 줄 프리미엄 글 0`);
  }
  console.log(`open e2e(22-W1): 약관 알림 줄 ${withBand.join(" · ") || "없음"}`);
  console.log(`open e2e(22-W1): 안내 글 ${withLead.join(" · ")} · 계정 · 안내 쪽 ${accountish.length}개 유료 · 30일 전 0 · 고객센터 두 질문`);
} else {
  // paid: 옛 화면이 그대로(§65-10 ⑧).
  const premium = pages.find((item) => item.route === "/premium/")?.html ?? "";
  for (const text of ["11,900", "59,900", "99,000", "129,000", "결제 후 7일 안 전액 환불"]) assert.ok(premium.includes(text), `paid: /premium/ ${text}`);
  assert.doesNotMatch(premium, /<meta name="robots" content="noindex/, "paid: /premium/ 검색 허용");
  assert.ok(pages.find((item) => item.route === "/races/")?.html.includes('class="sh-pm"'), "paid: 머리줄 프리미엄 버튼");
  // 22-W1: paid 에는 "모든 기능 무료" 안내 글 · 이용 안내 칸 · 두 질문이 없다(옛 화면 그대로).
  for (const { route, html } of pages) assert.ok(!html.includes(FREE_NOTICE_LEAD), `paid: ${route} 안내 글 없음`);
  assert.ok(!pages.find((item) => item.route === "/settings/")?.html.includes('id="st-usage"'), "paid: 이용 안내 칸 없음");
  console.log("open e2e(paid): /premium/ 값 · 환불 · 머리줄 버튼 그대로 · 안내 글 0");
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
    // 약관 알림 줄 높이(폰 390): 한 줄 · 누르는 곳 44px 안에서 가장 낮게(오늘 화면 높이에 더해짐).
    if (TERMS_22_NOTICE_POSTED !== "null") {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
      const page = await context.newPage();
      for (const path of ["/", "/today/"]) {
        await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
        const box = await page.locator(".tn-band").boundingBox();
        assert.ok(box, `${path} 알림 줄 보임`);
        assert.ok(box.height <= 44.5, `${path} 알림 줄 높이 ${box.height}px(390 · 한 줄 44px 이하)`);
        console.log(`  ${path} 약관 알림 줄 390 높이 ${Math.round(box.height)}px`);
      }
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
    // 태블릿 폭(앱 안 웹 화면 960dp): 머리줄 프리미엄 버튼(.sh-pm)은 CSS 로 767 이하에서만 숨겨져 768 이상(태블릿)에서 보였다.
    // open 에서는 아예 그리지 않는다 — 손님 / · 회원 /today/ 를 보통 브라우저와 앱 웹 화면(UA RobomApp/)으로 연다.
    const APP_UA = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Safari/537.36 RobomApp/57";
    const MEMBER = { signedIn: true, provider: "google", nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
    for (const userAgent of [undefined, APP_UA]) {
      for (const [path, member] of [["/", false], ["/today/", true]]) {
        const label = `960 ${userAgent ? "앱 웹 화면" : "브라우저"} ${path}(${member ? "회원" : "손님"})`;
        const context = await browser.newContext({ viewport: { width: 960, height: 1400 }, reducedMotion: "reduce", ...(userAgent ? { userAgent } : {}) });
        await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
        await context.route(/\/weather-data\/kma\/\d+-\d+\.json$/, (route) => route.fulfill({ status: 503, body: "" }));
        if (member) await context.addInitScript((seed) => { window.__robomAuthMock = seed; }, MEMBER);
        const page = await context.newPage();
        await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
        await page.locator("main h1").first().waitFor({ timeout: 20000 });
        if (member) await page.waitForFunction(() => !document.querySelector('main [role="status"][aria-busy="true"]'), null, { timeout: 20000 });
        assert.equal(page.url(), `${baseUrl}${path}`, `${label}: 그 쪽에 머묾`);
        assert.equal(await page.locator(".sh-pm").count(), 0, `${label}: 머리줄 프리미엄 버튼 0`);
        assert.equal(await page.locator('a[href^="/premium"]:visible, a[href^="/refund"]:visible').count(), 0, `${label}: 보이는 프리미엄 · 환불 링크 0`);
        // 틀(머리줄 · 왼쪽 메뉴 · 아래 메뉴 · 손님 윗줄)은 어디서나 0. 쪽 글은 / 는 0, /today/ 는 여기서 틀만 본다(쪽 글은 1 정적 훑기 · 3 잠금 풀기 눈이 본다).
        const shellText = await page.locator(".sh-top, .sh-side, .sh-tabs, .pub-nav").evaluateAll((nodes) => nodes.map((node) => node.innerText).join("\n"));
        assert.doesNotMatch(shellText, /프리미엄|사전\s*체험|곧\s*오픈|오픈하면\s*알림/, `${label}: 틀에 프리미엄 글 0`);
        if (!member) assert.doesNotMatch(await page.locator("body").innerText(), /프리미엄/, `${label}: 보이는 글 프리미엄 0`);
        console.log(`  ${label}: 머리줄 버튼 0 · 링크 0 · 틀 글 0`);
        await context.close();
      }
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
    // paid: 태블릿 폭(960)에서 머리줄 프리미엄 버튼이 보인다(768 이상).
    const tablet = await browser.newContext({ viewport: { width: 960, height: 1400 }, reducedMotion: "reduce" });
    const tabletPage = await tablet.newPage();
    await tabletPage.goto(`${baseUrl}/races/`, { waitUntil: "domcontentloaded" });
    await tabletPage.locator(".sh-pm").waitFor({ state: "visible", timeout: 10000 });
    await tablet.close();
  }
} finally {
  await browser.close();
  server?.close();
}
console.log(`open e2e(${launchPhase}): 통과`);
