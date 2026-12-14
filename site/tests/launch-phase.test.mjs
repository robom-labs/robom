// ㉒ 22-W0(REVISION §65-3 · §65-10 ① ⑧): "전부 무료 오픈" 스위치 하나(lib/site.ts LAUNCH_PHASE)로 프리미엄을 통째로 가리고,
// paid 로 돌리면 옛 화면이 그대로 나오는지 두 갈래를 다 본다. 빌드 없이 돈다: 단계마다 새 node 를 띄워 빌드 값(NEXT_PUBLIC_LAUNCH_PHASE)을 바꿔 넣는다.
// 쪽 전체(빌드 결과)는 rendered-html · misc-pages · me-settings 시험과 scripts/e2e-page-open.mjs 가 같은 갈래로 본다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
import { findForbidden, hiddenMarkers, pendingOver, premiumLinks, scanOpenPages, visibleParts } from "../scripts/lib/open-scan.mjs";

register("./support/ts-resolve.mjs", import.meta.url);

const SITE = fileURLToPath(new URL("..", import.meta.url));
const at = (path) => pathToFileURL(`${SITE}${path}`).href;
const src = (path) => readFileSync(`${SITE}${path}`, "utf8");
/** 부품 그리기(.tsx)는 react · esbuild 가 깔려 있을 때만(npm ci 뒤). */
const CAN_RENDER = existsSync(`${SITE}node_modules/react-dom/server.js`) && existsSync(`${SITE}node_modules/esbuild/package.json`);

/** 단계 하나로 새 node 를 띄워 모듈을 불러온 결과(JSON)를 받는다. */
function inPhase(phase) {
  const code = `
    import { register } from "node:module";
    register(${JSON.stringify(at("tests/support/ts-resolve.mjs"))});
    ${CAN_RENDER ? `register(${JSON.stringify(at("tests/support/tsx-load.mjs"))});` : ""}
    const site = await import(${JSON.stringify(at("lib/site.ts"))});
    const faq = await import(${JSON.stringify(at("app/help/faq.ts"))});
    const routes = await import(${JSON.stringify(at("scripts/site-routes.mjs"))});
    const launch = await import(${JSON.stringify(at("lib/launch.ts"))});
    const out = {
      phase: site.LAUNCH_PHASE, visible: site.PREMIUM_VISIBLE, premiumOpen: site.PREMIUM_OPEN,
      prices: site.PREMIUM_PLANS.map((plan) => plan.price), limits: { ...site.PREMIUM_LIMITS }, tasteLimit: site.TASTE_LIMIT, tasteRows: site.TASTE_ROWS.length,
      faqCats: faq.FAQ_CATS, faqIds: faq.FAQS.map((item) => item.id), faqText: faq.FAQS.map((item) => item.q + " " + item.a + " " + (item.link?.label ?? "") + " " + (item.link?.href ?? "")).join("\\n"),
      keywords: faq.FAQ_KEYWORDS, routesPhase: routes.launchPhase, routesVisible: routes.premiumVisible, skip: routes.sitemapSkipRoutes,
      redirectMeta: launch.launchRedirectMeta("/premium/"),
    };
    ${CAN_RENDER ? `
    const { createElement: h } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const chip = await import(${JSON.stringify(at("components/ui/Chip.tsx"))});
    const nav = await import(${JSON.stringify(at("components/shell/nav.tsx"))});
    out.chip = renderToStaticMarkup(h(chip.PremiumChip));
    out.locked = renderToStaticMarkup(h(chip.LockedValue, null, "4:55"));
    out.lockedPlain = renderToStaticMarkup(h(chip.LockedValue, { chip: false }, "90 → 80분"));
    out.navExtra = nav.NAV_EXTRA.map((item) => item.href);
    out.navAll = nav.NAV_ALL.map((item) => item.href);
    const premiumPage = await import(${JSON.stringify(at("app/premium/page.tsx"))});
    const premiumRoot = premiumPage.default();
    out.premiumRoot = typeof premiumRoot.type === "function" ? premiumRoot.type.name : String(premiumRoot.type);
    out.premiumRobots = premiumPage.metadata.robots ?? null;
    out.premiumHtml = renderToStaticMarkup(premiumRoot);` : ""}
    process.stdout.write(JSON.stringify(out));
  `;
  const env = { ...process.env, NEXT_PUBLIC_LAUNCH_PHASE: phase };
  const stdout = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { cwd: SITE, env, encoding: "utf8" });
  return JSON.parse(stdout);
}

const open = inPhase("");
const paid = inPhase("paid");
const notice = inPhase("notice");

test("스위치: 기본은 open · 모르는 값은 기본으로 · PREMIUM_VISIBLE = paid 일 때만", async () => {
  const site = await import("../lib/site.ts");
  assert.match(src("lib/site.ts"), /export const LAUNCH_PHASE: LaunchPhase = pickLaunchPhase\(process\.env\.NEXT_PUBLIC_LAUNCH_PHASE, "open"\);/, "저장소 기본값 open");
  assert.match(src("lib/site.ts"), /export const PREMIUM_VISIBLE = LAUNCH_PHASE === "paid";/);
  assert.deepEqual(["open", "notice", "paid", "", "PAID", " notice ", "free", undefined].map((raw) => site.pickLaunchPhase(raw)), ["open", "notice", "paid", "open", "paid", "notice", "open", "open"]);
  assert.equal(site.pickLaunchPhase("x", "paid"), "paid", "fallback");
  assert.deepEqual(site.LAUNCH_PHASES.map(site.premiumVisibleIn), [false, false, true]);
  assert.equal(site.LAUNCH_PHASE, site.pickLaunchPhase(process.env.NEXT_PUBLIC_LAUNCH_PHASE));
  assert.equal(open.phase, "open");
  assert.equal(open.visible, false);
  assert.equal(paid.phase, "paid");
  assert.equal(paid.visible, true);
  assert.equal(notice.phase, "notice");
  assert.equal(notice.visible, false, "notice 는 한도가 open 과 같아 가림");
  assert.equal(notice.routesPhase, "notice");
  assert.equal(notice.routesVisible, false);
  // 빌드 묶음에 process.env 가 남지 않게 vite 가 빈 값이라도 넣는다.
  assert.match(src("vite.config.ts"), /process\.env\.NEXT_PUBLIC_LAUNCH_PHASE \?\?= "";/);
});

test("값은 그대로: PREMIUM_OPEN · PREMIUM_PLANS · PREMIUM_LIMITS · TASTE_ROWS · TASTE_LIMIT 은 두 갈래에서 같다(지우지 않음)", () => {
  for (const phase of [open, paid]) {
    assert.equal(phase.premiumOpen, false);
    assert.deepEqual(phase.prices, [11900, 59900, 99000]);
    assert.deepEqual(phase.limits, { chatRooms: 30, crewRoomsOwned: 5, meetupsHosting: 7, activePlans: 5, raceAlerts: 30, savedWorkouts: 100, placeRequests: 5 });
    assert.equal(phase.tasteLimit, 3);
    assert.equal(phase.tasteRows, 18);
  }
});

test("사이트맵 · 길 목록: 단계를 빌드와 같은 규칙으로 읽고, open 이면 /premium/ 을 사이트맵에서 뺀다", () => {
  assert.equal(open.routesPhase, "open");
  assert.equal(open.routesVisible, false);
  assert.equal(paid.routesPhase, "paid");
  assert.equal(paid.routesVisible, true);
  // 사이트맵 파일은 저장소에 든 것 하나 — 기본 단계(open)를 따른다(시험용 paid 빌드도 빌드 앞 확인을 지난다).
  for (const phase of [open, paid]) assert.ok(phase.skip.includes("/premium/") && phase.skip.includes("/refund/"), "/premium/ · /refund/ 사이트맵 제외");
  assert.ok(!src("public/sitemap.xml").includes("https://robom.kr/premium/"), "public/sitemap.xml 에 /premium/ 없음");
  assert.ok(!src("public/sitemap.xml").includes("https://robom.kr/refund/"), "public/sitemap.xml 에 /refund/ 없음");
});

test("고객센터: open 은 프리미엄·결제 · 환불 두 묶음과 프리미엄 숫자 답을 숨기고, paid 는 옛 목록 그대로", async () => {
  assert.deepEqual(open.faqCats, ["계정·로그인", "기록·기기 연결", "훈련·플랜", "대회·장소", "모임·신고"]);
  assert.deepEqual(paid.faqCats, ["계정·로그인", "기록·기기 연결", "훈련·플랜", "프리미엄·결제", "환불", "대회·장소", "모임·신고"]);
  assert.deepEqual(findForbidden([{ where: "faq", text: open.faqText }]), [], "open: 질문 · 답 · 링크에 프리미엄 글 · 값 없음");
  assert.ok(!/\/premium\/|\/refund\/|결제|환불|할인/.test(open.faqText), "open: 결제 · 환불 · 할인 말 · 링크 없음");
  for (const id of ["p1", "p2", "p3", "p4", "p5", "r1", "r2", "r3", "m4"]) assert.ok(!open.faqIds.includes(id), `open: ${id} 숨김`);
  assert.deepEqual(open.keywords, ["워치", "플랜", "톡방", "탈퇴"]);
  // paid = 예전 그대로(값 · 환불 · 숫자 답).
  assert.deepEqual(paid.keywords, ["환불", "워치", "해지", "플랜", "톡방", "탈퇴"]);
  for (const text of ["월 11,900원", "연 59,900원", "평생 99,000원", "결제 후 7일 안 전액 환불", "프리미엄은 매주 내 기록에 맞춰 조정", "무료 3개 · 프리미엄 30개"]) assert.ok(paid.faqText.includes(text), `paid: ${text}`);
  // 22-W1: open 맨 앞에 "로봄은 무료인가요?" · "이용 한도가 있나요?"(f1 · f2) — 숨긴 9개 대신 2개(tests/free-notice.test.mjs 가 글을 봄).
  assert.deepEqual(open.faqIds.slice(0, 2), ["f1", "f2"]);
  assert.equal(paid.faqIds.length, open.faqIds.length + 9 - 2);
  // faqFor(true) = 숨기기 전 목록과 같다(지우지 않음).
  const faq = await import("../app/help/faq.ts");
  assert.deepEqual(faq.faqFor(true).faqs.map((item) => item.id), paid.faqIds);
  assert.deepEqual(faq.faqFor(false).faqs.map((item) => item.id), open.faqIds);
});

test("넘기기: /premium/ 손님 → / · 회원 → /today/ · /refund/ → /help/ · 멈춤 표시가 있으면 그대로 · noindex", async () => {
  const launch = await import("../lib/launch.ts");
  const run = (kind, { member = false, stay = false, blocked = false } = {}) => {
    let to = null;
    const context = {
      window: stay ? { __robomStay: true } : {},
      localStorage: { getItem: (key) => { if (blocked) throw new Error("막힘"); return member && key === "robom-auth" ? "{}" : null; } },
      location: { replace: (url) => { to = url; } },
    };
    vm.runInNewContext(launch.launchRedirectScript(kind), context);
    return to;
  };
  assert.equal(run("premium"), "/");
  assert.equal(run("premium", { member: true }), "/today/");
  assert.equal(run("premium", { blocked: true }), "/", "저장 막힘 → 손님 길");
  assert.equal(run("refund"), "/help/");
  assert.equal(run("refund", { member: true }), "/help/");
  assert.equal(run("premium", { stay: true }), null);
  assert.equal(run("refund", { stay: true }), null);
  assert.deepEqual(open.redirectMeta.robots, { index: false, follow: true });
  assert.deepEqual(open.redirectMeta.title, { absolute: "로봄" });
  assert.deepEqual(findForbidden([{ where: "meta", text: `${open.redirectMeta.description}` }]), []);
  assert.equal(open.redirectMeta.alternates.canonical, "/premium/");
  // 넘기기 전 화면: 로봄 러너 + [오늘로 가기] 하나 · "준비 중 · 곧 오픈" 글 없음.
  const screen = src("components/launch/LaunchRedirect.tsx");
  assert.match(screen, /<RobomMascot height=\{120\} alt=\{SITE_NAME\} \/>/);
  assert.equal((screen.match(/<A /g) ?? []).length, 1, "누를 것 하나");
  assert.match(screen, />오늘로 가기<\/A>/);
  assert.doesNotMatch(screen.replace(/^\s*\/\/.*$/gm, ""), /준비 중|곧 오픈|결제|환불|프리미엄/, "화면 글 없음");
});

test("부품: open 은 프리미엄 칩 0 · 가린 값은 그냥 보임 · 찾기 NAV_EXTRA 빈 목록 / paid 는 옛 모양", { skip: !CAN_RENDER && "react · esbuild 없음(npm ci 전)" }, () => {
  assert.equal(open.chip, "");
  assert.equal(open.locked, "4:55");
  assert.equal(open.lockedPlain, "90 → 80분");
  assert.deepEqual(open.navExtra, []);
  assert.ok(!open.navAll.includes("/premium/"));
  assert.equal(paid.chip, '<span class="ui-pchip">프리미엄</span>');
  assert.equal(paid.locked, '<span class="ui-locked" role="img" aria-label="프리미엄 전용 값"><span class="ui-locked-value" aria-hidden="true">4:55</span><span class="ui-pchip">프리미엄</span></span>');
  assert.equal(paid.lockedPlain, '<span class="ui-locked" role="img" aria-label="프리미엄 전용 값"><span class="ui-locked-value" aria-hidden="true">90 → 80분</span></span>');
  assert.deepEqual(paid.navExtra, ["/premium/"]);
  assert.ok(paid.navAll.includes("/premium/"));
});

test("/premium/ 11a 값 3장: open 은 넘기는 화면만(값 · 결제 없음 한 줄 · 프리미엄 글 0) · paid 는 한 달 → 1년 → 평생 · 결제 없음 한 줄", { skip: !CAN_RENDER && "react · esbuild 없음(npm ci 전)" }, () => {
  for (const phase of [open, notice]) {
    assert.equal(phase.premiumRoot, "LaunchRedirectScreen", `${phase.phase}: 넘기는 화면`);
    assert.deepEqual(phase.premiumRobots, { index: false, follow: true }, `${phase.phase}: noindex`);
    assert.deepEqual(findForbidden(visibleParts(phase.premiumHtml)), [], `${phase.phase}: 프리미엄 글 · 값 0`);
    for (const gone of ["pm-plan", "pm-perks", "pm-foot", "결제 없음", "11,900", "59,900", "99,000", "129,000", "142,800", "119,800", "무료 › 프리미엄"]) assert.ok(!phase.premiumHtml.includes(gone), `${phase.phase}: ${gone} 없음`);
  }
  assert.equal(paid.premiumRoot, "AppShell");
  assert.equal(paid.premiumRobots, null, "paid: 검색 허용(robots 없음)");
  const html = paid.premiumHtml;
  assert.deepEqual([...html.matchAll(/class="pm-plan" data-plan="(\w+)"/g)].map((match) => match[1]), ["monthly", "yearly", "lifetime"], "paid: 값 카드 순서");
  for (const price of ["11,900", "59,900", "99,000", "142,800", "119,800"]) assert.ok(html.includes(`<span class="num">${price}</span>`), `paid: ${price}`);
  assert.ok(html.includes("그 뒤 129,000원"), "paid: 평생 그 뒤 값");
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  assert.equal(main.replaceAll("자동 결제 없음", "").split("결제 없음").length - 1, 1, "paid: 결제 없음 한 줄");
  for (const gone of ["남은 개수", "처음 받는 개수", "남은 자리", "pm-left", "pm-dots"]) assert.ok(!html.includes(gone), `paid: 못 세는 숫자 ${gone} 없음`);
});

test("notice: 프리미엄은 open 과 똑같이 가림 — 칩 · LockedValue · NAV_EXTRA · 고객센터 · 넘기기 · 사이트맵이 open 과 같고 옛 화면이 안 나온다", () => {
  assert.equal(notice.visible, false);
  assert.equal(notice.routesVisible, false);
  assert.deepEqual(notice.faqCats, open.faqCats);
  assert.deepEqual(notice.faqIds, open.faqIds);
  assert.equal(notice.faqText, open.faqText);
  assert.deepEqual(notice.skip, open.skip);
  assert.ok(notice.skip.includes("/premium/"));
  assert.deepEqual(notice.redirectMeta, open.redirectMeta);
  assert.deepEqual(notice.redirectMeta.robots, { index: false, follow: true });
  if (CAN_RENDER) {
    assert.equal(notice.chip, "");
    assert.equal(notice.locked, open.locked);
    assert.equal(notice.lockedPlain, open.lockedPlain);
    assert.deepEqual(notice.navExtra, []);
    assert.deepEqual(notice.navAll, open.navAll);
  }
});

test("가릴 곳(§65-3 다 · 22-W0 표)은 모두 PREMIUM_VISIBLE 하나만 읽는다 · 아이콘 파일은 둔다", () => {
  const places = {
    "components/shell/AppShell.tsx": [/\{PREMIUM_VISIBLE && <A className="sh-pm"/, /\{PREMIUM_VISIBLE && <A href="\/refund\/">/],
    "components/shell/PublicLayout.tsx": [/PREMIUM_VISIBLE \|\| link\.key !== "premium"/, /\{PREMIUM_VISIBLE && <A href="\/refund\/">/],
    "components/shell/ShellOverlays.tsx": [/PREMIUM_VISIBLE \|\| entry\.key !== "premium"/],
    "components/shell/nav.tsx": [/NAV_EXTRA: readonly NavItem\[\] = PREMIUM_VISIBLE \? \[item\("premium", "프리미엄", "\/premium\/"\)\] : \[\]/],
    "components/ui/Chip.tsx": [/if \(!PREMIUM_VISIBLE\) return null;/, /if \(!PREMIUM_VISIBLE\) return <>\{children\}<\/>;/],
    "components/settings/SettingsScreen.tsx": [/section\.key === "premium" \? PREMIUM_VISIBLE :/, /\{PREMIUM_VISIBLE && <Panel k="premium"/, /\{PREMIUM_VISIBLE && <Row title="프리미엄 오픈 알림"/, /sub=\{PREMIUM_VISIBLE \? "선택 · 새 기능과 할인" : "선택"\}/, /\{PREMIUM_VISIBLE && <Row title="환불 안내와 요청"/],
    "app/account/delete/page.tsx": [/\{PREMIUM_VISIBLE && <li>프리미엄 정기 결제는/],
    "components/auth/AccountActions.tsx": [/PREMIUM_VISIBLE \? "보통 15분 안 삭제 · 되살릴 수 없음 · 프리미엄은 Google Play에서 따로 해지"/],
    "app/help/faq.ts": [/const NOW = faqFor\(PREMIUM_VISIBLE\);/],
    "app/help/HelpScreen.tsx": [/export const HELP_DESCRIPTION = PREMIUM_VISIBLE/, /\{PREMIUM_VISIBLE && <Card className="col-5 col-md-12 hp-refund"/],
    "app/help/AskForm.tsx": [/PREMIUM_VISIBLE \|\| \(kind !== "프리미엄·결제" && kind !== "환불"\)/],
    "components/me/MeLive.tsx": [/\{PREMIUM_VISIBLE && <> <span className="ui-pchip">사전 체험<\/span><\/>\}/],
    "components/insights/ConnectList.tsx": [/actions = PREMIUM_VISIBLE \? <button[^\n]*\{PREMIUM_NOTIFY\}<\/button> : null;\n\s*if \(app\) actions = null;\n[^\n]*\n\s*if \(!PREMIUM_VISIBLE\) \{\n\s*actions = app \? null : <button[^\n]*>앱에서 연결하기<\/button>;/],
    "app/premium/page.tsx": [/!PREMIUM_VISIBLE \? launchRedirectMeta\("\/premium\/"\)/, /if \(!PREMIUM_VISIBLE\) return <LaunchRedirectScreen kind="premium" \/>;/],
    "app/refund/page.tsx": [/!PREMIUM_VISIBLE \? launchRedirectMeta\("\/refund\/"\)/, /if \(!PREMIUM_VISIBLE\) return <LaunchRedirectScreen kind="refund" \/>;/],
    "app/terms/page.tsx": [/PREMIUM_VISIBLE \|\| link\.href !== "\/refund\/"/],
  };
  for (const [path, patterns] of Object.entries(places)) for (const pattern of patterns) assert.match(src(path), pattern, `${path}: ${pattern}`);
  // 아이콘 파일 · 아이콘 이름은 그대로(§65-3 다 "아이콘 파일은 둠").
  assert.match(src("components/nav-icons.tsx"), /\n {2}premium: \{/);
  assert.match(src("components/icons.tsx"), /export const IconPremium = fromNav\("premium"\);/);
});

test("지운 것 0: 옛 프리미엄 · 환불 화면 · 알림 버튼 · 스타일 · 값이 그대로 남아 paid 에서 나온다", () => {
  for (const path of ["app/premium/page.tsx", "app/premium/NotifyToggle.tsx", "app/premium/premium.css", "app/refund/page.tsx", "app/refund/refund.css"]) assert.ok(existsSync(`${SITE}${path}`), path);
  // 11a 1차(#164): 값 카드는 PremiumPlans(한 달 → 1년 → 평생)로, 평생 뒤 값은 premium-values.ts 로 옮겼다 — 프리미엄 폴더 안에 그대로 있고 paid 에서만 나온다.
  for (const path of ["app/premium/PremiumPlans.tsx", "app/premium/premium-values.ts"]) assert.ok(existsSync(`${SITE}${path}`), path);
  const premium = ["app/premium/page.tsx", "app/premium/PremiumPlans.tsx", "app/premium/premium-values.ts"].map(src).join("\n");
  for (const text of ["<AppShell active=\"premium\">", "<PremiumPlans />", "NotifyToggle", "TASTE_ROWS", "REFUND_PROMISE", "LIFETIME_LATER = 129000", "pm-go"]) assert.ok(premium.includes(text), `premium: ${text}`);
  // PremiumPlans 는 /premium/ 쪽(가린 갈래 뒤)에서만 부른다.
  assert.ok(src("app/premium/page.tsx").indexOf("if (!PREMIUM_VISIBLE) return <LaunchRedirectScreen") < src("app/premium/page.tsx").indexOf("<PremiumPlans />"), "PremiumPlans 는 PREMIUM_VISIBLE 뒤");
  const callers = ["app", "components", "lib"].flatMap((dir) => readdirSync(`${SITE}${dir}`, { recursive: true }).map((name) => `${dir}/${name}`))
    .filter((path) => /\.(tsx?|mjs)$/.test(path) && src(path).includes("PremiumPlans")).sort();
  assert.deepEqual(callers, ["app/premium/PremiumPlans.tsx", "app/premium/page.tsx"], "PremiumPlans 를 부르는 곳");
  const refund = src("app/refund/page.tsx");
  for (const text of ["<h1>환불 안내</h1>", "결제 후 7일 안", "LEGAL_NUMBERS.refundBusinessDays"]) assert.ok(refund.includes(text), `refund: ${text}`);
  assert.match(src("app/premium/NotifyToggle.tsx"), /robom:premium-notify:v1/);
  const site = src("lib/site.ts");
  for (const name of ["PREMIUM_NAME", "REFUND_PROMISE", "PREMIUM_PLANS", "PREMIUM_STATUS", "PREMIUM_EVENT_CHIP", "PREMIUM_STATUS_SHORT", "PREMIUM_NOTIFY", "PREMIUM_OPEN", "PREMIUM_LIMITS", "premiumHas", "PREMIUM_PERK_LINE", "TASTE_LIMIT", "tasteTryLabel", "TASTE_ROWS"]) assert.match(site, new RegExp(`export (const|function) ${name}\\b`), name);
});

test("보이는 곳 찾기(open-scan): 글 · alt · aria · title · 검색 설명에서 찾고, 스크립트 · 참가비 599,000원은 넘긴다", () => {
  const html = `<html><head><title>로봄 프리미엄 | 로봄</title><meta name="description" content="연 59,900원"><meta property="og:description" content="사전 체험"></head>
    <body><main><img alt="프리미엄 배지"><a href="/premium/" aria-label="곧 오픈">x</a><p title="오픈하면 알림 받기">참가비 599,000원 · 129,000원</p>
    <section hidden>월 11,900원 · 평생 99,000원</section><script>self.__next_f.push("프리미엄 11,900")</script><script type="application/ld+json">{"name":"프리미엄"}</script>
    <!-- 프리미엄 --><a href="/refund/">환불</a></main></body></html>`;
  const hits = findForbidden(visibleParts(html));
  const byWhere = (where) => hits.filter((hit) => hit.where === where).map((hit) => hit.word);
  assert.deepEqual(byWhere("tab title"), ["프리미엄"]);
  assert.deepEqual(byWhere("meta description"), ["59,900"]);
  assert.deepEqual(byWhere("meta og:description"), ["사전 체험"]);
  assert.deepEqual(byWhere("alt"), ["프리미엄"]);
  assert.deepEqual(byWhere("aria-label"), ["곧 오픈"]);
  assert.deepEqual(byWhere("title"), ["오픈하면 알림"]);
  assert.deepEqual(byWhere("text"), ["11,900", "99,000", "129,000"], "글: 숨은 칸은 세고 · 스크립트 · 주석 · 599,000 은 넘김");
  assert.deepEqual(premiumLinks(html), ["/premium/", "/refund/"]);
  assert.deepEqual(findForbidden(visibleParts("<body><p>참가비 599,000원 · 1,129,000원 · 지금은 로봄의 모든 기능을 무료로 마음껏 경험해 보세요!</p></body>")), []);
  assert.deepEqual(findForbidden(visibleParts("<body><p>곧 정식 오픈 예정</p></body>")).map((hit) => hit.word), ["곧 오픈"]);
});

test("다른 묶음 몫(OPEN_PENDING)은 세고 · 적어 둔 개수보다 늘면 걸린다(줄기만) · 대회 쪽만 늘어난 쪽마다 같은 틀 몫 허용", () => {
  const pending = [
    { routes: /^\/today\//, owner: "P1", max: { pages: 1, words: { "프리미엄": 2 }, links: 1 } },
    { routes: /^\/races\//, owner: "D1", max: { pages: 2, words: { "프리미엄": 2 }, links: 2, perExtraPage: { words: { "프리미엄": 1 }, links: 1 } } },
  ];
  const race = (id) => ({ route: `/races/${id}/`, html: `<body><p>알림은 프리미엄</p><a href="/premium/">보기</a></body>` });
  const pages = [
    { route: "/today/", html: `<body><p>프리미엄 · 프리미엄</p><a href="/premium/">x</a></body>` },
    race("a"), race("b"),
    { route: "/admin/", html: "<body>프리미엄 11,900</body>" },
    { route: "/help/", html: "<body><p>무료</p></body>" },
  ];
  const opts = { exempt: [/^\/admin\//], pending };
  const { failures, tally } = scanOpenPages(pages, opts);
  assert.deepEqual(failures, [], "몫 쪽 · 예외 쪽은 막지 않음");
  assert.deepEqual(tally.get("P1"), { pages: 1, words: { "프리미엄": 2 }, links: 1 });
  assert.deepEqual(tally.get("D1"), { pages: 2, words: { "프리미엄": 2 }, links: 2 });
  for (const row of pending) assert.deepEqual(pendingOver(row.owner, tally.get(row.owner), row.max), [], `${row.owner}: 지금 개수 = 한도 → 통과`);
  // 표 밖 쪽에서 찾으면 실패 · 가린 부품 표시는 어디서나 실패.
  assert.deepEqual(scanOpenPages([{ route: "/help/", html: "<body>사전 체험</body>" }], opts).failures.map((f) => f.split(":")[0]), ["/help/"]);
  assert.deepEqual(scanOpenPages([{ route: "/today/", html: '<body><span class="ui-pchip">x</span></body>' }], opts).failures, ['/today/: class="ui-pchip"']);
  // 늘면 걸림: 낱말 · 새 낱말(적지 않은 것은 0) · 링크 · 쪽.
  const more = scanOpenPages([...pages, { route: "/today/", html: "<body>프리미엄 · 사전 체험 · 59,900원</body>" }], opts).tally.get("P1");
  assert.deepEqual(pendingOver("P1", more, pending[0].max), ["P1: 쪽 2 > 1", 'P1: "프리미엄" 3 > 2', 'P1: "사전 체험" 1 > 0', 'P1: "59,900" 1 > 0']);
  assert.deepEqual(pendingOver("P1", { pages: 1, words: { "프리미엄": 2 }, links: 2 }, pending[0].max), ["P1: 링크 2 > 1"]);
  // 줄면 통과.
  assert.deepEqual(pendingOver("P1", { pages: 1, words: { "프리미엄": 1 }, links: 0 }, pending[0].max), []);
  // 대회: 새 대회 쪽(같은 틀)은 허용, 한 쪽에 더 붙으면 걸림.
  const grown = scanOpenPages([...pages, race("c"), race("d")], opts).tally.get("D1");
  assert.deepEqual(pendingOver("D1", grown, pending[1].max), [], "대회 쪽 2개 늘어남 → 같은 틀 몫만큼 허용");
  const heavier = scanOpenPages([...pages, { route: "/races/c/", html: '<body>프리미엄 · 프리미엄 · 사전 체험<a href="/premium/">a</a><a href="/refund/">b</a></body>' }], opts).tally.get("D1");
  assert.deepEqual(pendingOver("D1", heavier, pending[1].max), ['D1: "프리미엄" 4 > 3', 'D1: "사전 체험" 1 > 0', "D1: 링크 4 > 3"]);
  // e2e 의 실제 표: 줄마다 한도가 적혀 있다.
  const e2e = src("scripts/e2e-page-open.mjs");
  for (const owner of ["22-D1", "22-M1", "22-L1"]) assert.match(e2e, new RegExp(`owner: "${owner}[^"]*",\\s*max: \\{ pages: \\d+, words: \\{`), `${owner} 한도`);
  // 22-P1(잠금 풀기)이 들어와 그 줄을 지웠다: 훈련 · 플랜 · 기록 · 오늘 · 내 정보는 이제 막는 쪽(찾으면 바로 실패).
  assert.doesNotMatch(e2e, /owner: "22-P1/, "22-P1 줄 지움");
  assert.match(e2e, /pendingOver\(row\.owner, tally\.get\(row\.owner\), row\.max\)/);
});

test("가린 부품 표시(hiddenMarkers): class 는 이름 하나씩 · 읽어 주는 글은 \"프리미엄 전용\"이 들어 있으면 잡는다", () => {
  // 라이브에 보였던 둘(12/14): 오늘 준비도 · 내 정보 예상 기록의 흐림 카드. 옛 검사(글자가 똑같을 때만)는 못 잡았다.
  const today = '<body><div class="ins-rdl" role="group" aria-label="오늘 준비도 · 프리미엄 전용"><p aria-hidden="true" class="ins-blur"><b>준비도 보통</b></p></div></body>';
  assert.deepEqual(hiddenMarkers(today), ['aria-label="오늘 준비도 · 프리미엄 전용"', 'class="ins-blur"']);
  const me = '<body><div class="ins-locked ins-skill-body" role="group" aria-label="예상 기록 · 프리미엄 전용"><div class="ins-blur" aria-hidden="true" inert="">52:10</div><p class="ins-unlock"><button>x</button></p></div></body>';
  assert.deepEqual(hiddenMarkers(me), ['class="ins-locked"', 'aria-label="예상 기록 · 프리미엄 전용"', 'class="ins-blur"', 'class="ins-unlock"']);
  // 다른 이름과 같이 있어도 · 뒤에 있어도 잡는다
  assert.deepEqual(hiddenMarkers('<a class="row sh-pm" href="/x/">a</a><span class="ui-chip ui-pchip">b</span>'), ['class="sh-pm"', 'class="ui-pchip"']);
  assert.deepEqual(hiddenMarkers('<span class="ui-locked" role="img" aria-label="프리미엄 전용 값"><span class="ui-locked-value" aria-hidden="true">4:55</span></span>'),
    ['aria-label="프리미엄 전용 값"', 'class="ui-locked-value"', 'class="ui-locked"']);
  assert.deepEqual(hiddenMarkers('<span class="ins-tasting">x</span><img alt="자세 점수 · 프리미엄 전용" src="a.png">'), ['class="ins-tasting"', 'alt="자세 점수 · 프리미엄 전용"']);
  // 비슷한 이름은 아니다 · 스크립트 · 주석 안 글은 화면이 아니다 · 열린 화면은 0
  assert.deepEqual(hiddenMarkers('<p class="ins-blurb sh-pmx ui-pchips">a</p><script>const c = "ins-blur";</script><!-- <i class="ins-locked"> -->'), []);
  assert.deepEqual(hiddenMarkers('<div class="ins-rdl" data-tone="mid"><p><b>준비도 보통 → 그대로</b><small>잠 7시간 10분</small></p></div>'), []);
  // 훑기: 막는 쪽이면 실패 · 다른 묶음 쪽도 ui-locked 말고는 실패
  const opts = { pending: [{ routes: /^\/races\//, owner: "D1", max: { pages: 1, words: {}, links: 0 } }] };
  const meFails = scanOpenPages([{ route: "/me/", html: me }], opts).failures;
  for (const marker of ['class="ins-locked"', 'aria-label="예상 기록 · 프리미엄 전용"', 'class="ins-blur"', 'class="ins-unlock"']) assert.ok(meFails.includes(`/me/: ${marker}`), `/me/: ${marker}`);
  const raceFails = scanOpenPages([{ route: "/races/a/", html: '<body><div class="ins-locked" aria-label="내 예상 기록 · 프리미엄 전용"><span class="ui-locked"><span class="ui-locked-value">x</span></span></div></body>' }], opts).failures;
  assert.deepEqual(raceFails, ['/races/a/: class="ins-locked"', '/races/a/: aria-label="내 예상 기록 · 프리미엄 전용"']);
});
