// 비·눈 한 줄(lib/weather/rain-text.ts, MASTER_PLAN §15-18) 단위 시험. `node --experimental-strip-types --test` 로 돈다.
import assert from "node:assert/strict";
import test from "node:test";
import { register } from "node:module";

register("./support/ts-resolve.mjs", import.meta.url);
const { hourRange, rainIntensity, rainShort, rainWindow } = await import("../lib/weather/rain-text.ts");

const h = (hour, pop, rain = 0, snow) => ({ hour, pop, rain, ...(snow === undefined ? {} : { snow }) });

test("rainShort: 확률 + 양, 1mm 미만, 양 없음, 눈", () => {
  assert.equal(rainShort(60, 3), "비 60% · 3mm");
  assert.equal(rainShort(30, 0.5), "비 30% · 1mm 미만");
  assert.equal(rainShort(10, 0), "비 10%");
  assert.equal(rainShort(70, 0, 2), "눈 70% · 2cm");
  assert.equal(rainShort(60, 0.5, 0.5), "눈 60% · 1cm 미만");
  assert.equal(rainShort(80, 12.4), "비 80% · 12mm");
});

test("rainWindow: 처음 이어지는 비 시간대, 가장 높은 확률과 한 시간 최대 양", () => {
  const day = [h(12, 10), h(13, 20), h(14, 20), h(15, 60, 1), h(16, 70, 5), h(17, 40, 0.5), h(18, 20), h(19, 60, 2)];
  assert.equal(rainWindow(day), "비 70% · 오후 3~6시 · 최대 5mm");
  assert.equal(rainWindow([h(8, 10), h(9, 20)]), null);
  assert.equal(rainWindow([h(10, 50), h(11, 60, 0.3), h(12, 40), h(13, 10)]), "비 60% · 오전 10시~오후 1시 · 최대 1mm 미만");
  assert.equal(rainWindow([h(6, 45), h(7, 10)]), "비 45% · 오전 6~7시");
  assert.equal(rainWindow([h(21, 70, 0, 1), h(22, 80, 0, 3), h(23, 60, 0, 0.5)]), "눈 80% · 오후 9시~밤 12시 · 최대 3cm");
});

test("hourRange: 같은 때·때가 바뀜·낮 12시", () => {
  assert.equal(hourRange(15, 18), "오후 3~6시");
  assert.equal(hourRange(9, 12), "오전 9시~낮 12시");
  assert.equal(hourRange(11, 14), "오전 11시~오후 2시");
  assert.equal(hourRange(0, 3), "오전 12~3시");
});

test("rainIntensity: 기상청 4단계", () => {
  assert.equal(rainIntensity(0), null);
  assert.equal(rainIntensity(0.5), "약한 비");
  assert.equal(rainIntensity(2.9), "약한 비");
  assert.equal(rainIntensity(3), "보통 비");
  assert.equal(rainIntensity(14.9), "보통 비");
  assert.equal(rainIntensity(15), "강한 비");
  assert.equal(rainIntensity(30), "매우 강한 비");
});

test("대회 지난 날씨: 해마다 비 합·한 시간 최대(getRaceWeather)", async () => {
  const { readFile } = await import("node:fs/promises");
  const doc = JSON.parse(await readFile(new URL("../data/race-weather.json", import.meta.url), "utf8"));
  const source = await readFile(new URL("../lib/weather/race-weather.ts", import.meta.url), "utf8");
  assert.match(source, /rainSum: y\.rain \?\? 0/);
  assert.match(source, /rainMax: rainMaxOf\(y\)/);
  // 자료 모양: 해마다 6칸 [시, 기온, 비 mm, 바람, 습도] — 최대는 이 칸들에서 계산한다.
  const [id, race] = Object.entries(doc.races).find(([, item]) => item.years.some((year) => year.h.some((cell) => (cell[2] ?? 0) > 0)));
  assert.ok(id && race.years[0].h[0].length === 5);
});

test("rainForDay: 4~10일 뒤(중기예보)는 확률만 + '양은 3일 전부터', 3일 안은 양까지", async () => {
  const { rainForDay, MID_TERM_NOTE } = await import("../lib/weather/rain-text.ts");
  assert.deepEqual(rainForDay(60, null, 6), { text: "비 60%", note: MID_TERM_NOTE });
  assert.deepEqual(rainForDay(60, 2, 4), { text: "비 60%", note: "양은 3일 전부터" });
  assert.deepEqual(rainForDay(60, 2, 3), { text: "비 60% · 2mm", note: null });
  assert.deepEqual(rainForDay(20, 0, 0), { text: "비 20%", note: null });
  assert.deepEqual(rainForDay(70, null, 8, 1), { text: "눈 70%", note: "양은 3일 전부터" });
});

test("중기예보 구역·하루 확률(lib/weather/kma-mid.ts)", async () => {
  const { midRegId, midPopOn, isKmaMidFile } = await import("../lib/weather/kma-mid.ts");
  assert.equal(midRegId("서울"), "11B00000");
  assert.equal(midRegId("강원", "강릉시"), "11D20000");
  assert.equal(midRegId("강원", "춘천시"), "11D10000");
  assert.equal(midRegId("세종"), "11C20000");
  assert.equal(midRegId("전남광주", "목포시"), "11F20000");
  assert.equal(midRegId("제주"), "11G00000");
  const file = { v: 1, provider: "kma-mid", regId: "11B00000", tmFc: "202612061800", fetchedAt: 1, days: [{ date: "2026-12-11", pop: 30 }, { date: "2026-12-12", pop: 60 }] };
  assert.ok(isKmaMidFile(file));
  assert.equal(midPopOn(file, "2026-12-12"), 60);
  assert.equal(midPopOn(file, "2026-12-20"), null);
});
