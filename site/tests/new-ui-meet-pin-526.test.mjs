// 정모 자리를 지도에서 고르기(말씀 526): 핀 하나, 놓은 자리의 이름과 거리. 1월 5일(아무 곳)과 1월 28일(네이버 건물 이름)은 스위치로만.
//   node --experimental-strip-types --test tests/new-ui-meet-pin-526.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildingName, homeLike, nameAsker, vague } from "../ui-src/meet-name.js";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8"), meet = read("../ui-src/real-b-meet.js");

/** 흉내 네이버: 건물 이름과, 그 건물이 떨어진 거리(경도). 물은 것을 적어 둔다. */
const fake = (name, away = 0) => {
  const asked = [], maps = { LatLng: class { constructor(a, g) { this.a = a; this.g = g; } } };
  let at;
  maps.Service = {
    Status: { OK: 200 },
    reverseGeocode(o, done) { at = o.coords; asked.push([at.a, at.g, o.orders]); done(200, { v2: { results: [{ name: "roadaddr", region: { area1: { name: "경기도" }, area2: { name: "양평군" }, area3: { name: "양서면" } }, land: { name: "두물머리길", number1: "12", number2: "3", addition0: { value: name } } }] } }); },
    geocode(o, done) { asked.push(o.query); done(200, { v2: { addresses: [{ x: String(at.g + away), y: String(at.a) }] } }); },
  };
  return { maps, asked };
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

test("지도에 미리 찍힌 빨간 점이 없다: 핀 하나뿐", () => {
  assert.ok(!meet.includes("q8mk") && !read("../ui/js/mo5.js").includes("q8mk"));
  assert.match(meet, /R\.pinm = \(\) => \(G\.k === "ok" \? pinPage\(\)/);
  assert.match(meet, />여기서 모이기</);
});

test("건물 이름은 60m 안의 것만, 집과 숙소는 「앞」, 좌표는 약 10m로 줄여 보냄", async () => {
  const a = fake("양평군립미술관");
  assert.equal(await buildingName(a.maps, [37.5312345, 127.3141592]), "양평군립미술관");
  assert.deepEqual(a.asked, [[37.5312, 127.3142, "roadaddr,addr"], "경기도 양평군 양서면 두물머리길 12-3"]);
  assert.equal(await buildingName(fake("올림픽공원 플라자", 0.005).maps, [37.52, 127.12]), "두물머리길 12-3 앞"); // 멀리 있는 건물의 이름은 안 쓰고 그 자리의 주소(530)
  assert.equal(await buildingName(fake("").maps, [37.52, 127.12]), "두물머리길 12-3 앞");
  for (const home of ["여의도시범아파트", "정든마을", "신라호텔", "가을동 302동", "목동힐스테이트"]) { assert.equal(homeLike(home), true, home); assert.equal(await buildingName(fake(home).maps, [37.5, 127]), `${home} 앞`, home); }
  for (const place of ["마포구청", "코엑스", "국립중앙박물관", "구로구민회관"]) assert.equal(homeLike(place), false, place);
  assert.equal(await buildingName({}, [37.5, 127]), "");
});

test("우리 자료가 아는 곳은 안 묻고, 어디 근처나 동 이름뿐일 때만 물음", () => {
  for (const name of ["", "구로4동, 대림역 근처", "도림동", "안양천에서 300m", "안양천에서 1.2km", "지도에서 고른 곳"]) assert.equal(vague(name), true, name);
  for (const name of ["보라매공원", "대림역", "여의도한강공원"]) assert.equal(vague(name), false, name);
  assert.match(meet, /if \(!s\.me && c\.mv && vague\(NJ\.p\)\) ask\(NJ\.at,/);
  assert.match(meet, /if \(live\.naverName && !\(h && far\(h, at\) < 0\.03\)\) who_\.ask\(at,/); // 켜진 뒤에만, 내 위치 그대로면 안 물음
  assert.equal(meet.match(/who_\.ask\(/g).length, 1);
  assert.match(readFileSync(new URL("../ui-src/real-pc.js", import.meta.url), "utf8"), /if \(m\.mv && M\(\)\.vague\(m\.p\)\) M\(\)\.ask\(at, put\);/);
});

test("핀이 멈춘 뒤 한 번만 묻고, 그사이 옮기면 앞의 답은 버림", async () => {
  const f = fake("구로구민회관"), got = [], q = nameAsker({ load: async () => f.maps, wait: 20, limit: 200, most: 2 });
  q.ask([37.5, 126.9], (x) => got.push(["앞", x]));
  q.ask([37.51, 126.9], (x) => got.push(["뒤", x]));
  await wait(80);
  assert.deepEqual(got, [["뒤", "구로구민회관"]]);
  q.ask([37.51002, 126.9], (x) => got.push(["같은 곳", x]));
  assert.equal(f.asked.length, 2, "10m 안은 다시 안 물음");
  q.ask([37.52, 126.9], () => got.push("멈춤")); q.stop(); await wait(60);
  assert.equal(f.asked.length, 2);
  q.ask([37.52, 126.9], () => 0); await wait(60); q.ask([37.53, 126.9], () => 0); await wait(60);
  assert.equal(f.asked.length, 4, "한 번 열 때의 한도");
  const slow = nameAsker({ load: () => wait(120).then(() => f.maps), wait: 5, limit: 30 }); let late = 0;
  slow.ask([37.6, 126.9], () => { late = 1; }); await wait(180);
  assert.equal(late, 0, "늦은 답은 버림");
});

test("네이버 주소 찾기는 이름 스위치를 켠 판에서만 실림", () => {
  assert.match(read("../ui-src/a.ts"), /\$\{MEET_NAVER_NAME_ON \? "&submodules=geocoder" : ""\}/);
  assert.match(read("../ui-src/b-live.ts"), /export const naverName = MEET_NAVER_NAME_ON;/);
});
