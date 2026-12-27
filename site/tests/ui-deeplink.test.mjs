// 폰 알림을 누르면 톡방이나 정모가 열린다: 주소 꼴은 서버 SQL, 화면, 앱이 같다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("알림 주소: SQL 이 만드는 꼴을 화면이 읽는다", () => {
  const sql = read("../../supabase/migrations/20261227094000_v2s_talk_push.sql"), front = read("../ui-src/real-a.js"), meet = read("../ui-src/real-b-meet.js");
  const line = /const to = (\/.*?\/)\.exec\(h\)/.exec(front);
  const shape = new RegExp(line[1].slice(1, -1));
  for (const kind of ["room", "meetup"]) {
    assert.ok(sql.includes(`'/m/#${kind}=' ||`), kind);
    assert.ok(shape.test(`${kind}=c-0a1b2c3d-1111-4000-8000-000000000001`), kind);
    assert.ok(meet.includes(`k === "${kind}"`), kind);
  }
  for (const bad of ["room=", "room=a b", "room=<x>", "me", "rooms=a"]) assert.ok(!shape.test(bad), bad);
});

test("폰의 알림 창은 톡방이나 정모에 들어갔을 때 한 번만", () => {
  const meet = read("../ui-src/real-b-meet.js");
  assert.equal(meet.split("ring();").length - 1, 2);
  assert.match(meet, /const ring = .*!S\.askn/);
});
