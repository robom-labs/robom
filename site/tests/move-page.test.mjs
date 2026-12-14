// 사전 동작 쪽(/dict/moves/<id>/, ⑱-17 · #194 다시 맞춤): 이름표 · 기준 글 · 더 쉽게/어렵게 · 빈 그림 칸은 안 그림 ·
// 기록 칸(note · sources)은 화면 글에 없음 · 133쪽이 사이트맵 · 프리렌더에 있음 · 사전 카드가 동작 쪽으로 감 · e2e 가 /dict/moves/ 를 맡음.
//   node --experimental-strip-types --test tests/move-page.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const M = await import("../lib/moves/index.ts");
const { prerenderRoutes, sitemapRoutes, dictMoveRoutes } = await import("../scripts/site-routes.mjs");
const { SCRIPT_ROUTES } = await import("../scripts/affected-routes.mjs");
const types = await readFile(new URL("../lib/blocks/types.ts", import.meta.url), "utf8");
const src = async (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("주소: 동작 133쪽 = 자료 id · 사이트맵 · 프리렌더 둘 다 · 목록은 /dict/#moves", () => {
  assert.equal(M.MOVE_LIST.length, 133);
  assert.deepEqual(dictMoveRoutes, M.MOVE_LIST.map((move) => M.movePath(move.id)));
  for (const path of dictMoveRoutes) {
    assert.match(path, /^\/dict\/moves\/[a-z0-9-]+\/$/);
    assert.ok(sitemapRoutes.includes(path), `사이트맵 ${path}`);
    assert.ok(prerenderRoutes.includes(path), `프리렌더 ${path}`);
  }
  assert.equal(M.MOVES_LIST_HREF, "/dict/#moves");
  assert.ok(SCRIPT_ROUTES["e2e-page-moves.mjs"].test("/dict/moves/squat/"));
  assert.ok(!SCRIPT_ROUTES["e2e-page-moves.mjs"].test("/dict/hyponatremia/"));
});

test("목적 이름표: lib/blocks/types MovePurpose 8개 키와 같고, 자료의 목적은 모두 이름이 있음", () => {
  const keys = types.match(/export type MovePurpose = ([^;]+);/)[1].match(/"([a-z]+)"/g).map((key) => key.slice(1, -1));
  assert.deepEqual(Object.keys(M.PURPOSE_NAME).sort(), [...keys].sort());
  for (const move of M.MOVE_LIST) for (const tag of move.purposes) assert.ok(M.PURPOSE_NAME[tag], `${move.id} ${tag}`);
});

test("기준 글 · 근육 이름 · 묶음 이름", () => {
  const squat = M.moveById("squat");
  assert.match(M.doseText(squat), /^\d+회( × \d)?/);
  assert.equal(M.doseText({ dose: { unit: "sec", value: 30, sets: 2, perSide: true } }), "30초 × 2 · 양쪽");
  for (const move of M.MOVE_LIST) {
    for (const key of move.muscles) assert.notEqual(M.muscleName(key), key, `${move.id} 근육 이름 ${key}`);
    assert.ok(M.GROUP_SHORT[move.group] && M.GEAR_NAME[move.gear], move.id);
  }
});

test("더 쉽게 · 더 어렵게: 사전 동작이면 그 동작, 아니면 짧은 글", () => {
  for (const move of M.MOVE_LIST) {
    for (const alt of [move.easier, move.harder]) {
      const got = M.altOf(alt);
      if (alt.move) assert.equal(got.move.id, alt.move, move.id);
      else assert.equal(got.text, alt.text, move.id);
    }
  }
  assert.equal(M.altOf(undefined), null);
  assert.equal(M.altOf({ move: "없는-동작" }), null);
});

test("그림 칸: 빈 칸이면 null(자리를 그리지 않음) · 지금은 133개 모두 빈 칸(사진 · AI 그림 없음)", () => {
  for (const move of M.MOVE_LIST) assert.equal(M.artOf(move), null, move.id);
  assert.deepEqual(M.artOf({ art: ["a.svg"] }), ["a.svg"]);
});

test("화면 글: 동작 쪽은 기록 칸(note · sources)을 읽지 않고 \"그림 준비 중\" 같은 빈 자리 글이 없음", async () => {
  for (const path of ["components/moves/MoveDetail.tsx", "app/dict/moves/[id]/page.tsx", "lib/moves/index.ts"]) {
    const text = await src(path);
    const code = text.split("\n").filter((line) => !line.trim().startsWith("//") && !line.trim().startsWith("/**") && !line.trim().startsWith("*")).join("\n");
    assert.doesNotMatch(code, /\.note\b|\.sources\b|MOVE_SOURCES/, `${path}: 기록 칸을 화면에 씀`);
    assert.doesNotMatch(code, /준비 중/, `${path}: 빈 자리 글`);
  }
  const detail = await src("components/moves/MoveDetail.tsx");
  assert.match(detail, /\{art && \(/, "그림 칸은 art 가 있을 때만");
});

test("사전 › 동작 카드: 카드마다 동작 쪽 링크(이름 링크를 카드 크기로)", async () => {
  const card = await src("components/kit/DictMoves.tsx");
  assert.match(card, /href=\{movePath\(move\.id\)\}/);
  assert.match(card, /from "@\/lib\/moves\/path"/, "카드는 자료 없는 주소 파일만 부름");
  const css = await src("components/kit/kit.css");
  assert.match(css, /\.kt-card-link::after \{[^}]*position: absolute; inset: 0;/);
});
