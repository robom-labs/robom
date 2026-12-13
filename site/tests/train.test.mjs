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

test("훈련 쪽: 탭 하나 · 거르기 줄(목적·난이도 별·시간·장소) · 카드 40개 · 자세히 보기는 크게 여는 창(§57)", async () => {
  const response = await render("/train/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  assert.match(html, /<title>훈련 \| 로봄<\/title>|<title>훈련[^<]*<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/robom\.kr\/train\/"/);
  assert.equal(count(visible, "<h1"), 1);
  assert.match(visible, /<h1 class="sr-only"[^>]*>훈련<\/h1>/, "쪽 제목은 화면 읽기용");
  assert.match(visible, /class="sh-preview"/, "미리 보기 띠");
  // 머리 글·오늘 띠·추천 3장·하트·사전 체험·흐림은 없앴다.
  for (const gone of ["class=\"tr-today\"", "tr-rec", "지금 나에게 맞는 훈련", "좋아요 수는", "tr-taste", "tr-blur", "같이 챙겨요", "tr-more"]) assert.ok(!visible.includes(gone), `없앤 것 ${gone}`);
  for (const label of ["목적", "난이도 \\(여러 개 고르기\\)", "시간", "장소"]) assert.match(visible, new RegExp(`role="group" aria-label="${label}"`), `거르기 ${label}`);
  for (const label of ["기본순", "짧은 순"]) assert.ok(visible.includes(label), `정렬 ${label}`);
  assert.match(visible, /훈련 <!-- -->?<b class="num">40<\/b>개|훈련 <b class="num">40<\/b>개/, "결과 수 40");
  // 카드 40개 모두, 카드마다 그림 · 별 · "시간 · 거리 · 장소".
  assert.equal(count(visible, 'class="tr-card"'), 40, "카드 40");
  assert.ok(count(visible, 'class="tr-mini"') >= 40, "카드마다 그림");
  assert.ok(count(visible, "난이도 별 ") >= 40, "카드마다 별");
  assert.equal(count(visible, 'class="tr-card-foot"'), 40);
  assert.match(visible, /class="tr-brk"[^>]*><b>× \d+<\/b>/, "반복 괄호");
  assert.equal(count(visible, "오늘 플랜"), 1, "오늘 플랜 표시는 롱런 하나");
  // 22-P1(§65-1): 열림이면 잠긴 카드 · 자물쇠 줄 0 · 옛 길(paid)이면 대회 속도 훈련 3개.
  assert.equal(count(visible, 'data-locked="true"'), premiumVisible ? 3 : 0, "잠긴 카드");
  if (!premiumVisible) for (const gone of ["class=\"tr-lock", "tr-pglk", "까지 무료"]) assert.equal(count(visible, gone), 0, `열림: ${gone} 없음`);
  for (const forbidden of ["가오픈", "맛보기", "곧 열려요", "열리면 알림", "무료 체험", "1월 오픈"]) assert.ok(!visible.includes(forbidden), `금지 문구 ${forbidden}`);
  // 자세히 보기(§57): 오른쪽 좁은 칸은 없고, 카드를 누르면 크게 여는 창 하나(내용은 e2e-page-train 이 연 뒤에 본다).
  assert.ok(!visible.includes("tr-panel"), "오른쪽 칸 없음");
  assert.equal(count(visible, 'id="tr-sheet"'), 1, "자세히 보기 창 하나");
  assert.match(visible, /<dialog[^>]*id="tr-sheet"[^>]*aria-labelledby="tr-detail-title"/);
  assert.equal(count(visible, "ui-btn--primary"), 0, "닫힌 목록에는 코랄 주 버튼이 없다");
  // 내 훈련은 로그인한 회원만(미리 보기에는 없다).
  assert.ok(!visible.includes("tr-mine-title"));
  // 이모지 아이콘을 쓰지 않는다(★ 글자는 난이도 표시라 뺀다).
  assert.doesNotMatch(visible, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{2604}\u{2606}-\u{27BF}]/u, "이모지");
});
