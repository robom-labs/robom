// 기록(/log/)·기록 상세(/log/<id>/) 미리 보기의 렌더 결과 계약. `npm test` 가 빌드한 워커로 쪽을 그려 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PREMIUM_VISIBLE } from "../lib/site.ts";
import { logRoutes, prerenderRoutes, sitemapRoutes } from "../scripts/site-routes.mjs";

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

test("기록 목록은 최근 기록·이번 주 → 고른 달(이번 달) 요약 5칸 → 일요일 달력·훈련 나눔 → 거르기·그달 표, 기록 가져오기를 그린다(§49·§52)", async () => {
  const response = await render("/log/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  const text = textOf(html);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(visible, /class="sh-preview"/);
  assert.match(text, /예시 러너의 화면 · 앱에서 달리면 내 기록으로/);
  assert.equal(count(visible, "<h1"), 1);
  // 머리줄: 달 고르기 + 기록 가져오기(받은 시각 없음)
  assert.match(text, /2026년 12월/);
  assert.match(visible, /role="group" aria-label="볼 달 고르기"/);
  assert.match(text, /기록 가져오기/);
  assert.doesNotMatch(text, /지금 가져오기|가져옴/);
  // 고른 달 요약: 거리·달린 횟수·달린 시간·평균 페이스·월 목표(적지 않았으면 "월 목표 정하기" — 근거 없는 108km 없음)
  for (const value of ["12월 거리", "12.2", "달린 횟수", "달린 시간", "평균 페이스", "6:09", "지난달 이맘때보다", "월 목표 정하기"]) assert.ok(text.includes(value), `요약 ${value}`);
  assert.doesNotMatch(text, /목표 108|108km/);
  // 맨 위(§52 11-5): 가장 최근 기록 + 이번 주(일~토) 7칸. 올해 12달 막대는 분석 칸으로 옮겼다
  assert.match(visible, /class="ui-card lg-now"/);
  assert.match(text, /가장 최근 기록 · 12월 3일 목/);
  assert.match(text, /이번 주 12\.6 – 12\.12/);
  assert.equal((visible.match(/<ol class="lg-wk7"[\s\S]*?<\/ol>/)?.[0].match(/<li /g) ?? []).length, 7, "이번 주 7칸");
  assert.equal(count(visible, 'class="lg-mbar"'), 0, "목록 칸에는 12달 막대 없음");
  assert.doesNotMatch(text, /2026년 달린 거리/);
  // 고른 달 달력(일요일부터) + 훈련 나눔
  assert.match(text, /12월 달력/);
  assert.match(visible, /<th scope="col" class="lg-cal-wd" data-dow="sun">일<\/th>/, "달력은 일요일부터");
  assert.match(visible, /class="lg-cal-wd" data-dow="sat">토<\/th><\/tr>/, "토요일이 끝");
  assert.match(text, /12월 훈련 나눔/);
  assert.match(visible, /href="\/log\/2026-12-03-tempo\/"[^>]*class="lg-cal-day"|class="lg-cal-day"[^>]*href="\/log\/2026-12-03-tempo\/"/, "달린 날은 그날 기록으로");
  // 거르기: 종류·거리·기기(워치·로봄 앱). 기간 칸은 없다(달 고르기가 대신)
  for (const label of ["종류", "거리", "기기", "5km 아래", "10km 이상", "워치", "로봄 앱"]) assert.ok(text.includes(label), `거르기 ${label}`);
  assert.doesNotMatch(visible, /aria-label="기간"/);
  assert.doesNotMatch(text, /최근 5주/);
  // 그달 기록만, 주 묶음은 일~토(그 달 날짜만)
  assert.match(text, /12월 기록 \d+ 개/);
  assert.match(text, /12월 1주 12\.1 – 12\.5 \(5일\)/);
  assert.doesNotMatch(text, /합쳐짐/, "합쳐짐 칩 없음(기기 그림이 말한다)");
  // 연결 카드·휴대폰 QR 카드는 기록 화면에서 빠졌다(가져오기 창·왼쪽 메뉴로)
  assert.doesNotMatch(visible, /class="ui-card lg-conn|class="ui-card lg-phone/);
  for (const banned of ["파일 올리기", "애플워치", "스트라바", "코로스", "순토", "폴라"]) assert.ok(!text.includes(banned), `${banned} 없음`);
  // 코랄 주 버튼은 고른 기록 칸의 "자세히 보기" 하나
  assert.equal(count(visible, "ui-btn--primary"), 1);
  assert.match(visible, /href="\/log\/2026-12-03-tempo\/"[^>]*>자세히 보기/);
  for (const banned of ["가오픈", "맛보기", "곧 열려요", "무료 체험"]) assert.ok(!text.includes(banned), banned);
});

test("기록 상세는 빵부스러기·200m 가린 지도·숫자·목표·1km·심박·잠긴 카드 하나·오른쪽 칸 순서·공유 버튼을 그린다", async () => {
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
    // 코랄은 "공유 카드 만들기"(PC 머리 + 휴대폰 맨 아래 고정, 화면마다 하나만 보인다)
    assert.equal(count(visible, "ui-btn--primary"), 2, `${path}: 코랄`);
    assert.equal(count(text, "공유 카드 만들기"), 2, `${path}: 공유 버튼`);
    // 잠긴 카드는 옛 길(paid)에서만 하나 · 열림이면 정해 둔 그림뿐이라 숨김(22-P1)
    assert.equal(count(visible, 'class="ui-card lgd-deep"'), PREMIUM_VISIBLE ? 1 : 0, `${path}: 더 깊이 카드`);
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
