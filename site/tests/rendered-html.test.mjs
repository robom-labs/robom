// 로봄(러닝 코치) 사이트의 렌더 결과·대회/장소 자료·검색 메타데이터와, 예전부터 있던 설치·정책 주소의 계약을 검증한다.
import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { parseRegistry, siteApps } from "../../ops/scripts/lib/registry.mjs";
import { collectionRoutes, movedFrameRoutes, legacyHiddenRoutes, legacyRoutes, movedPlaceRoutes, oldAppIds, oldAppRoutes, ownBoardRoutes, placeDetailRoutes, placeRoutes, raceDistanceRoutes, raceMonthRoutes, raceRegionRoutes, toolRoutes, prerenderRoutes, premiumVisible, previewRoutes, publicRoutes, raceRoutes, sidoSlugs, sitemapPremiumVisible, sitemapRoutes } from "../scripts/site-routes.mjs";
// ㉒ 22-W0: premiumVisible = 이번 빌드의 여는 단계(open 이면 거짓). 프리미엄 글을 기대하던 줄은 두 갈래로 나눠 둘 다 지킨다.

const ACTIVE_IDS = ["outbom", "homebom", "runningbom", "certbom"];

// 워커는 끝에 / 가 없는 주소로 답한다(정적 배포에서는 <경로>/index.html 이 된다).
const workerPath = (path) => (path === "/" ? "/" : path.replace(/\/$/, ""));

// 대회 상세까지 250쪽 넘게 렌더하므로 워커는 한 번만 불러 쓴다.
const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(routePath = "/") {
  const path = workerPath(routePath);
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
}

function jsonLdNodes(html) {
  return jsonLdBlocks(html).flatMap((block) => block["@graph"] ?? [block]);
}

function metadataOf(html) {
  return {
    title: html.match(/<title>([^<]+)<\/title>/)?.[1],
    description: html.match(/<meta name="description" content="([^"]+)"/)?.[1],
    canonical: html.match(/<link rel="canonical" href="([^"]+)"/)?.[1],
  };
}

// 하이드레이션 RSC payload 스크립트는 화면 문자열을 중복 포함하므로, ld+json 외 스크립트를 제거한 뒤 센다.
function visibleHtml(html) {
  return html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
}

function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

function pngDimensions(buffer) {
  assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG");
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function registryApps() {
  return parseRegistry(await readFile(new URL("../../ops/registry/apps.yml", import.meta.url), "utf8"));
}

test("registry ID 집합은 정확히 4개 활성 앱이다", async () => {
  const apps = await registryApps();
  assert.deepEqual(apps.map(({ id }) => id), ACTIVE_IDS);
});

test("첫 화면은 3초 판(점수 카드·타일 4개·곧 접수 대회·홈 화면에 두기)이며 다른 앱을 보여 주지 않는다", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  assert.match(html, /<html lang="ko"/);
  assert.match(html, /<title>로봄 \| 오늘 뛰어도 될까\? 러닝 점수·마라톤 대회 일정·러닝 코스<\/title>/);
  assert.match(visible, /<h1[^>]*>달리기 전에 여는 로봄<\/h1>/);
  assert.equal(countOccurrences(visible, "<h1"), 1);
  assert.match(html, /본문 바로가기/);
  assert.match(html, /data-build-sha="[^"]+"/);

  // 대개편 11a(시안 보드 Home): 손님도 앱과 같은 틀(왼쪽 메뉴·아래 탭), 점수 카드 + 코랄 하나, 타일 4개, 곧 접수 대회, 홈 화면에 두기 한 줄.
  assert.match(visible, /class="sh-side"/, "왼쪽 메뉴");
  assert.match(visible, /class="sh-tabs"/, "아래 탭");
  assert.equal(countOccurrences(visible, 'class="ld-score '), 1, "점수 카드");
  assert.match(visible, /<a[^>]*href="\/today\/"[^>]*class="ds-btn ds-btn--primary ds-btn--lg ld-sc-go"|<a[^>]*class="ds-btn ds-btn--primary ds-btn--lg ld-sc-go"[^>]*href="\/today\/"/, "코랄: 오늘 뛰어도 될까? 보기 → /today/");
  assert.match(visible, /오늘 뛰어도 될까\? 보기/);
  assert.equal(countOccurrences(visible, "ds-btn--primary"), 1, "코랄 하나");
  const tiles = visible.slice(visible.indexOf('class="ld-tiles"'));
  const tileHrefs = [...tiles.slice(0, tiles.indexOf("</nav>")).matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(tileHrefs, ["/today/", "/races/", "/places/", "/plan/"], "타일 4개");
  const soon = visible.slice(visible.indexOf('class="ld-soon-list"'));
  const soonRows = [...soon.slice(0, soon.indexOf("</ul>")).matchAll(/href="(\/races\/[^"]+\/)"/g)];
  assert.ok(soonRows.length >= 1 && soonRows.length <= 3, `곧 접수 대회 ${soonRows.length}줄`);
  assert.match(visible, /홈 화면에 두기 · 앱처럼 바로 열기/);
  // ⑱-2 초보 입구(판 Easy ①): 그림 버튼 3개 → /start/ · 준비물 한 줄. 코랄은 점수 카드 하나 그대로.
  const begin = visible.slice(visible.indexOf('class="ld-begin"'));
  assert.match(begin, /어디서 시작할까요\?/);
  assert.deepEqual([...begin.slice(0, begin.indexOf("</section>")).matchAll(/href="(\/start\/\?from=[a-z0-9]+)"/g)].map((match) => match[1]), ["/start/?from=walk", "/start/?from=walkrun", "/start/?from=run30"], "그림 버튼 3개");
  for (const text of ["걷기부터", "걷다 뛰다", "30분 달리기", "폰만 있어도", "시계 없어도", "무료"]) assert.match(begin, new RegExp(text), text);
  assert.match(visible, /<a[^>]*href="\/login\/"[^>]*>[\s\S]{0,120}로그인/, "작은 로그인 버튼");
  // 결정 2(12/10): 앱 받기(Play·QR)·로그인 카드·넘기는 소개판은 내렸다. 출시 전 문구·애플워치·둘러보기 없음.
  for (const forbidden of ["Google Play에서 받기", "새 앱 준비 중", "지금은 대회 달력 앱", "새 로봄 앱은 언제", "애플워치", "Apple Watch"]) assert.doesNotMatch(visible, new RegExp(forbidden), forbidden);
  // "웹에서 둘러보기" 같은 말은 본문에 없다(메뉴 묶음 이름 "둘러보기"는 0-B 틀 몫이라 본문만 본다).
  assert.doesNotMatch(visible.slice(visible.indexOf("<main"), visible.indexOf("</main>")), /둘러보기/, "본문에 둘러보기 없음");
  for (const gone of ['class="pub-', 'class="ld-start"', 'class="ld-get"', 'role="tab"', 'class="ld-plan-card"', 'class="ld-life"', '<details class="ui-acc"', 'class="ld-feature"', 'src="/install/qr/']) assert.equal(countOccurrences(visible, gone), 0, gone);
  // 맨 아래 검색 길(대회·러닝 코스·도구·고객센터 링크)은 접힌 채(v2 11a 1차) — 링크는 첫 HTML 에 그대로(§46).
  assert.match(visible, /<details class="ld-guide"(?! open)/, "검색 길 접힘");
  for (const href of ["/races/", "/places/", "/tools/pace/", "/help/"]) assert.match(visible, new RegExp(`class="ld-guide[\\s\\S]*href="${href}`), `바로 보기 ${href}`);
  // 바닥글 안내 링크와 문의 주소.
  for (const href of ["/terms/", "/privacy/", ...(premiumVisible ? ["/refund/"] : []), "/help/"]) assert.match(visible, new RegExp(`href="${href}"`), href);
  if (!premiumVisible) assert.doesNotMatch(visible, /href="\/(refund|premium)\/"/, "open: 바닥글 · 메뉴에 /refund/ · /premium/ 없음");
  assert.match(visible, /hello\.robom@gmail\.com/);

  // 다른 패밀리 앱은 첫 화면과 메뉴에 나오지 않는다.
  for (const forbidden of ["야외봄", "청약봄", "자격증봄", "outbom", "homebom", "certbom"]) assert.doesNotMatch(visible, new RegExp(forbidden), forbidden);
  // 무료 체험·카운트다운·웹 결제 문구는 쓰지 않는다.
  for (const forbidden of ["무료 체험", "7일 무료", "지금 결제", "운영 중"]) assert.doesNotMatch(visible, new RegExp(forbidden), forbidden);
  assert.doesNotMatch(html, /href="[^"]*(?:github\.io|vercel\.app)[^"]*"/);

  const nodes = jsonLdNodes(html);
  assert.equal(nodes.filter((node) => node["@type"] === "WebSite").length, 1);
  assert.equal(nodes.find((node) => node["@type"] === "Organization").name, "로봄");
  assert.equal(nodes.filter((node) => node["@type"] === "FAQPage").length, 0, "첫 화면에 질문 구역이 없으니 FAQPage 도 없음(§47)");
  assert.equal(nodes.filter((node) => node["@type"] === "SoftwareApplication" || node["@type"] === "MobileApplication").length, 0, "앱 받기를 내려 앱 구조화 자료 없음(결정 2)");
});

test("미리보기(/apps) 경로는 완전히 제거되어 404다", async () => {
  for (const id of ACTIVE_IDS) {
    assert.equal((await render(`/apps/${id}`)).status, 404, `apps/${id}`);
  }
  // 알 수 없는 id는 /get·/apps 모두 404
  assert.equal((await render("/get/zzznope")).status, 404, "get/zzznope");
  assert.equal((await render("/apps/zzznope")).status, 404, "apps/zzznope");
  // 없는 대회·없는 지역·없는 쪽도 404이고, 404 쪽은 돌아갈 길을 준다.
  assert.equal((await render("/races/zzznope")).status, 404, "races/zzznope");
  assert.equal((await render("/places/zzznope")).status, 404, "places/zzznope");
  const missing = await render("/zzznope");
  assert.equal(missing.status, 404);
  const missingHtml = visibleHtml(await missing.text());
  for (const href of ['href="/"', 'href="/races/"', 'href="/places/"']) assert.ok(missingHtml.includes(href), `404 ${href}`);
});

test("설치 안내 주소(/get/runningbom/)는 '홈 화면에 두기' 안내이고(결정 2), 예전 패밀리 앱 설치 안내는 없다(404)", async () => {
  const installApps = siteApps(await registryApps());
  assert.deepEqual(installApps.map(({ id }) => id), ["runningbom"]);
  for (const { id } of installApps) {
    const installResponse = await render(`/get/${id}`);
    assert.equal(installResponse.status, 200, `get/${id}`);
    const html = await installResponse.text();
    const visible = visibleHtml(html);
    assert.match(html, /<title>로봄을 홈 화면에 두기 · 앱처럼 바로 열기 \| 로봄<\/title>/);
    assert.match(visible, /<h1[^>]*>로봄을 홈 화면에 두기<\/h1>/);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://robom\\.kr/get/${id}/"`));
    // 기기마다 방법(아이폰 사파리·안드로이드·PC), 예전 러닝봄 앱 사용자 안내 한 줄.
    for (const text of ["아이폰 사파리", "홈 화면에 추가", "안드로이드", "PC", "예전 러닝봄 앱"]) assert.ok(visible.includes(text), `${id}: ${text}`);
    // 앱 받기(스토어 버튼·QR)는 내렸다. 브라우저가 설치 창을 줄 때만 진짜 버튼이 생겨서, 구운 HTML 에는 설치 버튼이 없다.
    for (const forbidden of [/href="[^"]*play\.google\.com/, /Google Play에서 받기/, /class="store-action"/, /src="\/install\/qr\//, /App Store/, /출시 예정/]) assert.doesNotMatch(visible, forbidden, `${id}: ${forbidden}`);
    assert.equal(countOccurrences(visible, "ds-btn--primary"), 0, `${id}: 구운 HTML 에 가짜 설치 버튼 없음`);
    assert.match(visible, /class="sh-side"/, `${id}: 앱 틀`);
    const nodes = jsonLdNodes(html);
    assert.equal(nodes.filter((node) => node["@type"] === "BreadcrumbList").length, 1);
    assert.equal(nodes.filter((node) => node["@type"] === "SoftwareApplication" || node["@type"] === "MobileApplication").length, 0, `${id}: 앱 구조화 자료 없음`);
    assert.doesNotMatch(JSON.stringify(nodes), /"offers"|aggregateRating|review|FAQPage|operatingSystem|installUrl/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex/, `${id}: 검색에 올림`);
  }
  // 예전 패밀리 앱(야외봄·청약봄·자격증봄) 설치 안내는 12/8 정리로 지웠다: 없는 주소(404).
  for (const id of oldAppIds) assert.equal((await render(`/get/${id}`)).status, 404, `get/${id}`);
});

test("예전 패밀리 앱은 새 로봄 사이트 화면·구조화 데이터·사이트맵에 나오지 않고, Play 가 가리키는 개인정보 처리방침 주소만 검색 제외로 살아 있다", async () => {
  assert.deepEqual(oldAppIds, ["outbom", "homebom", "certbom"]);
  const html = await (await render("/support")).text();
  const visible = visibleHtml(html);
  // 대개편 11a: 예전 주소 /support/ 도 고객센터 한 화면(같은 부품)을 그린다.
  assert.match(visible, /<h1[^>]*>고객센터<\/h1>/);
  assert.match(visible, /id="ask"/, "support: 문의하기 칸");
  assert.doesNotMatch(visible, /다른 앱 안내|src="\/install\/qr\//);
  assert.equal(jsonLdNodes(html).filter((node) => node["@type"] === "SoftwareApplication").length, 0);
  // 새 사이트의 모든 공개·미리 보기 쪽과 /support·/licenses 에는 다른 앱 이름·링크가 없다.
  // (/privacy 개인정보 처리방침 글은 옛 앱이 어느 방침을 따르는지 법적으로 밝혀야 해서 이름은 남기되, 링크는 두지 않는다.)
  for (const path of [...publicRoutes, ...previewRoutes, ...legacyRoutes.filter((item) => !item.startsWith("/get/") && !item.startsWith("/privacy")), placeRoutes[0], raceRoutes[0], "/privacy"]) {
    const page = visibleHtml(await (await render(path)).text());
    if (path !== "/privacy") for (const name of ["야외봄", "청약봄", "자격증봄"]) assert.ok(!page.includes(name), `${path}: ${name}`);
    for (const id of oldAppIds) assert.ok(!new RegExp(`href="[^"]*/(?:get|privacy)/${id}`).test(page), `${path}: ${id} 링크`);
  }
  // 남는 것은 개인정보 처리방침 쪽뿐이다. 설치 안내(/get/<id>/)는 만들지도, 사이트맵에 넣지도 않는다.
  assert.deepEqual(oldAppRoutes, oldAppIds.map((id) => `/privacy/${id}/`));
  for (const id of oldAppIds) assert.ok(!prerenderRoutes.includes(`/get/${id}/`) && !sitemapRoutes.includes(`/get/${id}/`), `get/${id} 없음`);
  // Play 등록 정보(privacy_url)가 가리키는 방침 주소는 200 으로 열리되 noindex 이고 사이트맵·sitemap 목록에 없다.
  for (const path of oldAppRoutes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), /<meta name="robots" content="noindex, nofollow"/, `${path}: noindex`);
    assert.ok(!sitemapRoutes.includes(path) && prerenderRoutes.includes(path), path);
  }
});

test("공개 검색 경로는 고유 title·description·canonical과 경로 목록 기반 sitemap을 유지한다", async () => {
  assert.equal(new Set(sitemapRoutes).size, sitemapRoutes.length);
  const seenTitles = new Map();
  const seenDescriptions = new Map();
  for (const path of sitemapRoutes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const meta = metadataOf(html);
    assert.match(html, /<html lang="ko"/, `${path}: lang`);
    assert.ok(meta.title, `${path}: title`);
    assert.ok(meta.description && meta.description.length >= 30, `${path}: description`);
    // 대표 주소는 끝에 / 가 있다(정적 배포의 실제 주소). 예전 주소(/support 등)도 / 붙은 주소로 넘어가므로 같다.
    assert.equal(meta.canonical, `https://robom.kr${path}`, `${path}: canonical`);
    assert.ok(!seenTitles.has(meta.title), `${path}: duplicate title "${meta.title}" (${seenTitles.get(meta.title)})`);
    assert.ok(!seenDescriptions.has(meta.description), `${path}: duplicate description (${seenDescriptions.get(meta.description)})`);
    seenTitles.set(meta.title, path);
    seenDescriptions.set(meta.description, path);
    assert.match(html, /<meta property="og:title" content="[^"]+"/, `${path}: og:title`);
    // 공유 그림은 로봄 러너 새 그림(이름을 바꿔 카톡 옛 그림 기억을 피함). 옛 패밀리 그림 /og.png 는 어디에도 없다.
    assert.match(html, /<meta property="og:image" content="https:\/\/robom\.kr\/og-v2\.png"/, `${path}: og:image`);
    assert.doesNotMatch(html, /\/og\.png/, `${path}: 옛 공유 그림`);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex/, `${path}: sitemap 에 있는 쪽은 noindex 가 아니다`);
    // /apps 경로로의 내부 링크가 어디에도 남아있지 않다
    assert.doesNotMatch(html, /href="(?:https:\/\/robom\.kr)?\/apps\/[^"]*"/, `${path}: 내부 /apps 링크 잔존`);
    // 첫 화면 말고는 모두 빵 부스러기(로봄 › … › 이 쪽) 구조화 자료가 있고, 끝은 이 쪽 주소다.
    if (path !== "/") {
      const crumbs = jsonLdNodes(html).filter((node) => node["@type"] === "BreadcrumbList");
      assert.equal(crumbs.length, 1, `${path}: BreadcrumbList`);
      const items = crumbs[0].itemListElement;
      assert.equal(items[0].item, "https://robom.kr/", `${path}: 빵 부스러기 처음은 첫 화면`);
      assert.equal(items.at(-1).item, `https://robom.kr${path}`, `${path}: 빵 부스러기 끝은 이 쪽`);
      items.forEach((item, index) => assert.equal(item.position, index + 1, `${path}: position`));
    }
  }

  const sitemap = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(sitemapUrls, sitemapRoutes.map((path) => `https://robom.kr${path}`));
  for (const path of ["/races/", "/places/", ...(sitemapPremiumVisible ? ["/premium/"] : []), "/help/", ...legacyRoutes]) assert.ok(sitemapUrls.includes(`https://robom.kr${path}`), `sitemap: ${path}`);
  // ㉒ §65-3: open 단계(저장소 기본값)에는 /premium/ 도 사이트맵에 없다.
  if (!sitemapPremiumVisible) assert.ok(!sitemapUrls.includes("https://robom.kr/premium/"), "sitemap 제외: /premium/(open)");
  // 검색으로 찾아올 까닭이 없는 쪽·옛 패밀리 앱 쪽은 사이트맵에 없다(열리기는 한다). 예전 주소는 / 붙은 진짜 주소로만 적는다(301 주소 없음).
  for (const path of ["/login/", "/account/delete/", "/refund/", "/terms/location/", "/places/photo-credits/", ...oldAppRoutes]) assert.ok(!sitemapUrls.includes(`https://robom.kr${path}`), `sitemap 제외: ${path}`);
  for (const url of sitemapUrls) assert.ok(url.endsWith("/"), `sitemap 주소는 / 로 끝남: ${url}`);
  // lastmod: 자료에서 정한 진짜 고친 날. 대회 상세 = 그 대회 확인한 날, 장소 = 장소 자료 날, 근거 없는 쪽은 적지 않음.
  const lastmods = new Map([...sitemap.matchAll(/<loc>https:\/\/robom\.kr([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((match) => [match[1], match[2] ?? null]));
  const racesData = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  for (const race of racesData.races) assert.equal(lastmods.get(`/races/${race.id}/`), race.checked, `lastmod ${race.id}`);
  for (const path of [...placeRoutes, "/", "/races/", "/places/", "/privacy/", "/terms/"]) assert.match(lastmods.get(path) ?? "", /^\d{4}-\d{2}-\d{2}$/, `lastmod ${path}`);
  // ㉒: open 에서는 /premium/ 이 사이트맵에 없다(위 "sitemap 제외" 확인). paid 일 때만 lastmod 없음을 본다.
  if (sitemapPremiumVisible) assert.equal(lastmods.get("/premium/"), null, "근거 없는 쪽은 lastmod 없음");
  assert.doesNotMatch(sitemap, /\/apps\//);
  assert.doesNotMatch(sitemap, /\/open-source|\/auth\/callback/);
  for (const path of previewRoutes) assert.ok(!sitemapUrls.includes(`https://robom.kr${path}`), `sitemap 에 미리 보기 쪽 ${path}`);

  const openSourceMeta = metadataOf(await (await render("/open-source")).text());
  assert.equal(openSourceMeta.canonical, "https://robom.kr/licenses/");
  const authHtml = await (await render("/auth/callback")).text();
  assert.match(authHtml, /<meta name="robots" content="noindex, nofollow"/);
  assert.deepEqual(legacyHiddenRoutes, ["/open-source", "/auth/callback"]);
});

test("검색 제목·설명·구조화 자료는 정직하고, 대회는 연도와 날짜 발표 여부를 밝힌다", async () => {
  const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  const dated = races.filter((race) => race.date);
  const undated = races.filter((race) => !race.date);
  assert.ok(dated.length > 0 && undated.length > 0);
  for (const race of [...dated.slice(0, 15), ...undated.slice(0, 15)]) {
    const html = await (await render(`/races/${race.id}/`)).text();
    const { title, description } = metadataOf(html);
    assert.match(title, /^\d{4} .+ \| 로봄$|^.+ \d{4} 지난 대회 · 다음 대회 날짜 발표 전 \| 로봄$/, `${race.id}: 제목에 연도 "${title}"`);
    // 날짜 없는 대회는 날짜를 지어내지 않고 "날짜 발표 전"이라고 쓴다.
    if (!race.date) {
      assert.match(title, /날짜 발표 전/, `${race.id}: ${title}`);
      assert.ok(!jsonLdNodes(html).some((node) => node["@type"] === "SportsEvent"), `${race.id}: 날짜 없는 대회는 행사 구조화 자료 없음`);
    } else {
      assert.ok(title.includes("접수·코스") || title.includes("지난 대회"), `${race.id}: ${title}`);
      const event = jsonLdNodes(html).find((node) => node["@type"] === "SportsEvent");
      assert.ok(event, `${race.id}: SportsEvent`);
      assert.equal(event.startDate.slice(0, 10), race.date);
      assert.equal(event.endDate.slice(0, 10), race.date);
      assert.deepEqual(event.image, ["https://robom.kr/og-v2.png"]);
      assert.ok(event.location?.name, `${race.id}: 장소 이름`);
    }
    assert.ok(description.length >= 30 && description.length <= 200, `${race.id}: 설명 길이 ${description.length}`);
  }

  const home = await (await render("/")).text();
  const nodes = jsonLdNodes(home);
  const organization = nodes.find((node) => node["@type"] === "Organization");
  assert.ok(organization.alternateName.includes("러닝봄"), "예전 앱 이름 러닝봄으로도 찾을 수 있다");
  assert.ok(organization.sameAs.some((url) => url.startsWith("https://play.google.com/")), "Play 앱 연결");
  const website = nodes.find((node) => node["@type"] === "WebSite");
  assert.ok(website.alternateName.includes("러닝봄"));
  // 첫 화면 설명은 대회 개수만 말하고, 모든 대회 날짜가 나온 것처럼 쓰지 않는다.
  const homeDescription = metadataOf(home).description;
  assert.match(homeDescription, new RegExp(`대회 ${races.length}개`));
  assert.match(homeDescription, /공식 사이트로 확인한 것만/);

  const racesMeta = metadataOf(await (await render("/races/")).text());
  assert.match(racesMeta.title, /^\d{4} 마라톤 대회 일정/);
  assert.match(racesMeta.description, new RegExp(`날짜 발표 전 대회 ${undated.length}개`));
  const placesTitle = metadataOf(await (await render("/places/")).text()).title;
  assert.match(placesTitle, /러닝 코스 \d+곳/);
  for (const slug of ["seoul", "busan"]) assert.match(metadataOf(await (await render(`/places/${slug}/`)).text()).title, /^(서울|부산) 러닝 코스 \d+곳/);
});

test("자료로 만드는 새 쪽(러닝 코스 곳마다·대회 모아 보기·도구)은 사이트맵에 있고, 첫 HTML 에 진짜 링크로 서로 이어진다", async () => {
  const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  const { places } = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8"));
  const sitemap = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  // 러닝 코스 한 곳마다 쪽 하나.
  assert.equal(placeDetailRoutes.length, places.length);
  assert.equal(new Set(placeDetailRoutes).size, places.length);
  for (const path of [...placeDetailRoutes, ...collectionRoutes]) {
    assert.ok(sitemap.includes(`<loc>https://robom.kr${path}</loc>`), `sitemap: ${path}`);
    assert.ok(prerenderRoutes.includes(path), `prerender: ${path}`);
  }
  assert.deepEqual(toolRoutes, ["/races/weekend/", "/tools/pace/", "/guide/what-to-wear/"]);
  assert.deepEqual(raceDistanceRoutes, ["full", "half", "10k", "5k", "trail"].map((key) => `/races/distance/${key}/`));
  // 달 쪽: 날짜가 나온 대회가 2개 이상인 달만, 안의 대회는 그 달 대회 전부.
  const monthCount = (key) => races.filter((race) => race.date?.startsWith(key)).length;
  for (const path of raceMonthRoutes) {
    const key = path.split("/")[3];
    assert.ok(monthCount(key) >= 2, path);
    const html = visibleHtml(await (await render(path)).text());
    const linked = new Set([...html.matchAll(/href="\/races\/([a-z0-9-]+)\/"/g)].map((match) => match[1]));
    for (const race of races.filter((item) => item.date?.startsWith(key))) assert.ok(linked.has(race.id), `${path}: ${race.id}`);
    for (const id of linked) { const race = races.find((item) => item.id === id); if (race) assert.ok(race.date?.startsWith(key), `${path}: 다른 달 ${id}`); }
  }
  // 지역 쪽: 그 시·도 대회만.
  const seoul = visibleHtml(await (await render("/races/region/seoul/")).text());
  for (const race of races) assert.equal(seoul.includes(`href="/races/${race.id}/"`), race.sido === "서울", `서울 쪽 ${race.id}`);
  assert.ok(raceRegionRoutes.includes("/races/region/seoul/"));
  // 대회 목록: 자바스크립트 없이도 모든 대회 쪽 링크가 첫 HTML 에 있다(지난 대회 제외 — 날짜 지난 대회는 모아 보기 쪽에 있다).
  const racesHtml = visibleHtml(await (await render("/races/")).text());
  // 굽는 날 = 자료 기준일과 오늘(한국) 중 늦은 날. 그보다 앞선 대회는 '끝난 대회'라 모아 보기 쪽에만 있다.
  const koreaToday = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  for (const race of races) {
    if (race.date && race.date < koreaToday) continue;
    assert.ok(racesHtml.includes(`href="/races/${race.id}/"`), `/races/ 첫 HTML: ${race.id}`);
  }
  for (const path of ["/races/weekend/", ...raceDistanceRoutes, ...raceMonthRoutes]) assert.ok(racesHtml.includes(`href="${path}"`), `/races/ → ${path}`);
  // 첫 화면 → 모아 보기·이번 주말.
  const home = visibleHtml(await (await render("/")).text());
  assert.ok(home.includes('href="/races/weekend/"') && home.includes('href="/races/distance/half/"'), "첫 화면 모아 보기 링크");
  // 대회 ↔ 러닝 코스: 대회 상세 → 가까운 러닝 코스(같은 시·도) · 모아 보기, 코스 쪽 → 가까운 대회 · 지역 대회.
  const marathon = visibleHtml(await (await render("/races/seoul-marathon/")).text());
  const nearPlaces = [...marathon.matchAll(/href="(\/places\/seoul\/[a-z0-9-]+\/)"/g)].map((match) => match[1]);
  assert.ok(nearPlaces.length >= 3, `서울마라톤 가까운 코스 ${nearPlaces.length}`);
  for (const path of nearPlaces) assert.ok(placeDetailRoutes.includes(path), path);
  assert.ok(marathon.includes('href="/races/region/seoul/"') && marathon.includes('href="/races/distance/full/"'), "대회 → 모아 보기");
  const beach = await (await render("/places/busan/gwangalli-beach/")).text();
  const beachVisible = visibleHtml(beach);
  assert.match(metadataOf(beach).title, /^광안리 해변 러닝 코스 · 부산 수영구 해변 \| 로봄$/);
  assert.ok(beachVisible.includes('href="/places/busan/"') && beachVisible.includes('href="/races/region/busan/"'));
  assert.ok(/href="\/races\/[a-z0-9-]+\/"/.test(beachVisible), "코스 → 가까운 대회");
  assert.ok(jsonLdNodes(beach).some((node) => node["@type"] === "Place" && node.geo?.latitude), "Place 구조화 자료");
  // 후기·별점은 아직 없다 → 지어낸 별점 꼬리표도 없다.
  assert.doesNotMatch(beach, /aggregateRating|"@type":"Review"/, "별점·후기 꼬리표 없음");
  // 시·도 쪽 카드 이름 = 그 코스 쪽(예전 #장소 주소는 카드 id 로 그대로).
  const busan = visibleHtml(await (await render("/places/busan/")).text());
  for (const place of places.filter((item) => item.sido === "부산")) {
    assert.ok(busan.includes(`href="/places/busan/${place.id}/"`), `부산 카드 → ${place.id}`);
    assert.ok(busan.includes(`id="${place.id}"`), `#${place.id} 유지`);
  }
  // 바닥 줄에서 이번 주말 대회·페이스 계산기·기온별 러닝 복장으로.
  for (const path of ["/", "/races/", "/help/"]) {
    const html = visibleHtml(await (await render(path)).text());
    for (const href of toolRoutes) assert.ok(html.includes(`href="${href}"`), `${path} 바닥 줄 → ${href}`);
  }
});

test("회원 화면은 틀 안에서 열리고 검색에 올리지 않는다 · 미리 보기 띠는 내 플랜 판 두 쪽만 없다", async () => {
  assert.deepEqual(previewRoutes, ["/today/", "/log/", "/log/new/", "/plan/", "/plan/new/", "/train/run/", "/train/strength/", "/train/gym/", "/train/diet/", "/meet/", "/meet/feed/", "/meet/chat/", "/me/", "/settings/"]);
  assert.deepEqual(ownBoardRoutes, ["/plan/", "/plan/new/"]);
  const titles = new Set();
  for (const path of previewRoutes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const visible = visibleHtml(html);
    if (ownBoardRoutes.includes(path)) {
      // 내 플랜 판 · 맞춤 플랜 만들기: 이 기기의 내 값만 그려 손님 · 회원 같은 화면(예시 러너 띠 없음).
      assert.doesNotMatch(visible, /class="sh-preview"/, `${path}: 미리 보기 띠 없음`);
      assert.doesNotMatch(visible, /예시 러너/, `${path}: 예시 러너 문구 없음`);
    } else {
      assert.match(visible, /class="sh-preview"/, `${path}: 미리 보기 띠`);
      assert.match(visible, /예시 러너의 화면 · 앱에서 달리면 내 기록으로/, path);
    }
    assert.match(visible, /class="sh-side"/, `${path}: 왼쪽 메뉴`);
    assert.match(visible, /class="sh-tabs"/, `${path}: 아래 탭`);
    assert.equal(countOccurrences(visible, 'aria-current="page"') >= 1, true, `${path}: 지금 메뉴 표시`);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, `${path}: noindex`);
    const { title } = metadataOf(html);
    assert.ok(title && !titles.has(title), `${path}: 고유 title`);
    titles.add(title);
  }
  // 로그인은 되는 척하지 않는다. 빌드에 로그인 값이 없으면 "로그인 준비 중"(R5, tests/auth-pages.test.mjs 가 상태를 더 본다).
  const login = visibleHtml(await (await render("/login/")).text());
  assert.match(login, /로그인 준비 중/);
  assert.doesNotMatch(login, /type="password"/);
  for (const provider of ["카카오로 시작하기", "네이버로 시작하기", "Google로 시작하기"]) assert.match(login, new RegExp(provider));
});

test("앱 틀(v2 틀 1차 · 판 Frames · ⑲ 62-2): PC 5묶음 13줄 · 아이패드 8칸(훈련·모임은 옆으로 펼침) · 나 메뉴 · 폰 아래 5칸 A안 · 윗줄 프로필", async () => {
  const visible = visibleHtml(await (await render("/races/")).text());
  const side = visible.slice(visible.indexOf('<aside class="sh-side"'), visible.indexOf("</aside>"));
  const order = [...side.matchAll(/<a href="([^"]+)" class="sh-it"/g)].map((match) => match[1]);
  assert.deepEqual(order, ["/today/", "/log/", "/plan/", "/train/run/", "/train/strength/", "/train/diet/", "/races/", "/places/", "/meet/feed/", "/meet/chat/", "/meet/", "/tools/", "/dict/"], "PC 13줄");
  assert.match(side, /<a href="\/races\/" class="sh-it" aria-current="page"/);
  assert.deepEqual([...side.matchAll(/<nav class="sh-grp" aria-label="([^"]+)"/g)].map((match) => match[1]), ["달리기", "훈련", "둘러보기", "모임", "도움"]);
  assert.doesNotMatch(side, /class="sh-subs"/, "작은 칸 접기 없음(13줄을 늘 펼침)");
  // 아이패드 아이콘 줄: 훈련·모임은 묶음 한 칸 → 누르면 옆으로(popover).
  assert.equal(countOccurrences(side, 'class="sh-it sh-rail"'), 2, "아이패드 묶음 칸 2(훈련·모임)");
  for (const key of ["train", "meet"]) assert.match(side, new RegExp(`popover[a-z]*="auto"[^>]*data-grp="${key}"|data-grp="${key}"[^>]*popover`), `${key} 펼침 칸`);
  // 나: 맨 아래 이름을 누르면 내 정보·설정·고객센터·(paid 만 프리미엄)·앱 받기.
  const me = side.slice(side.indexOf('id="sh-me-pop"'));
  for (const href of ["/me/", "/settings/", "/help/", ...(premiumVisible ? ["/premium/"] : [])]) assert.ok(me.includes(`href="${href}"`), `나 메뉴 → ${href}`);
  if (!premiumVisible) assert.doesNotMatch(me, /프리미엄|href="\/premium\/"/, "open: 나 메뉴에 프리미엄 없음");
  assert.match(me, /앱 받기/);
  // 폰 아래 5칸 A안: 오늘 · 훈련 · ＋기록(가운데) · 대회 · 모임. 전체는 윗줄 프로필 → "나".
  const tabs = visible.slice(visible.indexOf('<nav class="sh-tabs"'));
  const tabBar = tabs.slice(0, tabs.indexOf("</nav>"));
  assert.deepEqual([...tabBar.matchAll(/<a href="([^"]+)"/g)].map((match) => match[1]), ["/today/", "/plan/", "/log/", "/races/", "/meet/feed/"], "아래 5칸(가운데 기록)");
  assert.match(tabBar, /<a href="\/log\/" class="sh-tab-rec"/, "가운데 = ＋기록(코랄)");
  assert.equal(countOccurrences(tabBar, 'class="sh-tab-rec"'), 1, "가운데 칸 하나");
  assert.doesNotMatch(tabBar, /<button|>전체</, '아래 칸에 시트 단추 · "전체" 없음(⑲ — "나"로 합침)');
  assert.equal(countOccurrences(tabBar, 'width="28" height="28"'), 5, "아래 탭 아이콘 28px");
  const top = visible.slice(visible.indexOf('<header class="sh-top"'), visible.indexOf("</header>"));
  assert.doesNotMatch(top, /sh-tab-more|overlay="more"/, "윗줄 ▦ 없음(프로필 → 나로 합침 · 두 번 그리지 않음)");
  assert.doesNotMatch(visible, /class="sh-menu"/, "윗줄 메뉴 버튼은 없앰");
  assert.match(top, /<a href="\/login\/" class="sh-me" aria-label="로그인" data-guest/, "윗줄 프로필(손님 = 로그인)");
  assert.equal(countOccurrences(visible, 'class="sh-me"'), 1, "프로필 동그라미 하나");
  assert.match(visible, /aria-label="대회·장소·훈련 찾기"/);
  assert.match(visible, /class="sh-wx"/);
  if (premiumVisible) assert.match(visible, /<a href="\/premium\/" class="sh-pm" aria-label="프리미엄 · 곧 오픈"/);
  else {
    // 대회 쪽 본문의 알림 한도 글은 22-D1 몫 — 여기서는 틀(머리줄 · 왼쪽 메뉴 · 아래 탭)만 본다.
    assert.doesNotMatch(visible, /class="sh-pm"/, "open: 머리줄 프리미엄 버튼 없음");
    const top = visible.slice(visible.indexOf('<header class="sh-top"'), visible.indexOf("</header>", visible.indexOf('<header class="sh-top"')));
    for (const [name, part] of [["머리줄", top], ["왼쪽 메뉴", side], ["아래 탭", tabBar]]) assert.doesNotMatch(part, /프리미엄|href="\/premium\/"/, `open: ${name}에 프리미엄 없음`);
  }
  assert.doesNotMatch(visible, /class="sh-preview"/, "공개 쪽에는 미리 보기 띠가 없다");
  assert.doesNotMatch(side, /class="sh-qr"/, "왼쪽 메뉴 QR 카드 없음");
  // 바닥글: 법 3개 + 많이 찾는 쪽 3개 + 출처 한 줄(버전·메일은 화면에 없음).
  const foot = visible.slice(visible.indexOf('<footer class="sh-foot"'));
  for (const href of ["/terms/", "/privacy/", "/terms/location/", ...toolRoutes]) assert.ok(foot.includes(`href="${href}"`), `바닥글 → ${href}`);
  assert.doesNotMatch(foot.slice(0, foot.indexOf("</footer>")), /mailto:|웹 v\d|build [0-9a-f]{7}/, "바닥글에 메일·버전 없음");
  // 훈련 › 헬스(/train/gym/): 메뉴 칸 "근력"(= 근력 쪽 /train/strength/, 21-W1)이 켜지고, 헬스는 메뉴에 없이 위 탭 · 근력 탭 맨 아래 [헬스 기록]으로.
  const gym = visibleHtml(await (await render("/train/gym/")).text());
  const gymSide = gym.slice(gym.indexOf('<aside class="sh-side"'), gym.indexOf("</aside>"));
  assert.match(gymSide, /<a href="\/train\/strength\/" class="sh-it" aria-current="page"/, "메뉴 근력 = 근력 쪽(21-W1)");
  assert.doesNotMatch(gymSide, /<a href="\/train\/gym\/"/, "헬스 쪽은 메뉴에 없고 근력 탭 아래 [헬스 기록]으로");
  assert.match(gymSide, /class="sh-it sh-rail"[^>]*aria-current="true"|aria-current="true"[^>]*class="sh-it sh-rail"/, "아이패드 훈련 칸 켜짐");
  assert.match(gym, /<nav class="tr-tabs" aria-label="훈련 종류">[\s\S]*<a href="\/train\/strength\/" class="ui-seg-btn">근력<\/a><a href="\/train\/gym\/" class="ui-seg-btn" aria-current="page">헬스</);
  const strength = visibleHtml(await (await render("/train/strength/")).text());
  assert.match(strength, /<a href="\/train\/strength\/" class="ui-seg-btn" aria-current="page">근력</, "근력 쪽 = 근력 탭");
});

test("틀 1차 새 쪽(/train/gym/ · /train/diet/ · /meet/feed/) 정적 HTML 설명 글 0 — 동작 자세히 닫힘 · ⓘ · 사람이 쓴 글은 브라우저에서", async () => {
  const gym = visibleHtml(await (await render("/train/gym/")).text());
  assert.doesNotMatch(gym, /class="ui-card tr-mdet"|<figcaption|class="tr-part-role"/, "근력: 동작 자세히는 눌러야 열림 · 그림 아래 풀이 없음");
  assert.equal(countOccurrences(gym, 'aria-pressed="true"><span class="tr-th"'), 0, "근력: 처음엔 고른 동작 없음");
  assert.match(gym, /class="tr-part-head"[\s\S]*?class="idot-body" hidden="">달릴 때: /, "근력: 달릴 때는 ⓘ 안");
  const diet = visibleHtml(await (await render("/train/diet/")).text());
  assert.match(diet, /id="tr-rc-title" class="tr-h">회복<\/h3>[\s\S]*?class="idot-body" hidden="">회복 기준 · /, "식단: 회복 기준은 ⓘ 안");
  const feed = visibleHtml(await (await render("/meet/feed/")).text());
  assert.equal(countOccurrences(feed, 'class="mt-feed-text mt-feed-skel" aria-hidden="true"'), 8, "피드: 글 8칸은 빈 틀");
  assert.doesNotMatch(feed, /class="mt-feed-text">|class="mt-meter-band" data-band/, "피드: 피드 글 · 온도 구간 글 없음");
  assert.match(feed, /<p class="mt-meter-band" aria-hidden="true">/, "피드: 온도 구간 자리는 빈 줄");
  assert.doesNotMatch(feed.slice(feed.indexOf('class="mt-roomlist"')), /<small>[^<]*: /, "피드: 톡 미리보기 없음");
});

test("옛 주소 /train/ 은 진짜 주소로 넘긴다(#gym·#diet·#훈련 포함) · 새 주소는 검색에 올리지 않는다(v2 틀 1차)", async () => {
  assert.deepEqual(movedFrameRoutes, ["/train/"]);
  const html = await (await render("/train/")).text();
  assert.match(html, /location\.replace\(h==="strength"\?"\/train\/strength\/"\+q:h==="gym"\?"\/train\/gym\/"\+q:h==="diet"\?"\/train\/diet\/"\+q:"\/train\/run\/"\+q\+/);
  assert.match(html, /q=location\.search/, "?run= 같은 물음 줄은 그대로 넘긴다(#190 차례대로 진행)");
  assert.equal(metadataOf(html).canonical, "https://robom.kr/train/run/");
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.ok(!sitemapRoutes.includes("/train/") && prerenderRoutes.includes("/train/"));
  for (const path of ["/train/run/", "/train/strength/", "/train/gym/", "/train/diet/", "/meet/feed/"]) {
    const page = await (await render(path)).text();
    assert.equal(metadataOf(page).canonical, `https://robom.kr${path}`, path);
    assert.ok(!sitemapRoutes.includes(path) && prerenderRoutes.includes(path), path);
  }
});

test("약관·404·환불·계정 지우기도 앱 틀(왼쪽 메뉴·아래 탭) 안에서 연다(대개편 0-B)", async () => {
  // ㉒: open 단계의 /refund/ 는 틀 없이 넘기는 화면(misc-pages 시험)이라 뺀다.
  for (const path of ["/terms/", "/privacy/", "/terms/location/", ...(premiumVisible ? ["/refund/"] : []), "/account/delete/", "/support/", "/no-such-page/"]) {
    const response = await render(path);
    const visible = visibleHtml(await response.text());
    assert.match(visible, /class="sh-side"/, `${path}: 왼쪽 메뉴`);
    assert.match(visible, /class="sh-tabs"/, `${path}: 아래 탭`);
    assert.doesNotMatch(visible, /class="pub-nav"/, `${path}: 공개 윗줄 없음`);
  }
});

test("대회 자료와 대회 쪽은 공식 출처가 있는 진짜 대회만 담는다", async () => {
  const { asOf, count, races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  assert.match(asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(races.length, count);
  assert.ok(count >= 200, `대회 ${count}개`);
  assert.equal(new Set(races.map((race) => race.id)).size, count);
  const sidos = new Set();
  for (const race of races) {
    assert.match(race.id, /^[a-z0-9-]+$/, race.id);
    assert.match(race.officialUrl, /^https?:\/\//, `${race.id}: 공식 주소`);
    assert.ok(race.sources.length >= 1 && race.sources.every((source) => /^https?:\/\//.test(source.url) && /^\d{4}-\d{2}-\d{2}$/.test(source.checked)), `${race.id}: 출처`);
    // 날짜는 첫 판(2026-12) 뒤로, 자료 기준일의 다음 해까지(해마다 다음 대회로 바뀌어도 시험이 낡지 않게).
    if (race.date) {
      assert.match(race.date, /^\d{4}-\d{2}-\d{2}$/, `${race.id}: 날짜`);
      assert.ok(race.date >= "2026-12-01" && Number(race.date.slice(0, 4)) <= Number(asOf.slice(0, 4)) + 1, `${race.id}: 날짜 ${race.date}`);
    }
    else assert.equal(race.status, "tba", `${race.id}: 날짜 없는 대회는 미정`);
    assert.ok(!("verify" in race), `${race.id}: 확인 메모는 사이트로 보내지 않는다`);
    if (race.date) sidos.add(race.sido);
  }
  // 2026-07-01 광주+전남 → 전남광주 통합으로 시·도는 16개다.
  assert.equal(sidos.size, 16, "날짜가 나온 대회가 16개 시·도 모두에 있다");
  assert.ok(!races.some((race) => race.sido === "광주" || race.sido === "전남"), "예전 시·도 이름 없음");

  // 자료 점검(2026-12-06) 바로잡기: current 가 같을 때만 적용.
  // 2026-12-12 리드 결정: mara1080 은 근거로 쓰지 않는다. 주최 측 공지(run1080.com)로 확인한 칸만 남기고 나머지는 지웠다.
  const byId = new Map(races.map((race) => [race.id, race]));
  assert.deepEqual(byId.get("jeonbuk-31-marathon").distances.map((item) => item.label), ["31K", "하프", "10K", "5K"]);
  assert.deepEqual(byId.get("jeonbuk-31-marathon").fee, { "31K": 60000, "하프": 55000, "10K": 50000, "5K": 45000 });
  assert.deepEqual(byId.get("busan-geumjeongsanseong-trail-run").distances.map((item) => item.label), ["트레일 18K", "트레일 12K"]);
  assert.equal(byId.get("jecheon-uirimji-naked-marathon").startTime, "11:00");
  assert.equal(byId.get("geumsan-ginseng-wellbeing-marathon").startTime, "09:00");
  assert.equal(byId.get("season-end-marathon-incheon").city, "서해구");
  for (const id of ["goheung-nuriho-marathon", "yeonggwang-gwangpung-marathon"]) {
    assert.deepEqual(byId.get(id).distances.map((item) => item.label), ["하프", "10K", "5K"], `${id}: 전마협 일정표 종목`);
    assert.ok(byId.get(id).sources.some((source) => source.url.includes("run1080.com")), `${id}: 주최 측(전마협) 근거`);
  }
  // mara1080 은 출처로 쓰지 않는다: 바로잡기 줄의 근거 주소에도, 대회 출처에도 없다(접수 링크 값은 주최 측 공지가 거는 주소 그대로).
  const raceFixes = JSON.parse(await readFile(new URL("../data/corrections/races.json", import.meta.url), "utf8"));
  for (const item of raceFixes) {
    assert.ok(!item.source_url.includes("mara1080"), `${item.id}.${item.field}: 근거 주소에 mara1080 없음`);
    if (item.via) assert.doesNotMatch(item.via, /mara1080/, `${item.id}.${item.field}: via 에 mara1080 없음`);
  }
  for (const race of races) for (const source of race.sources) assert.ok(!source.url.includes("mara1080"), `${race.id}: mara1080 출처 ${source.url}`);
  const organizerCheck = races.filter((race) => race.organizerCheck).map((race) => race.id).sort();
  assert.deepEqual(organizerCheck, ["busan-hoedongho-trail-run", "busan-yeongdo-taejongdae-trail-run", "daegu-bungeoppang-trail-run", "gyeongju-tongpo-trail-run", "seoul-buramsan-trail-run"]);
  const tongpo = visibleHtml(await (await render("/races/gyeongju-tongpo-trail-run/")).text());
  assert.match(tongpo, /주최 측 확인 필요/);
  assert.deepEqual(raceRoutes, races.map((race) => `/races/${race.id}/`));

  const list = await (await render("/races/")).text();
  assert.match(visibleHtml(list), /<h1[^>]*>대회<\/h1>/);
  // §53(12/8 밤): 작은 글씨(자료 기준일)·요일 나누기·"거르기" 말을 뺐다.
  // ⑲ §62-4(#245): 구운 HTML(자바스크립트 전)에도 고르는 줄 · 달력 · 묶음이 다 있다. 고르는 줄 = [내 주변](안 눌린 채 — 열 때 위치를 묻지 않음)
  // · 거리 칩 묶음 · 보기 [달력 | 지도 | 목록](달력이 눌린 채). 옛 지역 select · "대회 고르기" 묶음 · 접수 중만 · 탭 줄은 없다.
  // 날짜 발표 전 대회는 맨 아래 접힌 "날짜 미정" 묶음.
  const listHtml = visibleHtml(list);
  assert.doesNotMatch(listHtml, /자료 기준일|거르기|모든 요일/);
  assert.match(listHtml, /class="rc-cal-grid"/);
  assert.match(listHtml, /class="rc-near" aria-pressed="false">.*?내 주변<\/button>/);
  assert.match(listHtml, /role="group" aria-label="거리"><button type="button" class="ui-dist rc-dchip" data-g="[a-z]+"/);
  assert.match(listHtml, /role="group" aria-label="보기 방식"><button type="button" aria-pressed="true">.*?달력<\/button>/);
  assert.doesNotMatch(listHtml, /aria-label="지역 고르기"|aria-label="대회 고르기"|class="rc-openonly"|접수 중만|class="rc-tabs"/);
  assert.match(listHtml, /class="rc-cal-name"/);
  for (const label of ["접수 중", "마감 임박", "접수 전·확인 필요", "마감·끝"]) assert.match(list, new RegExp(`class="rc-lgd" data-k="[a-z]+">${label}<`), `색 설명 ${label}`);
  assert.match(listHtml, /<section class="rc-grp" data-g="tba" data-n="[1-9]\d*" data-fold="true"[^>]*><h2 class="rc-grp-h"><button type="button"[^>]*class="rc-grp-fold" aria-expanded="false">.*?날짜 미정(?:<!-- -->)?\s*<b class="num">[1-9]\d*<\/b>/);
  // 모아 보기 쪽(달·지역·거리·이번 주말)도 작은 글씨(자료 기준일)와 "도구" 줄을 뺐다 — 도구는 메뉴 "러닝 도구"(/tools/, §56).
  for (const path of ["/races/weekend/", raceMonthRoutes[0], raceDistanceRoutes[0], raceRegionRoutes[0]]) {
    const page = visibleHtml(await (await render(path)).text());
    assert.doesNotMatch(page, /자료 기준일|class="cx-note"/, `${path}: 작은 글씨 없음`);
    assert.doesNotMatch(page, /<span class="cx-nav-k">도구<\/span>/, `${path}: 도구 줄 없음`);
    assert.match(page, /<nav class="cx-nav"/, `${path}: 모아 보기 길은 그대로`);
  }

  // 미리 보기 속 피리의 내 대회는 진짜 대회 자료와 맞는다(제15회 안중근 평화 마라톤 하프, 3/7 08:00, 여의도한강공원 물빛광장).
  const runner = await readFile(new URL("../data/preview-runner.ts", import.meta.url), "utf8");
  const mine = races.find((race) => race.id === "ahn-jung-geun-peace-marathon");
  assert.ok(runner.includes('raceId: "ahn-jung-geun-peace-marathon"') && !runner.includes("인천국제하프"), "내 대회 id");
  assert.equal(mine.date, "2027-03-07");
  assert.equal(mine.startTime, "08:00");
  assert.equal(mine.venue, "여의도한강공원 물빛광장");
  assert.ok(mine.distances.some((item) => item.group === "half"), "하프 종목");
  for (const text of ['date: "2027-03-07"', 'startTime: "08:00"', 'venue: "여의도한강공원 물빛광장"', 'goal: "1:55:00"', 'distance: "하프"']) assert.ok(runner.includes(text), `내 대회 ${text}`);
  // 프리미엄 남은 개수는 누구 것도 아님 → 예시 러너 대회 이름을 쓰지 않는다(로그인한 사람에게 내 대회처럼 보임, QA 2).
  const premiumHtml = visibleHtml(await (await render("/premium/")).text());
  assert.doesNotMatch(premiumHtml, /안중근 평화 마라톤/);
  if (premiumVisible) assert.match(premiumHtml, /대회 맞춤 플랜/);
  assert.equal(jsonLdNodes(list).filter((node) => node["@type"] === "ItemList").length, 1);

  // 날짜가 있는 대회 쪽은 Event 구조화 데이터를, 날짜 미정 대회는 지난 대회 날을 보여 준다.
  const dated = races.filter((race) => race.date);
  const tba = races.filter((race) => !race.date && race.prevDate);
  for (const race of [dated[0], dated.at(-1), dated.find((item) => item.fee), tba[0]]) {
    const html = await (await render(`/races/${race.id}/`)).text();
    const visible = visibleHtml(html);
    assert.ok(visible.includes(`href="${race.officialUrl.replaceAll("&", "&amp;")}"`), `${race.id}: 공식 사이트 링크`);
    assert.match(visible, /aria-label="현재 위치"/, `${race.id}: 돌아가는 길`);
    assert.doesNotMatch(visible, /확인한 곳/, race.id);
    const nodes = jsonLdNodes(html);
    assert.equal(nodes.filter((node) => node["@type"] === "BreadcrumbList").length, 1, race.id);
    const events = nodes.filter((node) => node["@type"] === "SportsEvent");
    if (race.date) {
      assert.equal(events.length, 1, race.id);
      assert.equal(events[0].name, race.name);
      assert.ok(events[0].startDate.startsWith(race.date), `${race.id}: startDate`);
      assert.equal(events[0].location.address.addressRegion, race.sido);
      assert.equal(events[0].sameAs, race.officialUrl);
      if (race.fee) assert.equal(events[0].offers.length, Object.keys(race.fee).length, `${race.id}: 참가비`);
    } else {
      assert.equal(events.length, 0, `${race.id}: 날짜 미정은 Event 없음`);
      assert.match(visible, /날짜 미정/, race.id);
    }
    assert.doesNotMatch(JSON.stringify(nodes), /aggregateRating|"review"/, `${race.id}: 지어낸 평점 없음`);
  }
});

test("장소 자료와 장소 쪽은 16개 시·도 모두의 진짜 장소를 좌표와 함께 담는다", async () => {
  const { places, count } = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8"));
  assert.equal(places.length, count);
  assert.equal(new Set(places.map((place) => place.id)).size, count);
  assert.equal(sidoSlugs.length, 16);
  assert.ok(sidoSlugs.includes("jeonnam-gwangju") && !sidoSlugs.includes("gwangju") && !sidoSlugs.includes("jeonnam"));
  const placeById = new Map(places.map((place) => [place.id, place]));
  assert.deepEqual([placeById.get("masan-marine-park").lat, placeById.get("masan-marine-park").lng], [35.186, 128.564]);
  assert.equal(placeById.get("wonju-stadium").lng, 127.943);
  assert.deepEqual([placeById.get("nammaeji").lat, placeById.get("nammaeji").lng], [35.828, 128.745]);
  assert.deepEqual([placeById.get("seonam-lake").lat, placeById.get("seonam-lake").lng], [35.517, 129.327]);
  assert.equal(placeById.get("cheongna-lake").city, "서해구");
  assert.equal(placeById.get("wolmi-park").city, "제물포구");
  // 인천 새 구와 전남광주(광주 5개 구 + 전남 시·군). 사라진 구는 목록에 없다.
  const regionsSource = await readFile(new URL("../data/regions.ts", import.meta.url), "utf8");
  const incheon = regionsSource.match(/ 인천: "([^"]+)"/)[1].split("|").map((item) => item.split(" ")[0]);
  for (const name of ["제물포구", "영종구", "서해구", "검단구"]) assert.ok(incheon.includes(name), `인천 ${name}`);
  for (const name of ["중구", "동구", "서구"]) assert.ok(!incheon.includes(name), `인천 ${name} 없음`);
  const jg = regionsSource.match(/ 전남광주: "([^"]+)"/)[1].split("|").map((item) => item.split(" ")[0]);
  for (const name of ["동구", "서구", "남구", "북구", "광산구", "목포시", "여수시", "순천시", "신안군"]) assert.ok(jg.includes(name), `전남광주 ${name}`);
  // 예전 시·도 주소는 남기되 새 주소를 canonical 로, 검색에서는 뺀다.
  assert.deepEqual(movedPlaceRoutes, ["/places/gwangju/", "/places/jeonnam/"]);
  for (const path of movedPlaceRoutes) {
    const html = await (await render(path)).text();
    assert.equal(metadataOf(html).canonical, "https://robom.kr/places/jeonnam-gwangju/", path);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, path);
    assert.ok(!sitemapRoutes.includes(path) && prerenderRoutes.includes(path), path);
  }
  const bySido = new Map();
  for (const place of places) {
    assert.ok(place.lat > 33 && place.lat < 38.7 && place.lng > 124.5 && place.lng < 131, `${place.id}: 좌표`);
    assert.ok(!("rating" in place) && !("reviews" in place), `${place.id}: 지어낸 후기 숫자 없음`);
    bySido.set(place.sido, (bySido.get(place.sido) ?? 0) + 1);
  }
  assert.equal(bySido.size, 16);
  for (const [sido, total] of bySido) assert.ok(total >= 3, `${sido}: 장소 ${total}곳`);

  assert.match(visibleHtml(await (await render("/places/")).text()), /<h1/);
  for (const path of placeRoutes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(visibleHtml(html), /네이버 지도에서 사진·리뷰 보기/, path); // §15-21: 장소마다 네이버 지도 사진·리뷰로 가는 링크
    assert.equal(jsonLdNodes(html).filter((node) => node["@type"] === "ItemList").length, 1, path);
  }
  const busan = visibleHtml(await (await render("/places/busan/")).text());
  assert.match(busan, /id="gwangalli-beach"/);
  assert.match(busan, /SGIS/, "지도 경계 출처 표시");
});

test("㉒ open: 첫 화면 · 고객센터 · 계정 지우기에 프리미엄 글 · 값 · 링크가 없다", { skip: premiumVisible && "paid 빌드" }, async () => {
  for (const path of ["/", "/help/", "/support/", "/account/delete/", "/places/", "/tools/", "/login/"]) {
    const html = visibleHtml(await (await render(path)).text());
    for (const word of ["프리미엄", "사전 체험", "곧 오픈", "오픈하면 알림"]) assert.ok(!html.includes(word), `${path}: ${word}`);
    for (const price of ["11,900", "59,900", "129,000"]) assert.ok(!html.includes(price), `${path}: ${price}`);
    assert.doesNotMatch(html, /(?<![\d,])99,000(?!\d)/, `${path}: 99,000`);
    assert.doesNotMatch(html, /href="\/(premium|refund)\/"/, `${path}: /premium/ · /refund/ 링크`);
  }
});

test("프리미엄·고객센터·환불·계정 지우기 쪽은 값과 환불 약속을 그대로 보여 준다", { skip: !premiumVisible && "open 빌드(프리미엄 가림)" }, async () => {
  const premium = visibleHtml(await (await render("/premium/")).text());
  for (const text of ["로봄 프리미엄", "11,900", "59,900", "99,000", "129,000", "결제 후 7일 안 전액 환불", "결제 방법은 정식 오픈 때 먼저 안내"]) assert.ok(premium.includes(text), `premium: ${text}`);
  // 결정 2(12/10): 웹만으로 끝까지 — 앱으로 보내는 버튼·누르면 "앱에서" 알림만 뜨던 가짜 버튼은 없다.
  for (const gone of ["앱에서 프리미엄 보기", "웹 결제 없음 · 앱에서 결제", "사전 체험하기 (남은"]) assert.ok(!premium.includes(gone), `premium 옛 버튼: ${gone}`);
  for (const forbidden of ["무료 체험", "7일 무료", "카드 번호"]) assert.ok(!premium.includes(forbidden), `premium: ${forbidden}`);
  // 정식 오픈 날은 아직 모른다(24판 §15, 12/6 피리님 말: 프리미엄 사전 체험 이벤트). 날짜·D-day·제안 중인 값은 보이지 않는다.
  for (const text of ["프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정", "오픈하면 알림 받기", "무료 › 프리미엄", "매번", "기록은 잠그지 않음"]) assert.ok(premium.includes(text), `premium: ${text}`);
  // v2 11a 1차: 웹에서 못 세는 남은 개수는 보이지 않는다(MASTER_PLAN_V2 3-15).
  for (const gone of ["남은 개수", "처음 받는 개수"]) assert.ok(!premium.includes(gone), `premium: ${gone}`);
  const home = visibleHtml(await (await render("/")).text());
  // 새 첫 화면(3초 판)에는 프리미엄 카드가 없다: 상태는 윗줄 프리미엄 칸(모든 쪽 같음)으로 보인다.
  assert.match(home, /<a href="\/premium\/" class="sh-pm" aria-label="프리미엄 · 곧 오픈"/, "home: premium status");
  // 첫 화면의 "곧 접수하는 대회" 줄·대회 모아 보기 링크는 진짜 대회 날짜(예: "1월 1일(금) 접수 시작")를 보여 준다(REQUESTS D1 → 11a).
  // 결제·오픈 문구 검사는 대회 쪽으로 가는 링크(<a href="/races/…">…</a>)만 빼고 나머지 전부에 그대로 한다 — 대회 링크 안 글은 대회 이름·날짜뿐이다.
  const homeRaceLinks = home.match(/<a [^>]*href="\/races\/[^"]*"[^>]*>[\s\S]*?<\/a>/g) ?? [];
  for (const link of homeRaceLinks) assert.doesNotMatch(link.replace(/<[^>]+>/g, " "), /프리미엄|결제|맛보기|원\/월/, `home 대회 링크에 결제 글 없음: ${link.slice(0, 80)}`);
  const homeWithoutRaceLinks = homeRaceLinks.reduce((rest, link) => rest.replace(link, ""), home);
  for (const [name, html] of [["premium", premium], ["home", homeWithoutRaceLinks], ["help", visibleHtml(await (await render("/help/")).text())]]) {
    for (const forbidden of ["1월 오픈", "1월 1일", "12월 31일", "1월 31일", "12월은 맛보기", "맛보기", "가오픈", "곧 열려요", "열리면 알림", "월 9,900원", "9,900원/월"]) assert.ok(!html.includes(forbidden), `${name}: ${forbidden}`);
    assert.doesNotMatch(html, /프리미엄[^<]{0,12}D-\d/, `${name}: premium D-day`);
  }
  const help = visibleHtml(await (await render("/help/")).text());
  assert.match(help, /hello\.robom@gmail\.com/);
  assert.match(help, /href="\/refund\/"/);
  const refund = visibleHtml(await (await render("/refund/")).text());
  for (const text of ["7일", "전액 환불", "3영업일"]) assert.ok(refund.includes(text), `refund: ${text}`);
  assert.ok(!refund.includes("48시간"), "refund: 확인 안 된 48시간 약속 없음");
  const remove = visibleHtml(await (await render("/account/delete/")).text());
  for (const text of ["계정 지우기", "15분", "hello.robom@gmail.com"]) assert.ok(remove.includes(text), `account/delete: ${text}`);
});

test("네이버 소유확인과 검색엔진 접근 계약은 빌드 결과에 남는다", async () => {
  const home = await (await render("/")).text();
  assert.match(home, /<meta name="naver-site-verification" content="b035d46dc4cc69df1255fa027ad8e939179f8150"/);
  const googleVerification = await readFile(new URL("../public/googledadbb8e65c2a996b.html", import.meta.url), "utf8");
  assert.equal(googleVerification.trim(), "google-site-verification: googledadbb8e65c2a996b.html");
  const robots = await readFile(new URL("../public/robots.txt", import.meta.url), "utf8");
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Sitemap: https:\/\/robom\.kr\/sitemap\.xml/);
  const appAds = await readFile(new URL("../public/app-ads.txt", import.meta.url), "utf8");
  assert.equal(appAds.trim(), "google.com, pub-4482175489876829, DIRECT, f08c47fec0942fa0");
  const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(packageJson.scripts["family:verify"], /sitemap:check/);
});

test("지원·정책·라이선스 경로를 유지한다", async () => {
  const routes = [
    ["/support", "고객센터"], ["/privacy", "개인정보처리방침"], ["/privacy/outbom", "야외봄 개인정보처리방침"],
    ["/privacy/homebom", "청약봄 개인정보처리방침"], ["/privacy/runningbom", "로봄 앱 개인정보처리방침"],
    ["/privacy/certbom", "자격증봄 개인정보처리방침"],
    ["/terms", "이용약관"], ["/licenses", "오픈소스 라이선스"], ["/open-source", "오픈소스 라이선스"],
    ["/auth/callback", "계정 없이 계속 이용"],
  ];
  for (const [path, copy] of routes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), new RegExp(copy), path);
  }
  const licenses = visibleHtml(await (await render("/licenses")).text());
  assert.match(licenses, /github\.com\/robom-labs\/runningbom/);
  for (const id of oldAppIds) assert.doesNotMatch(licenses, new RegExp(`robom-labs/${id}`), `licenses: ${id}`);
  const authScrubber = await readFile(new URL("../app/auth/callback/auth-query-scrubber.tsx", import.meta.url), "utf8");
  assert.match(authScrubber, /history\.replaceState/);
  assert.doesNotMatch(authScrubber, /URLSearchParams|get\(["']code/);
});

test("registry와 생성된 홈페이지 앱 메타데이터가 일치하고, 사이트에는 로봄(러닝봄) 앱만 싣는다", async () => {
  const [registrySource, generatedSource] = await Promise.all([
    readFile(new URL("../../ops/registry/apps.yml", import.meta.url), "utf8"),
    readFile(new URL("../app/generated-app-data.ts", import.meta.url), "utf8"),
  ]);
  const registry = siteApps(parseRegistry(registrySource));
  const generatedApps = JSON.parse(generatedSource.match(/generatedAppMeta = (\[[\s\S]*\]) as const;/)[1]);
  assert.deepEqual(registry.map(({ id }) => id), ["runningbom"]);
  assert.deepEqual(generatedApps.map(({ id }) => id), registry.map(({ id }) => id));
  for (const app of registry) {
    const generated = generatedApps.find((item) => item.id === app.id);
    assert.equal(generated.version, app.version);
    assert.equal(generated.webUrl, app.web_url);
    assert.equal(generated.stableInstallUrl, `https://robom.kr/get/${app.id}`);
    assert.equal(generated.googlePlayStatus, app.google_play_status);
    assert.equal(generated.appStoreStatus, app.app_store_status);
  }
  // 예전 패밀리 앱 자료는 사이트 묶음에 들어가지 않는다. 예전 앱용 /family/ 자료(apps.json·icons.svg)도 지웠다.
  for (const id of oldAppIds) assert.doesNotMatch(generatedSource, new RegExp(id), `generated-app-data: ${id}`);
  for (const name of ["야외봄", "청약봄", "자격증봄"]) assert.doesNotMatch(generatedSource, new RegExp(name), `generated-app-data: ${name}`);
  for (const path of ["../public/family/apps.json", "../public/family/icons.svg"]) await assert.rejects(access(new URL(path, import.meta.url)), path);
});

test("QR·글꼴·아이콘 자산과 모바일 접근성 계약이 존재하며 PWA 설치는 꺼져 있다", async () => {
  const apps = siteApps(await registryApps());
  const cssFiles = ["tokens", "base", "ui", "shell", "public"];
  const [packageJson, versionSource, serviceWorker, layoutSource, cleanupSource, favicon48, favicon96, faviconIco, fontsCss, globals, ...cssParts] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../../VERSION", import.meta.url), "utf8"),
    readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/PwaRegistration.tsx", import.meta.url), "utf8"),
    readFile(new URL("../public/favicon-48.png", import.meta.url)),
    readFile(new URL("../public/favicon-96.png", import.meta.url)),
    readFile(new URL("../public/favicon.ico", import.meta.url)),
    readFile(new URL("../public/fonts/fonts.css", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    ...cssFiles.map((name) => readFile(new URL(`../styles/${name}.css`, import.meta.url), "utf8")),
  ]);
  const css = cssParts.join("\n");
  await Promise.all([
    "../public/og-v2.png", "../public/icons/robom-192.png", "../public/icons/robom-512.png", "../public/fonts/LICENSE.txt",
    "../public/fonts/barlow/barlow-condensed-600-italic.woff2", "../public/fonts/barlow/barlow-condensed-700-italic.woff2",
    ...apps.flatMap(({ id }) => [`../public/install/qr/${id}.svg`, `../public/install/qr/${id}.png`]),
  ].map((path) => access(new URL(path, import.meta.url))));
  // v2 틀 1차: 옛 SVG(봄 꽃 마크·옛 탭 아이콘)는 지웠다 — 로고·아이콘은 로봄 러너(brand/mascot) PNG 한 벌.
  for (const path of ["../public/favicon.svg", "../public/icons/robom.svg", "../public/icons/runningbom.svg", "../public/brand/bom-robom.svg", "../public/brand/bom-runningbom.svg"]) {
    await assert.rejects(access(new URL(path, import.meta.url)), path);
  }
  // 예전 패밀리 앱(야외봄·청약봄·자격증봄)의 아이콘·워드마크·설치 QR 은 지웠고, QR 목록에는 로봄(러닝봄) 것만 있다.
  for (const id of oldAppIds) {
    for (const path of [`../public/icons/${id}.svg`, `../public/brand/bom-${id}.svg`, `../public/install/qr/${id}.svg`, `../public/install/qr/${id}.png`]) {
      await assert.rejects(access(new URL(path, import.meta.url)), path);
    }
  }
  const qrManifest = JSON.parse(await readFile(new URL("../public/install/qr/manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(qrManifest.apps, [{ id: "runningbom", destination: "https://robom.kr/get/runningbom" }]);
  for (const name of cssFiles) assert.match(globals, new RegExp(`styles/${name}\\.css`), `globals.css → ${name}.css`);
  // 터치 영역·안전 영역·움직임 줄이기·초점 고리.
  assert.match(css, /min-height:\s*48px/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--coral\)/);
  // 디자인 토큰(PC_BRIEF §3)과 세 가지 틀 모양.
  for (const token of ["--bg: #fff9f5", "--navy: #1d3047", "--sub: #5c6b80", "--coral: #f35f46", "--coral-strong: #d93d22", "--side-w: 248px", "--rail-w: 76px"]) assert.ok(css.includes(token), token);
  assert.match(css, /@media \(max-width: 1199px\)/);
  assert.match(css, /@media \(max-width: 767px\)/);
  assert.doesNotMatch(css, /\.ad-placeholder/);
  // 글꼴은 같은 주소에서 직접 준다(외부 글꼴 요청 없음). 워드마크 글자는 윤곽선이라 Jua 글꼴을 싣지 않는다.
  assert.match(fontsCss, /font-family:"Noto Sans KR"/);
  assert.match(fontsCss, /font-family:"Barlow Condensed";font-style:italic;font-weight:700/);
  assert.doesNotMatch(fontsCss, /https?:\/\//);
  assert.doesNotMatch(`${fontsCss}${layoutSource}${css}`, /fonts\.googleapis\.com|fonts\.gstatic\.com|Jua/);
  const siteVersion = versionSource.trim();
  assert.equal(JSON.parse(packageJson).version, siteVersion);
  assert.match(packageJson, /"qrcode": "1\.5\.4"/);
  // PWA OFF: manifest 링크가 없고, 서비스워커를 등록하지 않으며 기존 것을 정리만 한다.
  assert.doesNotMatch(layoutSource, /rel="manifest"/);
  assert.match(layoutSource, /PwaCleanup/);
  assert.doesNotMatch(cleanupSource, /serviceWorker\.register\b/);
  assert.match(cleanupSource, /unregister\(\)/);
  assert.match(cleanupSource, /robom-site-v/);
  // sw.js는 스스로를 해제하고 예전 캐시만 비운다(self-destroying).
  assert.match(serviceWorker, /self\.registration\.unregister\(\)/);
  assert.match(serviceWorker, /robom-site-v/);
  assert.deepEqual(pngDimensions(await readFile(new URL("../public/og-v2.png", import.meta.url))), { width: 1200, height: 630 }, "공유 그림 1200×630");
  await assert.rejects(access(new URL("../public/og.png", import.meta.url)), "옛 패밀리 공유 그림은 지움");
  assert.deepEqual(pngDimensions(favicon48), { width: 48, height: 48 });
  assert.deepEqual(pngDimensions(favicon96), { width: 96, height: 96 });
  assert.equal(faviconIco.readUInt16LE(2), 1);
});

test("Pages 프리렌더에는 새 사이트 쪽·대회·장소·설치·정책이 포함되고 미리보기(/apps) 경로는 없다", async () => {
  const script = await readFile(new URL("../scripts/prerender-static.mjs", import.meta.url), "utf8");
  const routesSource = await readFile(new URL("../scripts/site-routes.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(routesSource, /public\/family\/apps\.json/);
  assert.doesNotMatch(routesSource, /oldAppIds\.map\(\(id\) => `\/get\//);
  for (const id of oldAppIds) assert.ok(oldAppRoutes.includes(`/privacy/${id}/`) && !prerenderRoutes.includes(`/get/${id}/`), `예전 앱 주소 ${id}`);
  assert.doesNotMatch(`${script}${routesSource}`, /\/apps\/\$\{id\}/);
  assert.match(script, /prerenderRoutes/);
  // 모든 공개·미리 보기·예전 주소가 프리렌더 목록에 있다.
  for (const path of [...sitemapRoutes, ...previewRoutes, ...legacyHiddenRoutes, ...oldAppRoutes]) assert.ok(prerenderRoutes.includes(path), `prerender: ${path}`);
  assert.ok(prerenderRoutes.length >= 17 + 200 + 8 + 7 + 12);
  // 브라우저에서 움직이는 부분이 있어 하이드레이션 스크립트를 유지하고, 없는 주소용 404.html 을 만든다.
  assert.match(script, /하이드레이션 스크립트 없음/);
  assert.doesNotMatch(script, /\.replace\(\/<script\(\?!/, "스크립트를 지우지 않는다");
  assert.match(script, /404\.html/);
  assert.match(script, /CNAME/);
  assert.match(script, /nojekyll/);
  assert.match(script, /sw\.js/);
  // 콜백 쪽 인증 query 는 프리렌더가 미리 지우지 않는다(R5 §1-5): 코드를 세션으로 바꾼 뒤 CallbackView 가 지운다.
  assert.doesNotMatch(script, /history\.replaceState/);
  assert.match(await readFile(new URL("../components/auth/CallbackView.tsx", import.meta.url), "utf8"), /scrubAuthQuery/);
});

test("분석 adapter는 기본 OFF이며 금지 필드와 비밀을 scrub한다", async () => {
  const source = await readFile(new URL("../app/family-analytics.ts", import.meta.url), "utf8");
  assert.match(source, /NEXT_PUBLIC_FAMILY_ANALYTICS_ENDPOINT/);
  assert.match(source, /if \(!ENDPOINT \|\| !this\.consented\(\)\) return/);
  for (const forbidden of ["latitude", "longitude", "address", "token", "medicine", "hospital", "raw_query"]) assert.match(source, new RegExp(forbidden));
  assert.match(source, /credentials: "omit"/);
});

test("저장소에 지도·날씨 열쇠나 개인 정보가 들어 있지 않다", async () => {
  const files = ["../lib/weather.ts", "../lib/site.ts", "../components/WebMap.tsx", "../app/layout.tsx"];
  for (const file of files) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /ncpKeyId=[A-Za-z0-9]{6,}|apikey=[A-Za-z0-9]{6,}|api_key\s*[:=]\s*["'][A-Za-z0-9]{8,}/i, file);
  }
  const weather = await readFile(new URL("../lib/weather.ts", import.meta.url), "utf8");
  assert.match(weather, /sessionStorage/);
  assert.match(weather, /credentials: "omit"/);
  const map = await readFile(new URL("../components/WebMap.tsx", import.meta.url), "utf8");
  assert.match(map, /NEXT_PUBLIC_NAVER_MAP_KEY_ID/);
});

test("날씨: 운영은 기상청(빌드 때 받은 파일)만 읽고, Open-Meteo·공공데이터 열쇠는 브라우저 묶음에 없다", async () => {
  const weather = await readFile(new URL("../lib/weather.ts", import.meta.url), "utf8");
  assert.match(weather, /WEATHER_DEV_FALLBACK = process\.env\.NODE_ENV !== "production" && process\.env\.NEXT_PUBLIC_WEATHER_DEV_FALLBACK === "open-meteo"/);
  assert.doesNotMatch(weather, /open-meteo\.com/);
  const kma = await readFile(new URL("../lib/weather/kma.ts", import.meta.url), "utf8");
  assert.doesNotMatch(kma, /apis\.data\.go\.kr|serviceKey|DATA_GO_KR/);
  const { readdir } = await import("node:fs/promises");
  const assetsDir = new URL("../dist/client/assets/", import.meta.url);
  const scripts = (await readdir(assetsDir)).filter((name) => name.endsWith(".js"));
  assert.ok(scripts.length > 0, "브라우저 묶음이 있다");
  for (const name of scripts) {
    const source = await readFile(new URL(name, assetsDir), "utf8");
    assert.doesNotMatch(source, /open-meteo\.com/, `${name}: 운영 묶음에 Open-Meteo 주소가 없다`);
    assert.doesNotMatch(source, /apis\.data\.go\.kr|serviceKey=|DATA_GO_KR_SERVICE_KEY/, `${name}: 공공데이터 열쇠·주소가 없다`);
  }
});

test("대회 지난 5년 같은 날 날씨: 기상청 자료, 대회 id 와 맞고, 어제까지의 관측만 쓴다", async () => {
  const doc = JSON.parse(await readFile(new URL("../data/race-weather.json", import.meta.url), "utf8"));
  const races = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8")).races;
  const byId = new Map(races.map((race) => [race.id, race]));
  assert.equal(doc.credit, "기상청 자료");
  assert.equal(doc.licence, "공공누리 제1유형");
  const ids = Object.keys(doc.races);
  assert.ok(ids.length >= 150, `날씨가 있는 대회 ${ids.length}개`);
  for (const id of ids) {
    const race = byId.get(id);
    assert.ok(race, `${id}: races.json 에 있는 대회`);
    const w = doc.races[id];
    assert.ok(race.date || race.prevDate, `${id}: 날짜나 작년 날짜가 있다`);
    assert.equal(w.md, (race[w.basis] ?? "").slice(5, 10), `${id}: 본 월-일이 대회 날짜와 같다`);
    assert.ok(w.years.length >= 4 && w.years.length <= 5, `${id}: 4~5년`);
    assert.equal(w.sum.n, w.years.length);
    assert.ok(w.sum.rainYears >= 0 && w.sum.rainYears <= w.years.length);
    for (const year of w.years) {
      assert.ok(year.d < doc.generated, `${id}: ${year.d} 는 자료 만든 날 전`);
      assert.equal(year.h.length, 6, `${id}: 출발 -1시간 ~ +4시간 6칸`);
    }
  }
  for (const race of races) if (!race.date && !race.prevDate) assert.equal(doc.races[race.id], undefined, `${race.id}: 날짜가 없으면 날씨 없음`);
});

test("브라우저로 가는 빌드 결과(dist/client)에는 예전 패밀리 앱 이름·자료가 없다", async () => {
  const clientDir = new URL("../dist/client/", import.meta.url);
  const files = (await readdir(clientDir, { recursive: true })).filter((name) => /\.(?:js|mjs|css|html|json|svg|txt|xml)$/.test(name));
  assert.ok(files.some((name) => name.endsWith(".js")), "빌드된 JS 가 있다");
  const forbidden = /야외봄|청약봄|자격증봄|outbom|homebom|certbom/;
  // 남겨 둔 예전 앱 개인정보 처리방침 쪽(/privacy/<id>/)은 라우터 경로 표에 주소 조각("privacy","outbom")으로만 나온다. 그것 하나만 빼고 본다.
  const keptPrivacyRoute = /[`"']privacy[`"'],\s*[`"'](?:outbom|homebom|certbom)[`"']/g;
  for (const name of files) assert.doesNotMatch((await readFile(new URL(name, clientDir), "utf8")).replace(keptPrivacyRoute, ""), forbidden, name);
});

test("초보 길(/start/)은 앱 틀 안의 한 화면이고, 첫 HTML 은 기다림 자리뿐(기록은 기기에서 읽음) · 검색에는 올린다(⑱-2)", async () => {
  const response = await render("/start/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>처음 달리기 · 걷기부터 30분 달리기까지 \| 로봄<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/robom\.kr\/start\/"/);
  const visible = visibleHtml(html);
  assert.match(visible, /class="sh-side"/);
  assert.match(visible, /class="ez-wait"/);
  for (const forbidden of ["결제", "D-day", "실패"]) assert.doesNotMatch(visible.slice(visible.indexOf("<main"), visible.indexOf("</main>")), new RegExp(forbidden), forbidden);
});
