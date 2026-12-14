// 걷기 길 분류 · 초보 딱지 5 · 처음 달리기 좋은 곳(data/place-easy.json, ⑱-8): 원본 자료(장소 · 코스 선 · 코스 조건)에서
// 다시 만든 값과 같음(--check), 딱지는 근거 자료가 있을 때만, 모든 장소 한 줄.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";

const read = async (name) => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), "utf8"));
const easy = await read("place-easy.json");
const { places } = await read("places.json");
const { courses } = await read("places-courses.json");
const { conditions } = await read("place-conditions.json");

test("초보 딱지: 원본 자료에서 다시 만든 값과 같음", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/build-place-easy.mjs", import.meta.url)), "--check"], { stdio: "pipe" });
});

test("초보 딱지: 모든 장소 한 줄 · 정해진 딱지 5개 · 쓰임 값", () => {
  assert.deepEqual(easy.labels, ["평지", "한 바퀴", "신호 없음", "화장실", "밝은 길"]);
  assert.equal(easy.count, places.length);
  assert.deepEqual(Object.keys(easy.places).sort(), places.map((place) => place.id).sort());
  assert.match(easy.source, /OpenStreetMap/);
  for (const [id, row] of Object.entries(easy.places)) {
    assert.ok(row.labels.every((label) => easy.labels.includes(label)), id);
    assert.equal(new Set(row.labels).size, row.labels.length, id);
    assert.ok(row.modes.length >= 1 && row.modes.every((mode) => ["run", "runwalk", "walk"].includes(mode)), id);
  }
});

test("초보 딱지: 근거 자료가 있을 때만(모름은 비움)", () => {
  for (const [id, row] of Object.entries(easy.places)) {
    const c = conditions[id] ?? {};
    const course = courses[id];
    if (row.labels.includes("평지")) assert.equal(c.surface, "트랙", id);
    if (row.labels.includes("한 바퀴")) assert.ok(course?.loop === true && course.km >= 1 && course.km <= 3, id);
    if (row.labels.includes("신호 없음")) assert.equal(c.signals, 0, id);
    if (row.labels.includes("화장실")) assert.ok(c.toilet && c.toilet.meters <= 500, id);
    if (row.labels.includes("밝은 길")) assert.equal(c.lit, "전 구간", id);
    if (row.firstRun) assert.ok(row.labels.includes("화장실"), id);
  }
});

test("처음 달리기 좋은 곳: 1곳 이상 · 실내 아님", () => {
  const picks = Object.entries(easy.places).filter(([, row]) => row.firstRun);
  assert.ok(picks.length >= 1);
  for (const [id] of picks) assert.notEqual(places.find((place) => place.id === id).kind, "실내", id);
});
