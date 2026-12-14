// 19-D1 동 자료(REVISION §62-A ②): 번호 동 묶기 규칙 · 동 찾기 목록과 시·군·구별 동 경계 파일이 서로 맞는지 ·
// 고정 시험 점(원본 경계로 정답을 정한 점)에서 줄인 경계가 같은 동을 고르는지. 만드는 곳: scripts/build-dong-shapes.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { aliasesOf, compositeParts, groupDongs, numberedBase } from "../scripts/lib/dong-merge.mjs";
import { decodeDongs, dongAt } from "../lib/dong-shape.ts";
import { DONG_FILES, dongFileUrl } from "../lib/dong-files.ts";
import { decodeShapes, regionAt } from "../lib/region-shape.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url));
const list = JSON.parse(read("../public/geo/dongs-v1.json"));
const regionShapes = decodeShapes(JSON.parse(read("../public/geo/region-shapes-v1.json")));
const DIR = new URL("../public/geo/dong/", import.meta.url);
const files = new Map();
const dongsOf = (key) => {
  if (!files.has(key)) files.set(key, JSON.parse(readFileSync(new URL(`${DONG_FILES[key]}.json`, DIR))));
  return files.get(key);
};
const decoded = new Map();
const decodedOf = (key) => { if (!decoded.has(key)) decoded.set(key, decodeDongs(dongsOf(key))); return decoded.get(key); };
const rowsOf = (key, name) => list.d.filter((d) => list.sgg[d[2]][0] === key && d[1] === name);

test("묶음 밑이름: 숫자 · 제+숫자 · 여러 번호만(이름을 지어내지 않음)", () => {
  assert.equal(numberedBase("남산1동"), "남산");
  assert.equal(numberedBase("구로5동"), "구로");
  assert.equal(numberedBase("상일제1동"), "상일");
  assert.equal(numberedBase("가야제1동"), "가야");
  assert.equal(numberedBase("홍제1동"), "홍제", "제를 떼면 한 글자만 남으면 제는 이름의 일부");
  assert.equal(numberedBase("거제3동"), "거제");
  assert.equal(numberedBase("상계3·4동"), "상계");
  assert.equal(numberedBase("두류1,2동"), "두류");
  for (const ga of ["종로1·2·3·4가동", "종로5·6가동", "금호2·3가동", "성수1가1동", "성수2가3동", "용산2가동", "수성4가동"]) assert.equal(numberedBase(ga), null, `${ga}: 숫자+가 동은 공식 이름 그대로`);
  assert.equal(numberedBase("중1동"), "중");
  for (const plain of ["가양동", "가좌동", "신당동", "왕십리도선동", "영등포본동", "애월읍", "연곡면"]) assert.equal(numberedBase(plain), null, plain);
  assert.equal(numberedBase("불로·봉무동"), null, "다른 이름을 이은 동은 번호 동이 아님");
  assert.equal(numberedBase("화수1·화평동"), null);
});

test("다른 이름을 이은 동은 나눈 이름이 별칭", () => {
  assert.deepEqual(compositeParts("불로·봉무동"), ["불로동", "봉무동"]);
  assert.deepEqual(compositeParts("화수1·화평동"), ["화수1동", "화평동"]);
  assert.deepEqual(compositeParts("용담·명암·산성동"), ["용담동", "명암동", "산성동"]);
  assert.equal(compositeParts("상계3·4동"), null);
});

test("묶기: 같은 구 안에서만 · 번호 없는 같은 이름도 같이 · 짝 없는 번호 동은 그대로", () => {
  const d = (code, name, sgg = "11140") => ({ code, name, sgg });
  const groups = groupDongs([
    d("1114061500", "신당동"), d("1114065000", "신당5동"), d("1114070000", "다산동"),
    d("1117052000", "용산2가동", "11170"),
    d("2711064000", "남산1동", "27110"), d("2711065000", "남산2동", "27110"), d("2641067000", "남산동", "26410"),
    d("2714062000", "불로·봉무동", "27140"),
  ]);
  const byName = Object.fromEntries(groups.map((g) => [`${g.sgg} ${g.name}`, g]));
  assert.deepEqual(byName["11140 신당동"].members.map((m) => m.name).sort(), ["신당5동", "신당동"]);
  assert.equal(byName["11140 신당동"].rule, "number");
  assert.equal(byName["11140 다산동"].rule, "plain");
  assert.equal(byName["11170 용산2가동"].rule, "ga");
  assert.deepEqual(byName["27110 남산동"].members.map((m) => m.name), ["남산1동", "남산2동"]);
  assert.equal(byName["26410 남산동"].members.length, 1, "다른 구의 남산동과는 묶지 않음");
  assert.deepEqual(aliasesOf(byName["27110 남산동"]), ["남산1동", "남산2동"]);
  assert.deepEqual(aliasesOf(byName["27140 불로·봉무동"]), ["불로동", "봉무동"]);
  assert.equal(groups.length, 6);
});

test("동 찾기 목록: 묶은 뒤 2,869곳 · 묶음 예 · 원본 행정동 3,559개가 한 번씩", () => {
  assert.equal(list.v, 1);
  assert.equal(list.source.version, "ver20261001");
  assert.equal(list.source.commit, "3bc00489b76696db864bdbea4b19985cdfa8b403");
  assert.equal(list.d.length, 2869);
  const codes = list.d.flatMap((d) => [d[0], ...(d[6] ?? [])]);
  assert.equal(codes.length, 3559);
  assert.equal(new Set(codes).size, 3559);
  for (const c of codes) assert.match(c, /^\d{8}00$/);
  const [namsan] = rowsOf("대구 중구", "남산동");
  assert.deepEqual(namsan[5], ["남산1동", "남산2동", "남산3동", "남산4동"]);
  assert.deepEqual(rowsOf("서울 구로구", "구로동")[0][5], ["구로1동", "구로2동", "구로3동", "구로4동", "구로5동"]);
  // 숫자+가 동은 묶지 않고 공식 이름 그대로 한 줄씩
  for (const [key, name] of [["서울 종로구", "종로1·2·3·4가동"], ["서울 종로구", "종로5·6가동"], ["서울 성동구", "성수1가1동"], ["서울 성동구", "성수2가3동"], ["서울 성동구", "금호2·3가동"], ["대구 수성구", "수성4가동"]]) assert.equal(rowsOf(key, name).length, 1, name);
  for (const [key, name] of [["서울 종로구", "종로동"], ["서울 성동구", "성수동"], ["서울 성동구", "금호동"], ["대구 수성구", "수성동"]]) assert.equal(rowsOf(key, name).length, 0, `${name}: 지어낸 이름 없음`);
  assert.equal(rowsOf("서울 서대문구", "홍제동").length, 1);
  assert.equal(rowsOf("경기 부천시", "중동")[0][5].length, 4);
  assert.equal(rowsOf("서울 용산구", "용산2가동").length, 1);
  assert.equal(rowsOf("서울 구로구", "구로1동").length, 0, "번호 동은 따로 줄이 없음");
  // 같은 이름은 여러 시·도에 있을 수 있지만 한 동네 안에서는 하나
  const seen = new Set();
  for (const d of list.d) { const k = `${list.sgg[d[2]][0]}|${d[1]}`; assert.ok(!seen.has(k), k); seen.add(k); }
  assert.deepEqual(list.d.filter((d) => d[1] === "남산동").map((d) => list.sgg[d[2]][0]).sort(), ["대구 중구", "부산 금정구"]);
});

test("묶기는 같은 시·군·구 안에서만: 서울 강동구 성내1~3동 · 대구 중구 성내1~3동 · 강원 삼척시 성내동은 서로 다른 줄", () => {
  // 실제 자료의 행정기관코드(admdongkor ver20261001)
  const d = (code, name) => ({ code, name, sgg: code.slice(0, 5) });
  const groups = groupDongs([
    d("1174064000", "성내1동"), d("1174065000", "성내2동"), d("1174066000", "성내3동"),
    d("2711056500", "성내1동"), d("2711057500", "성내2동"), d("2711058500", "성내3동"),
    d("5123057000", "성내동"),
  ]);
  assert.equal(groups.length, 3);
  assert.deepEqual(groups.map((g) => `${g.sgg} ${g.name} ${g.members.length}`).sort(), ["11740 성내동 3", "27110 성내동 3", "51230 성내동 1"]);
  // 만든 목록에서도 같음
  const rows = list.d.filter((r) => r[1] === "성내동").map((r) => [list.sgg[r[2]][0], r[0], ...(r[6] ?? [])]);
  assert.deepEqual(rows.sort(), [
    ["강원 삼척시", "5123057000"],
    ["대구 중구", "2711056500", "2711057500", "2711058500"],
    ["서울 강동구", "1174064000", "1174065000", "1174066000"],
  ]);
  // 모든 줄: 묶인 행정동 코드가 전부 그 줄의 시·군·구 코드로 시작
  const cross = list.d.filter((r) => ![r[0], ...(r[6] ?? [])].every((c) => c.startsWith(list.sgg[r[2]][2]))).map((r) => r[1]);
  assert.deepEqual(cross, []);
});

test("묶은 줄의 이름 = 묶인 원래 이름에서 번호만 뺀 것(지어낸 이름 0)", () => {
  const merged = list.d.filter((d) => d[6]);
  assert.ok(merged.length > 300);
  for (const d of merged) {
    const members = d[5].filter((a) => !a.includes("·") || /\d·\d|\d,\d/.test(a));
    for (const m of members) {
      const plain = m.replace(/\d+(?:[·,.]\d+)*(?=동$)/, "");
      const noJe = m.replace(/제\d+(?:[·,.]\d+)*(?=동$)/, "");
      assert.ok(m === d[1] || plain === d[1] || noJe === d[1], `${d[1]} ← ${m}`);
      assert.ok(!/\d가/.test(m), `${m}: 숫자+가 동은 묶지 않음`);
    }
  }
});

test("목록의 동 = 경계 파일의 동(동네마다 같은 id · 이름 · 가운데 점, 남는 파일 없음)", () => {
  const keys = new Set(list.sgg.map((s) => s[0]));
  assert.equal(keys.size, 231);
  assert.deepEqual([...keys].sort(), Object.keys(DONG_FILES).sort());
  const fileNames = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  assert.deepEqual(fileNames, Object.values(DONG_FILES).map((c) => `${c}.json`).sort());
  for (const key of keys) {
    const file = dongsOf(key);
    assert.equal(file.key, key);
    const fromList = list.d.filter((d) => list.sgg[d[2]][0] === key).map((d) => `${d[0]} ${d[1]} ${Math.round(d[3] * 1e5)} ${Math.round(d[4] * 1e5)}`).sort();
    const fromFile = file.d.map((d) => `${d[0]} ${d[1]} ${d[2]} ${d[3]}`).sort();
    assert.deepEqual(fromFile, fromList, key);
    for (const d of file.d) assert.ok(d[4].length > 0 && d[4].every((r) => r.length >= 6), `${key} ${d[1]} 경계`);
  }
});

test("가운데 점은 제 동 안(줄인 경계로 판정해도 그 동)", () => {
  const wrong = list.d.filter((d) => dongAt(decodedOf(list.sgg[d[2]][0]), d[3], d[4])?.id !== d[0]).map((d) => d[1]);
  assert.deepEqual(wrong, []);
});

test("크기: 경계 파일 하나 60KB 이하 · 찾기 목록 gzip 60KB 이하", () => {
  for (const f of readdirSync(DIR)) assert.ok(statSync(new URL(f, DIR)).size <= 60 * 1024, f);
  assert.ok(gzipSync(read("../public/geo/dongs-v1.json"), { level: 9 }).length <= 60 * 1024);
});

test("경계 파일 주소에는 동네 코드만(좌표 없음)", () => {
  assert.equal(dongFileUrl("서울 구로구"), "/geo/dong/11530.json");
  assert.equal(dongFileUrl("경기 수원시"), "/geo/dong/41110.json");
  assert.equal(dongFileUrl("없는 동네"), null);
  for (const key of Object.keys(DONG_FILES)) {
    assert.match(dongFileUrl(key), /^\/geo\/dong\/\d{5}(\d{5})?\.json$/);
    assert.ok(existsSync(new URL(`../public${dongFileUrl(key)}`, import.meta.url)), key);
  }
});

// 원본 경계(번호 동은 묶은 뒤)로 정답을 정한 점 — scripts/measure-dong-shapes.mjs --write-fixture(씨앗 20261212).
// 시·군·구마다 고르게 찍은 점 2개 + 이웃 동 경계에서 20~50m 떨어진 점 1개.
const points = JSON.parse(read("./fixtures/dong-points.json")).points;

test("고정 시험 점: 그 동네 경계 파일로 고르면 모두 원본과 같은 동", () => {
  assert.ok(points.length >= 600);
  const wrong = points.filter((p) => dongAt(decodedOf(p.key), p.lat, p.lng)?.id !== p.id).map((p) => `${p.lat},${p.lng} ${p.key} ${p.name} → ${dongAt(decodedOf(p.key), p.lat, p.lng)?.name}`);
  assert.deepEqual(wrong, []);
});

test("고정 시험 점: 시·군·구 경계(region-shapes-v1)부터 고르는 실제 순서로도 99% 이상", () => {
  const ok = points.filter((p) => {
    const key = regionAt(regionShapes, p.lat, p.lng);
    return key === p.key && dongAt(decodedOf(key), p.lat, p.lng)?.id === p.id;
  }).length;
  assert.ok(ok / points.length >= 0.99, `${ok}/${points.length}`);
});

test("§57 점검 46곳: 시·군·구를 고른 뒤 그 구의 동 파일에서 동이 나온다", () => {
  const region = JSON.parse(read("./fixtures/region-points.json"));
  assert.equal(region.length, 46);
  const missing = region.filter((p) => !dongAt(decodedOf(regionAt(regionShapes, p.lat, p.lng)), p.lat, p.lng)).map((p) => p.name);
  assert.deepEqual(missing, []);
});
