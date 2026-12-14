// 훈련(/train/) 쪽의 렌더 결과와 훈련법 자료를 검증한다(REVISION §50, 보드 PcTrain25Run).
// `npm test` 가 빌드한 dist/server 워커로 쪽을 그려 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { premiumVisible } from "../scripts/site-routes.mjs";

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

test("훈련법 자료: 40가지, id 가 겹치지 않고, 별 1~5개, 프리미엄은 대회 속도 훈련 3개뿐, 찾기(⌘K)의 예전 주소 #id 가 모두 열린다", async () => {
  const library = await source("../data/train-library.ts");
  const block = library.slice(library.indexOf("WORKOUT_LIBRARY"), library.indexOf("export const workoutById"));
  const ids = [...block.matchAll(/\{ id: "([a-z0-9-]+)", name: "([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 40, `훈련법 ${ids.length}개`);
  assert.equal(new Set(ids).size, ids.length, "id 중복");
  const names = [...block.matchAll(/name: "([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(names).size, names.length, "이름 중복");
  assert.equal(count(block, "stars: "), 40, "모든 훈련에 별");
  assert.doesNotMatch(block, /stars: [06-9]/, "별은 1~5개");
  assert.doesNotMatch(block, /likes:/, "좋아요 미리 보기 숫자 없음");
  // 찾기 자료(data/workouts.ts)가 가리키는 /train/#id 는 훈련 쪽에 있는 훈련이어야 한다.
  const searchIds = [...(await source("../data/workouts.ts")).matchAll(/\{ id: "([a-z0-9-]+)"/g)].map((match) => match[1]);
  assert.ok(searchIds.length > 0);
  for (const id of searchIds) assert.ok(ids.includes(id), `찾기의 /train/#${id} 가 훈련 쪽에 없음`);
  // 프리미엄(내 대회 목표 속도가 필요한 훈련)은 3개뿐(REVISION §50).
  const premium = [...block.matchAll(/\{ id: "([a-z0-9-]+)"[^\n]*premium: true/g)].map((match) => match[1]).sort();
  assert.deepEqual(premium, ["fast-finish-long-run", "marathon-pace-run", "race-pace-run"]);
});

test("훈련 쪽(⑱-1 판 Fit): 수준 칩 · 달리기|걷기 · 종류 × 시간 표 · 폰 카드 · [오늘 N분] 하나 · 유명 훈련 접기 · 옛 #id 창", async () => {
  const response = await render("/train/run/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  assert.match(html, /<title>러닝 훈련 \| 로봄<\/title>|<title>[^<]*훈련[^<]*<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/robom\.kr\/train\/run\/"/);
  assert.equal(count(visible, "<h1"), 1);
  assert.match(visible, /<h1 class="sr-only"[^>]*>훈련<\/h1>/, "쪽 제목은 화면 읽기용");
  assert.match(visible, /class="sh-preview"/, "미리 보기 띠");
  // 탭: 러닝 · 근력(#strength, ㉑ 키트) · 헬스(#gym, 64-7 결정 — 따로 둠) · 식단.
  assert.match(visible, /aria-label="훈련 종류"[\s\S]*?>러닝<[\s\S]*?>근력<[\s\S]*?>헬스<[\s\S]*?>식단</, "탭 러닝 · 근력 · 헬스 · 식단");
  // 옛 40장 목록 · 거르기 · 막대 그림 · 가짜 버튼은 없앴다.
  for (const gone of ["class=\"tr-card\"", "tr-mini", "tr-rec", "tr-blur", "기본순", "짧은 순", "내 훈련에 담기", "내 플랜에 넣기", "aria-label=\"목적\"", "aria-label=\"장소\""]) assert.ok(!visible.includes(gone), `없앤 것 ${gone}`);
  // 수준 칩(위 왼쪽 · 아직 안 골랐으면 예시 중급 10K 55:00) → 달리기 | 걷기.
  assert.match(visible, /class="fp-level"[^>]*aria-haspopup="dialog"[^>]*>[\s\S]*?예시[\s\S]*?<b>중급<\/b>[\s\S]*?10K (?:<!-- -->)?55:00/, "수준 칩");
  assert.ok(visible.indexOf('class="fp-level"') < visible.indexOf('aria-label="달리기 · 걷기"'), "수준 칩이 먼저");
  assert.match(visible, /aria-label="달리기 · 걷기"[\s\S]*?aria-pressed="true"[^>]*>달리기</);
  // 폰: 시간 칩 7개(20 · 30 · 40 · 50 · 60 · 90분+ · 직접) · 평소 30분이 골라짐 · 종류 카드 6장.
  const times = visible.slice(visible.indexOf('aria-label="오늘 쓸 시간"'), visible.indexOf('class="fp-cards"'));
  assert.equal(count(times, "<button"), 7, "시간 칩 7");
  assert.match(times, /aria-pressed="true"[^>]*>30분</, "평소 30분");
  assert.equal(count(visible, 'class="fp-card"'), 6, "종류 카드 6");
  // 태블릿 · PC 표: 6줄 × 7칸, 칸마다 트랙 그림(카드 크기) 또는 흐린 칸.
  assert.equal(count(visible, '<th scope="row"'), 6, "표 6줄");
  assert.equal(count(visible, 'class="fp-cell"'), 42, "표 42칸");
  assert.match(visible, /class="fp-usual">평소</, "평소 시간 머리");
  const off = count(visible, 'class="fp-cell" data-off="true"');
  assert.ok(off >= 5 && off < 42, `범위 밖 칸 ${off}`);
  assert.match(visible, /class="fp-cell" data-off="true"[^>]*aria-label="LSD 20분 · 60분부터"/, "범위 밖 칸 글");
  // 폰 카드도 같은 규칙: 고른 시간(평소 30분)이 범위 밖인 종류(LSD 60분부터 등)는 흐린 칸.
  const phoneOff = count(visible, 'class="fp-card" data-off="true"');
  assert.ok(phoneOff >= 1 && phoneOff < 6, `폰 범위 밖 카드 ${phoneOff}`);
  assert.equal(count(visible, 'class="fp-ghost"'), off + phoneOff, "범위 밖 칸 · 카드는 흐린 칸");
  assert.ok(count(visible, 'data-size="card"') >= 6 - phoneOff + 42 - off, "카드 크기 트랙 그림");
  assert.ok(!visible.includes('data-size="mini"') && !visible.includes('data-size="big"'), "트랙 그림은 4크기 이름만");
  // 오늘 플랜 ★ 은 LSD 줄(미리 보기 러너의 오늘 롱런).
  assert.match(visible, /class="fp-rowh"><span class="fp-star" aria-label="오늘 플랜">★<\/span>LSD</, "★ LSD");
  assert.equal(count(visible, 'class="fp-rowh"><span class="fp-star"'), 1, "★ 줄은 하나");
  // 오른쪽 자세히(≥1024에서 보임): 트랙 크게 · 구간 줄 · [+ 오늘에 넣기].
  assert.match(visible, /<aside class="fp-side"[\s\S]*?data-size="large"[\s\S]*?class="fp-steps"[\s\S]*?\+ 오늘에 넣기/, "오른쪽 자세히");
  // 코랄 주 버튼: [오늘 N분] 하나 + 오른쪽 자세히 [넣기] 하나(폭마다 하나만 보임 · e2e 가 잰다).
  assert.equal(count(visible, "ui-btn--primary"), 2, "주 버튼 2(폭마다 하나만 보임)");
  assert.match(visible, /class="fp-dock"><button[^>]*class="[^"]*fp-today[^"]*"[^>]*>[\s\S]*?오늘 <span class="num">30<\/span>분/, "[오늘 30분]");
  // km/h 칩(눌림 단추 · 스위치가 아님: 한 화면 switch 는 차례대로 하나) · 유명 훈련 접힘(90).
  assert.match(visible, /class="ui-chip fp-kmh" aria-pressed="false"[^>]*>km\/h 로 보기</, "km/h 칩");
  assert.match(visible, /<details class="fp-famous"><summary><span>유명 훈련<\/span><b class="num">90<\/b><\/summary>/, "유명 훈련 접힘");
  // 구간 띠 · 막대 · 점(●●○)은 쓰지 않는다.
  assert.doesNotMatch(visible, /[●○]/, "점");
  // 22-P1(§65-1): 열림이면 잠금 흔적 0(옛 카드 40장은 ⑱-1 판에서 없어짐 · 대회 속도 훈련 #id 창은 e2e-page-train 이 연 뒤에 본다).
  if (!premiumVisible) for (const gone of ['data-locked="true"', "class=\"tr-lock", "tr-pglk", "까지 무료"]) assert.equal(count(visible, gone), 0, `열림: ${gone} 없음`);
  // 찾기(⌘K)의 옛 주소 /train/#id 를 여는 창은 하나.
  assert.equal(count(visible, 'id="tr-sheet"'), 1, "자세히 보기 창 하나");
  assert.match(visible, /<dialog[^>]*id="tr-sheet"[^>]*aria-labelledby="tr-detail-title"/);
  for (const forbidden of ["가오픈", "맛보기", "곧 열려요", "열리면 알림", "무료 체험", "1월 오픈"]) assert.ok(!visible.includes(forbidden), `금지 문구 ${forbidden}`);
  // 이모지 아이콘을 쓰지 않는다(★ 글자는 오늘 플랜 표시라 뺀다).
  assert.doesNotMatch(visible, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{2604}\u{2606}-\u{27BF}]/u, "이모지");
});
