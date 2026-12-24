// 두 기기에서 같은 날을 고칠 때(훈련 하나가 합치는 단위). 가짜 서버는 sync_put_lines · sync_pull 과 같은 규칙(줄마다 나중 client_ms).
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const Y = await import("../lib/blocks/sync.ts");
const S = await import("../lib/blocks/store.ts");
const P = await import("../ui-src/b-plan.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const DAY = "2026-12-26";
const T = Date.UTC(2026, 11, 25, 3);
const at = (n) => T + n * 1000;
/** 서버 jsonb 처럼 열쇠 차례를 섞어 돌려줘요. */
const shuffle = (value) => (Array.isArray(value) ? value.map(shuffle) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a.length - b.length) || (a < b ? -1 : 1)).map(([k, v]) => [k, shuffle(v)])) : value);

function server() {
  const rows = new Map();
  let rev = 0;
  const out = (row) => shuffle({ ...row, schema_version: 1, seq: 0, updated_at: "x", can_revert: false });
  return {
    rows,
    async rpc(fn, args = {}) {
      if (fn === LIVE_RPC.syncPull) {
        const since = args.p_since ? Number(args.p_since) : -1;
        return { data: { next_since: String(rev), full: !args.p_since, lines: [...rows.values()].filter((row) => row.rev > since && (args.p_since || !row.deleted)).map(out) }, error: null };
      }
      if (fn !== LIVE_RPC.syncPutLines) throw new Error(fn);
      const results = args.p_lines.map((p) => {
        const have = rows.get(p.id);
        if (have && have.client_ms > p.client_ms) return { id: p.id, applied: false, line: out(have) };
        rev += 1;
        if (p.deleted) { if (have) rows.set(p.id, { ...have, deleted: true, client_ms: p.client_ms, rev }); } else rows.set(p.id, { id: p.id, date: p.date, slot: p.slot ?? null, name: p.name ?? null, blocks: structuredClone(p.blocks), client_ms: p.client_ms, deleted: false, rev });
        return { id: p.id, applied: true, rev };
      });
      return { data: { results }, error: null };
    },
    async query() { throw new Error("안 씀"); }, async insert() { throw new Error("안 씀"); }, listen() { return () => {}; },
  };
}

const env = {
  knownRun: () => ({ a: 1, b: 9999 }), customRun: (title) => title, segs: (id, min) => [{ c: "e", m: min, n: "편하게" }], group: () => "e",
  moves: () => ({ rounds: 2, rest: 30, list: [{ k: "squat", v: 10, hold: false }] }), strId: () => "x20.a", anyStr: () => "x20.a",
};
const none = { ids: new Set(), runs: new Map(), gyms: new Set() };
/** 기기 하나: 새 화면처럼 읽고(readUi) 고치고(writeUi) 맞춰요. */
function device(db) {
  let days = S.emptyDays();
  let meta = Y.emptySyncMeta();
  let first = new Map();
  return {
    get days() { return days; },
    set days(value) { days = value; },
    view() { const d = P.readUi(days, env, none); first = P.firstOf(d); return d; },
    edit(now, change, head) { const d = this.view(); change(d); days = P.writeUi(days, d, env, now, first) ?? days; if (head) days = P.withHead(days, head, now); return this; },
    async sync(now = T) { const r = await Y.syncDays(db, days, meta, now, "2026-12-25", () => true); days = r.days; meta = r.meta; return r; },
    names(date = DAY) { return (this.view()[date] ?? []).map((x) => `${x.n} ${x.m}${x.done ? " 끝" : ""}`); },
  };
}
const item = (u, n, m = 30, more = {}) => ({ u, k: "run", id: n, m, n, ...more });
const settle = async (...list) => { for (let i = 0; i < 3; i += 1) for (const one of list) await one.sync(); };
const pair = async (...items) => {
  const db = server();
  const [pc, phone] = [device(db), device(db)];
  pc.edit(at(1), (d) => { d[DAY] = items; });
  await settle(pc, phone);
  return { db, pc, phone };
};

test("같은 날 A와 B를 다른 기기에서 고치면 둘 다 남음", async () => {
  const { pc, phone } = await pair(item("a", "이지런"), item("b", "템포런"));
  assert.deepEqual(phone.names(), ["이지런 30", "템포런 30"]);
  pc.edit(at(10), (d) => { d[DAY][0].m = 50; });
  phone.edit(at(11), (d) => { d[DAY][1].m = 20; });
  await settle(pc, phone);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["이지런 50", "템포런 20"]);
  // 먼저 고친 쪽이 나중에 보내도 같아요.
  pc.edit(at(20), (d) => { d[DAY][0].m = 40; });
  phone.edit(at(21), (d) => { d[DAY][1].m = 25; });
  await phone.sync(); await pc.sync(); await phone.sync();
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["이지런 40", "템포런 25"]);
  const again = await pc.sync();
  assert.equal(again.status, "pulled", "더 보낼 것 없음(두 기기가 서로 고쳐 쓰지 않음)");
  assert.equal((await phone.sync()).status, "pulled");
});

test("지운 것이 되살아나지 않음 · 하나 지우고 하나 고침 · 마지막 하나까지 지움", async () => {
  const { pc, phone } = await pair(item("a", "이지런"), item("b", "템포런"));
  pc.edit(at(10), (d) => { d[DAY].shift(); });
  phone.edit(at(11), (d) => { d[DAY][1].m = 45; });
  await settle(phone, pc);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["템포런 45"]);
  // 끊겨 있던 기기가 그 전에 고친 것도 지운 것을 못 이겨요.
  pc.edit(at(30), (d) => { d[DAY] = []; });
  phone.edit(at(25), (d) => { d[DAY][0].m = 10; });
  await settle(pc, phone);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), []);
  // 지운 뒤 다른 기기에서 새로 담은 것은 남아요.
  phone.edit(at(40), (d) => { d[DAY] = [item("c", "롱런", 60)]; });
  await settle(phone, pc);
  assert.deepEqual(pc.names(), ["롱런 60"]);
});

test("프로그램을 새로 저장해도 직접 담은 훈련과 완료 기록이 남음", async () => {
  const p = { src: "p" };
  const { pc, phone } = await pair(item("p1", "이지런", 30, p), item("p2", "템포런", 40, p));
  // 폰(끊김): 하나 완료, 하나 고침, 하나 직접 담음, 옛 프로그램 것 하나 더.
  phone.edit(at(10), (d) => { d[DAY][0].done = 1; d[DAY][0].did = 31; });
  phone.edit(at(11), (d) => { d[DAY][2 - 1].m = 55; d[DAY].push(item("m1", "자유 달리기", 20)); d["2026-12-27"] = [item("p9", "롱런", 70, p)]; });
  // PC: 새 프로그램.
  pc.edit(at(20), (d) => { d[DAY] = [item("n1", "인터벌", 35, p)]; d["2026-12-28"] = [item("n2", "롱런", 80, p)]; }, { start: "2026-12-26", dist: "하프", ts: at(20) });
  await settle(pc, phone);
  for (const one of [pc, phone]) {
    assert.deepEqual(one.names().sort(), ["이지런 30 끝", "인터벌 35", "자유 달리기 20"].sort());
    assert.deepEqual(one.names("2026-12-27"), [], "그 전에 만든 앞날의 프로그램 훈련은 새 것으로");
    assert.deepEqual(one.names("2026-12-28"), ["롱런 80"]);
    assert.equal(P.readHead(one.days).dist, "하프");
  }
});

test("늦게 온 완료 기록이 남음(그 사이 고침 · 지움 · 하루 비움)", async () => {
  const { pc, phone } = await pair(item("a", "이지런"), item("b", "템포런"));
  phone.edit(at(10), (d) => { d[DAY][0].done = 1; d[DAY][0].did = 28; });
  pc.edit(at(20), (d) => { d[DAY][0].m = 40; });
  await settle(pc, phone);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["이지런 40 끝", "템포런 30"]);
  // 달리는 동안 PC 에서 지웠어도 끝낸 것은 남아요.
  phone.edit(at(30), (d) => { d[DAY][1].done = 1; });
  pc.edit(at(35), (d) => { d[DAY].splice(1, 1); });
  await settle(pc, phone);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["이지런 40 끝", "템포런 30 끝"]);
  // 하루를 통째로 비웠을 때도.
  const two = await pair(item("c", "롱런", 60));
  two.phone.edit(at(10), (d) => { d[DAY][0].done = 1; });
  two.pc.edit(at(20), (d) => { d[DAY] = []; });
  await settle(two.pc, two.phone);
  for (const one of [two.pc, two.phone]) assert.deepEqual(one.names(), ["롱런 60 끝"]);
  // 완료한 줄 알면서 지운 것 · 완료를 끈 것은 되살아나지 않아요.
  two.pc.edit(at(30), (d) => { delete d[DAY][0].done; });
  await settle(two.pc, two.phone);
  assert.deepEqual(two.phone.names(), ["롱런 60"]);
  two.phone.edit(at(40), (d) => { d[DAY][0].done = 1; });
  await settle(two.phone, two.pc);
  two.pc.edit(at(50), (d) => { d[DAY] = []; });
  await settle(two.pc, two.phone);
  assert.deepEqual(two.phone.names(), []);
});

test("두 기기가 같은 날 줄을 따로 만들면 한 줄로 · 다른 날로 옮기기 · 차례", async () => {
  const db = server();
  const [pc, phone] = [device(db), device(db)];
  pc.edit(at(1), (d) => { d[DAY] = [item("a", "이지런")]; });
  phone.edit(at(2), (d) => { d[DAY] = [item("b", "템포런")]; });
  await settle(pc, phone);
  for (const one of [pc, phone]) { assert.deepEqual(one.names().sort(), ["이지런 30", "템포런 30"]); assert.equal(one.days.lines.length, 1); }
  assert.equal([...db.rows.values()].filter((row) => !row.deleted).length, 1);
  // 옮기기와 다른 훈련 고치기.
  pc.edit(at(10), (d) => { const i = d[DAY].findIndex((x) => x.u === "a"); d["2026-12-27"] = d[DAY].splice(i, 1); });
  phone.edit(at(11), (d) => { d[DAY].find((x) => x.u === "b").m = 45; });
  await settle(pc, phone);
  for (const one of [pc, phone]) { assert.deepEqual(one.names(), ["템포런 45"]); assert.deepEqual(one.names("2026-12-27"), ["이지런 30"]); }
  // 차례를 바꾼 것은 다른 훈련을 나중에 고쳐도 남아요.
  pc.edit(at(20), (d) => { d[DAY].push(item("c", "회복주")); });
  await settle(pc, phone);
  pc.edit(at(30), (d) => { d[DAY].reverse(); });
  phone.edit(at(31), (d) => { d[DAY][0].m = 50; });
  await settle(phone, pc);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["회복주 30", "템포런 50"]);
});

test("옛 자료: 고친 때가 없는 줄도 읽히고, 새 화면에서 고치면 훈련마다 합쳐짐 · 옛 화면 고침에도 때가 적힘", async () => {
  const db = server();
  const [pc, phone] = [device(db), device(db)];
  const old = { id: "L1", date: DAY, slot: null, updatedAt: at(1), blocks: ["이지런", "템포런"].map((title, i) => ({ id: `o${i}`, kind: "run", title, min: 30, workout: { mode: "run", kind: "easy", min: 30, steps: [{ kind: "easy", min: 30, effort: 1 }], source: "named" } })) };
  pc.days = { ...S.emptyDays(), lines: [old] };
  await settle(pc, phone);
  assert.deepEqual(phone.names(), ["이지런 30", "템포런 30"]);
  assert.deepEqual(JSON.parse(JSON.stringify(pc.days.lines[0])), old, "안 고친 옛 줄은 그대로");
  pc.edit(at(10), (d) => { d[DAY][0].m = 50; });
  const cut = S.removeBlock(phone.days, "o1", at(11)); // 옛 화면에서 지움
  phone.days = cut.days;
  await settle(pc, phone);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["이지런 50"]);
  // 되돌리기는 "지금 고친 것"이라 다른 기기에도 이어져요.
  phone.days = S.undoDays(S.removeBlock(phone.days, "o0", at(20)).days, at(21));
  await settle(phone, pc);
  for (const one of [pc, phone]) assert.deepEqual(one.names(), ["이지런 50"]);
});
