// 플랜(/plan) · 맞춤 플랜 만들기(/plan/new) 렌더 결과를 검증한다. 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ownBoardRoutes, premiumVisible, previewRoutes } from "../scripts/site-routes.mjs";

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

test("내 플랜 판과 맞춤 플랜 만들기는 손님 · 회원 같은 화면(미리 보기 띠 없음)이고 검색에 올리지 않는다", async () => {
  assert.ok(previewRoutes.includes("/plan/") && previewRoutes.includes("/plan/new/"));
  assert.deepEqual(ownBoardRoutes, ["/plan/", "/plan/new/"]);
  const titles = new Set();
  for (const path of ["/plan/", "/plan/new/"]) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const visible = visibleHtml(html);
    // 이 기기의 내 값만 그리는 판이라 예시 러너 띠 · 문구가 없다(PlanScreen 을 지움).
    assert.doesNotMatch(visible, /class="sh-preview"/, `${path}: 미리 보기 띠 없음`);
    assert.doesNotMatch(visible, /예시 러너/, `${path}: 예시 러너 문구 없음`);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, `${path}: noindex`);
    assert.match(visible, /<a href="\/plan\/" class="sh-it" aria-current="page"/, `${path}: 왼쪽 메뉴 플랜 켜짐`);
    assert.equal(count(visible, "<h1"), 1, `${path}: h1 하나`);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), `${path}: 고유 title`);
    titles.add(title);
    for (const word of FORBIDDEN) assert.ok(!visible.includes(word), `${path}: "${word}" 금지`);
  }
  assert.deepEqual([...titles], ["내 플랜 | 로봄", "맞춤 플랜 만들기 | 로봄"]);
});

test("/plan 은 머리줄(내 플랜 · 이번 주 분 · 만들기 둘) · 판 자리 · 플랜 고르기(내 답 없음 = 수준 순서)를 순서대로 그린다", async () => {
  const visible = visibleHtml(await (await render("/plan/")).text());
  // 머리줄: 정적 HTML 에는 이 기기 플랜이 없어 이름 없이 "이번 주 0분" + 보조 "맞춤 만들기" + 코랄 "플랜 시작하기"(그만두기는 플랜이 있을 때만).
  assert.match(visible, /<h1 id="page-title">내 플랜<\/h1>/);
  assert.match(visible, /<span class="pd-head-meta"><span>이번 주 <b class="num">0<\/b>분<\/span><\/span>/);
  assert.match(visible, /<a href="\/plan\/new\/" class="ui-btn ui-btn--secondary">맞춤 만들기<\/a>/);
  assert.match(visible, /<a href="\/plan\/new\/\?step=1" class="ui-btn ui-btn--primary">플랜 시작하기<svg/);
  assert.equal(count(visible, "ui-btn--primary"), 1, "코랄은 플랜 시작하기 하나");
  assert.ok(!visible.includes(">그만두기<"), "플랜이 없으면 그만두기 없음");
  // 판(서랍 · 주간 판 · 폰 미리보기)은 이 기기 값과 화면 폭을 읽은 뒤 그린다: 정적 HTML 은 불러오는 중 자리 하나(e2e-page-plan 이 판을 본다).
  assert.equal(count(visible, '<div class="pd-wait" aria-busy="true" aria-label="내 플랜 불러오는 중"></div>'), 1);
  assert.ok(!visible.includes('class="pd-grid"'), "판은 하이드레이션 뒤");
  // 예시 러너 플랜 화면(10주 달력 · 주간 거리 · 고른 날 · 자동 조정 · 내 페이스)은 없다.
  for (const gone of ["plan-pcard", "plan-cal-card", "plan-chart", "plan-daycard", "plan-adj", "plan-pace", "무료 맞춤 플랜", "휴대폰으로 보내기", "안중근", "4주차"]) assert.ok(!visible.includes(gone), `옛 화면 ${gone} 없음`);
  // ㉒ 22-W0: open 단계에는 가린 값 · 프리미엄 칩이 없다(paid 쪽 잠금 풀기 전체는 22-P1).
  if (!premiumVisible) assert.equal(count(visible, "ui-locked-value") + count(visible, 'class="ui-pchip"'), 0, "open: 가린 값 · 프리미엄 칩 없음");
  // 플랜 고르기: 57개(달리기 37 + 헬스 20). 내 답이 없으면 추천 · 내 등급 딱지 없이 [목표 고르기] + 전체(수준 순서).
  // 22-P1(§65-1): 열림이면 이름뿐인 헬스 14개를 숨겨 43개(헬스 6) · 옛 길(paid)이면 57개(헬스 20).
  assert.match(visible, new RegExp(`플랜 고르기 <span class="plan-count num">${premiumVisible ? 57 : 43}</span>`));
  assert.match(visible, /<p class="plan-gask"><span data-copy="empty">목표를 고르면 맞는 플랜을 골라 드려요<\/span><a href="\/plan\/new\/" class="ui-btn ui-btn--secondary ui-btn--sm">목표 고르기<\/a><\/p>/);
  const filters = [...visible.matchAll(/<button type="button" class="ui-chip" aria-pressed="(true|false)">([^<]+) <span class="num">(\d+)<\/span><\/button>/g)].map((match) => `${match[2]} ${match[3]}${match[1] === "true" ? " 켜짐" : ""}`);
  assert.deepEqual(filters, ["전체 37 켜짐", "5K 7", "10K 8", "하프 8", "풀 8", "평소 6", `헬스 ${premiumVisible ? 20 : 6}`]);
  assert.equal(count(visible, 'ui-card plan-gcard"'), 37, "전체 = 달리기 37장");
  assert.equal(count(visible, ">이 플랜으로 만들기</a>"), 37);
  for (const tag of ["추천", "내 등급", "진행 중"]) assert.ok(!visible.includes(tag), `${tag} 딱지 없음`);
  // 수준 순서: 입문 → 초급 → … → 선수급. 만들기 주소는 플랜 기준 수준 · 기본 요일.
  const first = visible.indexOf("<h3>처음 30분 달리기</h3>");
  assert.ok(first > 0 && first < visible.indexOf("<h3>5K 30분 깨기</h3>") && visible.indexOf("<h3>5K 30분 깨기</h3>") < visible.indexOf("<h3>풀 2:45 깨기</h3>"), "수준 순서");
  assert.equal(visible.indexOf("<h3>"), first, "맨 앞은 입문 플랜");
  assert.match(visible, /<h3>처음 30분 달리기<\/h3><p class="ui-meta">6주 · 주 3회 · 입문<\/p>/);
  assert.match(visible, /href="\/plan\/new\/\?dist=5K&amp;goal=none&amp;mode=period&amp;weeks=6&amp;days=1%2C3%2C5&amp;level=0&amp;goals=finish"/);
  assert.match(visible, /href="\/plan\/new\/\?dist=%ED%92%80&amp;goal=2%3A44%3A59&amp;mode=period&amp;weeks=18&amp;days=0%2C1%2C2%2C3%2C5%2C6&amp;level=3&amp;goals=record"/);
  for (const sentence of ["해 드려요", "할 수 있어요", "입니다"]) assert.ok(!visible.includes(sentence), sentence);
  // 순서: 머리줄 → 판 자리 → 플랜 고르기.
  const order = ['id="page-title"', 'class="pd-wait"', 'class="plan-gallery"'].map((name) => visible.indexOf(name));
  assert.ok(order.every((at) => at > 0), `모두 있음 ${order}`);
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

test("/plan/new 은 고르기 폼과 미리 보기(빈 시작: 10K 완주 · 10주 · 화목토 · 초급)를 그리고 저장은 이 기기 저장 하나다", async () => {
  const visible = visibleHtml(await (await render("/plan/new/")).text());
  assert.match(visible, /<h1 id="page-title">맞춤 플랜 만들기<\/h1>/);
  assert.match(visible, /aria-label="현재 위치"/);
  // ✕ = 그만두고 내 플랜으로(만들던 값은 저장하지 않음).
  assert.match(visible, /<a href="\/plan\/" class="pn-close" aria-label="그만두고 내 플랜으로">/);
  // 기간으로 만들기가 처음 값: 목표 기록 · 대회 날 칸은 기록 · 대회를 고를 때만.
  for (const label of ["만드는 방법", "거리", "목표", "기간", "요일", "지금 실력"]) assert.match(visible, new RegExp(`>${label}</(?:span|label)>`), label);
  for (const label of ["목표 기록", "대회 날"]) assert.doesNotMatch(visible, new RegExp(`>${label}</(?:span|label)>`), `${label} 칸 없음`);
  assert.doesNotMatch(visible, /type="date"/);
  assert.match(visible, /class="pn-opt" aria-pressed="true"><b>기간으로 만들기<\/b>/);
  assert.match(visible, /class="pn-opt" aria-pressed="false"><b>대회 날짜에 맞추기<\/b>/);
  assert.equal(count(visible, 'class="pn-dist"'), 4);
  assert.match(visible, /class="pn-dist" data-g="10K" aria-pressed="true">10K<\/button>/);
  assert.equal((visible.match(/class="pn-dist" data-g="[^"]+" aria-pressed="true"/g) ?? []).length, 1, "거리 하나");
  // 서버 렌더는 미리 보기 시계(이야기 날 12/6 일요일) 기준: 오늘 시작, 달력 주(일~토)로 10주 = 2/13(토)까지, 바탕→스피드→대회 연습→줄이기.
  assert.match(visible, /<small>12월 6일\(일\) → 2월 13일\(토\)<\/small>/);
  assert.deepEqual([...visible.matchAll(/class="ui-chip" aria-pressed="(true|false)">(\d+)주<\/button>/g)].map((match) => `${match[2]}${match[1] === "true" ? "*" : ""}`), ["8", "10*", "12", "16", "20"]);
  assert.match(visible, /<h2 id="pn-prev-title" class="pn-prev-name">10K 완주<\/h2>/);
  assert.match(visible, /<ul class="pn-tags"><li>목표 완주<\/li><li>주 3회 · 화·목·토<\/li><li>초급 · 10K 1:05:00<\/li><li>로봄 기본<\/li><\/ul>/);
  assert.match(visible, /<dt>기간<\/dt><dd><b class="num">10<\/b>주<\/dd>/);
  assert.match(visible, /<dt>가장 많은 주<\/dt><dd><b class="num">17<\/b>km<\/dd>/);
  assert.match(visible, /<dt>편한 페이스<\/dt><dd><b class="num">7:45<\/b>\/km<\/dd>/);
  assert.match(visible, /<span>12\/6 → 2\/13<\/span>/);
  assert.equal(count(visible, "<span data-pl-phase="), 10, "주간 거리 막대 10개");
  assert.match(visible, /<ul class="pn-phases"><li data-pl-phase="base">바탕 1–4주<\/li><li data-pl-phase="speed">스피드 5–6주<\/li><li data-pl-phase="race">대회 연습 7–8주<\/li><li data-pl-phase="taper">줄이기 9–10주<\/li><\/ul>/);
  // 1주차(12/6 – 12/12): 화 이지런 + 빠르게 · 목 이지런 · 토 롱런.
  assert.match(visible, /<h3>1주차<\/h3><span>12\/6 – 12\/12<\/span>/);
  assert.deepEqual([...visible.matchAll(/<li data-k="(\w+)"><span class="pn-s-day"[^>]*>(.)<small>/g)].map((match) => `${match[2]} ${match[1]}`), ["화 quality", "목 easy", "토 long"]);
  assert.match(visible, />10주 모두 보기<\/button>/);
  // 저장: 코랄 "저장하기" 하나(이 기기에 저장 → 내 플랜). 예시 러너 플랜 · 무료 1/1 · 프리미엄 안내 · "저장은 새 앱에서"는 없다.
  assert.equal(count(visible, "ui-btn--primary"), 1, "코랄은 저장하기 하나");
  assert.match(visible, /<button class="ui-btn ui-btn--primary" type="button"><svg[^>]*>[\s\S]*?<\/svg>저장하기<\/button>/);
  for (const gone of ["미리 보기 · 저장은 새 앱에서", "무료 맞춤 플랜", "프리미엄 보기", "사용 중", "pn-quota", "안중근", "10K 50분 깨기"]) assert.ok(!visible.includes(gone), `${gone} 없음`);
  // 목표: 완주 하나(마지막 하나는 끌 수 없음).
  for (const goal of ["완주", "기록", "건강", "다이어트", "대회"]) assert.match(visible, new RegExp(`aria-pressed="${goal === "완주"}"[^>]*>${goal}</button>`), goal);
  assert.match(visible, /aria-pressed="true" disabled="">완주<\/button>/);
  assert.match(visible, /<small>1\/3 · 가입 답<\/small>/);
  assert.equal(count(visible, 'class="pn-day"'), 7);
  // 요일은 일요일부터, 토 파랑 · 일 빨강(data-tone). 기본 묶음 화 · 목 · 토.
  assert.deepEqual([...visible.matchAll(/class="pn-day"(?: data-tone="(?:sat|sun)")? aria-pressed="true" aria-label="(.)요일"/g)].map((match) => match[1]), ["화", "목", "토"]);
  assert.match(visible, /class="pn-day" data-tone="sun"[^>]*>일<\/button>[\s\S]*>월<\/button>/);
  assert.match(visible, /주 3번 · 롱런 토/);
  // 지금 실력: 초급(10K 1:05:00 기준), 최근 기록은 비어 있음.
  assert.match(visible, /class="ui-chip" aria-pressed="true">초급<\/button>/);
  assert.match(visible, /비우면 초급 기준 1:05:00/);
  // 설명 문장 대신 명사형(§15-2).
  for (const sentence of ["해 드려요", "할 수 있어요", "입니다"]) assert.ok(!visible.includes(sentence), sentence);
  for (const pace of ["7:45~8:15", "6:45~6:55", "5:59"]) assert.ok(visible.includes(pace), pace);
});
