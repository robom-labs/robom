// 옛 화면(PC와 태블릿)의 정모 만들기가 약관(제14조)을 지키는지.
//   node --experimental-strip-types --test tests/meet-create-safe.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const src = readFileSync(new URL("../components/meet/MeetCreate.tsx", import.meta.url), "utf8");
const rules = readFileSync(new URL("../data/meet-preview.ts", import.meta.url), "utf8");

test("최소 3명으로 보냄, 정원은 4~30명", () => {
  assert.match(src, /minMembers: MEET_RULES\.minPeople/);
  assert.match(rules, /minPeople: 3\b/);
  assert.match(rules, /capMin: 4\b/);
  assert.match(rules, /capMax: 30\b/);
});

test("지도 아무 곳이나 찍기가 꺼져 있으면 로봄 장소로만 보냄", () => {
  const gate = src.indexOf("if (!MEET_PIN_ANYWHERE_ON)"), send = src.indexOf("await createMeetupHere(");
  assert.ok(gate > 0 && gate < send);
  assert.match(src, /placeId \? \{ placeId \} : \{ pin:/);
});
