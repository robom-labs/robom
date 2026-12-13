// 인증 카드 배치 계산(lib/runcard/layout.ts) 시험 — REVISION_v24 §63-3(나 · 다): 길 70% · 숫자는 길이 빈 쪽 · 4:5 · 9:16 · 투명 스티커 · 트랙 카드.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";
import { loadRoutes } from "./support/runcard-routes.mjs";

register("./support/ts-resolve.mjs", import.meta.url);
const RC = await import("../lib/runcard/index.ts");

const inside = (r, w, h) => r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 && r.x + r.w <= w + 1e-9 && r.y + r.h <= h + 1e-9;
const within = (inner, outer) => inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9 && inner.x + inner.w <= outer.x + outer.w + 1e-9 && inner.y + inner.h <= outer.y + outer.h + 1e-9;
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** 왼쪽 위에서 오른쪽 아래로 한쪽에 몰린 길(ar 1) */
const leftHeavy = { pts: [[0, 0], [250, 200], [100, 500], [300, 800], [0, 1000], [1000, 1000]], ar: 1, trim: 200 };
const rightHeavy = { pts: leftHeavy.pts.map(([x, y]) => [1000 - x, y]), ar: 1, trim: 200 };

test("크기: 4:5 = 1080×1350 · 9:16 = 1080×1920 · 스티커는 투명", () => {
  assert.deepEqual(RC.CARD_SIZES.feed, { w: 1080, h: 1350 });
  assert.deepEqual(RC.CARD_SIZES.story, { w: 1080, h: 1920 });
  for (const size of ["feed", "story"]) {
    const l = RC.layoutCard({ face: "route", size, route: leftHeavy });
    assert.deepEqual([l.w, l.h, l.transparent], [RC.CARD_SIZES[size].w, RC.CARD_SIZES[size].h, false]);
  }
  const sticker = RC.layoutCard({ face: "record", size: "sticker", fields: 6 });
  assert.equal(sticker.face, "sticker");
  assert.equal(sticker.transparent, true);
  assert.deepEqual([sticker.art, sticker.routeBox, sticker.header, sticker.mark, sticker.fields], [null, null, null, null, []], "숫자만");
  assert.equal(sticker.stats.length, 3);
  // 스티커는 길이 있어도 숫자만
  assert.equal(RC.layoutCard({ face: "route", size: "sticker", route: leftHeavy }).routeBox, null);
});

test("길 카드: 길 그림 자리가 카드의 70% · 길 비율 그대로 · 숫자는 길이 빈 쪽", () => {
  for (const size of ["feed", "story"]) {
    const l = RC.layoutCard({ face: "route", size, route: leftHeavy });
    assert.equal(l.face, "route");
    assert.ok(Math.abs((l.art.w * l.art.h) / (l.w * l.h) - RC.ROUTE_FILL) < 0.01, `${size} ${(l.art.w * l.art.h) / (l.w * l.h)}`);
    assert.ok(within(l.routeBox, l.art));
    assert.equal(l.side, "right", "왼쪽에 몰린 길 → 숫자는 오른쪽");
    assert.equal(RC.layoutCard({ face: "route", size, route: rightHeavy }).side, "left");
    assert.equal(RC.layoutCard({ face: "route", size, route: leftHeavy, side: "left" }).side, "left", "사람이 고른 쪽이 먼저");
    assert.equal(RC.layoutCard({ face: "route", size, route: leftHeavy, side: "auto" }).side, "right");
    for (const rect of [l.art, l.routeBox, l.numbers, l.header, l.mark, ...l.stats]) assert.ok(inside(rect, l.w, l.h), JSON.stringify(rect));
    for (const s of l.stats) assert.ok(within(s, l.numbers));
    assert.ok(l.stats[0].h > l.stats[1].h, "거리가 가장 큼");
    assert.ok(l.side === "right" ? l.numbers.x > l.w / 2 : l.numbers.x + l.numbers.w < l.w / 2 + 1);
  }
});

test("길 비율(ar): 넓은 길은 가로를 꽉, 긴 길은 세로를 꽉", () => {
  for (const ar of [0.25, 0.6, 1, 1.7, 4]) {
    const pts = ar >= 1 ? [[0, 0], [1000, Math.round(1000 / ar)]] : [[0, 0], [Math.round(1000 * ar), 1000]];
    const l = RC.layoutCard({ face: "route", size: "feed", route: { pts, ar, trim: 200 } });
    assert.ok(Math.abs(l.routeBox.w / l.routeBox.h - ar) < 0.01, `ar ${ar}`);
    assert.ok(Math.abs(l.routeBox.w - l.art.w) < 1e-6 || Math.abs(l.routeBox.h - l.art.h) < 1e-6, "긴 변이 자리를 꽉 채워요");
    const mapped = RC.routeToCard(pts, l.routeBox);
    for (const [x, y] of mapped) assert.ok(x >= l.routeBox.x - 1e-6 && x <= l.routeBox.x + l.routeBox.w + 1e-6 && y >= l.routeBox.y - 1e-6 && y <= l.routeBox.y + l.routeBox.h + 1e-6);
  }
});

test("시험 길 60개로 만든 길 카드 모두: 자리 안 · 빈 쪽 = 길 선이 덜 지나는 쪽", () => {
  for (const route of loadRoutes()) {
    const { route: shape } = RC.maskRoute(route.pts, { trim: 200, seed: route.id });
    if (!shape) continue;
    for (const size of ["feed", "story"]) {
      const l = RC.layoutCard({ face: "route", size, route: shape });
      const ink = RC.sideInk(shape, l);
      assert.ok(ink[l.side] <= ink[l.side === "left" ? "right" : "left"], `${route.id} ${JSON.stringify(ink)} ${l.side}`);
      for (const rect of [l.art, l.routeBox, l.numbers, ...l.stats]) assert.ok(inside(rect, l.w, l.h), route.id);
    }
  }
});

test("길이 없으면(실내 · 근력 · 짧은 길) 트랙 카드: 트랙 그림 자리 + 숫자는 트랙 안쪽 가운데", () => {
  for (const size of ["feed", "story"]) {
    for (const route of [null, undefined]) {
      const l = RC.layoutCard({ face: "route", size, route });
      assert.equal(l.face, "track");
      assert.equal(l.routeBox, null);
      assert.ok(within(l.numbers, l.art));
      assert.ok(Math.abs(l.numbers.x + l.numbers.w / 2 - l.w / 2) < 1, "가운데");
      assert.ok(Math.abs((l.art.w * l.art.h) / (l.w * l.h) - RC.ROUTE_FILL) < 0.01);
    }
  }
});

test("기록 카드: 숫자 + 고른 칸(6칸까지) · 자리끼리 안 겹침", () => {
  for (const size of ["feed", "story"]) {
    for (const n of [0, 1, 3, 6, 9]) {
      const l = RC.layoutCard({ face: "record", size, fields: n });
      assert.equal(l.face, "record");
      assert.equal(l.art, null);
      assert.equal(l.fields.length, Math.min(n, 6));
      const rects = [l.header, l.numbers, l.mark, ...l.fields];
      for (const r of rects) assert.ok(inside(r, l.w, l.h), JSON.stringify(r));
      for (let i = 0; i < l.fields.length; i += 1) {
        assert.ok(!overlap(l.fields[i], l.numbers) && !overlap(l.fields[i], l.header) && !overlap(l.fields[i], l.mark));
        for (let j = i + 1; j < l.fields.length; j += 1) assert.ok(!overlap(l.fields[i], l.fields[j]));
      }
    }
  }
});

test("같은 입력 = 같은 배치(시계 · 난수 안 씀)", () => {
  const a = RC.layoutCard({ face: "route", size: "story", route: leftHeavy });
  const b = RC.layoutCard({ face: "route", size: "story", route: JSON.parse(JSON.stringify(leftHeavy)) });
  assert.deepEqual(a, b);
});
