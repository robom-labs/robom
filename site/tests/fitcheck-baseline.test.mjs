// 글자 맞춤 기준선(scripts/lib/fitcheck-baseline.mjs): 늘면 실패 · 줄기만 · 없는 칸은 0 · 한 칸만 새로 어긋나도 실패(⑱-15).
// 검사기 자신(브라우저 배치)은 scripts/e2e-page-fitcheck.mjs 가 작은 HTML 꼴로 본다.
import assert from "node:assert/strict";
import test from "node:test";
import { compare, countFitLeft, lowered, readBaseline, tally, totals } from "../scripts/lib/fitcheck-baseline.mjs";
import { FIT_WIDTHS } from "../scripts/lib/fitcheck-widths.mjs";
import { FIT_MAX_SHARDS, FIT_SECONDS } from "../scripts/affected-routes.mjs";

const group = (route) => (/^\/races\/[^/]+\/$/.test(route) ? "/races/[slug]/" : route);
const base = { "/today/": { 320: { center: 3, bump: 1 } }, "/races/[slug]/": { 390: { center: 2 } } };

test("한 칸만 새로 어긋나도 실패: 상한 3 인 쪽에서 4 가 되면 그 쪽·폭·종류가 잡힘", () => {
  const { worse } = compare([{ route: "/today/", width: 320, counts: { center: 4, bump: 1 } }], base, group);
  assert.deepEqual(worse.map((w) => [w.route, w.width, w.kind, w.count, w.limit]), [["/today/", 320, "center", 4, 3]]);
});

test("기준선 안이면 통과 · 없는 칸(새 쪽·새 폭·새 종류)은 0 · 'error' 는 늘 0", () => {
  assert.deepEqual(compare([{ route: "/today/", width: 320, counts: { center: 3, bump: 1 } }], base, group).worse, []);
  const { worse } = compare([
    { route: "/today/", width: 360, counts: { center: 1 } },
    { route: "/plan/", width: 320, counts: { bump: 1 } },
    { route: "/today/", width: 320, counts: { clip: 1 } },
    { route: "/today/", width: 320, counts: { error: 1 } },
  ], { ...base, "/today/": { 320: { center: 3, bump: 1, error: 5 } } }, group);
  assert.equal(worse.length, 4);
  assert.ok(worse.every((w) => w.isNew));
});

test("자료 묶음은 쪽당 상한: 대회가 늘어도 각 쪽이 상한 안이면 통과, 한 쪽이라도 넘으면 실패", () => {
  const ok = Array.from({ length: 30 }, (_, i) => ({ route: `/races/r${i}/`, width: 390, counts: { center: i % 3 } }));
  assert.deepEqual(compare(ok, base, group).worse, []);
  const bad = [...ok, { route: "/races/new/", width: 390, counts: { center: 3 } }];
  assert.equal(compare(bad, base, group).worse.length, 1);
});

test("--update 는 낮추기만: 늘어난 값은 그대로 상한, 줄어든 값은 낮춤, 0 은 빠짐, 처음엔 지금 값", () => {
  const now = tally([
    { route: "/today/", width: 320, counts: { center: 9, bump: 0 } },
    { route: "/races/a/", width: 390, counts: { center: 1 } },
    { route: "/races/b/", width: 390, counts: { center: 1 } },
    { route: "/new/", width: 320, counts: { center: 5 } },
  ], group);
  assert.deepEqual(lowered(now, base), { "/races/[slug]/": { 390: { center: 1 } }, "/today/": { 320: { center: 3 } } });
  assert.deepEqual(lowered(now, undefined)["/new/"], { 320: { center: 5 } });
  assert.deepEqual(totals(base), { bump: 1, center: 5 });
});

test("⑱-15 크기: 폰 320·360·390·430 · 태블릿 세로 768·800·820 · 가로 1024·1180·1280 · PC 1440 · 갤럭시 탭 800×1280·1280×800", () => {
  const widths = FIT_WIDTHS.map(([w]) => w);
  for (const w of [320, 360, 390, 430, 768, 800, 820, 1024, 1180, 1280, 1440, 1920]) assert.ok(widths.includes(w), `${w} 빠짐`);
  assert.equal(new Set(widths).size, widths.length, "폭이 겹치면 FITCHECK_WIDTHS 로 못 고름");
  assert.deepEqual(FIT_WIDTHS.find(([w]) => w === 800), [800, 1280]);
  assert.deepEqual(FIT_WIDTHS.find(([w]) => w === 1280), [1280, 800]);
  assert.ok(FIT_SECONDS.webkit >= 0.7 * widths.length && FIT_MAX_SHARDS >= 16, "폭이 늘면 시험을 빼지 말고 조각을 늘림");
});

test("기준선 파일: 있음 · 폭 목록이 같음 · data-fit-left(왼쪽 맞춤 칸) 쓰는 곳은 leftMax 이하(줄기만)", () => {
  const data = readBaseline();
  assert.ok(data, "scripts/fitcheck-baseline.json 이 있어야 함");
  assert.deepEqual(data.widths, FIT_WIDTHS.map(([w]) => w), "폭을 바꾸면 기준선도 다시 재야 함");
  const used = countFitLeft();
  assert.ok(used <= data.leftMax, `data-fit-left ${used}곳 > 상한 ${data.leftMax} — 칸 글자를 가운데로 고쳐 주세요(⑱-15)`);
});
