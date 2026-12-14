// 지도 배율별 보기(components/map/lod.ts, MASTER_PLAN §15-19) 단위 시험. `node --experimental-strip-types --test` 로 돈다.
import assert from "node:assert/strict";
import test from "node:test";
import {
  BUBBLE_PREFIX, CLUSTER_PREFIX, LAYERS, MAX_ZOOM, MIN_ZOOM, clampZoom, clusterPins, colorMix, kmTicks, layerZoomTarget, lodItems,
  KOREA_BOUNDS, inBounds, mapMode, modeFeatures, parseViewQuery, placeLabels, ringGradient, scaleBar, searchAreaOf, spreadCounts, viewQuery, wheelZoomDelta, worldPx, zoomToFit,
} from "../components/map/lod.ts";

const pin = (id, lat, lng, extra = {}) => ({ id, lat, lng, label: id, ...extra });
// 서울 한강 근처 4곳(서로 1~3km) + 부산 2곳
const SEOUL = [pin("a", 37.528, 126.934, { group: "서울", color: "blue" }), pin("b", 37.531, 126.94, { group: "서울", color: "blue" }), pin("c", 37.52, 126.95, { group: "서울", color: "green" }), pin("d", 37.51, 127.0, { group: "서울", color: "green" })];
const BUSAN = [pin("e", 35.153, 129.118, { group: "부산", color: "gold" }), pin("f", 35.158, 129.16, { group: "부산", color: "blue" })];
const ALL = [...SEOUL, ...BUSAN];
const pointOf = (group) => (group === "서울" ? { lat: 37.56, lng: 126.98 } : group === "부산" ? { lat: 35.18, lng: 129.07 } : null);

test("mapMode: §15-19 표의 경계", () => {
  assert.deepEqual([6, 7, 8].map(mapMode), ["sido", "sido", "sido"]);
  assert.deepEqual([9, 10, 12].map(mapMode), ["cluster", "cluster", "cluster"]);
  assert.deepEqual([13, 14].map(mapMode), ["pins", "pins"]);
  assert.deepEqual([15, 16].map(mapMode), ["labels", "labels"]);
  assert.deepEqual([17, 18, 19].map(mapMode), ["course", "course", "course"]);
  // 그린 지도의 소수 배율은 내려서 본다
  assert.equal(mapMode(8.99), "sido");
  assert.equal(mapMode(14.6), "pins");
  assert.equal(MIN_ZOOM, 6);
  assert.equal(MAX_ZOOM, 19);
  assert.equal(clampZoom(3), 6);
  assert.equal(clampZoom(22), 19);
});

test("modeFeatures: 이름표·코스 선·1km·편의 시설은 가까이 갈수록", () => {
  assert.equal(modeFeatures("pins").names, "focus");
  assert.equal(modeFeatures("pins").lines, false);
  assert.equal(modeFeatures("labels").names, "all");
  assert.equal(modeFeatures("labels").lines, true);
  assert.equal(modeFeatures("labels").kmTicks, false);
  assert.equal(modeFeatures("course").thickLines, true);
  assert.equal(modeFeatures("course").kmTicks, true);
  assert.equal(modeFeatures("course").amenities, true);
});

test("lodItems: 전국 배율은 시·도 동그라미 + 수, 종류 비율", () => {
  const { mode, items, groups } = lodItems(ALL, 7, { lod: true, pointOf });
  assert.equal(mode, "sido");
  assert.deepEqual(items.map((item) => [item.id, item.kind, item.count]).sort(), [[`${BUBBLE_PREFIX}부산`, "bubble", 2], [`${BUBBLE_PREFIX}서울`, "bubble", 4]]);
  const seoul = items.find((item) => item.id === `${BUBBLE_PREFIX}서울`);
  assert.deepEqual([seoul.lat, seoul.lng], [37.56, 126.98], "자리는 시·도 이름표 자리");
  assert.deepEqual(seoul.mix, [{ color: "blue", share: 0.5 }, { color: "green", share: 0.5 }]);
  assert.equal(groups.get(`${BUBBLE_PREFIX}서울`).length, 4);
});

test("lodItems: 고른 핀은 어느 배율에서도 묶지 않는다", () => {
  for (const zoom of [6, 8, 10, 12]) {
    const { items } = lodItems(ALL, zoom, { lod: true, keep: "a", pointOf });
    const a = items.filter((item) => item.id === "a");
    assert.equal(a.length, 1, `배율 ${zoom}: 고른 핀 그대로`);
    assert.equal(a[0].kind, "pin");
    const total = items.reduce((sum, item) => sum + (item.count ?? 1), 0);
    assert.equal(total, ALL.length, `배율 ${zoom}: 빠진 핀 없음`);
  }
});

test("clusterPins: 배율 10에서 서울 가까운 것끼리 묶음, 13부터는 핀", () => {
  const { items, groups } = clusterPins(ALL, 10);
  const clusters = items.filter((item) => item.kind === "cluster");
  assert.ok(clusters.length >= 1);
  for (const cluster of clusters) {
    assert.ok(cluster.id.startsWith(CLUSTER_PREFIX));
    assert.equal(groups.get(cluster.id).length, cluster.count);
    assert.ok(cluster.mix.length >= 1);
  }
  assert.equal(items.reduce((sum, item) => sum + (item.count ?? 1), 0), ALL.length);
  const near = lodItems(ALL, 13, { lod: true, pointOf });
  assert.equal(near.mode, "pins");
  assert.ok(near.items.every((item) => item.kind === "pin"));
  // 묶지 않는 지도(lod 끔)는 그대로
  assert.equal(lodItems(ALL, 7, { lod: false }).items.length, ALL.length);
});

test("lodItems: 화면 밖 핀은 뺀다(고른 핀은 남김)", () => {
  const seoulView = [37.45, 126.85, 37.6, 127.1];
  const { items } = lodItems(ALL, 14, { lod: true, bounds: seoulView, keep: "e" });
  assert.deepEqual(items.map((item) => item.id).sort(), ["a", "b", "c", "d", "e"]);
});

test("colorMix · ringGradient: 많은 색 먼저, 한 색이면 그 색", () => {
  assert.deepEqual(colorMix([pin("x", 0, 0, { color: "red" }), pin("y", 0, 0, { color: "red" }), pin("z", 0, 0)]).map((m) => m.color), ["red", "#1d3047"]);
  assert.equal(ringGradient([{ color: "red", share: 1 }]), "red");
  assert.equal(ringGradient([{ color: "red", share: 0.75 }, { color: "blue", share: 0.25 }]), "conic-gradient(red 0.0% 75.0%, blue 75.0% 100.0%)");
});

test("placeLabels: 겹치면 덜 중요한 이름 숨김, 고른 것은 늘 남김", () => {
  const box = (id, x, rank = 0) => ({ id, x0: x, y0: 0, x1: x + 60, y1: 16, rank });
  assert.deepEqual([...placeLabels([box("a", 0), box("b", 30), box("c", 100)])], ["a", "c"]);
  assert.deepEqual([...placeLabels([box("a", 0), box("b", 30, 2)])], ["b"], "rank 큰 것 먼저");
  assert.deepEqual([...placeLabels([box("a", 0, 5), box("b", 30)], ["b"])].sort(), ["b"], "고른 것(keep)이 이김");
  assert.deepEqual([...placeLabels([box("a", 0)], [], [{ id: "pin", x0: 10, y0: 4, x1: 20, y1: 14 }])], [], "핀을 덮는 이름표는 숨김");
});

test("scaleBar: 1·2·5 단위, 배율 따라 바뀜", () => {
  const far = scaleBar(36.5, 7);
  const near = scaleBar(36.5, 16);
  assert.match(far.label, /^(1|2|5|10|20|50)km$/);
  assert.match(near.label, /^(10|20|50|100)m$/);
  assert.ok(near.px > 20 && near.px <= 96);
  assert.equal(scaleBar(37.5, 18).label, "20m");
});

test("layerZoomTarget: 멀리서 누른 층은 보이는 배율까지 당김, 이미 보이면 그대로", () => {
  assert.equal(layerZoomTarget("toilet", 7), 17);
  assert.equal(layerZoomTarget("course", 12), 15);
  assert.equal(layerZoomTarget("bike", 13), null);
  assert.equal(layerZoomTarget("water", 18), null);
  assert.deepEqual(LAYERS.map((layer) => layer.label), ["코스 선", "자전거길", "화장실", "급수대", "야간 조명"]);
  assert.ok(!LAYERS.some((layer) => layer.label === "트랙"), "트랙은 종류 칩에서만");
});

test("viewQuery · parseViewQuery: 주소에 자리 저장, 틀린 값은 버림", () => {
  const query = viewQuery({ lat: 37.52812, lng: 126.93401, zoom: 14 });
  assert.equal(query, "c=37.52812,126.93401&z=14");
  assert.deepEqual(parseViewQuery(`?${query}`), { lat: 37.52812, lng: 126.93401, zoom: 14 });
  assert.equal(parseViewQuery("?c=0,0&z=10"), null, "우리나라 밖");
  assert.equal(parseViewQuery("?z=10"), null);
  assert.equal(parseViewQuery("?c=37.5,127&z=30").zoom, 19, "배율은 6~19");
});

test("kmTicks: 1km 마다, 끝에 붙은 것은 뺌", () => {
  // 북쪽으로 약 3.3km 곧은 선
  const line = [[37.5, 127.0], [37.53, 127.0]];
  assert.deepEqual(kmTicks(line).map((mark) => mark.km), [1, 2, 3]);
  const short = [[37.5, 127.0], [37.5091, 127.0]]; // 약 1.01km
  assert.deepEqual(kmTicks(short).map((mark) => mark.km), [], "끝 150m 안 표시는 뺌");
});

test("worldPx · zoomToFit · wheelZoomDelta", () => {
  const [x7] = worldPx(37.5, 127, 7);
  const [x8] = worldPx(37.5, 127, 8);
  assert.ok(Math.abs(x8 - 2 * x7) < 1e-6);
  const korea = zoomToFit([33.1, 125.0, 38.6, 130.0], 1000, 800);
  assert.ok(korea >= 6.5 && korea <= 8, `전국 ${korea}`);
  assert.equal(wheelZoomDelta(100, 0, false), -1);
  assert.equal(wheelZoomDelta(-100, 0, false), 1);
  assert.ok(Math.abs(wheelZoomDelta(-6, 0, true) - 0.1) < 1e-9, "트랙패드 손가락 모으기는 잘게");
  assert.equal(wheelZoomDelta(-3, 1, false), 0.99);
});

test("spreadCounts: 겹치는 숫자 핀은 벌리고, 숫자 없는 핀은 그대로", () => {
  const items = [pin("seoul", 37.56, 126.98, { count: 30 }), pin("incheon", 37.5, 126.9, { count: 9 }), pin("x", 37.53, 126.95)];
  const out = spreadCounts(items, 7, () => 16);
  const [a, b] = out.map((item) => worldPx(item.lat, item.lng, 7));
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 34.9, "반지름 합 + 3px 이상 떨어짐");
  assert.equal(out[2], items[2]);
  // 이미 떨어진 핀은 움직이지 않음
  const far = [pin("a", 37.5, 127, { count: 2 }), pin("b", 35.1, 129, { count: 3 })];
  assert.ok(Math.abs(spreadCounts(far, 7, () => 16)[0].lat - 37.5) < 1e-9);
});

test("lodItems: 미리 센 숫자 핀(1 이어도)은 숫자 핀", () => {
  const { items } = lodItems([pin("s", 37.5, 127, { count: 1 })], 7, { lod: false });
  assert.equal(items[0].kind, "cluster");
});

test("searchAreaOf: 옮긴 직후 누르면 지금 자리로 찾음(멈춤 알림은 그 전 자리)", () => {
  // 마지막 멈춤 = 전국(멈춤 알림은 지도가 멈추고 140ms 뒤라, 막 당긴 자리는 아직 안 옴). 지금 = 서울 한강 근처로 당긴 자리.
  const stopped = { view: { lat: 35.85, lng: 127.5, zoom: 7 }, bounds: KOREA_BOUNDS };
  const now = { view: { lat: 37.525, lng: 126.95, zoom: 14 }, bounds: [37.5, 126.9, 37.55, 127.0] };
  const area = searchAreaOf(now, stopped);
  assert.equal(area, now, "지금 자리");
  const inside = ALL.filter((place) => inBounds(place, area.bounds)).map((place) => place.id);
  assert.deepEqual(inside, ["a", "b", "c", "d"], "부산은 빠짐");
  assert.ok(inside.length < ALL.filter((place) => inBounds(place, stopped.bounds)).length, "전국보다 적음");
  // 지도 크기를 아직 못 쟀으면(지금 자리 없음) 마지막 멈춤 자리, 둘 다 없으면 찾지 않음.
  assert.equal(searchAreaOf(null, stopped), stopped);
  assert.equal(searchAreaOf(undefined, undefined), null);
});
