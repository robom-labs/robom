// 훈련(/train/) 쪽의 첫 HTML 과 훈련법 자료를 검증한다.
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

test("/train 첫 HTML: 제목 하나 · 왼쪽 메뉴의 탭 넷(러닝이 지금 쪽) · 여는 중 자리 하나. 예시 숫자와 옛 판은 없고 검색에 올리지 않는다", async () => {
  const response = await render("/train/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  assert.match(html, /<title>훈련 \| 로봄<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/robom\.kr\/train\/"/);
  assert.equal(count(visible, "<h1"), 1, "h1 하나");
  // 본문: 훈련은 이 기기 값과 화면 폭을 읽은 뒤 그린다(e2e-page-train · e2e-page-train-week 이 본다). 그 전에는 제목과 자리뿐 — 지어낸 값이 낄 틈이 없게 통째로 맞춘다.
  const main = visible.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.equal(main, '<h1 class="sr-only" id="page-title">훈련</h1><div class="tw-wait" role="status" aria-label="훈련 여는 중"></div>');
  // 탭 넷은 자바스크립트 전에도 왼쪽 메뉴에 진짜 링크로 있다.
  const subs = visible.match(/<div class="sh-subs" role="group" aria-label="훈련 안">([\s\S]*?)<\/div>/)?.[1] ?? "";
  assert.deepEqual([...subs.matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)].map((match) => `${match[3]} ${match[1]}${match[2] ? " 지금" : ""}`), ["내 플랜 /plan/", "러닝 /train/ 지금", "근력 /train/#strength", "프로그램 /train/#program"]);
  // 옛 판(고르는 표 · 훈련법 창 · 폰 서랍 · 식단 탭)과 예시 러너 값은 없다.
  for (const gone of ['class="sh-preview"', 'class="fp-', 'class="tr-', 'id="tr-sheet"', "유명 훈련", "식단", "예시", "안중근", "55:00"]) assert.ok(!visible.includes(gone), `옛 화면 ${gone} 없음`);
  if (!premiumVisible) for (const gone of ['data-locked="true"', "ui-locked-value", 'class="ui-pchip"', "까지 무료"]) assert.equal(count(visible, gone), 0, `열림: ${gone} 없음`);
  for (const forbidden of ["가오픈", "맛보기", "곧 열려요", "열리면 알림", "무료 체험", "1월 오픈"]) assert.ok(!visible.includes(forbidden), `금지 문구 ${forbidden}`);
  assert.doesNotMatch(visible, /[●○★]/, "점 · 별 글자");
  assert.doesNotMatch(visible, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, "이모지");
});
