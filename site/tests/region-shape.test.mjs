// 현재 위치 → 시·군·구(REVISION §57): 구청에서 가장 가까운 곳이 아니라 경계 안에 드는 곳을 고른다.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { decodeShapes, regionAt } from "../lib/region-shape.ts";

const data = JSON.parse(readFileSync(new URL("../public/geo/region-shapes-v1.json", import.meta.url), "utf8"));
const shapes = decodeShapes(data);

test("동네 목록 231곳의 경계가 모두 있다", () => {
  assert.equal(shapes.length, 231);
  for (const s of shapes) assert.ok(s.rings.length > 0, s.key);
});

test("구로구 고척동(양천구와 맞닿은 곳)은 구로구 — 가까운 구청으로 고르면 양천구로 틀리던 자리", () => {
  // 고척스카이돔 부근: 양천구청 좌표가 구로구청 좌표보다 가깝다.
  assert.equal(regionAt(shapes, 37.4982, 126.8672), "서울 구로구");
  // 신도림역 부근(구로구, 영등포·양천과 가까움)
  assert.equal(regionAt(shapes, 37.5088, 126.8913), "서울 구로구");
});

test("경계 건너편은 그쪽 구", () => {
  assert.equal(regionAt(shapes, 37.5264, 126.875), "서울 양천구"); // 목동
  assert.equal(regionAt(shapes, 37.5172, 126.9073), "서울 영등포구"); // 영등포역 북쪽
  assert.equal(regionAt(shapes, 35.1631, 129.1635), "부산 해운대구");
  assert.equal(regionAt(shapes, 37.2636, 127.0286), "경기 수원시"); // 일반구(장안·팔달…)는 시로 묶는다
  assert.equal(regionAt(shapes, 33.4628, 126.3094), "제주 애월읍");
  assert.equal(regionAt(shapes, 35.1601, 126.8514), "전남광주 서구"); // 광주 서구(2026-07 통합 뒤 이름)
});

test("바다 한가운데는 고르지 않는다(가까운 구청으로 억지로 고르는 쪽은 region-store 가 맡는다)", () => {
  assert.equal(regionAt(shapes, 34.0, 125.0), null);
});

// 12/9 점검(audit-2026-12-09/me-common.md)이 OSM 으로 확인한 46곳: 구청에서 가까운 곳으로 고르면 17곳이 틀리던 자리들.
test("점검 46곳(구로·양천·영등포·금천·광명·해운대·수영·남구…)이 모두 제 시·군·구", () => {
  const points = JSON.parse(readFileSync(new URL("./fixtures/region-points.json", import.meta.url), "utf8"));
  assert.equal(points.length, 46);
  const wrong = points.filter((p) => regionAt(shapes, p.lat, p.lng) !== p.region).map((p) => `${p.name}: ${regionAt(shapes, p.lat, p.lng)} (실제 ${p.region})`);
  assert.deepEqual(wrong, []);
});
