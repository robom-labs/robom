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

/** 내 기록을 계정과 잇는 조각만 떼어 돌린다. */
const linkBox = ({ me9, far, plan, status = "member" }) => {
  const log = { sent: 0 }, acct = { race: far };
  const box = vm.createContext({
    S: { me9 }, PR: { dist: 10, now: 0, goal: 1500 }, BX: { who: { status } }, RDY: 1, T9: { on9: () => plan }, soon: () => {}, save: () => {}, setInterval: () => {}, document: { visibilityState: "visible" },
    B: { me: { read: () => ({ ...acct }), save: (v) => { log.sent += 1; acct.race = v.race; return true; }, on: () => {} } },
  });
  vm.runInContext(cut(read("ui-src/real-b.js"), "const KM9 =", "const login = BX.login"), box);
  return { box, log, acct, run: () => box.BX.link9() };
};

test("내 기록: 이 기기에서 바꾸면 계정에 한 번만 보낸다", () => {
  const { run, log, acct } = linkBox({ me9: { dist: 5, now: 1720 } });
  run(); run();
  assert.equal(log.sent, 1);
  assert.deepEqual({ ...acct.race }, { km: 5, sec: 1720 });
});

test("내 기록: 다른 기기에서 바꾸면 받고, 종목이 바뀌면 옛 목표를 비운다", () => {
  const { run, log, box } = linkBox({ far: { km: 21.0975, sec: 7200 } });
  run(); run();
  assert.equal(log.sent, 0, "받은 것을 되보내지 않는다");
  assert.equal(box.S.me9.dist, 21);
  assert.equal(box.S.me9.now, 7200);
  assert.equal(box.PR.goal, 0);
});

test("내 기록: 훈련 계획이 도는 기기는 다른 기기 것을 받아도 계획을 안 바꾸고, 덮어 보내지도 않는다", () => {
  const plan = { lv: 1, p: { dist: 10, goal: 3600 } }, { run, log, acct } = linkBox({ plan });
  run();
  assert.equal(log.sent, 1);
  acct.race = { km: 5, sec: 1500 };
  run(); run();
  assert.equal(log.sent, 1);
  assert.equal(acct.race.sec, 1500);
  assert.equal(plan.p.goal, 3600);
});

test("내 기록: 로그인 전에는 계정에 아무것도 안 보낸다", () => {
  const { run, log } = linkBox({ me9: { dist: 5, now: 1720 }, status: "guest" });
  run();
  assert.equal(log.sent, 0);
});

test("훈련 계획이 있는 사람이 바꾼 이름도 서버에 저장한다", () => {
  const s = read("ui-src/real-b-more.js");
  assert.match(cut(s, "A.psn9 = async", "A.psv = async"), /if \(!\(await named\(\)\)\) return;/);
  assert.match(s, /const named = \(\) => rename\(/);
});

test("로그인 전에는 회원 탈퇴가 없다", () => {
  assert.match(read("ui-src/real-b-more.js"), /R\.set9 = \(\(f\) => \(p\) => \(BX\.who\.id \? f\(p\) : f\(p\)\.replace\(\/<button class="bye9"/);
});

test("태블릿의 내 프로필: 받은 뒤 진짜 화면으로 바뀌고, 왼쪽은 휴대폰과 같은 묶음이다", () => {
  const s = read("ui-src/real-b-more.js");
  assert.match(s, /REAL\.wide\(\(\) => \{ WIDE\.WM\.me = BX\.wide\.me; \}\)/, "없으면 임시 화면이 끝없이 다시 그려져 멈춘다");
  assert.match(s, /R\.me = meNew\(BX\.raw\.me\);/);
});

test("같은 것은 같은 말로: 옛 말이 남지 않는다", () => {
  const all = ["ui/js/o90.js", "ui/js/c90.js", "ui/js/w90.js", "ui/js/me.js", "ui-src/real-b-more.js"].map(read).join("\n");
  for (const w of ["얼마나 자주", "사진 고르기", "옷과 마네킹", "고치기</b>", '"몰라요", a("now9")']) assert.ok(!all.includes(w), w);
});

test("태블릿의 테마 견본은 휴대폰과 같은 그림이고, 색이 틀리게 나오는 미리 보기는 휴대폰에만 있다", () => {
  const css = read("ui/css/w90.css");
  for (const k of ["poster", "neon", "track", "band"]) assert.match(css, new RegExp(`\\.wide \\.zb98 \\.th5 \\.thm\\[data-th=${k}\\]\\{--t5b:`));
  assert.match(read("ui/js/o90.js"), /querySelector\("#app\.wide"\) \? "" : row\("theme", "미리 보기"/);
});

test("태블릿 대회와 코스: 위치를 켠 사람의 구도 지도가 아는 이름으로 찾고, 모르면 단추를 안 만든다", () => {
  const s = read("ui/js/o90.js");
  assert.match(s, /g: X\[k\] \? k : null \};/);
  assert.doesNotMatch(s, /g: PLC\.gu \|\| null/, "시도 없는 이름이면 글자가 비고, 누르면 오류가 난다");
  assert.doesNotMatch(read("ui/js/w90.js"), /마포/, "어느 구를 골라도 마포구 대회가 나온다");
  assert.match(read("ui/css/w90.css"), /\.th5 button\{--t5r:var\(--ink\)\}/, "고른 테마의 테두리는 견본이 아니라 지금 화면의 글자색");
});
