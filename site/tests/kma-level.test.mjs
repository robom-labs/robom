// 단기예보 마지막 하루의 등급 번호(1 · 2 · 3)를 mm · cm · m/s 로 읽지 않는지: 읽는 곳(옛 파일 포함) · 점수 · 글 · 그림.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const L = await import("../lib/weather/kma-level.ts");
const { fetchKmaForecast } = await import("../lib/weather/kma.ts");
const { scoreHour, isWet, isRainy } = await import("../lib/score.ts");
const T = await import("../lib/weather/rain-text.ts");
const sky = await import("../lib/today-sky.ts");
const model = await import("../lib/today-model.ts");
const { conditionsOf } = await import("../lib/outfit.ts");

const hour = (time, more = {}) => ({ time, hour: Number(time.slice(11, 13)), temp: 5, feel: 5, humidity: 50, dew: -5, pop: 20, rain: 0, wind: 2, uv: 0, code: 0, pm25: null, light: true, ...more });
const BASE = "2026-12-25T02:00+09:00";
const old = [
  hour("2026-12-27T23:00", { rain: 2, wind: 3, code: 61 }),
  hour("2026-12-28T00:00", { rain: 3, wind: 1, code: 63 }),
  hour("2026-12-28T03:00", { rain: 2, wind: 2, code: 61, pop: 70, feel: 3 }),
  hour("2026-12-28T06:00", { rain: 0, snow: 2, wind: 3, code: 71, pop: 60, feel: 1 }),
  hour("2026-12-28T09:00", { rain: 0, wind: 1 }),
];
const [, , rainy, snowy, calm] = L.fillLevels(BASE, old);

test("숫자로 오는 마지막 시각: 02~14시 발표는 +3일 0시, 17~23시 발표는 +4일 0시(달이 바뀌어도)", () => {
  for (const h of [2, 5, 8, 11, 14]) assert.equal(L.numbersUntil("2026-12-25", h), "2026-12-28T00:00");
  for (const h of [17, 20, 23]) assert.equal(L.numbersUntil("2026-12-28", h), "2027-01-01T00:00");
});

test("옛 파일: 마지막 하루만 등급으로 옮기고 양 칸은 비운다. 두 번 해도, 새 파일이어도 그대로", () => {
  const now = L.fillLevels(BASE, old);
  assert.deepEqual(now.slice(0, 2), old.slice(0, 2));
  assert.deepEqual([rainy.rain, rainy.wind, rainy.grade, rainy.feel, rainy.code], [null, null, { rain: 2, wind: 2 }, 5, 63]);
  assert.deepEqual([snowy.rain, "snow" in snowy, snowy.wind, snowy.grade], [0, false, null, { snow: 2, wind: 3 }]);
  assert.deepEqual([calm.rain, calm.wind, calm.grade], [0, null, { wind: 1 }]);
  assert.deepEqual(L.fillLevels(BASE, now), now);
  assert.deepEqual(L.fillLevels(undefined, old), old);
});

test("화면이 파일을 읽는 문(fetchKmaForecast)에서 바로 맞춰진다", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ v: 1, provider: "kma", base: BASE, fetchedAt: 1, grid: { nx: 60, ny: 127 }, hours: old }));
  try { assert.deepEqual((await fetchKmaForecast(37.5, 127, new AbortController().signal)).hours, L.fillLevels(BASE, old)); } finally { globalThis.fetch = real; }
});

test("점수: 등급이 확실히 말하는 만큼만 깎고, 번호를 양으로 셈하지 않는다", () => {
  const plain = (more) => scoreHour(hour("2026-12-28T03:00", { rain: null, wind: null, ...more }));
  assert.equal(plain({ grade: { wind: 1 } }).score, scoreHour(hour("2026-12-28T03:00", { wind: 0 })).score);
  assert.deepEqual(["바람이 세요"], plain({ grade: { wind: 3 } }).cuts.filter((c) => c.why.startsWith("바람")).map((c) => c.why));
  assert.equal(plain({ grade: { rain: 1 } }).capWhy, "비가 와요");
  assert.equal(plain({ grade: { rain: 2 } }).capWhy, "비가 와요");
  assert.equal(plain({ grade: { rain: 3 } }).capWhy, "비가 많이 와요");
  assert.equal(plain({ grade: {} }).capWhy, "");
  for (const h of [rainy, snowy, calm]) assert.ok(Number.isFinite(scoreHour(h).score));
  assert.deepEqual([isWet({ rain: null, pop: 0, grade: { rain: 1 } }), isWet({ rain: 0, pop: 0, grade: { wind: 1 } }), isRainy({ rain: null, pop: 0, grade: { rain: 1 } }, true)], [true, false, true]);
});

test("글: 양을 모르면 확률만", () => {
  assert.equal(T.rainShort(70, null, null, { rain: 2 }), "비 70%");
  assert.equal(T.rainShort(60, 0, undefined, { snow: 2 }), "눈 60%");
  assert.deepEqual(T.rainForDay(70, null, 3, undefined, { rain: 2 }), { text: "비 70%", note: null });
  assert.deepEqual(T.rainForDay(60, 0, 3, undefined, { snow: 1 }), { text: "눈 60%", note: null });
  assert.deepEqual(T.rainForDay(60, 0, 4, undefined, { snow: 1 }), { text: "눈 60%", note: T.MID_TERM_NOTE });
  assert.equal(T.rainWindow([{ hour: 8, pop: 50, rain: 4 }, { hour: 9, pop: 70, rain: null, grade: { rain: 3 } }]), "비 70% · 오전 8~10시");
  assert.equal(T.rainWindow([{ hour: 8, pop: 50, rain: 0, grade: { snow: 1 } }]), "눈 50% · 오전 8~9시");
  assert.deepEqual([L.windText(rainy), L.windText(rainy, 1), L.windText({ wind: 2.4 }), L.windText({ wind: 2.4 }, 1), model.windLabel(snowy)], ["조금 강함", "조금 강함", "2m/s", "2.4m/s", "강함"]);
});

test("그림 · 옷차림: 비와 눈은 등급으로도 알아보고 깨진 값이 없다", () => {
  assert.deepEqual([sky.skyCond(rainy), sky.skyCond(snowy), sky.skyCond(calm)], ["rain", "snow", "clear"]);
  assert.deepEqual([1, 2, 3].map((n) => sky.rainLevel("rain", null, { rain: n })), [1, 2, 3]);
  const strip = sky.dayStrip([rainy, snowy, calm].map((h) => ({ ...h, ...scoreHour(h) })), { rise: 7.7, set: 17.3 });
  assert.deepEqual(strip.map((c) => [c.wet, c.wind, c.grade.wind]), [[true, null, 2], [true, null, 3], [false, null, 1]]);
  assert.ok(sky.rainRuns(strip).every((r) => Number.isFinite(r.mm)));
  assert.ok(conditionsOf(snowy).includes("wind") && conditionsOf(snowy).includes("snow_ice"));
  assert.ok(!conditionsOf(rainy).includes("rain_heavy") && !conditionsOf(rainy).includes("wind"));
});
