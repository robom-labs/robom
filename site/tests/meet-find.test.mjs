// ⑲ 19-M1 정모 찾기 단위 시험(빌드 없이 .ts 를 바로 불러옴).
// ① 시각 말(오전 · 오후 · 낮 12 · 밤 12, 24시 없음) ② 날짜 칸(오늘 · 내일 · 주말) ③ 거르기 6(묶음끼리 AND · 안은 OR)
// ④ 서버로 보내는 것은 시·군·구 이름뿐(좌표 0) ⑤ 핀 묶기(겹침 0 · 합 = 개수) ⑥ #228 함수 인자 이름 · 눈에 띄는 것 실어 보내기
// ⑦ 함수가 없으면(PGRST202) 숨김. (data/meet-preview clockWord 는 같은 규칙 — 화면 글은 e2e 가 봄)
// ⑳ 20-M1: ⑧ 핀 2판 자리(390 · 820 · 1440 · 40개 · 고른 핀 · 겹친 상자 0 · 합 = 칸 안 수 · 단추 줄 밖) ⑨ 지도 칸 → 시·군·구 이름만
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const find = await import("../lib/meet-find.ts");
const map = await import("../lib/meet-map.ts");
const pins = await import("../lib/meet-pins.ts");
const live = await import("../lib/live/meet-find.ts");
const { REGIONS, findRegion } = await import("../data/regions.ts");

const COORD = /\b\d{2,3}\.\d{3,}\b/;

test("시각 말: 오전 · 오후 · 낮 12 · 밤 12 — 24시 표기 없음", () => {
  assert.equal(find.clock12("06:30"), "오전 6:30");
  assert.equal(find.clock12("12:00"), "낮 12:00");
  assert.equal(find.clock12("00:00"), "밤 12:00");
  assert.equal(find.clock12("19:05"), "오후 7:05");
  for (let h = 0; h < 24; h += 1) {
    const text = find.clock12(`${String(h).padStart(2, "0")}:00`);
    assert.match(text, /^(오전|오후|낮|밤) (1[0-2]|[1-9]):00$/, text);
  }
});

test("날짜 칸: 오늘 · 내일(요일) · 요일 날짜, 주말 표시", () => {
  const base = { month: 12, day: 19, weekday: "토", time: "06:30" };
  assert.deepEqual(find.dateBlock({ ...base, diff: 0 }).top, "오늘");
  assert.equal(find.dateBlock({ ...base, diff: 1 }).top, "내일(토)");
  const far = find.dateBlock({ ...base, diff: 6 });
  assert.equal(far.top, "토 12/19");
  assert.equal(far.weekend, true);
  assert.equal(far.word, "오전");
  assert.equal(far.clock, "6:30");
  assert.equal(find.dateBlock({ ...base, weekday: "수", diff: 4 }).weekend, false);
});

const item = (id, over = {}) => ({ id, lat: 37.55, lng: 126.9, paces: ["6:00"], km: 5, beginner: false, date: { month: 12, day: 19, weekday: "토", time: "07:00", diff: 3 }, ...over });

test("거르기 6: 묶음끼리 AND · 묶음 안 OR · 평일 · 내 페이스 칩", () => {
  const rows = [
    item("sat-am", { date: { month: 12, day: 19, weekday: "토", time: "09:00", diff: 3 } }),
    item("wed-pm", { date: { month: 12, day: 16, weekday: "수", time: "19:30", diff: 0 }, paces: ["5:00"], km: 10, beginner: true }),
    item("sun-dawn", { date: { month: 12, day: 20, weekday: "일", time: "06:00", diff: 4 }, paces: ["걷뛰"], km: 3 }),
  ];
  const f = (over) => ({ ...find.EMPTY_FILTER, ...over });
  const ids = (filter) => find.applyFilter(rows, filter, null).map((row) => row.id);
  assert.deepEqual(ids(f({})), ["sat-am", "wed-pm", "sun-dawn"]);
  assert.deepEqual(ids(f({ days: ["평일"] })), ["wed-pm"]);
  assert.deepEqual(ids(f({ days: ["주말"] })), ["sat-am", "sun-dawn"]);
  assert.deepEqual(ids(f({ days: ["오늘", "토"] })), ["sat-am", "wed-pm"]);
  assert.deepEqual(ids(f({ days: ["주말"], times: ["새벽"] })), ["sun-dawn"]);
  assert.deepEqual(ids(f({ beginner: true })), ["wed-pm"]);
  assert.deepEqual(ids(f({ runs: ["5~10K"] })), ["wed-pm"]);
  assert.deepEqual(ids(f({ runs: ["~5K"] })), ["sat-am", "sun-dawn"]);
  assert.deepEqual(ids(f({ paces: ["걷뛰"] })), ["sun-dawn"]);
  assert.deepEqual(ids(f({ days: ["주말"], times: ["새벽"], paces: ["4:30~5:30"] })), []);
  const mine = find.paceOptionOf(345);
  assert.equal(find.chipLabel(f({ paces: [mine] }), "paces", mine), "내 페이스");
  assert.equal(find.filterCount(f({ days: ["주말"], times: ["오전"], paces: [mine] })), 3);
  assert.deepEqual(find.filterWords(f({ days: ["주말"], times: ["오전"], radius: 5 })), ["주말", "오전", "5km"]);
});

test("반경 · 가까운 순 · 날짜순 · 반경 넓히기", () => {
  const base = { lat: 37.55, lng: 126.9 };
  const rows = [item("far", { lat: 37.9, lng: 127.3 }), item("near", { date: { month: 12, day: 25, weekday: "금", time: "07:00", diff: 9 } })];
  assert.deepEqual(find.applyFilter(rows, { ...find.EMPTY_FILTER, radius: 5 }, base).map((r) => r.id), ["near"]);
  assert.deepEqual(find.sortItems(rows, base, "near").map((r) => r.item.id), ["near", "far"]);
  assert.deepEqual(find.sortItems(rows, base, "date").map((r) => r.item.id), ["far", "near"]);
  assert.equal(find.widerRadius(5), 10);
  assert.equal(find.widerRadius(40), "nation");
  assert.equal(find.widerRadius(null), null);
});

test("서버로 보내는 것은 시·군·구 이름뿐: 기준점 열쇠 먼저 · 30곳까지 · 좌표 0", () => {
  const mapo = findRegion("서울 마포구");
  const codes = find.regionsNear({ lat: mapo.lat + 0.001, lng: mapo.lng, key: mapo.key }, 10);
  assert.equal(codes[0], "서울 마포구");
  assert.ok(codes.length >= 2 && codes.length <= 30);
  assert.ok(codes.every((code) => REGIONS.some((region) => region.key === code)));
  assert.ok(!COORD.test(JSON.stringify(codes)));
  assert.equal(find.regionsNear(mapo, null).length, 30);
  const chunks = find.regionChunks();
  assert.equal(chunks.flat().length, REGIONS.length);
  assert.ok(chunks.every((chunk) => chunk.length <= 30));
});

test("핀 묶기: 겹치는 알약 0 · 묶음 수 합 = 핀 수 (40개)", () => {
  const box = { w: 100, h: 34 };
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [w, h] of [[390, 420], [820, 560], [1440, 620]]) {
    const points = Array.from({ length: 40 }, (_, i) => ({ x: 50 + rand() * (w - 100), y: 40 + rand() * (h - 60), item: i }));
    const groups = map.groupPins(points, box);
    assert.equal(groups.reduce((sum, g) => sum + g.items.length, 0), 40, `${w}: 합`);
    for (let i = 0; i < groups.length; i += 1) for (let j = i + 1; j < groups.length; j += 1) {
      assert.equal(map.overlapShare(groups[i], groups[j], box), 0, `${w}: ${i}×${j} 겹침`);
    }
  }
});

test("지도 좌표 ↔ 화면 · 범위", () => {
  const view = { center: { lat: 37.55, lng: 126.9 }, zoom: 13, width: 400, height: 300 };
  const mid = map.toScreen(view.center, view);
  assert.ok(Math.abs(mid.x - 200) < 0.01 && Math.abs(mid.y - 150) < 0.01);
  const back = map.fromScreen(120, 80, view);
  const again = map.toScreen(back, view);
  assert.ok(Math.abs(again.x - 120) < 0.01 && Math.abs(again.y - 80) < 0.01);
  const b = map.viewBounds(view);
  assert.ok(map.inBounds(view.center, b));
  assert.ok(!map.inBounds({ lat: 38.5, lng: 126.9 }, b));
});

function fakeDb(answers = {}) {
  const calls = [];
  return {
    calls,
    rpc: async (fn, args) => { calls.push({ fn, args }); const a = answers[fn]; return typeof a === "function" ? a(args) : a ?? { data: null, error: { code: "PGRST202", message: "Could not find the function" } }; },
  };
}

// #228(v2/meet-pin-hint) 함수 정의의 인자 이름. 이 저장소 migration 에 들어오면 그쪽을 읽어 같은지 본다.
const PR228 = { list_meetups_in: ["p_region_codes", "p_from", "p_limit"], meetup_counts_in: ["p_region_codes"], create_meetup_at: ["p"] };

test("#228 창구: 이름 · 인자 · 30곳씩 나눠 부르기 · 좌표 0", async () => {
  assert.equal(live.MEET_FIND_RPC.listMeetupsIn, "list_meetups_in");
  assert.equal(live.MEET_FIND_RPC.meetupCountsIn, "meetup_counts_in");
  const db = fakeDb({ list_meetups_in: () => ({ data: [], error: null }), meetup_counts_in: () => ({ data: [{ region_code: "서울 마포구", meetups: null, few: true }], error: null }) });
  const codes = find.regionChunks().flat().slice(0, 45);
  const list = await live.listMeetupsNear(db, codes);
  assert.equal(list.ok, true);
  assert.equal(db.calls.length, 2);
  for (const call of db.calls) {
    assert.ok(Array.isArray(call.args.p_region_codes));
    assert.ok(call.args.p_region_codes.length <= 30);
  }
  const counts = await live.countMeetupsIn(db, ["서울 마포구"]);
  assert.deepEqual(counts, { ok: true, data: [{ code: "서울 마포구", meetups: null, few: true }] });
  for (const call of db.calls) for (const key of Object.keys(call.args)) assert.ok(PR228[call.fn].includes(key), `${call.fn}.${key}`);
  assert.ok(!COORD.test(JSON.stringify(db.calls)), "좌표 0");
});

test("서버에 함수가 없으면(PGRST202) missing → 화면이 숨김 · 옛 길", async () => {
  const db = fakeDb();
  assert.deepEqual(await live.listMeetupsNear(db, ["서울 마포구"]), { ok: false, missing: true });
  assert.deepEqual(await live.countMeetupsIn(db, ["서울 마포구"]), { ok: false, missing: true });
  assert.equal(await live.hintSupported(db), false);
  assert.equal(await live.hintSupported(fakeDb({ meetup_counts_in: { data: [], error: null } })), true);
});

test("눈에 띄는 것: 핀에 실어 보냄 · 30자 · 빈칸이면 안 보냄", () => {
  const input = { pin: { lat: 37.55551, lon: 126.89, label: "망원나들목 앞" }, startsAt: "2026-12-19T07:00:00+09:00", title: "토요일 망원 5K", capacity: 10 };
  const p = live.createPayload(input, "  파란   벤치 ");
  assert.deepEqual(p.pin.hint, "파란 벤치");
  assert.equal(live.createPayload(input, "   ").pin.hint, undefined);
  assert.equal([...live.cleanHint("가".repeat(40))].length, live.PIN_HINT_INPUT_MAX);
  const atPlace = live.createPayload({ placeId: "p-1", startsAt: input.startsAt, title: "t", capacity: 10 }, "정문");
  assert.equal(atPlace.hint, "정문");
});

test("손님 개수: 1~2개는 수 없이 '있어요'(null) · 0개 동네는 줄 없음", () => {
  // 서버는 0개 동네 줄을 안 주지만, 줘도(meetups 0) 그리지 않는다 — few 로 바꿔 "있어요"가 되면 안 됨.
  const rows = [{ region_code: "서울 마포구", meetups: 9, few: false }, { region_code: "경기 광명시", meetups: null, few: true }, { region_code: "서울 은평구", meetups: 0, few: false }, { region_code: "서울 중구", meetups: 0, few: true }];
  const db = fakeDb({ meetup_counts_in: { data: rows, error: null } });
  return live.countMeetupsIn(db, ["서울 마포구", "경기 광명시", "서울 중구"]).then((result) => {
    assert.deepEqual(result.data.map((row) => [row.code, row.meetups]), [["서울 마포구", 9], ["경기 광명시", null]]);
  });
});

// ── ⑳ 20-M1 지도 2판 ──

/** 마포 둘레 40개(같은 자리 3개 묶음 하나 포함) — e2e 와 같은 모양의 시험 자료. */
function forty() {
  const days = [["토", 0], ["일", 1], ["월", 2], ["수", 4], ["금", 6], ["토", 7]];
  return Array.from({ length: 40 }, (_, i) => {
    const [weekday, diff] = days[i % days.length];
    const same = i < 3; // 0~2 = 같은 자리
    return {
      kind: "meet", id: `m${i}`, lat: same ? 37.5563 : 37.5563 + Math.sin(i * 1.7) * 0.02, lng: same ? 126.9236 : 126.9236 + Math.cos(i * 2.3) * 0.03,
      time: `${String(5 + (i % 17)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`, weekday, month: 12, day: 19 + diff, diff, label: `정모 ${i}`,
    };
  });
}
const boxOfPin = (pin) => {
  if (pin.content.kind === "group") return { x: pin.x, y: pin.y, w: 50, h: 50 };
  const w = pins.pillWidth(pin.content.item, pin.selected, pin.content.more);
  const h = (pin.selected ? 40 : 32) + 6;
  return { x: pin.x + pin.dx, y: pin.y - h / 2, w, h };
};

test("핀 2판 자리: 390 · 820 · 1440 × 배율 3개 — 겹친 상자 0 · 묶음 합 = 칸 안 정모 수 · 단추 줄 · 지도 밖으로 안 나감", () => {
  const items = forty();
  for (const [width, height] of [[390, 420], [820, 560], [1440, 620]]) {
    for (const zoom of [11, 13, 15]) {
      for (const selectedId of [null, "m5"]) {
        const view = { center: { lat: 37.5563, lng: 126.9236 }, zoom, width, height };
        const laid = pins.layoutPins(items, view, selectedId);
        const bounds = pins.areaBounds(view);
        const inside = items.filter((item) => map.inBounds(item, bounds)).length;
        assert.equal(laid.reduce((sum, pin) => sum + pin.ids.length, 0), inside, `${width}/${zoom}: 합`);
        const boxes = laid.map(boxOfPin);
        for (let a = 0; a < boxes.length; a += 1) {
          const box = boxes[a];
          assert.ok(box.x - box.w / 2 >= 3 && box.x + box.w / 2 <= width - pins.CONTROL_STRIP + 1, `${width}/${zoom}: 단추 줄 · 가장자리 밖 ${JSON.stringify(box)}`);
          for (let b = a + 1; b < boxes.length; b += 1) assert.ok(!map.boxesOverlap(box, boxes[b]), `${width}/${zoom}: 겹침 ${laid[a].key} · ${laid[b].key}`);
        }
        if (selectedId && laid.some((pin) => pin.ids.includes(selectedId))) {
          const on = laid.find((pin) => pin.ids.includes(selectedId));
          assert.equal(on.content.kind, "meet", "고른 핀은 묶음이 아니라 알약");
          assert.equal(on.selected, true);
          assert.equal(on.content.item.id, selectedId, "고른 핀이 그 자리 맨 앞");
        }
      }
    }
  }
});

test("핀 2판 글: 요일 동그라미 · 오늘 · 오전/오후 · 고르면 날짜 · 같은 자리 +2 · 묶음", () => {
  const items = forty();
  const close = pins.layoutPins(items, { center: { lat: 37.5563, lng: 126.9236 }, zoom: 17, width: 1440, height: 620 }, null);
  const spot = close.find((pin) => pin.ids.includes("m0"));
  assert.equal(spot.content.kind, "meet", "같은 자리 = 알약 하나");
  assert.equal(spot.content.more, 2, "+2");
  const a = pins.pinParts({ ...items[0], diff: 0 }, false);
  assert.equal(a.day, "오늘");
  assert.equal(a.today, true);
  const b = pins.pinParts({ ...items[1], weekday: "일", diff: 1, time: "18:30" }, true);
  assert.deepEqual([b.day, b.date, b.word, b.clock, b.weekend], ["일", "12/20 ·", "오후", "6:30"].concat(true));
  assert.equal(pins.pinParts({ ...items[2], weekday: "수", diff: 4, time: "12:00" }, false).word, "낮");
  const far = pins.layoutPins(items, { center: { lat: 37.5563, lng: 126.9236 }, zoom: 11, width: 390, height: 420 }, null);
  assert.ok(far.some((pin) => pin.content.kind === "group"), "멀리서 = 숫자 묶음");
});

test("지도 칸 → 시·군·구 이름만(좌표 0) · 가운데에서 가까운 순 · 걸친 곳 포함", () => {
  const view = { center: { lat: 37.5563, lng: 126.9236 }, zoom: 14, width: 390, height: 420 };
  const codes = find.regionsInBounds(pins.areaBounds(view));
  assert.equal(codes[0], "서울 마포구");
  assert.ok(codes.length >= 2 && codes.length <= 90);
  for (const code of codes) { assert.ok(findRegion(code), code); assert.doesNotMatch(code, COORD); }
  const nation = find.regionsInBounds({ north: 38.6, south: 33.1, west: 124.6, east: 131.9 });
  assert.equal(nation.length, 90, "전국 칸이어도 90곳까지");
});
