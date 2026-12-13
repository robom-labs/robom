// 오늘 화면 "오늘 훈련" 블록 줄 카드(app/today/day-model) 시험 — ⑱-3 · ⑱-16 · ⑱-2(대회 날) · 판 `Day`.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const M = await import("../app/today/day-model.ts");
const T = await import("../lib/blocks/types.ts");

test("끝냄 표시: 오늘 것만 · 날이 바뀌면 빈 것(못 한 날 표시 없음)", () => {
  const raw = JSON.stringify({ date: "2026-12-12", ids: ["a", 3, "b"], rest: true });
  assert.deepEqual(M.parseDone(raw, "2026-12-12"), { date: "2026-12-12", ids: ["a", "b"], rest: true });
  assert.deepEqual(M.parseDone(raw, "2026-12-13"), { date: "2026-12-13", ids: [], rest: false });
  assert.deepEqual(M.parseDone("{깨짐", "2026-12-12"), M.emptyDone("2026-12-12"));
  const once = M.toggleDone(M.emptyDone("2026-12-12"), "x");
  assert.deepEqual(once.ids, ["x"]);
  assert.deepEqual(M.toggleDone(once, "x").ids, []);
  assert.equal(M.toggleRest(once).rest, true);
});

test("종목 이름 → km(모르면 null, 지어내지 않음)", () => {
  assert.equal(M.raceKm("풀"), 42.195);
  assert.equal(M.raceKm("하프"), 21.0975);
  assert.equal(M.raceKm("10K"), 10);
  assert.equal(M.raceKm("5km"), 5);
  assert.equal(M.raceKm("32.195K"), 32.195);
  assert.equal(M.raceKm("트레일"), null);
  assert.equal(M.raceKm(null), null);
});

test("대회 날 줄: 대회 블록 하나가 주인공, 준비 · 마무리는 흐린 제안만(저절로 넣지 않음)", () => {
  const line = M.raceLine({ date: "2026-12-12", now: 1, km: 10, label: "10K" });
  const real = line.blocks.filter((block) => !block.suggested);
  assert.equal(real.length, 1);
  assert.equal(real[0].kind, "run");
  assert.equal(real[0].workout.kind, "race");
  assert.equal(real[0].workout.goalKm, 10);
  const faint = line.blocks.filter((block) => block.suggested);
  assert.deepEqual(faint.map((block) => block.kind), ["warmup", "cooldown"]);
  assert.equal(line.blocks[1], real[0], "준비 → 대회 → 마무리 차례");
  assert.equal(T.lineMinutes(line), real[0].min, "흐린 제안은 합계 분 밖");
});

test("빈 날 바로 넣기: 초보 3가지 · 준비 · 마무리는 기본으로 들어감 · 시작할 블록 있음", () => {
  assert.deepEqual([...M.QUICK_PICKS], ["walk", "walkrun", "easy"]);
  for (const pick of M.QUICK_PICKS) {
    const line = M.quickLine(pick, "2026-12-12", 5);
    assert.equal(line.date, "2026-12-12");
    assert.ok(line.blocks.every((block) => !block.suggested), `${pick}: 초보는 바로 들어감`);
    assert.deepEqual(line.blocks.map((block) => block.kind).filter((kind) => kind !== "run" && kind !== "walk"), ["warmup", "cooldown"]);
    assert.ok(M.hasToDo(line, []));
    assert.ok(!M.hasToDo(line, line.blocks.map((block) => block.id)), `${pick}: 다 끝내면 시작 없음`);
    assert.match(M.quickTitle(pick), /\d+분$/);
  }
});

test("오늘 화면: SequenceHost 를 붙이고 [시작]은 ?run=<줄 id>", async () => {
  const screen = await readFile(new URL("../app/today/TodayScreen.tsx", import.meta.url), "utf8");
  assert.match(screen, /<SequenceHost \/>/);
  assert.match(screen, /<DayCard /);
  const card = await readFile(new URL("../app/today/DayCard.tsx", import.meta.url), "utf8");
  assert.match(card, /\/today\/\?run=\$\{encodeURIComponent\(lineId\)\}/);
  assert.doesNotMatch(card, /getCurrentPosition|findMyRegion/, "위치를 묻지 않음");
});
