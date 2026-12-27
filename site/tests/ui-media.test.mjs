// 새 화면의 그림과 소리를 따로 둔 저장소에서 받아 오는 길: 안 정했으면 조용히, 정했으면 목록과 하나도 안 다를 때만.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { listAssets } from "../scripts/ui-assets.mjs";
import { mediaAt, moveMedia } from "../scripts/ui-media.mjs";

test("안 정했으면 비고, 커밋 번호가 아니면 멈춘다", () => {
  assert.deepEqual(mediaAt(""), { repo: "", ref: "" });
  assert.deepEqual(mediaAt('{ "repo": "", "ref": "" }'), { repo: "", ref: "" });
  assert.deepEqual(mediaAt(`{ "repo": "a/b", "ref": "${"0".repeat(40)}" }`), { repo: "a/b", ref: "0".repeat(40) });
  assert.throws(() => mediaAt('{ "repo": "a/b", "ref": "main" }'));
  assert.throws(() => mediaAt(`{ "repo": "a/b; rm", "ref": "${"0".repeat(40)}" }`));
});

test("목록과 같을 때만 놓고, 옛것은 남기지 않는다", () => {
  const box = mkdtempSync(join(tmpdir(), "ui-media-")), from = join(box, "from"), to = join(box, "to");
  try {
    for (const dir of [from, to]) mkdirSync(join(dir, "img"), { recursive: true });
    writeFileSync(join(from, "img/a.webp"), "새것"); writeFileSync(join(to, "img/old.webp"), "옛것");
    const want = listAssets(from);
    assert.throws(() => moveMedia(from, to, { ...want, "img/b.webp": 3 }), /img\/b\.webp/);
    assert.ok(existsSync(join(to, "img/old.webp")), "다르면 손대지 않음");
    assert.equal(moveMedia(from, to, want), 1);
    assert.equal(readFileSync(join(to, "img/a.webp"), "utf8"), "새것");
    assert.ok(!existsSync(join(to, "img/old.webp")));
  } finally { rmSync(box, { recursive: true, force: true }); }
});

test("새 화면을 만드는 작업은 모두 npm ci 뒤에 그림과 소리를 받는다", () => {
  for (const name of ["deploy-site-pages", "deploy-site-cloudflare", "guardrails"]) {
    const flow = readFileSync(new URL(`../../.github/workflows/${name}.yml`, import.meta.url), "utf8");
    for (const at of [...flow.matchAll(/npm run build && |npm run build$|- run: npm test$/gm)]) {
      const before = flow.slice(0, at.index), got = before.lastIndexOf("uses: ./.github/actions/ui-media");
      assert.ok(got > before.lastIndexOf("npm ci"), `${name}: 만들기 앞에 받는 단계가 없음`);
    }
  }
});

test("열쇠는 읽기 열쇠 하나만, fork 에서 온 PR 에서는 안 쓰고, 받은 뒤 안 남긴다", () => {
  const act = readFileSync(new URL("../../.github/actions/ui-media/action.yml", import.meta.url), "utf8");
  assert.equal(act.match(/- if: /g).length, act.match(/head\.repo\.fork != true/g).length);
  assert.match(act, /persist-credentials: false/);
  assert.doesNotMatch(act, /echo[^\n]*inputs\.key/);
  for (const name of ["deploy-site-pages", "deploy-site-cloudflare", "guardrails"]) {
    const flow = readFileSync(new URL(`../../.github/workflows/${name}.yml`, import.meta.url), "utf8");
    assert.equal(flow.match(/ui-media\n/g).length, flow.match(/key: \$\{\{ secrets\.ROBOM_MEDIA_READ_KEY \}\}/g).length, name);
  }
});
