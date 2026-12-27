// 기상청이 느리거나 실패해도 배포가 붙잡히지 않는지. 못 받은 곳은 지금 사이트의 예보를 받은 시각 그대로 쓴다. scripts/kma-forecast.mjs 를 통째로 돌린다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("..", import.meta.url));
const root = mkdtempSync(join(tmpdir(), "kma-slow-"));
after(() => rmSync(root, { recursive: true, force: true }));
let n = 0;
function deploy(at, { live = "", mode = "ok", slow = "", broken = "", total = 300_000 } = {}) {
  const dir = join(root, String(n += 1)), log = `${dir}.log`;
  writeFileSync(log, "");
  const from = performance.now();
  const r = spawnSync(process.execPath, ["--experimental-strip-types", "--import", "./tests/support/kma-api-stub.mjs", "scripts/kma-forecast.mjs"], {
    cwd: SITE, encoding: "utf8", timeout: 60_000,
    env: { ...process.env, KMA_OUT_DIR: join(dir, "kma"), KMA_RETRY_MS: "1", KMA_REQUEST_MS: "150", KMA_TOTAL_MS: String(total), STUB_NOW: at, STUB_MODE: mode, STUB_SLOW: slow, STUB_FAIL: broken, STUB_LIVE: live && join(live, "kma-mid"), STUB_LOG: log, DATA_GO_KR_SERVICE_KEY: "test+key/with=signs" },
  });
  const out = r.stdout + r.stderr;
  assert.ok(!out.includes("test+key") && !out.includes("test%2Bkey"), "열쇠가 찍힘");
  const asked = readFileSync(log, "utf8").split("\n").filter((line) => line && !line.startsWith("live")).length;
  return { dir, status: r.status, out, asked, ms: performance.now() - from };
}
const files = (dir) => readdirSync(join(dir, "kma")).filter((name) => name !== "index.json").sort();
const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
const FIRST = "2026-12-25T14:20:00+09:00", NEXT = "2026-12-25T17:20:00+09:00";
const before = deploy(FIRST);
const all = files(before.dir);
/** 지난 배포의 파일과 글자까지 같다(받은 시각 fetchedAt 과 발표 시각 base 도 옛것). */
const untouched = (dir, name) => assert.deepEqual(read(dir, `kma/${name}`), read(before.dir, `kma/${name}`), name);

test("기상청이 답을 안 주면 곧 그만두고, 지금 사이트의 예보를 받은 시각 그대로 쓴다", () => {
  assert.equal(before.status, 0, before.out);
  const run = deploy(NEXT, { live: before.dir, slow: "all" });
  assert.equal(run.status, 0, run.out);
  assert.ok(run.asked < 40, `${run.asked}번이나 부름`); // 격자 수백 개를 다 두드리지 않는다
  assert.deepEqual(files(run.dir), all);
  for (const name of all) untouched(run.dir, name);
  assert.equal(read(run.dir, `kma/${all[0]}`).fetchedAt, Date.parse(FIRST));
  assert.deepEqual([read(run.dir, "kma/index.json").grids, read(run.dir, "kma/index.json").kept], [all.length, all.length]);
  // 중기예보도 지난 것 그대로
  assert.equal(read(run.dir, "kma-mid/11B00000.json").fetchedAt, Date.parse(FIRST));
  assert.equal(read(run.dir, "kma-mid/ta.json").tmFc, read(before.dir, "kma-mid/ta.json").tmFc);
  assert.match(run.out, /::warning::kma-forecast: 단기예보 받기를 멈춤/);
});

test("처음에는 답하다가 멈춰도 시간 한도에서 끝난다", () => {
  const run = deploy(NEXT, { live: before.dir, slow: "later", total: 3000 });
  assert.equal(run.status, 0, run.out);
  assert.match(run.out, /시간 한도를 넘음/);
  assert.ok(run.ms < 15_000, `${Math.round(run.ms)}ms`);
  assert.deepEqual(files(run.dir), all);
});

test("절반이 실패하면 받은 곳은 새것, 못 받은 곳은 지난 것이고 시각이 곳마다 따로 적힌다", () => {
  for (const trouble of [{ broken: "half" }, { slow: "half" }]) {
    const run = deploy(NEXT, { live: before.dir, ...trouble });
    assert.equal(run.status, 0, run.out);
    assert.deepEqual(files(run.dir), all);
    let fresh = 0;
    for (const name of all) {
      if (Number(name.split("-")[0]) % 2 === 0) { untouched(run.dir, name); continue; }
      const doc = read(run.dir, `kma/${name}`);
      assert.equal(doc.fetchedAt, Date.parse(NEXT), name);
      assert.notEqual(doc.base, read(before.dir, `kma/${name}`).base, name);
      fresh += 1;
    }
    assert.ok(fresh > 20);
    assert.equal(read(run.dir, "kma/index.json").kept, all.length - fresh);
    assert.equal(read(run.dir, "kma-mid/11B00000.json").fetchedAt, Date.parse(NEXT), "중기예보는 새것");
  }
});

test("모두 오류를 줘도 지금 사이트의 예보로 배포는 나간다", () => {
  const run = deploy(NEXT, { live: before.dir, broken: "all" });
  assert.equal(run.status, 0, run.out);
  for (const name of all) untouched(run.dir, name);
});

test("지금 사이트도 못 읽으면 멈춘다(지난 배포가 그대로 남는다)", () => {
  for (const mode of ["nolive", "liveslow", "ok"]) { // 연결 끊김 · 답 없음 · 파일 없음(404)
    const run = deploy(NEXT, { slow: "all", mode });
    assert.equal(run.status, 1, `${mode}\n${run.out}`);
    assert.match(run.out, /이번 배포를 멈춤/);
    assert.ok(run.ms < 20_000, `${mode} ${Math.round(run.ms)}ms`);
  }
});

test("이상한 지난 파일은 쓰지 않는다", () => {
  const live = deploy(FIRST).dir;
  writeFileSync(join(live, "kma", all[0]), JSON.stringify({ ...read(live, `kma/${all[0]}`), hours: [] }));
  writeFileSync(join(live, "kma", all[1]), "<html>");
  writeFileSync(join(live, "kma", all[2]), JSON.stringify(read(live, `kma/${all[3]}`))); // 다른 격자의 것
  const run = deploy(NEXT, { live, slow: "all" });
  assert.equal(run.status, 0, run.out);
  for (const name of all.slice(0, 3)) assert.ok(!existsSync(join(run.dir, "kma", name)), name);
  assert.equal(files(run.dir).length, all.length - 3);
});

test("다 잘 받으면 지난 예보를 섞지 않는다", () => {
  const run = deploy(NEXT, { live: before.dir });
  assert.equal(run.status, 0, run.out);
  for (const name of all) assert.equal(read(run.dir, `kma/${name}`).fetchedAt, Date.parse(NEXT));
  assert.ok(!("kept" in read(run.dir, "kma/index.json")));
  assert.doesNotMatch(run.out, /::warning::/);
});

test("배포 단계에도 시간 한도가 있다", () => {
  for (const name of ["deploy-site-pages.yml", "deploy-site-cloudflare.yml"]) {
    const text = readFileSync(join(SITE, "../.github/workflows", name), "utf8");
    const step = text.split(/\n(?=      - )/).find((part) => part.includes("scripts/kma-forecast.mjs") && part.includes("run:"));
    assert.match(step, /timeout-minutes: 10\b/, name);
  }
});
