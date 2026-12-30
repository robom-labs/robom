// 대회 상세(/races/<id>/) 전용 렌더 검사: LAYOUT_MAP 7 · REVISION §4·§13–14 · R1 §7–8.
// 207개 대회 모두 같은 틀로 그려지고, 올해 값이 없으면 지난 대회 값에 해를 적거나 칸을 빼서 빈칸이 없으며(말씀 382), 지어낸 숫자(날씨·후기·별점)가 없는지 본다.
// 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { noDot } from "../lib/no-dot.ts";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `race-detail-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(path) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

// 하이드레이션 RSC 스크립트는 화면 글을 한 번 더 담으므로 ld+json 밖 스크립트는 지우고 본다. 글 사이 React 표시(<!-- -->)도 뺀다.
const visibleHtml = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "").replaceAll("<!-- -->", "");
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((match) => { const block = JSON.parse(match[1]); return block["@graph"] ?? [block]; });
const count = (haystack, needle) => haystack.split(needle).length - 1;
/** id 로 시작하는 <section> 하나를 잘라 낸다. */
function sectionOf(html, headingId) {
  const at = html.indexOf(`id="${headingId}"`);
  assert.ok(at > 0, `${headingId} 칸`);
  const start = html.lastIndexOf("<section", at);
  return html.slice(start, html.indexOf("</section>", at) + 10);
}
const daysUntil = (iso, today) => (Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;

const { asOf, races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
const raceWeather = JSON.parse(await readFile(new URL("../data/race-weather.json", import.meta.url), "utf8"));
const raceCourses = JSON.parse(await readFile(new URL("../data/race-courses.json", import.meta.url), "utf8"));
const raceLast = JSON.parse(await readFile(new URL("../data/race-last.json", import.meta.url), "utf8"));
const byId = new Map(races.map((race) => [race.id, race]));
const amp = (url) => url.replaceAll("&", "&amp;");

test("대회 상세: 207개 모두 같은 틀로 그려지고 지어낸 숫자가 없다", async () => {
  assert.ok(races.length >= 200);
  for (const race of races) {
    const response = await render(`/races/${race.id}/`);
    assert.equal(response.status, 200, race.id);
    const html = await response.text();
    const visible = visibleHtml(html);
    assert.equal(count(visible, "<h1"), 1, `${race.id}: h1 하나`);
    assert.match(visible, /aria-label="현재 위치"/, `${race.id}: 빵부스러기`);
    assert.match(visible, /class="rd-badge" data-k="(today|closetoday|open|soon|ended|closed|unknown)"/, `${race.id}: 상태 배지`);
    // §53(12/8 밤): 자료 기준 띠·"확인한 곳" 은 뺐다(작은 글씨는 자료 안내 모음으로). 플랜 만들기 링크는 모든 대회에 하나.
    assert.doesNotMatch(visible, /자료 기준 \d+월|확인한 곳|rd-source/, `${race.id}: 작은 글씨 없음`);
    assert.equal(count(visible, 'class="ui-btn ui-btn--secondary ui-btn--block rd-plan-link"'), 1, `${race.id}: 플랜 만들기 링크`);
    assert.ok(new RegExp(`href="/train/\\?race=${race.id}(&amp;dist=[a-z0-9,]+)?#program"[^>]*>이 대회로 프로그램 짜기<`).test(visible), `${race.id}: 플랜 링크 = 훈련 › 프로그램`);
    assert.doesNotMatch(visible, /\/plan\/new\//, `${race.id}: 옛 플랜 만들기로 가는 길 없음`);
    assert.equal(visible.includes('class="rd-hero-warn"'), Boolean(race.organizerCheck), `${race.id}: 주최 측 확인 줄`);
    assert.ok(visible.includes(`href="${amp(race.officialUrl)}"`), `${race.id}: 공식 사이트`);
    // 산호색 주 버튼은 머리에 하나(휴대폰은 같은 버튼이 아래에 붙고 머리 것은 숨는다).
    assert.equal(count(visible, "rd-cta--hero"), 1, `${race.id}: 머리 주 버튼`);
    assert.equal(count(visible, "rd-cta--dock"), 1, `${race.id}: 휴대폰 주 버튼`);
    assert.equal(count(visible, "ui-btn--primary"), 2, `${race.id}: 산호색은 주 버튼(머리·아래 같은 것)뿐`);
    for (const id of ["rd-course-t", "rd-pace-t", "rd-join-t", "rd-way-t", "rd-phone-t", "rd-similar-t"]) assert.match(visible, new RegExp(`id="${id}"`), `${race.id}: ${id}`);
    // 빈칸 문구가 하나도 없다: 모르는 것은 적지 않는다.
    const words = visible.slice(visible.indexOf("<main"), visible.indexOf("</main>")).replace(/<[^>]+>/g, "|");
    assert.doesNotMatch(words, /공개 전|\|미정\||시각 미정|장소 미정/, `${race.id}: 빈칸 문구 없음`);
    assert.doesNotMatch(visible, /rd-tbd|rd-reviews|data-empty="true"/, `${race.id}: 빈 칸과 빈 후기 칸 없음`);
    const last = raceLast[race.id]?.l, limits = raceLast[race.id]?.m;
    const hasFee = race.distances.length > 0 || Boolean(race.fee) || Boolean(last?.k) || Boolean(limits);
    assert.equal(visible.includes('id="rd-fee-t"'), hasFee, `${race.id}: 종목과 참가비 칸은 값이 있을 때만`);
    // 지난 대회 값은 늘 해와 함께.
    if (last?.v && !race.venue) assert.match(visible, last.y ? new RegExp(`${last.y}년 대회 장소`) : /지난 대회 장소/, `${race.id}: 지난 대회 장소에 해`);
    // 지난 5년 같은 날 날씨: 숫자는 기상청 관측 자료(data/race-weather.json) 그대로. 날짜를 하나도 모르면 칸을 뺀다.
    const weather = raceWeather.races[race.id];
    if (weather) {
      const wx = sectionOf(visible, "rd-wx-t");
      if (weather.sum.tStart != null) assert.ok(wx.includes(`출발 때 평균 <b class="num">${Math.round(weather.sum.tStart)}°</b>`), `${race.id}: 출발 때 평균 기온`);
      // §15-18: "비 온 해 2/5 · 최대 4mm" + 해마다 비 합(mm) 칸
      assert.ok(wx.includes(`비 온 해 <b class="num">${weather.sum.rainYears}</b>/${weather.sum.n}`), `${race.id}: 비 온 해`);
      // v2 5 대회 2차: 숫자 표 대신 해마다 날씨 그림 카드 한 장(표 없음) + 위 한 줄 결론.
      assert.equal(count(wx, 'class="rd-wxc-card"'), weather.years.length, `${race.id}: 해마다 카드 한 장`);
      assert.doesNotMatch(wx, /<table/, `${race.id}: 날씨 표 없음`);
      assert.equal(count(wx, 'class="rd-wx-line"'), 1, `${race.id}: 한 줄 결론`);
      const rainMax = Math.max(0, ...weather.years.flatMap((year) => year.h.map((cell) => cell[2] ?? 0)));
      if (rainMax > 0) assert.ok(wx.includes(`최대 <b class="num">${rainMax < 1 ? "1mm 미만" : `${Math.round(rainMax)}mm`}</b>`), `${race.id}: 비 최대`);
      assert.ok(wx.includes(`${weather.stnName} 관측소`), `${race.id}: 관측소`);
      assert.match(wx, /기상청 자료, 공공누리 제1유형/, `${race.id}: 출처`);
      if (weather.basis === "prevDate") assert.match(wx, /지난 대회 [^<]* 기준/, `${race.id}: 지난 대회 날 기준`);
      assert.equal(wx.includes("관측소가 멀어 실제와 다를 수 있음"), weather.far, `${race.id}: 먼 관측소 안내`);
    } else {
      assert.ok(!race.date && !race.prevDate, `${race.id}: 날짜를 아는 대회는 날씨 자료가 있어야 함`);
      assert.doesNotMatch(visible, /id="rd-wx-t"|rd-wxc-card/, `${race.id}: 지어낸 날씨 없음`);
    }
    // 모든 대회에 같은 줄: 핵심 칸 · 주최 · 접수 페이지 · 길찾기 단추.
    assert.equal(count(visible, '<dl class="rd-facts" data-n="'), 1, `${race.id}: 핵심 칸 틀`);
    assert.equal(count(visible.match(/<dl class="rd-facts"[\s\S]*?<\/dl>/)[0], "<dt>"), Number(visible.match(/<dl class="rd-facts" data-n="(\d)"/)[1]), `${race.id}: 칸 수`);
    assert.ok(visible.includes('class="rd-hero-org"'), `${race.id}: 주최 줄`);
    assert.equal(count(visible, 'class="rd-join-link"'), 1, `${race.id}: 접수 페이지 줄`);
    assert.equal(count(visible, 'class="rd-way-btn"'), 1, `${race.id}: 길찾기 단추`);
    assert.doesNotMatch(JSON.stringify(jsonLd(html)), /aggregateRating|"review"/, `${race.id}: 구조화 데이터에 평점 없음`);
    // 코스(§15-23): 선이 있든 없든 같은 틀 — 종목마다 버튼, 같은 지도 상자(.rcx-map)·크게 보기, 출처 줄.
    // 선이 없는 종목(가장 긴 코스가 없으면 첫 종목)은 지난 대회 코스를 글로, 없으면 출발·도착 장소 + 공식 코스도(선은 지어내지 않음).
    const course = sectionOf(visible, "rd-course-t");
    const lines = raceCourses[race.id] ?? [];
    assert.equal(count(course, 'class="rcx-map"'), 1, `${race.id}: 지도 상자 하나`);
    assert.match(course, /크게 보기/, race.id);
    assert.match(course, /class="rcx-src"/, `${race.id}: 출처 줄`);
    assert.equal(count(course, 'class="rcx-tab"'), race.distances.length > 1 || lines.length > 1 ? new Set([...race.distances.map((d) => d.label), ...lines.map((l) => l.distanceLabel)]).size : 0, `${race.id}: 종목마다 버튼`);
    assert.equal(count(course, "rcx-tab-wait"), race.distances.length > 1 ? race.distances.filter((d) => !lines.some((l) => l.distanceLabel === d.label)).length : 0, `${race.id}: 선 없는 종목은 "장소만"`);
    if (!lines.length) {
      assert.match(course, last?.o ? (last.y ? new RegExp(`${last.y}년 대회 코스`) : /지난 대회 코스/) : /출발, 도착 장소|열리는 곳/, race.id);
      if (last?.o) assert.ok(course.includes(last.o), `${race.id}: 지난 대회 코스 글`);
      assert.match(course, /장소 보기/, race.id);
      assert.match(course, /공식 코스도 보기/, race.id);
      assert.doesNotMatch(course, /코스 공개 알림/, `${race.id}: 울리지 않는 알림 단추 없음`);
      assert.doesNotMatch(course, /aria-label="구간, 누르면 지도 이동"/, `${race.id}: 선 없으면 구간 목록 없음`);
    } else {
      const longest = [...lines].sort((a, b) => b.distanceKm - a.distanceKm)[0];
      assert.ok(course.includes(`>${noDot(longest.summary)}<`), `${race.id}: 가장 긴 코스 요약`);
      const label = { official_gpx: "주최 측 GPX", traced_official_image: "공식 코스 그림을 따라 그린 선", traced_prev_edition: "지난 대회 코스를 따라 그린 선" }[longest.source];
      const [, checkedMonth, checkedDay] = longest.checked.split("-").map(Number);
      assert.match(course, new RegExp(`${label},[\\s\\S]*${longest.edition} 대회 기준,[\\s\\S]*${checkedMonth}/${checkedDay} 확인`), `${race.id}: 출처 줄`);
      if (longest.source !== "official_gpx") assert.match(course, /© OpenStreetMap 기여자/, `${race.id}: OSM 출처`);
      assert.match(course, /코스 전체 보기/, race.id);
      assert.match(course, /aria-label="구간, 누르면 지도 이동"/, `${race.id}: 구간 목록`);
      assert.doesNotMatch(course, /오르막 그래프/, `${race.id}: 높이 자료 없으면 그래프 없음`);
    }
    // 제한 시간은 공식 요강에서 읽은 것만(없으면 열을 그리지 않는다).
    if (limits && !race.distances.length) assert.match(sectionOf(visible, "rd-fee-t"), /제한 시간/, race.id);
    if (!limits) assert.doesNotMatch(visible, /<th[^>]*>제한 시간</, `${race.id}: 모르는 제한 시간 열 없음`);
    // 가는 길: 장소가 있을 때만 네이버 지도 길찾기(장소 이름으로 찾기). 지도는 네이버만(§15) — 카카오맵 없음.
    assert.doesNotMatch(visible, /kakao|카카오맵/, `${race.id}: 카카오맵 없음`);
    const way = sectionOf(visible, "rd-way-t");
    const venue = race.venue ?? last?.v;
    if (venue) {
      const query = encodeURIComponent(`${race.city ?? race.sido} ${venue}`);
      assert.ok(way.includes(`href="https://map.naver.com/p/search/${query}"`), `${race.id}: 네이버 지도`);
      assert.match(way, /네이버 지도로 길찾기/, race.id);
    } else {
      // 장소가 아직 없으면 같은 자리의 단추가 시·군·구 지도로(길찾기라고 하지 않음).
      assert.ok(way.includes(`href="https://map.naver.com/p/search/${encodeURIComponent([race.sido, race.city].filter(Boolean).join(" "))}"`), `${race.id}: 장소 없으면 지역 지도`);
      assert.match(way, /네이버 지도로 지역 보기/, race.id);
      assert.doesNotMatch(way, /네이버 지도로 길찾기/, `${race.id}: 장소 없으면 길찾기 없음`);
      assert.match(way, /열리는 곳/, race.id);
    }
    // §15-2 명사형: 화면 글(main)에 "~해 드려요·~할 수 있어요·~입니다" 문장이 없다.
    const main = visible.slice(visible.indexOf("<main"), visible.indexOf("</main>"));
    assert.doesNotMatch(main.replace(/<[^>]+>/g, " "), /드려요|드릴까요|수 있어요|있습니다|입니다/, `${race.id}: 명사형 문구`);
    // 구조화 데이터와 SEO 는 그대로.
    const nodes = jsonLd(html);
    assert.equal(nodes.filter((node) => node["@type"] === "BreadcrumbList").length, 1, race.id);
    assert.equal(nodes.filter((node) => node["@type"] === "SportsEvent").length, race.date ? 1 : 0, `${race.id}: Event`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://robom.kr/races/${race.id}/"`), `${race.id}: canonical`);
  }
});

test("대회 상세: 자료가 많은 대회(예시 A)는 핵심 칸·참가비·접수 일정이 채워진다", async () => {
  const race = byId.get("ahn-jung-geun-peace-marathon");
  const visible = visibleHtml(await (await render(`/races/${race.id}/`)).text());
  assert.match(visible, /<h1 id="page-title">제15회 안중근 평화 마라톤 대회<\/h1>/);
  assert.match(visible, /2027년 3월 7일\(일\)/);
  assert.match(visible, /오전 8시 출발/);
  assert.match(visible, /여의도한강공원 물빛광장/);
  assert.ok(count(visible.match(/<dl class="rd-facts"[\s\S]*?<\/dl>/)?.[0] ?? "", "<dt>") >= 4, "핵심 칸");
  assert.match(visible, /class="rd-dday"/);
  // 자료 기준일(12/5) 렌더: 마감 2/28 이 남았으니 접수 중 → "공식 사이트에서 접수"가 접수 페이지로.
  assert.match(visible, new RegExp(`<a href="${race.registrationUrl}"[^>]*class="[^"]*rd-cta--hero"[^>]*>공식 사이트에서 접수`));
  const fee = sectionOf(visible, "rd-fee-t");
  assert.equal(count(fee, "50,000"), 3, "종목 3개 참가비");
  assert.match(fee, /21\.1/);
  assert.match(sectionOf(visible, "rd-join-t"), /접수 마감[\s\S]*2\.28\(일\) 23:59/);
  assert.match(sectionOf(visible, "rd-pace-t"), /평균 페이스/);
  assert.match(visible, /class="rd-similar"/);
});

test("대회 상세: 자료가 적은 지방 대회(예시 B)도 같은 틀, 빈칸 없음", async () => {
  const geumsan = visibleHtml(await (await render("/races/geumsan-ginseng-wellbeing-marathon/")).text());
  assert.match(geumsan, /금산인삼엑스포주차장/);
  assert.match(geumsan, /날짜 예정|대회 날, 예정/);
  assert.match(sectionOf(geumsan, "rd-wx-t"), /예정 날짜 3월 13일\(토\) 기준/);

  // 날짜도 장소도 아직 없는 대회: 값이 있는 칸만, 날씨는 지난 대회 날 기준.
  const sparse = races.find((race) => !race.date && race.prevDate && !race.venue && !race.regOpen && !race.regClose && !race.capacity);
  assert.ok(sparse, "날짜·장소 없는 대회");
  const html = visibleHtml(await (await render(`/races/${sparse.id}/`)).text());
  assert.doesNotMatch(html, /rd-facts-sparse/, "한 문장으로 바꾸지 않음");
  assert.match(html, /날짜 발표 전/);
  assert.match(sectionOf(html, "rd-wx-t"), /지난 대회 \d{4}년 \d+월 \d+일\(.\) 기준/);
  assert.doesNotMatch(html, /class="rd-dday"/, "날짜가 없으면 D-day 없음");
  assert.match(html, /rd-cta--hero"[^>]*>공식 사이트 보기/, "주 버튼: 공식 사이트 보기");
});

/** 정적 HTML 이 그린 날(빌드 날과 자료 기준일 중 늦은 날, lib/render-day.ts). 대회 쪽의 data-render-day 에서 읽는다. */
async function renderDay() {
  const html = await (await render(`/races/${races[0].id}/`)).text();
  const day = html.match(/data-render-day="(\d{4}-\d{2}-\d{2})"/)?.[1];
  assert.ok(day, "data-render-day");
  return day;
}

test("정적 HTML 의 오늘은 굽는 날이다(자료 기준일보다 이르지 않음) — 3시간마다 다시 구우면 자료 수정 없이 상태가 바뀐다", async () => {
  const day = await renderDay();
  assert.ok(day >= asOf, `${day} >= 자료 기준일 ${asOf}`);
  const korea = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  assert.ok(day <= (korea > asOf ? korea : asOf), "앞날로 굽지 않는다");
  if (process.env.NEXT_PUBLIC_BUILD_DAY) assert.equal(day, process.env.NEXT_PUBLIC_BUILD_DAY > asOf ? process.env.NEXT_PUBLIC_BUILD_DAY : asOf);
});

test("대회 상세: 날짜가 지난 대회는 '끝남' · 다음 대회 날짜 발표 전(자료를 고치지 않아도)", async () => {
  const day = await renderDay();
  const past = races.filter((race) => race.date && daysUntil(race.date, day) < 0);
  const ahead = races.find((race) => race.date && daysUntil(race.date, day) > 0);
  for (const race of past.slice(0, 5)) {
    const html = visibleHtml(await (await render(`/races/${race.id}/`)).text());
    assert.match(html, /class="rd-badge" data-k="ended">끝남</, `${race.id}: 끝남`);
    assert.match(html, /<p data-next="tba">[\s\S]*?다음 대회 날짜 발표 전[\s\S]*?지난 대회 \d{4}년/, `${race.id}: 다음 대회 날짜 발표 전`);
    assert.match(html, /class="rd-ended"/, `${race.id}: 끝난 대회 띠`);
    assert.doesNotMatch(html, /class="rd-dday"/, `${race.id}: D-day 없음`);
  }
  assert.ok(ahead, "다가오는 대회");
  const html = visibleHtml(await (await render(`/races/${ahead.id}/`)).text());
  assert.doesNotMatch(html, /data-next="tba"/, `${ahead.id}: 다가오는 대회는 날짜 그대로`);
  assert.doesNotMatch(html, /class="rd-ended"/);
});

test("대회 상세: 주 버튼은 상태를 따른다(접수 전·접수 중)", async () => {
  // 정적 HTML 은 굽는 날(data-render-day)로 그린다. 브라우저에서는 진짜 오늘로 다시 계산한다(e2e: scripts/e2e-race-detail.mjs).
  const day = await renderDay();
  const soon = races.find((race) => race.date && race.regOpen && daysUntil(race.regOpen, day) > 1);
  assert.ok(soon, "접수 전 대회");
  const html = visibleHtml(await (await render(`/races/${soon.id}/`)).text());
  assert.match(html, /rd-cta--hero"[^>]*>공식 사이트 보기/, `${soon.id}: 접수 전`);
  assert.doesNotMatch(html, /이 대회 알림|미리 보기/, `${soon.id}: 울리지 않는 알림 상자 없음`);
});

test("대회 상세: 지난 대회 · 대략 위치 장소는 작은 칩, 공식 장소는 칩 없음", async () => {
  const venues = JSON.parse(await readFile(new URL("../data/race-venues.json", import.meta.url), "utf8"));
  const CHIP = { "last-year": "지난 대회", approx: "대략 위치" };
  let chipped = 0;
  for (const [id, venue] of Object.entries(venues)) {
    if (id.startsWith("_") || !byId.has(id) || !venue.name) continue;
    const html = visibleHtml(await (await render(`/races/${id}/`)).text());
    if (!html.includes("data-venue=")) continue;
    const want = CHIP[venue.basis];
    if (want && Object.values(venue.events ?? {}).some((e) => e.lat)) continue; // 종목 자기 장소는 공식 안내
    if (want) { assert.ok(html.includes(`data-basis="">${want}</em>`), `${id} 칩 ${want}`); chipped += 1; }
    else assert.ok(!html.includes('class="rcx-basis"'), `${id} 공식 장소에 칩 없음`);
  }
  assert.ok(chipped >= 1, "칩이 붙은 대회가 하나 이상");
});
