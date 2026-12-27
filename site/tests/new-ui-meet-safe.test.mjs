// 새 화면의 정모와 톡이 약관(제12조, 제14조)을 지키는지.
//   node --experimental-strip-types --test tests/new-ui-meet-safe.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MEET_MIN, meetCap, nearSpots, spotAt } from "../ui-src/meet-shape.js";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const meet = read("../ui-src/real-b-meet.js"), live = read("../ui-src/b-live.ts");
const LIST = [["여의도한강공원", 37.5285, 126.933, "a"], ["반포한강공원", 37.51, 126.996, "b"], ["번호 없는 곳", 37.5286, 126.9331, undefined]];

test("정원은 4~30명, 가장 적은 인원은 3명", () => {
  assert.equal(MEET_MIN, 3);
  assert.deepEqual([2, 4, 10, 30, 31, undefined].map(meetCap), [4, 4, 10, 30, 30, 4]);
  assert.match(meet, /capacity: meetCap\(NJ\.mx\), minMembers: MEET_MIN/);
});

test("목록의 장소만: 가까우면 그 장소, 멀면 null, 번호 없는 곳은 뺌", () => {
  assert.equal(spotAt(LIST, [37.5286, 126.9331])[3], "a");
  assert.equal(spotAt(LIST, [37.54, 126.95]), null);
  assert.equal(spotAt([], [37.5, 127]), null);
  assert.equal(spotAt([...LIST, ["한강 앞", 37.5285, 126.933, "c"]], [37.5285, 126.933], "한강 앞")[3], "c"); // 같은 자리에 이름이 둘
  assert.deepEqual(nearSpots(LIST, [37.51, 126.99]).map((s) => s[3]), ["b", "a"]);
  assert.match(meet, /spot \? \{ placeId: spot\[3\] \} : \{ pin:/);
  assert.match(meet, /!live\.pinAnywhere && spot\?\.\[0\] !== NJ\.p\) return askSpot\(\)/);
  assert.match(live, /listMeetPlaces\(db, \{ limit: 1000 \}\)/);
});

test("옛 앱 방 셋은 새 화면의 방 목록에 안 들어감", () => {
  assert.match(live, /new Set\(\["daily", "races", "shoes"\]\)/);
  assert.match(live, /seen\.has\(room\.id\) \|\| OLD_APP_ROOMS\.has\(room\.id\)\) continue/);
});

test("지도 아무 곳이나 찍기는 약관을 고쳐 알린 뒤에만 켬", () => {
  assert.match(read("../lib/site.ts"), /MEET_PIN_ANYWHERE_ON: boolean = false/);
});
