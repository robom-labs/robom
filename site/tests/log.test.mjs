// 기록(/log/)·기록 상세(/log/<id>/) 미리 보기의 렌더 결과 계약. `npm test` 가 빌드한 워커로 쪽을 그려 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { logRoutes, premiumVisible, prerenderRoutes, sitemapRoutes } from "../scripts/site-routes.mjs";

const workerPath = (path) => (path === "/" ? "/" : path.replace(/\/$/, ""));
const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `log-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(routePath) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${workerPath(routePath)}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
const visibleHtml = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
const count = (haystack, needle) => haystack.split(needle).length - 1;
// React 가 글자 사이에 넣는 <!-- --> 표시는 빈칸 없이 지운다.
const textOf = (html) => visibleHtml(html).replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("기록 상세 주소는 예시 러너의 최근 기록 8개이고, 프리렌더에는 있고 사이트맵에는 없다", async () => {
  assert.deepEqual(logRoutes, [
    "/log/2026-12-03-tempo/", "/log/2026-12-01-easy/", "/log/2026-11-29-recovery/", "/log/2026-11-28-long/",
    "/log/2026-11-26-tempo/", "/log/2026-11-24-easy/", "/log/2026-11-20-10k/", "/log/2026-11-14-long/",
  ]);
  for (const path of logRoutes) {
    assert.ok(prerenderRoutes.includes(path), `prerender: ${path}`);
    assert.ok(!sitemapRoutes.includes(path), `sitemap 에 미리 보기 상세 ${path}`);
  }
  const sitemap = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  assert.doesNotMatch(sitemap, /\/log\//);
  assert.equal((await render("/log/not-a-run/")).status, 404);
});

test("기록(⑱-7)은 이 기기의 기록 화면: 서버 그림은 머리 + 뼈대만(예시 러너 숫자 없음), 기록 넣기는 /log/new/", async () => {
  const response = await render("/log/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  const text = textOf(html);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(visible, /class="sh-preview"/);
  assert.equal(count(visible, "<h1"), 1);
  assert.match(visible, /<h1[^>]*>기록<\/h1>/);
  assert.match(visible, /class="lgs"/, "기록 화면 틀");
  // 기기 기록은 브라우저에서만 읽는다: 서버 그림에는 예시 기록 · 예시 숫자 · 표가 없다
  for (const banned of ["가장 최근 기록", "12월 달력", "lg-table", "지금 가져오기", "가오픈", "맛보기", "곧 열려요"]) assert.ok(!visible.includes(banned), `${banned} 없음`);
  assert.doesNotMatch(text, /실패/);
  const add = await render("/log/new/");
  assert.equal(add.status, 200);
  const addHtml = visibleHtml(await add.text());
  assert.match(addHtml, /<h1[^>]*>기록 넣기<\/h1>/);
  assert.match(addHtml, /class="sh-preview"/);
});

test("기록 상세는 빵부스러기·200m 가린 지도·숫자·목표·1km·심박·잠긴 카드 하나·오른쪽 칸 순서·기록 카드 버튼을 그린다", async () => {
  const titles = new Set();
  for (const path of logRoutes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const visible = visibleHtml(html);
    const text = textOf(html);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, `${path}: noindex`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://robom.kr${path}"`), `${path}: canonical`);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), `${path}: 고유 title`);
    titles.add(title);
    assert.match(visible, /class="sh-preview"/, `${path}: 미리 보기 띠`);
    assert.equal(count(visible, "<h1"), 1, `${path}: h1`);
    assert.match(visible, /<nav class="ui-crumb"[^>]*><a[^>]*href="\/log\/"[^>]*>기록<\/a>/, `${path}: 빵부스러기`);
    assert.match(visible, /<svg class="lgm"/, `${path}: 지도`);
    assert.match(text, /출발·도착 200m 가림/, `${path}: 집 근처 가림`);
    // 코랄은 "기록 카드"(PC 머리 + 휴대폰 맨 아래 고정, 화면마다 하나만 보인다) — 20-P2: 옛 공유 카드 창 대신 카드 · [저장] 칸(#lgd-cert)으로 간다
    assert.equal(count(visible, "ui-btn--primary"), 2, `${path}: 코랄`);
    assert.equal(count(visible, 'href="#lgd-cert"'), 2, `${path}: 코랄 둘 다 기록 카드 칸으로`);
    assert.equal(count(visible, 'id="lgd-cert"'), 1, `${path}: 기록 카드 칸 하나(코랄이 갈 곳)`);
    assert.equal(count(visible, 'data-cert-box="record"'), 1, `${path}: 기록 카드`);
    assert.equal(count(visible, "data-cert-save"), 1, `${path}: [저장] 하나`);
    assert.equal(count(visible, "data-cert-go"), 0, `${path}: 미리 보기 기록 = [인증] 없음`);
    assert.equal(count(text, "공유 카드 만들기"), 0, `${path}: 옛 공유 버튼 없음`);
    assert.equal(count(visible, "lgd-share"), 0, `${path}: 옛 공유 카드 창 없음`);
    // 잠긴 카드는 옛 길(paid)에서만 하나 · 열림이면 정해 둔 그림뿐이라 숨김(22-P1)
    assert.equal(count(visible, 'class="ui-card lgd-deep"'), premiumVisible ? 1 : 0, `${path}: 더 깊이 카드`);
    // 오른쪽 칸 순서: 코치 → 날씨 → 신발 → 출처
    const order = ["코치 한마디", "그때 날씨", "신발", "기록 출처"].map((word) => text.indexOf(word));
    assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), `${path}: 오른쪽 순서 ${order}`);
    assert.match(text, /1km마다/);
    assert.match(text, /케이던스/);
    for (const banned of ["가오픈", "맛보기", "곧 열려요", "무료 체험", "© NAVER"]) assert.ok(!text.includes(banned), `${path}: ${banned}`);
  }

  const tempo = textOf(await (await render("/log/2026-12-03-tempo/")).text());
  for (const value of ["템포런 35분", "12월 3일 템포런", "10K 50분 깨기 · 4주차", "계획대로", "망원한강공원", "6.21", "35:02", "5:39", "156", "174", "372", "+62 XP", "목표와 실제", "5:25~5:35", "심박 구간"]) assert.ok(tempo.includes(value), `템포런 ${value}`);
  // 기록 출처: 달린 길은 로봄(휴대폰 GPS), 거리·페이스·심박은 워치
  assert.match(tempo, /거리 · 페이스 · 심박 갤럭시 워치/);
  assert.match(tempo, /달린 길 · 휴대폰 GPS 로봄/);
  assert.match(tempo, /합친 기록/);
  // 심박 구간 합 = 기록 시간(35:02 = 0:40 + 3:10 + 9:42 + 20:18 + 1:12)
  for (const zone of ["0:40", "3:10", "9:42", "20:18", "1:12"]) assert.ok(tempo.includes(zone), `심박 구간 ${zone}`);

  // 심박 없는 로봄 기록은 심박 칸을 그리지 않는다(0으로 그리지 않음)
  const recovery = visibleHtml(await (await render("/log/2026-11-29-recovery/")).text());
  assert.doesNotMatch(recovery, /평균 심박/);
  assert.doesNotMatch(recovery, /data-k="hr"/);
  // 계획 없는 기록 측정은 목표 카드를 숨기고 "최고 기록" 칩을 단다
  const test10k = textOf(await (await render("/log/2026-11-20-10k/")).text());
  assert.match(test10k, /최고 기록/);
  assert.match(test10k, /52:10/);
  assert.doesNotMatch(test10k, /목표와 실제/);
});
