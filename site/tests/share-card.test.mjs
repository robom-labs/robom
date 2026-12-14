// 기록 공유 카드(lib/share-card) 시험 — MASTER_PLAN_V2 ⑥-5.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const C = await import("../lib/share-card/index.ts");

const RUN = { date: "2026-12-06", km: 5, sec: 1500, line: [[37.5, 127], [37.51, 127], [37.51, 127.02], [37.5, 127.02]], best: "5K", title: "  아침 한강  " };

test("카드에 놓을 것: 날짜 · 거리 · 시간 · 페이스 · 개인 최고 · 파일 이름 · 대체 글", () => {
  const model = C.cardModel(RUN);
  assert.deepEqual([model.shape, model.w, model.h], ["square", 1080, 1080]);
  assert.equal(model.date, "2026년 12월 6일(일)");
  assert.equal(model.title, "아침 한강");
  assert.deepEqual(model.big, { value: "5.00", unit: "km" });
  assert.deepEqual(model.stats, [{ label: "시간", value: "25:00", unit: "" }, { label: "페이스", value: "5:00", unit: "/km" }]);
  assert.equal(model.badge, "개인 최고 · 5K");
  assert.equal(model.file, "robom-2026-12-06-5.00km.png");
  assert.equal(model.alt, "2026년 12월 6일(일) 달리기 5.00km, 시간 25:00, 1km 페이스 5:00");
  assert.equal(model.mark, "로봄 · robom.kr");
  const plain = C.cardModel({ date: "2026-12-06", km: 21.0975, sec: 6930 }, "story");
  assert.deepEqual([plain.w, plain.h, plain.big.value, plain.stats[0].value, plain.stats[1].value], [1080, 1920, "21.1", "1:55:30", "5:28"]);
  assert.deepEqual([plain.badge, plain.title, plain.path], [null, null, []]);
  assert.equal(C.cardModel({ ...RUN, title: "가".repeat(40) }).title.length, 20);
  for (const bad of [{ ...RUN, km: 0 }, { ...RUN, sec: 0 }, { ...RUN, date: "어제" }, { ...RUN, km: Number.NaN }]) assert.equal(C.cardModel(bad), null, "말이 안 되는 기록은 카드가 없어요");
  assert.deepEqual([C.kmText(9.999), C.kmText(10), C.kmText(42.195), C.kmText(0.4)], ["10.00", "10.0", "42.2", "0.40"]);
});

test("길 모양: 상자 안 · 비율 그대로 · 북쪽이 위 · 가운데", () => {
  const box = { x: 100, y: 200, w: 800, h: 400 };
  const path = C.fitLine(RUN.line, box);
  assert.equal(path.length, 4);
  for (const [x, y] of path) assert.ok(x >= box.x - 0.1 && x <= box.x + box.w + 0.1 && y >= box.y - 0.1 && y <= box.y + box.h + 0.1, `${x},${y}`);
  assert.ok(path[1][1] < path[0][1], "북쪽으로 가면 위로");
  assert.ok(path[2][0] > path[1][0], "동쪽으로 가면 오른쪽으로");
  // 실제 비율: 위도 0.01도 = 1,112m · 경도 0.02도(북위 37.5) = 1,764m → 가로 ÷ 세로 ≈ 1.587
  const wide = (path[2][0] - path[1][0]) / (path[0][1] - path[1][1]);
  assert.ok(Math.abs(wide - 2 * Math.cos((37.505 * Math.PI) / 180)) < 0.01, `비율 ${wide}`);
  const xs = path.map((point) => point[0]);
  const ys = path.map((point) => point[1]);
  assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - (box.x + box.w / 2)) < 0.2, "가로 가운데");
  assert.ok(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - (box.y + box.h / 2)) < 0.2, "세로 가운데");
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - box.h) < 0.2 || Math.abs(Math.max(...xs) - Math.min(...xs) - box.w) < 0.2, "한쪽은 상자에 꽉");
  assert.deepEqual(C.fitLine([[37.5, 127]], box), []);
  assert.deepEqual(C.fitLine([[37.5, 127], [37.5, 127]], box), []);
  assert.deepEqual(C.fitLine([[Number.NaN, 1], [37.5, 127]], box), []);
  const straight = C.fitLine([[37.5, 127], [37.6, 127]], box);
  assert.deepEqual(straight.map((point) => point[0]), [500, 500], "곧은 길은 가운데 세로선");
  const model = C.cardModel(RUN);
  for (const [x, y] of model.path) assert.ok(x >= model.box.x - 0.1 && x <= model.box.x + model.box.w + 0.1 && y >= model.box.y - 0.1 && y <= model.box.y + model.box.h + 0.1);
});

/** 그린 것을 적어 두는 가짜 canvas. 글 너비 = 글자 수 × 글자 크기 × 0.6. */
function fake() {
  const calls = [];
  const ctx = {
    fillStyle: "", strokeStyle: "", font: "", textAlign: "left", textBaseline: "", lineWidth: 0, lineJoin: "", lineCap: "",
    fillRect: (x, y, w, h) => calls.push({ op: "rect", x, y, w, h, color: ctx.fillStyle }),
    fillText: (text, x, y) => calls.push({ op: "text", text, x, y, color: ctx.fillStyle, px: Number(/(\d+)px/.exec(ctx.font)[1]), align: ctx.textAlign, width: ctx.measureText(text).width }),
    measureText: (text) => ({ width: [...text].length * Number(/(\d+)px/.exec(ctx.font)[1]) * 0.6 }),
    beginPath: () => calls.push({ op: "begin" }), moveTo: (x, y) => calls.push({ op: "move", x, y }), lineTo: (x, y) => calls.push({ op: "line", x, y }),
    stroke: () => calls.push({ op: "stroke", color: ctx.strokeStyle, width: ctx.lineWidth }), fill: () => calls.push({ op: "fill", color: ctx.fillStyle }),
    arc: (x, y, r) => calls.push({ op: "arc", x, y, r }),
  };
  return { ctx, calls };
}
const THEME = { bg: "BG", ink: "INK", soft: "SOFT", accent: "ACC", onAccent: "ONACC", font: "sans-serif" };

test("그리기: 바탕 → 글 → 길 → 숫자 · 색은 넘겨받은 것만 · 글이 카드 밖으로 안 나감", () => {
  for (const shape of ["square", "story"]) {
    for (const run of [RUN, { date: "2026-12-06", km: 123.4, sec: 86_399, title: "아주 긴 제목의 달리기 기록이에요 스무 자 넘김", best: "가장 긴 달리기" }]) {
      const model = C.cardModel(run, shape);
      const { ctx, calls } = fake();
      C.drawCard(ctx, model, THEME);
      assert.deepEqual(calls[0], { op: "rect", x: 0, y: 0, w: model.w, h: model.h, color: "BG" }, "바탕이 먼저");
      const texts = calls.filter((call) => call.op === "text");
      for (const wanted of [model.date, model.big.value, "km", "시간", "페이스", model.stats[0].value, model.stats[1].value, "/km", model.badge, model.mark]) assert.ok(texts.some((call) => call.text === wanted), `${shape}: ${wanted}`);
      if (model.title) assert.ok(texts.some((call) => call.text === model.title));
      for (const call of texts) {
        const left = call.align === "right" ? call.x - call.width : call.align === "center" ? call.x - call.width / 2 : call.x;
        assert.ok(left >= 0 && left + call.width <= model.w + 0.5, `${shape}: "${call.text}" 가 카드 안(${left}~${left + call.width})`);
        assert.ok(call.y > 0 && call.y < model.h && call.px >= 24, `${shape}: "${call.text}" 세로 · 글자 크기`);
      }
      for (const call of calls) if ("color" in call) assert.ok(Object.values(THEME).includes(call.color), `색 ${call.color}`);
      const lines = calls.filter((call) => call.op === "move" || call.op === "line");
      assert.equal(lines.length, model.path.length);
      assert.equal(calls.filter((call) => call.op === "arc").length, model.path.length ? 2 : 0, "시작 · 끝 점");
      // 숫자 두 칸이 서로 겹치지 않아요
      const [time, pace] = [texts.find((call) => call.text === model.stats[0].value), texts.find((call) => call.text === model.stats[1].value)];
      assert.ok(time.x + time.width < pace.x, `${shape}: 시간과 페이스가 안 겹쳐요`);
      // 길 상자와 글이 안 겹쳐요
      if (model.path.length) for (const call of texts) assert.ok(call.y <= model.box.y || call.y - call.px >= model.box.y + model.box.h, `${shape}: "${call.text}" 가 길 위에 없음`);
    }
  }
});

test("공유(폰) · 저장(PC) 고르기", () => {
  const file = {};
  assert.equal(C.shareWay({ share() {}, canShare: (data) => data.files[0] === file }, file), "share");
  assert.equal(C.shareWay({ share() {}, canShare: () => false }, file), "save");
  assert.equal(C.shareWay({ share() {} }, file), "save", "파일 공유를 못 물어보면 저장");
  assert.equal(C.shareWay({ canShare: () => true }, file), "save");
  assert.equal(C.shareWay({ share() {}, canShare: () => { throw new Error("막힘"); } }, file), "save");
  assert.equal(C.shareWay(null, file), "save");
  assert.equal(C.shareWay(undefined, file), "save");
});

test("보여 줄 것(⑱-9): 시간만 · 시간 + 거리 · 전부, 지도 선은 켜야만(기본 꺼짐)", () => {
  const time = C.cardModel(RUN, "square", { show: "time", kind: "걷기" });
  assert.deepEqual([time.big, time.stats, time.path, time.badge], [{ value: "25:00", unit: "" }, [], [], null]);
  assert.equal(time.alt, "2026년 12월 6일(일) 걷기 25:00");
  assert.equal(time.file, "robom-2026-12-06-25-00.png");
  assert.notEqual(C.cardModel({ ...RUN, km: 0 }, "square", { show: "time" }), null, "거리 없는 걷기 · 근력도 시간만은 돼요");
  const timeKm = C.cardModel(RUN, "square", { show: "timeKm" });
  assert.deepEqual(timeKm.stats.map((stat) => stat.label), ["시간"]);
  assert.equal(timeKm.big.value, "5.00");
  assert.deepEqual(timeKm.path, [], "선은 기본 꺼짐");
  const all = C.cardModel(RUN, "square", { show: "all" });
  assert.deepEqual(all.stats.map((stat) => stat.label), ["시간", "페이스"]);
  assert.deepEqual(all.path, [], "전부여도 선은 켜야");
  assert.equal(C.cardModel(RUN, "square", { show: "all", line: true }).path.length, 4);
  assert.equal(C.cardModel({ ...RUN, km: 0 }, "square", { show: "timeKm" }), null);
  assert.deepEqual(C.cardShowsFor({ km: 5, sec: 1500 }), ["time", "timeKm", "all"]);
  assert.deepEqual(C.cardShowsFor({ km: 0, sec: 1500 }), ["time"]);
  assert.deepEqual(C.cardShowsFor({ km: 5, sec: 0 }), []);
  for (const text of [time.alt, all.alt]) assert.doesNotMatch(text, /심박|bpm/, "몸 자료는 싣지 않아요");
});
