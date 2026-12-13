// 플랜(/plan) · 맞춤 플랜 만들기(/plan/new) 렌더 결과를 검증한다. 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { premiumVisible, previewRoutes } from "../scripts/site-routes.mjs";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `plan-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(path) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
// 하이드레이션 스크립트는 화면 문자열을 겹쳐 담으므로 빼고 센다.
const visibleHtml = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "").replaceAll("<!-- -->", "");
const count = (haystack, needle) => haystack.split(needle).length - 1;
const FORBIDDEN = ["무료 체험", "맛보기", "가오픈", "곧 열려요", "7일 무료", "지금 결제"];

test("플랜과 맞춤 플랜 만들기는 미리 보기 쪽이고 검색에 올리지 않는다", async () => {
  assert.ok(previewRoutes.includes("/plan/") && previewRoutes.includes("/plan/new/"));
  const titles = new Set();
  for (const path of ["/plan/", "/plan/new/"]) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const visible = visibleHtml(html);
    assert.match(visible, /class="sh-preview"/, `${path}: 미리 보기 띠`);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, `${path}: noindex`);
    assert.match(visible, /<a href="\/plan\/" class="sh-it" aria-current="page"/, `${path}: 왼쪽 메뉴 플랜 켜짐`);
    assert.equal(count(visible, "<h1"), 1, `${path}: h1 하나`);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), `${path}: 고유 title`);
    titles.add(title);
    for (const word of FORBIDDEN) assert.ok(!visible.includes(word), `${path}: "${word}" 금지`);
  }
});

test("/plan 은 위 띠·10주 달력·주간 거리·고른 날·자동 조정·내 페이스·플랜 고르기를 보드 순서로 그린다", async () => {
  const visible = visibleHtml(await (await render("/plan/")).text());
  // 머리줄: 오늘 한 줄 + (옛 길만) 무료 맞춤 플랜 1/1 + 보조 "맞춤 플랜 만들기"(코랄은 고른 날의 "휴대폰으로 보내기").
  assert.match(visible, /<h1 id="page-title">플랜<\/h1>/);
  assert.match(visible, /10K 50분 깨기 · 10주 중 4주차 · 오늘은 롱런 90분/);
  // 22-P1(§65-1): 열림이면 한도 글 없음 · 옛 길(paid)이면 그대로.
  if (premiumVisible) assert.match(visible, /무료 맞춤 플랜 <b class="num">1\/1<\/b>/);
  else assert.doesNotMatch(visible, /무료 맞춤 플랜/);
  assert.match(visible, /<a href="\/plan\/new\/" class="ui-btn ui-btn--secondary">맞춤 플랜 만들기<\/a>/);
  // 진행 중 플랜 카드 3장: 10K 50분 깨기 4/10 · 안중근 하프 준비(대회 맞춤, 프리미엄) · 러너 엉덩이 6주 3/6.
  assert.equal(count(visible, "plan-pcard"), 3);
  assert.match(visible, /안중근 하프 준비/);
  assert.match(visible, /제15회 안중근 평화 마라톤 · 3월 7일\(일\)/);
  assert.match(visible, /D-91/);
  assert.match(visible, /목표 <b>1:55:00<\/b>/);
  assert.match(visible, /러너 엉덩이 6주/);
  // 10주 달력: 10줄 × 7칸, 오늘 한 칸, 주 합계 km(지난주는 달린 거리), 단계 4개.
  assert.equal(count(visible, 'class="plan-day '), 70);
  assert.equal(count(visible, "is-today"), 1);
  for (const km of ["26.0", "27.6", "28.6", "12.2"]) assert.match(visible, new RegExp(`<span class="num">${km.replace(".", "\\.")}</span>`), `주 합계 ${km}`);
  for (const phase of ["바탕", "스피드", "대회 연습", "줄이기"]) assert.match(visible, new RegExp(`<b>${phase}</b>`), phase);
  assert.match(visible, /13번 달림 · 94\.4km/);
  // 주간 거리 막대 10개, 고른 주(4주차) 한 줄.
  assert.equal(count(visible, '<button type="button" class="plan-bar'), 10);
  assert.match(visible, /4주차 · 바탕/);
  // 고른 날 = 오늘(12월 6일 일 · 토요일에서 옮긴 롱런 90분) · 날 바꾸기 · 건너뛰기 · 코랄 "휴대폰으로 보내기".
  assert.match(visible, /12월 6일 일 · 4주차/);
  assert.match(visible, /<h3 class="plan-day-title">롱런 90분<\/h3>/);
  assert.match(visible, />날 바꾸기</);
  assert.match(visible, />건너뛰기</);
  assert.match(visible, /class="plan-send-wide ui-btn ui-btn--primary ui-btn--block"[^>]*>.*휴대폰으로 보내기/);
  // 코랄 주 버튼은 하나(넓은 화면 "휴대폰으로 보내기" · 휴대폰 "앱에서 시작하기"는 같은 자리를 크기별로 나눠 쓴다).
  assert.equal(count(visible, "ui-btn--primary"), 2);
  // 매주 자동 조정(옛 길: 프리미엄 잠금 + 사전 체험하기 · 열림: 값 그대로), 내 페이스.
  assert.match(visible, /매주 자동 조정/);
  if (premiumVisible) {
    assert.match(visible, /사전 체험하기 \(남은 3\/3\)/);
    assert.ok(count(visible, 'class="ui-locked"') >= 3, "잠긴 값");
  } else {
    // 진행 중 플랜 카드 · 고른 날 · 자동 조정 칸(머리줄 · 메뉴는 22-W0 몫이라 여기서는 보지 않음)
    const main = visible.slice(visible.indexOf('class="plan-cards"'), visible.indexOf('plan-pace-title'));
    assert.ok(main.length > 1000, "플랜 본문");
    for (const gone of ["사전 체험", "프리미엄", "class=\"ui-locked\"", "class=\"ui-pchip\"", "plan-adj-cmp", "plan-adj-more"]) assert.equal(count(main, gone), 0, `열림: ${gone} 없음`);
    assert.match(visible, /90 → 80분/, "자동 조정 값이 보임");
    assert.match(visible, /지금 예상 [^<]*\d:\d\d/, "대회 예상 기록이 보임");
    // ㉒ 22-W0: 쪽 전체에 가린 값 · 프리미엄 칩 0.
    assert.equal(count(visible, "ui-locked-value") + count(visible, 'class="ui-pchip"'), 0, "open: 가린 값 · 프리미엄 칩 없음");
  }
  assert.match(visible, /내 페이스/);
  for (const pace of ["6:20~6:50", "5:25~5:35", "4:45", "5:00"]) assert.ok(visible.includes(pace), pace);
  // 플랜 고르기: 57개(열림이면 이름뿐인 헬스 14개를 숨겨 43개), 추천 8장.
  assert.match(visible, new RegExp(`플랜 고르기 <span class="plan-count num">${premiumVisible ? 57 : 43}</span>`));
  assert.equal(count(visible, "ui-card plan-gcard\""), 8);
  assert.match(visible, /href="\/plan\/new\/\?dist=%ED%95%98%ED%94%84&amp;goal=1%3A54%3A59/);
  assert.match(visible, /href="\/plan\/\?view=empty"/);
  // 추천은 가입 목표(기록·대회)와 주 4회 순서: 내 대회 하프 1:55 깨기가 맨 앞.
  assert.match(visible, /목표 기록 · 대회 · 주 4회 먼저/);
  assert.ok(visible.indexOf("<h3>하프 1:55 깨기</h3>") < visible.indexOf("<h3>5K 25분 깨기</h3>"), "추천 순서");
  assert.match(visible, /goals=record%2Crace/);
  for (const sentence of ["해 드려요", "할 수 있어요", "입니다"]) assert.ok(!visible.includes(sentence), sentence);
  // 순서: 카드 → 달력 → 주간 거리 → 고른 날 → 자동 조정 → 내 페이스 → 플랜 고르기.
  const order = ["plan-cards", "plan-cal-card", "plan-chart", "plan-daycard", "plan-adj", "plan-pace", "plan-gallery"].map((name) => visible.indexOf(name));
  assert.deepEqual([...order].sort((a, b) => a - b), order, `순서 ${order}`);
});

test("미리 보기 속 플랜 이야기는 예시 러너 자료와 같다", async () => {
  const runner = await readFile(new URL("../data/preview-runner.ts", import.meta.url), "utf8");
  for (const text of ['name: "10K 50분 깨기"', "week: 4", "weeks: 10", 'goal: "1:55:00"', 'date: "2027-03-07"', "storyDate: PREVIEW_ANCHOR"]) assert.ok(runner.includes(text), text);
  // QA 1: 미리 보기의 오늘은 lib/preview-clock 하나. 이야기는 12월 6일 일요일(PREVIEW_ANCHOR)로 적고, 화면은 진짜 오늘로 민다
  // (어느 날의 값인지는 tests/preview-clock.test.mjs 가 날짜를 넣어 본다). 플랜·예시 러너·기록이 모두 그 값을 읽는다.
  const clock = await readFile(new URL("../lib/preview-clock.ts", import.meta.url), "utf8");
  assert.match(clock, /PREVIEW_ANCHOR = "2026-12-06"/);
  const plan = await readFile(new URL("../data/plan.ts", import.meta.url), "utf8");
  assert.match(plan, /PLAN_TODAY = PREVIEW_ANCHOR/);
  const log = await readFile(new URL("../data/log.ts", import.meta.url), "utf8");
  assert.match(log, /LOG_TODAY = PREVIEW_ANCHOR/);
  assert.match(plan, /PLAN_NOW_WEEK = previewRunner\.plan\.week/);
});

test("/plan/new 은 고르기 폼과 미리 보기(하프 1:55 깨기 · 안중근 3/7)를 그리고 저장은 미리 보기다", async () => {
  const visible = visibleHtml(await (await render("/plan/new/")).text());
  assert.match(visible, /<h1 id="page-title">맞춤 플랜 만들기<\/h1>/);
  assert.match(visible, /aria-label="현재 위치"/);
  for (const label of ["만드는 방법", "거리", "목표", "목표 기록", "대회 날", "요일", "지금 실력"]) assert.match(visible, new RegExp(`>${label}</(?:span|label)>`), label);
  assert.match(visible, /type="date"/);
  assert.match(visible, /value="1:55:00"/);
  assert.match(visible, /value="2027-03-07"/);
  assert.match(visible, /제15회 안중근 평화 마라톤/);
  // 서버 렌더는 미리 보기 시계(이야기 날 12/6 일요일) 기준: 오늘 시작, 달력 주(일~토)로 3/7 대회까지 14주, 바탕→스피드→대회 연습→줄이기.
  assert.match(visible, /<h2 id="pn-prev-title" class="pn-prev-name">하프 1:55 깨기<\/h2>/);
  assert.match(visible, /<b class="num">14<\/b>주/);
  assert.match(visible, /12\/6 → 3\/7/);
  for (const phase of ["바탕", "스피드", "대회 연습", "줄이기"]) assert.match(visible, new RegExp(`class="pn-phases"[\\s\\S]*${phase}`), phase);
  assert.match(visible, /하프 대회/);
  assert.equal(count(visible, "ui-btn--primary"), 1, "코랄은 저장하기 하나");
  assert.match(visible, /저장하기/);
  assert.match(visible, /미리 보기 · 저장은 새 앱에서/);
  // 가입 답(목표 여러 개 · 요일)이 처음 값: 목표 기록·대회, 화·목·토·일.
  for (const goal of ["완주", "기록", "건강", "다이어트", "대회"]) assert.match(visible, new RegExp(`aria-pressed="${goal === "기록" || goal === "대회"}"[^>]*>${goal}</button>`), goal);
  assert.equal(count(visible, 'class="pn-day"'), 7);
  // 요일은 일요일부터, 토 파랑 · 일 빨강(data-tone).
  assert.equal((visible.match(/class="pn-day"(?: data-tone="(?:sat|sun)")? aria-pressed="true"/g) ?? []).length, 4);
  assert.match(visible, /class="pn-day" data-tone="sun"[^>]*>일<\/button>[\s\S]*>월<\/button>/);
  assert.match(visible, /주 4번 · 롱런 토/);
  assert.match(visible, /목표 기록 · 대회/);
  // 설명 문장 대신 명사형(§15-2).
  for (const sentence of ["해 드려요", "할 수 있어요", "입니다"]) assert.ok(!visible.includes(sentence), sentence);
  for (const pace of ["6:20~6:50", "5:25~5:35", "4:45", "5:27"]) assert.ok(visible.includes(pace), pace);
});
