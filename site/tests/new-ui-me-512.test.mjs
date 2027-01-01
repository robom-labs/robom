// 내 프로필과 설정: 누른 대로 정말 되는지
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, `자를 곳을 못 찾음: ${a}`); return s.slice(i, j); };

/** PC 로그아웃 조각만 떼어 돌린다. left = 아직 못 보낸 수 */
const logoutBox = (left) => {
  const log = [], wins = [];
  const box = vm.createContext({
    on: {}, RB: { saveState: "synced", b: { auth: { flush: async () => { log.push("보내기"); return left; } } } },
    A: { pv2: async (n, force) => { log.push(`${n} ${force}`); } },
    pc_: { win: (o) => wins.push(o), shut: (id) => log.push(`닫기 ${id}`), say: (t) => log.push(t) },
  });
  vm.runInContext(cut(read("ui-src/real-pc.js"), "const askOut =", "  BX.onWho.push(all);"), box);
  return { box, log, wins };
};

test("PC 로그아웃: 먼저 묻고, 누르면 정말 나간다", async () => {
  const { box, log, wins } = logoutBox(0);
  box.on.st_lo({ type: "click" });
  assert.equal(wins[0].title, "로그아웃할까요?", "누른 정보가 글에 섞이지 않는다");
  assert.deepEqual(log, [], "묻기만 했을 때는 아무것도 안 한다");
  await box.on.st_lx("ask");
  assert.deepEqual(log, ["보내기", "닫기 lo", "로그아웃 1"]);
});

test("PC 로그아웃: 못 보낸 것이 있으면 한 번 더 묻는다", async () => {
  const { box, log, wins } = logoutBox(3);
  box.on.st_lo();
  await box.on.st_lx("ask");
  assert.equal(wins[1].title, "보내지 못한 것 3개");
  assert.ok(!log.includes("로그아웃 1"), "묻는 동안은 나가지 않는다");
  await box.on.st_lx("force");
  assert.ok(log.includes("로그아웃 1"));
});
