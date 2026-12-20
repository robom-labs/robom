// 시작 전 칩(서서만 · 바닥 OK / 맨몸 · 밴드)을 누르면 진행 화면(SeqRunner)을 새로 띄우지 않고 목록만 바꿔요(webkit 390 "칩 → 목록" 1.5초 · e2e-page-kit).
// 같은 진행 id 로 다시 만들고(key 그대로), SeqRunner 는 시작 전(ready)일 때만 새 상태를 받아요.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("SequenceHost: 칩을 누르면 같은 진행 id 로 다시 만듦", () => {
  const host = read("components/sequence/SequenceHost.tsx");
  assert.match(host, /begin\(ready\.line, ready\.seqId\)/, "칩 → 같은 id");
  assert.match(host, /newSequence\(made\.line, \{ day: today, now: Date\.now\(\), moveOf, id \}\)/, "id 를 넘김");
  assert.match(host, /key=\{running\.id\}/, "진행 화면 key = 진행 id(시작 · 이어 하기는 새로 띄움)");
});

test("SeqRunner: 시작 전(ready)일 때만 넘겨받은 새 상태를 받고, 다음 눌림도 그 상태에서", () => {
  const runner = read("components/sequence/SeqRunner.tsx");
  assert.match(runner, /if \(given !== initial\) \{\n\s*setGiven\(initial\);\n\s*if \(state\.status === "ready" && initial\.status === "ready" && initial\.id === state\.id\) setState\(initial\);/, "ready 일 때만 · 같은 id 만");
  assert.match(runner, /useEffect\(\(\) => \{\n\s*stateRef\.current = state;\n\s*\}, \[state\]\);/, "stateRef 맞춤");
});
