// 같은 아이디로 이어 보기(lib/account-sync): PC · 폰 두 기기와 가짜 서버 하나로 오가는 것을 봐요.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const D = await import("../lib/account-sync/docs.ts");
const M = await import("../lib/account-sync/merge.ts");
const P = await import("../lib/train-week/program.ts");
const S = await import("../lib/train-week/settings.ts");
const V = await import("../lib/live/sync-v2.ts");
const W = await import("../lib/live/server-save.ts");

/** 서버 sync_pull · sync_put_item 과 같은 규칙(20261212090000_v2s_sync.sql). */
function server() {
  const items = new Map();
  let clock = Date.parse("2026-12-21T01:00:00Z");
  const calls = [];
  const out = (item) => ({ kind: item.kind, id: item.id, name: item.name, body: item.body, client_ms: item.ms, rev: 1, updated_at: new Date(item.at).toISOString(), deleted: item.deleted });
  const db = {
    async rpc(name, args) {
      calls.push(name);
      clock += 60_000;
      if (db.down) return { data: null, error: { message: db.down } };
      if (name === "sync_pull") {
        const since = args.p_since ? Date.parse(args.p_since) : null;
        const list = [...items.values()].filter((item) => (since === null ? !item.deleted : item.at > since)).map(out);
        return { data: { now: new Date(clock).toISOString(), next_since: new Date(clock - 30_000).toISOString(), full: since === null, lines: [], items: structuredClone(list) }, error: null };
      }
      assert.equal(name, "sync_put_item");
      const p = args.p;
      assert.equal(p.kind, "workout");
      assert.match(p.id, /^tw-[a-z0-9-]+$/);
      const had = items.get(p.id);
      if (had && had.ms > p.client_ms) return { data: { applied: false, item: out(had) }, error: null };
      if (p.deleted) { if (had) Object.assign(had, { deleted: true, ms: p.client_ms, at: clock }); return { data: { applied: true, item: had ? out(had) : null }, error: null }; }
      assert.equal(p.body.mode, "run");
      assert.equal(V.docProblem(p.body, V.SYNC_LIMITS.itemBytes, V.SYNC_LIMITS.maxDepth), null);
      items.set(p.id, { kind: p.kind, id: p.id, name: p.name, body: structuredClone(p.body), ms: p.client_ms, at: clock, deleted: false });
      return { data: { applied: true, item: out(items.get(p.id)) }, error: null };
    },
  };
  return { db, items, calls };
}
const empty = () => ({ program: null, race: null, settings: null, runs: [] });
function device(db, state = empty()) {
  const me = { state, base: D.newBase("me") };
  me.sync = async () => {
    const result = await D.syncDocs(db, me.state, me.base);
    const { apply } = result;
    if (result.status !== "guest") {
      me.state = {
        program: apply.program !== undefined ? apply.program : me.state.program,
        race: apply.race !== undefined ? apply.race : me.state.race,
        settings: apply.settings ? { ...me.state.settings, ...apply.settings } : me.state.settings,
        runs: apply.runs ?? me.state.runs,
      };
      me.base = JSON.parse(JSON.stringify(result.base));
    }
    return result.status;
  };
  return me;
}
const run = (id, date, more = {}) => ({ id, date, km: 5, sec: 1800, from: "timer", kind: "run", at: Date.parse(`${date}T00:00:00Z`), ...more });
const program = (weeks, at) => {
  const made = P.makeProgram({ dist: "10k", period: { kind: "weeks", weeks }, today: "2026-12-21", nowSec: 3120, goalSec: 2940, perWeek: 3, runMin: 30 });
  assert.equal(made.ok, true);
  return { ...made.stored, createdAt: at };
};

test("PC 에서 정한 것이 폰에 그대로 · 폰에서 달린 기록이 PC 에", async () => {
  const { db } = server();
  const pc = device(db, { program: program(8, 1), race: { km: 10, sec: 3120 }, settings: { ...S.START, set: true, goals: { "10k": 49 } }, runs: [] });
  const phone = device(db);
  assert.equal(await pc.sync(), "synced");
  assert.equal(await phone.sync(), "synced");
  assert.equal(M.plainText(phone.state.program), M.plainText(pc.state.program), "주마다 훈련까지 똑같이");
  assert.deepEqual(phone.state.race, { km: 10, sec: 3120 });
  assert.equal(phone.state.settings.goals["10k"], 49);

  phone.state = { ...phone.state, runs: [run("a", "2026-12-21", { feeling: "right", hrAvg: 150, line: [[37.5, 127]], splits: [{ sec: 360, elev: 1 }] })] };
  assert.equal(await phone.sync(), "synced");
  assert.equal(await pc.sync(), "synced");
  assert.deepEqual(pc.state.runs.map((item) => [item.id, item.sec, item.feeling]), [["a", 1800, "right"]]);
  for (const key of ["hrAvg", "line", "splits"]) assert.equal(key in pc.state.runs[0], false, `${key} 는 폰에만`);
  assert.equal(phone.state.runs[0].hrAvg, 150);
  assert.equal(await pc.sync(), "same");
  assert.equal(await phone.sync(), "same");
});

test("한쪽에서 바꾸면 다른 쪽이 따라가고, 바뀐 것이 없으면 받기 한 번뿐", async () => {
  const { db, calls } = server();
  const pc = device(db, { ...empty(), race: { km: 10, sec: 3120 }, settings: { ...S.START, set: true } });
  const phone = device(db);
  await pc.sync(); await phone.sync();
  phone.state = { ...phone.state, race: { km: 10, sec: 3000 } };
  await phone.sync(); await pc.sync();
  assert.equal(pc.state.race.sec, 3000);
  await pc.sync(); await phone.sync();
  calls.length = 0;
  assert.equal(await pc.sync(), "same");
  assert.deepEqual(calls, ["sync_pull"]);
});

test("프로그램: 그만두면 다른 기기에서도 빠지고, 처음 맞출 때는 나중에 만든 것이 남아요", async () => {
  const { db } = server();
  const phone = device(db, { ...empty(), program: program(4, 100) });
  const pc = device(db, { ...empty(), program: program(12, 200) });
  await phone.sync(); await pc.sync(); await phone.sync();
  assert.equal(pc.state.program.plan.weeks.length, phone.state.program.plan.weeks.length);
  assert.equal(phone.state.program.createdAt, 200);
  pc.state = { ...pc.state, program: null };
  await pc.sync(); await phone.sync();
  assert.equal(phone.state.program, null);
});

test("기록: 두 기기 것이 모두 남고, 지운 것은 지워지고, 되살리면 돌아와요", async () => {
  const { db } = server();
  const pc = device(db, { ...empty(), runs: [run("a", "2026-12-01", { from: "quick" })] });
  const phone = device(db, { ...empty(), runs: [run("b", "2026-12-02"), run("c", "2026-11-30")] });
  await pc.sync(); await phone.sync(); await pc.sync();
  const ids = (it) => it.state.runs.map((item) => item.id).sort().join("");
  assert.equal(ids(pc), "abc");
  assert.equal(ids(phone), "abc");
  const [removed] = pc.state.runs.filter((item) => item.id === "b");
  pc.state = { ...pc.state, runs: pc.state.runs.filter((item) => item.id !== "b") };
  await pc.sync(); await phone.sync();
  assert.equal(ids(phone), "ac");
  pc.state = { ...pc.state, runs: [removed, ...pc.state.runs] };
  await pc.sync(); await phone.sync();
  assert.equal(ids(phone), "abc");
  assert.equal(await pc.sync(), "same");
});

test("두 기기가 거의 같은 때 보내도 기록이 사라지지 않아요", async () => {
  const { db } = server();
  const pc = device(db), phone = device(db);
  await pc.sync(); await phone.sync();
  pc.state = { ...pc.state, runs: [run("p", "2026-12-21")] };
  phone.state = { ...phone.state, runs: [run("q", "2026-12-21")] };
  await Promise.all([pc.sync(), phone.sync()]);
  for (let i = 0; i < 3; i += 1) { await pc.sync(); await phone.sync(); }
  for (const it of [pc, phone]) assert.deepEqual(it.state.runs.map((item) => item.id).sort(), ["p", "q"]);
});

test("새 폰에서 처음 값은 계정 것을 덮지 않고, 손님 · 끊김이면 기기 그대로", async () => {
  const made = server();
  const pc = device(made.db, { ...empty(), race: { km: 10, sec: 2900 }, settings: { ...S.START, set: true, perWeek: 5 } });
  await pc.sync();
  const phone = device(made.db, { ...empty(), settings: S.START });
  await phone.sync();
  assert.equal(phone.state.settings.perWeek, 5);
  made.db.down = "AUTH_REQUIRED";
  const before = JSON.stringify([pc.state, pc.base]);
  pc.state = { ...pc.state };
  await pc.sync();
  assert.equal(JSON.stringify([pc.state, pc.base]), before);
});

test("한 달에 많이 달려도 줄을 나눠 모두 가요 · 몸 값 · 길은 안 실려요", async () => {
  const { db, items } = server();
  const many = Array.from({ length: 160 }, (_, i) => run(`r-${i}`, `2026-12-${String(1 + (i % 28)).padStart(2, "0")}`, { feeling: "easy", workout: { id: `w${i}`, title: "템포 10분 × 2", blocks: [{ kind: "run", title: "템포", sec: 1200, m: 4000 }] } }));
  const pc = device(db, { ...empty(), runs: many });
  const phone = device(db);
  await pc.sync(); await phone.sync();
  assert.ok(items.size > 1, "한 줄 16KB 를 넘으면 나눔");
  assert.equal(phone.state.runs.length, 160);
  assert.doesNotMatch(JSON.stringify([...items.values()]), /hrAvg|hrMax|"line"|splits|weight/);
});

test("켜는 조건: 시행일 전에는 운영자로 확인된 본인 계정만 · 끄면 바로 꺼짐", () => {
  assert.equal(W.SERVER_SAVE_ON, false);
  let told = 0;
  const off = W.subscribeServerSave(() => { told += 1; });
  assert.equal(W.serverSaveOn(), false);
  W.setOperatorSave(true);
  assert.equal(W.serverSaveOn(), true);
  assert.equal(W.sameIdOn(), true);
  // "폰과 이어짐"은 끝까지 맞춘 뒤에만.
  assert.equal(W.accountSynced(), false);
  W.setAccountSynced(true);
  assert.equal(W.accountSynced(), true);
  W.setOperatorSave(false);
  assert.equal(W.accountSynced(), false, "로그아웃하면 바로 이 기기에만");
  assert.equal(W.sameIdOn(), false);
  assert.equal(W.serverSaveOn(), false);
  assert.equal(told, 3);
  off();
  const src = readFileSync(new URL("../components/account/AccountSync.tsx", import.meta.url), "utf8");
  const check = src.indexOf("const operator = await checkAdmin(db);");
  assert.ok(check > 0 && check < src.indexOf("if (operator) setOperatorSave(true);"), "운영자 확인 뒤에만 켬");
  assert.ok(src.includes("if (gone || (!operator && !SERVER_SAVE_ON)) return;"), "운영자가 아니면 시행일 전에는 아무것도 안 함");
  assert.match(src, /stop\?\.\(\);\s+setOperatorSave\(false\);/, "로그아웃하면 끔");
});
