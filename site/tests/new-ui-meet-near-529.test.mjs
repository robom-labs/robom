// 정모 자리의 이름: 아파트와 동 번호, 이름난 건물, 집 밖에 저장하는 자리(말씀 529, ui-src/meet-near.js).
import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ring, open, nameIn, outOf, tileOf, nearNames, short, zoomIn, NEAR, FAR } from "../ui-src/meet-near.js";
import { hasBadWord } from "../lib/live/bad-words.ts";

const dir = new URL("../public/geo/near/", import.meta.url), read = (k) => JSON.parse(readFileSync(new URL(`${k}.json`, dir), "utf8")), keys = new Set(read("index"));
const at = (y, x) => { const t = open(read(tileOf(keys, [y, x]))); return [nameIn(t, [y, x]), t]; };
const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", num = (v) => { v = v < 0 ? -v * 2 - 1 : v * 2; let o = ""; while (v >= 32) { o += AL[32 | (v & 31)]; v >>= 5; } return o + AL[v]; };
const box = (y, x, h, w) => num(y) + num(x) + num(h) + num(0) + num(0) + num(w) + num(-h) + num(0);

test("아파트는 단지와 동 번호, 건물과 공원은 이름 그대로", () => {
  for (const [y, x, want] of [[37.5127, 127.088, "잠실 리센츠 228동 앞"], [37.497, 127.107, "송파헬리오시티 203동 앞"], [37.508, 127.013, "반포자이아파트 114동 앞"], [37.5117, 127.0592, "코엑스"]]) assert.equal(at(y, x)[0].sure, want);
  assert.equal(at(37.5206, 127.1215)[0].near, "올림픽공원");
  assert.doesNotMatch(at(37.4979, 127.0276)[0].sure || "", /지하/); // 강남역 위에서 땅속 상가 이름이 나오지 않게
});

test("저장하는 자리는 서버 눈금(소수 넷째) 위의 집 밖이고, 50m 안이다", () => {
  for (const [y, x] of [[37.5127, 127.088], [37.497, 127.107], [37.508, 127.013], [37.506856, 127.072616], [35.136286, 129.083127]]) {
    const [, t] = at(y, x), o = outOf(t, [y, x]);
    assert.deepEqual(o, o.map((v) => Math.round(v * 1e4) / 1e4));
    assert.ok(Math.hypot((o[0] - y) * 111200, (o[1] - x) * 88300) < 50);
    const q = nameIn(t, o); // 밖으로 나와도 집 안의 이름(home)이 아니다
    assert.ok(!q.home);
  }
});

test("작은 본: 동을 모르면 단지 앞, 단지 사이 길은 가까운 동, 이름 없는 집은 home, 호텔은 앞", () => {
  assert.deepEqual(ring(box(10, 20, 5, 6)), [10, 20, 15, 20, 15, 26, 10, 26]);
  const T = open({ o: [3750000, 12700000], n: ["가나 아파트", "다라호텔"], c: [[0, box(0, 0, 400, 400)]], a: [[0, "102", box(20, 20, 20, 60)], [0, "", box(300, 20, 20, 60)]], r: [box(600, 20, 20, 20)], h: [[1, box(600, 200, 20, 20)]], b: [], g: [], p: [] }), n = (y, x) => nameIn(T, [37.5 + y / 1e5, 127 + x / 1e5]);
  assert.equal(n(30, 50).sure, "가나 아파트 102동 앞");
  assert.equal(n(60, 50).sure, "가나 아파트 102동 앞");
  assert.equal(n(310, 50).sure, "가나 아파트 앞");
  assert.equal(n(200, 200).sure, "가나 아파트 앞");
  assert.deepEqual(n(610, 30), { home: 1 });
  assert.equal(n(610, 210).sure, "다라호텔 앞");
  assert.equal(n(900, 900).near, "");
});

test("집 밖을 가리키면 좁은 골목이라도 10m 안에 저장한다(530)", () => {
  const far = (p, q) => Math.hypot((p[0] - q[0]) * 111195, (p[1] - q[1]) * 111195 * Math.cos((p[0] * Math.PI) / 180));
  for (const [y, x] of [[37.5735, 126.9769], [37.5426, 127.0562], [37.5525, 126.9218], [37.47149, 126.96668], [37.48634, 127.03185], [37.5858, 127.08488], [37.42362, 126.99664]]) assert.ok(far([y, x], outOf(at(y, x)[1], [y, x])) <= 10, `${y},${x}`);
});

test("긴 단지 이름은 줄여도 동 번호와 「앞」은 남는다", () => {
  assert.equal(short("잠실 리센츠", " 228동 앞"), "잠실 리센츠 228동 앞");
  assert.equal(short("올림픽파크 포레온아파트 3단지", " 320동 앞"), "올림픽파크 포레온 3단지 320동 앞");
  assert.equal(short("초롱꽃마을12단지 e편한세상운정어반프라임아파트", " 1215동 앞"), "e편한세상운정어반프라임 1215동 앞");
  assert.match(short("영암삼호대불산단중흥S클래스리버티아파트", " 101동 앞"), /^영암삼호대불.+… 101동 앞$/);
});

test("자료를 못 받으면 조용히 넘어가고, 다음에 다시 받는다", async () => {
  let n = 0;
  const N = nearNames(async (k) => { n += 1; if (n === 1) throw new Error("끊김"); return read(k); });
  await N.ready([37.5127, 127.088]);
  assert.equal(N.name([37.5127, 127.088]), null);
  assert.deepEqual(N.out([37.51274, 127.08804]), [37.5127, 127.088]);
  await N.ready([37.5127, 127.088]);
  assert.equal(N.name([37.5127, 127.088]).sure, "잠실 리센츠 228동 앞");
});

test("조각: 목록과 파일이 같고, 하나가 200KB 안, 막는 말과 가운뎃점 없음", () => {
  const files = readdirSync(dir).filter((f) => f !== "index.json");
  assert.deepEqual(new Set(files.map((f) => f.slice(0, -5))), keys);
  let all = 0;
  for (const f of files) {
    const s = statSync(new URL(f, dir)).size;
    all += s;
    assert.ok(s < 200_000, f);
    for (const n of read(f.slice(0, -5)).n) { assert.ok(!/[·_|]/.test(n), n); assert.ok(!hasBadWord(n), n); }
  }
  assert.ok(all < 18_000_000);
});

test("공원과 가게, 역 출구의 긴 이름도 한 줄 길이로 줄인다(533)", () => {
  const n = "서울대병원 넥슨어린이통합케어지원센터 도토리하우스", T = (k, g) => open({ o: [3750000, 12700000], n: [n], a: [], c: [], h: [], b: [], r: [], g: g ? [[0, box(0, 0, 400, 400)]] : [], p: k ? [[k, 0, 50, 50]] : [] });
  for (const t of [T("", 1), T("p"), T("h"), T("x")]) { const q = nameIn(t, [37.5004, 127.0005]), x = q.near || q.sure; assert.ok(x && [...x].length <= 20, `${x}`); }
});

test("지도 크기: 이름이 드문 산과 공원만 한 단계 멀리, 자료가 안 오면 기다리다 보통 크기, 정한 뒤에는 안 바뀐다(534)", async () => {
  for (const [y, x, z] of [[37.4995, 127.029, NEAR], [37.5127, 127.088, NEAR], [37.568, 126.885, FAR], [37.55, 126.988, FAR], [37.642, 126.985, FAR]]) assert.equal(zoomIn(at(y, x)[1], [y, x]), z, `${y},${x}`);
  const city = [37.4995, 127.029], hill = [37.55, 126.988], N = nearNames(async (k) => read(k));
  assert.equal(N.zoom(city), null);
  assert.equal(await N.zoomed(city), NEAR);
  assert.equal(await N.zoomed(hill), FAR);
  assert.equal(N.zoom(hill), FAR);
  let go; const S = nearNames((k) => (k === "index" ? Promise.resolve(read(k)) : new Promise((r) => { go = () => r(read(k)); })));
  assert.equal(await S.zoomed(hill, 20), NEAR);
  go(); await new Promise((r) => setTimeout(r, 20));
  assert.equal(S.zoom(hill), NEAR);
  const X = nearNames(async () => { throw new Error("끊김"); });
  assert.equal(await X.zoomed(city), NEAR);
});
