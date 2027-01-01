// 정모 자리의 주소 한 줄(말씀 530): 우리 자료의 시와 구, 동까지만. 1월 28일부터 건물 이름이 없는 자리는 도로명, 없으면 지번이 장소 이름.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { addressOf, areaFinder, rightDong } from "../ui-src/meet-addr.js";

const geo = new URL("../public/geo/", import.meta.url), read = (p) => JSON.parse(readFileSync(new URL(p, geo), "utf8"));
const region = (a, b, c, d = "") => ({ area1: { name: a }, area2: { name: b }, area3: { name: c }, area4: { name: d } });

test("핀이 든 동을 경계로 찾고, 파일은 필요한 것만", async () => {
  const got = [], A = areaFinder(async (p) => { got.push(p); return read(p); });
  assert.equal(A.name([37.5157, 127.1003]), null, "받기 전");
  for (const [at, want] of [[[37.5157, 127.1003], "서울 송파구 잠실동"], [[37.5006, 127.0262], "서울 "], [[37.5743, 126.98985], "서울 종로구 종로1,2,3,4가동"], [[35.1586, 129.1603], "부산 해운대구 "], [[33.385, 126.495], "제주 제주시 "], [[36.499, 127.272], "세종 "], [[37.0, 124.6], ""]]) {
    await A.ready(at);
    assert.ok(A.name(at).startsWith(want) && (want || !A.name(at)), `${at} ${A.name(at)}`);
  }
  const B = areaFinder(async (p) => { await new Promise((r) => setTimeout(r, 15)); return read(p); });
  B.ready([37.5157, 127.1003]); await new Promise((r) => setTimeout(r, 20)); await B.ready([37.5158, 127.1004]);
  assert.ok(B.name([37.5158, 127.1004]), "앞의 것이 받는 중이어도 기다린다");
  assert.ok(got.length < 20, `${got.length}개`);
  assert.ok(!got.some((p, i) => got.indexOf(p) !== i), "같은 파일은 한 번");
});

test("파일을 못 받으면 오류 없이 모름, 나중에 다시 받음", async () => {
  let off = true;
  const A = areaFinder(async (p) => { if (off) throw new Error("끊김"); return read(p); });
  await A.ready([37.5157, 127.1003]);
  assert.equal(A.name([37.5157, 127.1003]), null);
  off = false;
  await A.ready([37.5157, 127.1003]);
  assert.equal(A.name([37.5157, 127.1003]), "서울 송파구 잠실동");
});

test("시군구 표가 동 경계 파일과 맞음", () => {
  const box = read("dong-box.json"), files = readdirSync(new URL("dong/", geo)).filter((n) => n.endsWith(".json"));
  assert.deepEqual(box.s.map((b) => `${b[0]}.json`), files.sort());
  for (const b of box.s) for (const d of read(`dong/${b[0]}.json`).d) assert.ok(d[2] >= b[2] && d[2] <= b[4] && d[3] >= b[3] && d[3] <= b[5], `${b[1]} ${d[1]}`);
});

test("장소 이름으로 쓰는 주소: 도로명이 먼저, 없으면 지번, 둘 다 없으면 빈 글", () => {
  const road = { name: "roadaddr", region: region("서울특별시", "성동구", "성수동2가"), land: { name: "연무장길", number1: "12", number2: "" } }, jibun = { name: "addr", region: region("서울특별시", "성동구", "성수동2가"), land: { type: "1", number1: "300", number2: "1" } };
  assert.equal(addressOf({ results: [jibun, road] }), "연무장길 12 앞");
  assert.equal(addressOf({ results: [jibun] }), "성수동2가 300-1");
  assert.equal(addressOf({ results: [{ name: "addr", region: region("경기도", "양평군", "용문면", "신점리"), land: { type: "2", number1: "99", number2: "1" } }] }), "신점리 산99-1");
  for (const none of [null, {}, { results: [] }, { results: [{ name: "addr", region: region("서울특별시", "중구", "태평로1가"), land: { number1: "" } }] }]) assert.equal(addressOf(none), "");
});

test("짐작한 동이 경계와 다르면 맞는 동으로, 같은 동이면 이름 그대로", () => {
  for (const [name, area, want] of [["우이동", "경기 고양시 효자동", "효자동"], ["우이동, 북한산우이역 근처", "경기 고양시 효자동", "효자동, 북한산우이역 근처"], ["성수2가3동, 성수역 근처", "서울 성동구 성수2가3동", "성수2가3동, 성수역 근처"], ["반포2동, 신반포역 근처", "서울 서초구 반포동", "반포2동, 신반포역 근처"], ["노형동 근처", "제주 제주시 애월읍", "애월읍 근처"], ["잠실4동", "서울 송파구 잠실동", "잠실4동"], ["우이동", null, "우이동"], ["대림역 근처", "서울 영등포구 대림동", "대림역 근처"], ["안양천에서 300m", "서울 양천구 신정동", "안양천에서 300m"]]) assert.equal(rightDong(name, area), want, name);
});

test("이름 없는 집의 번지는 장소 이름으로 쓰지 않는다", () => {
  assert.match(readFileSync(new URL("../ui-src/real-b-meet.js", import.meta.url), "utf8"), /if \(!o \|\| !\/\\d\( 앞\)\?\$\/\.test\(x\)\) put\(/);
});
