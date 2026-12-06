// 훈련(/train/) 쪽의 렌더 결과와 훈련법 자료를 검증한다(24판 LAYOUT_MAP §4, REVISION §5).
// `npm test` 가 빌드한 dist/server 워커로 쪽을 그려 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `train-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(path) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
const visibleHtml = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
const count = (haystack, needle) => haystack.split(needle).length - 1;
const source = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("훈련법 자료: 40가지, id 가 겹치지 않고, 찾기(⌘K)의 예전 주소 #id 가 모두 열린다", async () => {
  const library = await source("../data/train-library.ts");
  const block = library.slice(library.indexOf("WORKOUT_LIBRARY"), library.indexOf("export const workoutById"));
  const ids = [...block.matchAll(/\{ id: "([a-z0-9-]+)", name: "([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 40, `훈련법 ${ids.length}개`);
  assert.equal(new Set(ids).size, ids.length, "id 중복");
  const names = [...block.matchAll(/name: "([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(names).size, names.length, "이름 중복");
  // 찾기 자료(data/workouts.ts)가 가리키는 /train/#id 는 훈련 쪽에 있는 훈련이어야 한다.
  const searchIds = [...(await source("../data/workouts.ts")).matchAll(/\{ id: "([a-z0-9-]+)"/g)].map((match) => match[1]);
  assert.ok(searchIds.length > 0);
  for (const id of searchIds) assert.ok(ids.includes(id), `찾기의 /train/#${id} 가 훈련 쪽에 없음`);
  // 프리미엄 훈련은 사전 체험(3개 골라 열기)이 의미 있게 3개보다 많다.
  assert.ok(count(block, "premium: true") > 3);
});

test("훈련 쪽: 미리 보기 틀, 오늘 띠, 추천 3개, 거르기 줄, 카드 2열 목록과 상세 칸", async () => {
  const response = await render("/train/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  assert.match(html, /<title>훈련 \| 로봄<\/title>|<title>훈련[^<]*<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/robom\.kr\/train\/"/);
  assert.equal(count(visible, "<h1"), 1);
  assert.match(visible, /<h1[^>]*>훈련<\/h1>/);
  assert.match(visible, /class="sh-preview"/, "미리 보기 띠");
  // 오늘 띠: 예시 러너의 오늘 훈련과 이번 주.
  assert.match(visible, /class="tr-today"/);
  assert.match(visible, /롱런 90분/);
  assert.equal(count(visible, 'class="tr-week-dot"'), 7, "이번 주 7일");
  // 지금 나에게 맞는 훈련 3: 이유는 예시 러너 자료에서 나온 문장.
  assert.match(visible, /지금 나에게 맞는 훈련/);
  assert.equal(count(visible, 'class="tr-rec"'), 3, "추천 3개");
  assert.match(visible, /10K 50분까지 1km에 13초 남았어요/, "10K 52:10 → 50분 목표 차이");
  // 거르기 줄: 목적·시간·난이도·장소, 정렬 3개, 결과 수.
  for (const label of ["목적", "시간", "난이도", "장소"]) assert.match(visible, new RegExp(`role="group" aria-label="${label}"`), `거르기 ${label}`);
  for (const label of ["추천순", "좋아요 많은 순", "짧은 순"]) assert.ok(visible.includes(label), `정렬 ${label}`);
  assert.match(visible, /훈련 <!-- -->?<b class="num">40<\/b>개|훈련 <b class="num">40<\/b>개/, "결과 수 40");
  // 카드: 처음에는 18개, 각 카드에 구조 그림·이런 분께·좋아요.
  assert.equal(count(visible, 'class="tr-card"'), 18, "첫 화면 카드 18개");
  assert.ok(count(visible, 'class="tr-mini"') >= 21, "카드마다 구조 그림(추천 3 + 목록 18)");
  assert.ok(count(visible, "이런 분께") >= 19, "이런 분께(목록 18 + 상세 칸)");
  assert.equal(count(visible, "좋아요 수는 미리 보기 숫자"), 1, "미리 보기 숫자 표시는 한 곳");
  // 반복 훈련은 "× n" 괄호를 그린다(1km 반복 × 5 이상).
  assert.match(visible, /class="tr-brk"[^>]*><b>× \d+<\/b>/);
  // 프리미엄 사전 체험 문구.
  assert.ok(visible.includes("사전 체험하기 (남은 3/3)"), "사전 체험 버튼");
  assert.ok(visible.includes("프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정"));
  for (const forbidden of ["가오픈", "맛보기", "곧 열려요", "열리면 알림", "무료 체험", "1월 오픈"]) assert.ok(!visible.includes(forbidden), `금지 문구 ${forbidden}`);
  // 상세 칸(기본 추천 1번) + 주 버튼 하나.
  assert.match(visible, /<h2 class="tr-detail-title" id="tr-detail-title">1km 반복<\/h2>/);
  assert.match(visible, /피리의 예시 페이스/);
  assert.match(visible, /10K 52:10 기준/);
  assert.equal(count(visible, "ui-btn--primary"), 2, "주 버튼: 상세 칸 1 + 휴대폰 전용 오늘 띠 1(서로 다른 화면 크기)");
  assert.match(visible, /휴대폰으로 보내기/);
  // 이모지 아이콘을 쓰지 않는다.
  assert.doesNotMatch(visible, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, "이모지");
});
