// 실사 동작 그림: 목록(figure/photos.ts)에 있는 동작은 장 수만큼 그림 + 근육 빛 판이 다 있고, 사전에 있는 id 이며, 가볍다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
register("./support/ts-resolve.mjs", import.meta.url);
const { MOVE_PHOTOS, photoOfCut } = await import("../components/moves/figure/photos.ts");
const { FIGURES } = await import("../components/moves/figure/poses.ts");
const pub = new URL("../public/", import.meta.url);
const ids = JSON.parse(readFileSync(new URL("../data/moves/moves.json", import.meta.url), "utf8")).moves.map((m) => m.id);

test("실사 목록의 id 는 사전 동작이고 겹치지 않으며 코드 그림(자리표)도 있다", () => {
  const list = Object.keys(MOVE_PHOTOS);
  assert.deepEqual(list.filter((id) => !ids.includes(id)), []);
  assert.deepEqual(list.filter((id) => !FIGURES[id]), []);
  // 장 수 = 코드 그림 컷 수(스쿼트만 예전 사진 3장)
  assert.deepEqual(list.filter((id) => id !== "squat" && MOVE_PHOTOS[id] !== FIGURES[id].cuts.length), []);
});

test("동작마다 장 수만큼 그림 + 빛 판, webp, 그림 60KB · 빛 판 30KB 이하", () => {
  const bad = [];
  for (const [id, count] of Object.entries(MOVE_PHOTOS)) for (let n = 1; n <= count; n++) for (const [suf, max] of [["", 60], ["-glow", 30]]) {
    const f = new URL(`train/${id}-${n}${suf}.webp`, pub);
    if (!existsSync(f)) { bad.push(`${id}-${n}${suf} 없음`); continue; }
    const b = readFileSync(f);
    if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") bad.push(`${id}-${n}${suf} webp 아님`);
    if (statSync(f).size > max * 1024) bad.push(`${id}-${n}${suf} ${Math.round(statSync(f).size / 1024)}KB`);
  }
  assert.deepEqual(bad, []);
});

test("코드 그림 컷 → 실사 번호: 장 수가 같으면 그대로, 스쿼트(그림 2컷 · 사진 3장)는 처음 · 끝", () => {
  assert.deepEqual([0, 1].map((c) => photoOfCut("squat", c, 2)), [1, 3]);
  for (const [id, count] of Object.entries(MOVE_PHOTOS)) if (count === FIGURES[id].cuts.length) assert.deepEqual(FIGURES[id].cuts.map((_, c) => photoOfCut(id, c, count)), FIGURES[id].cuts.map((_, c) => c + 1));
});

test("동작 통째 규칙: 사진은 모든 컷이 다 있는 동작만 쓰고, 목록 밖 동작의 반쪽 사진 파일은 없다", () => {
  // 목록에 있는 동작: 그림 컷 하나하나가 있는 사진 번호로 이어짐(한 컷도 그림으로 빠지지 않음)
  const miss = [];
  for (const [id, count] of Object.entries(MOVE_PHOTOS)) {
    const cuts = FIGURES[id].cuts.length;
    for (let c = 0; c < cuts; c++) {
      const n = photoOfCut(id, c, cuts);
      if (!(n >= 1 && n <= count) || !existsSync(new URL(`train/${id}-${n}.webp`, pub))) miss.push(`${id} 컷${c + 1}`);
    }
  }
  assert.deepEqual(miss, []);
  // train 폴더의 동작 사진(<id>-<n>.webp) 중 목록에 없는 동작 것 = 반쪽 동작 → 없어야 함
  const stray = readdirSync(new URL("train/", pub)).map((f) => /^(.+)-(\d+)(-glow)?\.webp$/.exec(f)).filter((m) => m && ids.includes(m[1]) && !Object.hasOwn(MOVE_PHOTOS, m[1])).map((m) => m[0]);
  assert.deepEqual(stray, []);
  // 장 수보다 큰 번호 파일도 없음(남는 컷 = 섞임의 씨앗)
  const extra = readdirSync(new URL("train/", pub)).map((f) => /^(.+)-(\d+)(-glow)?\.webp$/.exec(f)).filter((m) => m && Object.hasOwn(MOVE_PHOTOS, m[1]) && Number(m[2]) > MOVE_PHOTOS[m[1]]).map((m) => m[0]);
  assert.deepEqual(extra, []);
});
