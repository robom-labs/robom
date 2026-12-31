import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { AREAS, SIDO, areaHas, areaOf, joinRooms } from "../ui-src/room-areas.js";

const sql = readFileSync(new URL("../../supabase/migrations/20261207090000_v24_web_signup.sql", import.meta.url), "utf8");
const codes = [...sql.matchAll(/\('([^']+)', '([^']+)', '([^']+)', '([^']+)', ([\d.]+), ([\d.]+)\)/g)].map((m) => ({ code: m[1], at: [+m[5], +m[6]] }));
const far = [{ id: "d-1", kind: "dong", region: "경북 안동시", count: 9 }, { id: "r-1", kind: "race", region: null, count: 2 }];

test("서버의 모든 시군구가 한 묶음에만 든다", () => {
  assert.equal(codes.length, 231);
  const all = AREAS.flatMap((x) => x.codes);
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual([...all].sort(), codes.map((c) => c.code).sort());
  assert.deepEqual([...new Set(AREAS.map((x) => x.sd))].sort(), [...SIDO].sort());
  assert.equal(new Set(AREAS.map((x) => x.sd + x.name)).size, AREAS.length, "같은 시도에 같은 이름 없음");
});

test("묶인 곳은 앞자리에서 70km 안(울릉은 배편으로 포항)", () => {
  const at = new Map(codes.map((c) => [c.code, c.at]));
  for (const x of AREAS) for (const c of x.codes) if (c !== "경북 울릉군") {
    const [p, q] = [at.get(x.code), at.get(c)];
    assert.ok(Math.hypot((p[0] - q[0]) * 111.2, (p[1] - q[1]) * 111.2 * Math.cos((p[0] * Math.PI) / 180)) < 70, `${x.code} ${c}`);
  }
});

test("작은 곳 이름으로도 찾아진다", () => {
  assert.equal(areaOf("경북 의성군").name, "안동권");
  assert.equal(AREAS.filter((x) => areaHas(x, "의성")).length, 1);
  assert.equal(AREAS.filter((x) => areaHas(x, "강원고성")).length, 1);
});

test("목록: 묶음마다 하나, 들어간 방은 한 번만, 못 받으면 받은 것 그대로", () => {
  const mine = [{ id: "d-1", kind: "dong", region: "경북 안동시", joined: true, count: 9 }, { id: "dong:경북 의성군", kind: "dong", region: "경북 의성군", joined: false }];
  const L = joinRooms(mine, far);
  assert.equal(L.filter((r) => r.kind === "dong").length, AREAS.length);
  assert.equal(new Set(L.map((r) => r.id)).size, L.length);
  assert.ok(!L.some((r) => r.region === "경북 의성군"));
  assert.equal(L.find((r) => r.region === "서울 구로구").id, "dong:서울 구로구");
  assert.equal(joinRooms(mine, null), mine);
});
