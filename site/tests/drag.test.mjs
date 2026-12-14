// 끌어 놓기 한 벌(lib/drag) — 모델 · ⋯ 메뉴 · 되돌리기 · 알림 글 · 키보드 상태 기계 · 포인터 판단(누름/밀기/스크롤 · 놓일 자리 · 비켜 주기).
// 화면(components/drag)은 이 판단을 그대로 부르므로, 여기서 DOM 없이 부품 논리까지 본다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const M = await import("../lib/drag/model.ts");
const K = await import("../lib/drag/keyboard.ts");
const P = await import("../lib/drag/pointer.ts");
const all = await import("../lib/drag/index.ts");

const it = (...ids) => ids.map((id) => ({ id, t: id.toUpperCase() }));
const ids = (lists, list) => lists[list].map((x) => x.id);
const week = () => ({ mon: it("a", "b", "c", "d"), tue: it("e"), wed: [] });
const noRule = () => undefined;

// ── 모델 ──
test("줄 안 옮기기: 2번째 → 4번째, 받은 값은 그대로", () => {
  const lists = week();
  const r = M.moveItem(lists, { list: "mon", index: 1 }, { list: "mon", index: 3 });
  assert.equal(r.ok, true);
  assert.deepEqual(ids(r.lists, "mon"), ["a", "c", "d", "b"]);
  assert.deepEqual(ids(lists, "mon"), ["a", "b", "c", "d"]);
  assert.deepEqual(r.change, { kind: "move", item: lists.mon[1], from: { list: "mon", index: 1 }, to: { list: "mon", index: 3 } });
  assert.equal(r.lists.tue, lists.tue, "안 바뀐 목록은 같은 배열");
});

test("줄 안: 위로 옮기기 · 범위 넘으면 끝/처음 · 제자리는 same", () => {
  const lists = week();
  assert.deepEqual(ids(M.moveItem(lists, { list: "mon", index: 3 }, { list: "mon", index: 0 }).lists, "mon"), ["d", "a", "b", "c"]);
  assert.deepEqual(ids(M.moveItem(lists, { list: "mon", index: 0 }, { list: "mon", index: 99 }).lists, "mon"), ["b", "c", "d", "a"]);
  assert.deepEqual(ids(M.moveItem(lists, { list: "mon", index: 2 }, { list: "mon", index: -5 }).lists, "mon"), ["c", "a", "b", "d"]);
  assert.deepEqual(ids(M.moveItem(lists, { list: "mon", index: 0 }, { list: "mon", index: Infinity }).lists, "mon"), ["b", "c", "d", "a"]);
  assert.deepEqual(M.moveItem(lists, { list: "mon", index: 1 }, { list: "mon", index: 1 }), { ok: false, reason: "same", list: "mon" });
  assert.equal(M.moveItem(lists, { list: "mon", index: 9 }, { list: "mon", index: 0 }).reason, "missing");
});

test("목록 사이 옮기기 · 빈 목록 · 끝으로", () => {
  const lists = week();
  const r = M.moveItem(lists, { list: "mon", index: 0 }, { list: "tue", index: 0 });
  assert.deepEqual(ids(r.lists, "mon"), ["b", "c", "d"]);
  assert.deepEqual(ids(r.lists, "tue"), ["a", "e"]);
  const end = M.moveItem(lists, { list: "mon", index: 2 }, { list: "tue", index: 99 });
  assert.deepEqual(ids(end.lists, "tue"), ["e", "c"]);
  assert.deepEqual(end.change.to, { list: "tue", index: 1 });
  const empty = M.moveItem(lists, { list: "tue", index: 0 }, { list: "wed", index: 0 });
  assert.deepEqual(ids(empty.lists, "wed"), ["e"]);
  assert.deepEqual(ids(empty.lists, "tue"), []);
  assert.equal(M.moveItem(lists, { list: "mon", index: 0 }, { list: "zzz", index: 0 }).reason, "unknown-list");
});

test("받지 않는 목록 · 가득 찬 목록(같은 목록 안 순서 바꾸기는 가득 차도 됨)", () => {
  const lists = week();
  const rule = (list) => (list === "tue" ? { max: 1 } : list === "wed" ? { accepts: (item, from) => item.id !== "a" && from !== "tue" } : undefined);
  assert.deepEqual(M.moveItem(lists, { list: "mon", index: 1 }, { list: "tue", index: 0 }, rule), { ok: false, reason: "full", list: "tue" });
  assert.deepEqual(M.moveItem(lists, { list: "mon", index: 0 }, { list: "wed", index: 0 }, rule), { ok: false, reason: "refused", list: "wed" });
  assert.equal(M.moveItem(lists, { list: "tue", index: 0 }, { list: "wed", index: 0 }, rule).reason, "refused", "accepts 는 어디서 왔는지도 봄");
  assert.equal(M.moveItem(lists, { list: "mon", index: 1 }, { list: "wed", index: 0 }, rule).ok, true);
  const full = { x: it("p", "q") };
  assert.equal(M.moveItem(full, { list: "x", index: 0 }, { list: "x", index: 1 }, () => ({ max: 2 })).ok, true);
  assert.equal(M.moveItem(full, { list: "x", index: 0 }, { list: "x", index: 1 }, () => ({ max: 2 }), { copy: true }).reason, "full");
  assert.equal(M.canDrop(lists, rule, lists.mon[1], "mon", "wed"), null);
});

test("복사(Alt): 새 id · 원본은 남음 · 겹치지 않는 id · 직접 만든 복사", () => {
  const lists = { mon: it("a", "a~2"), tue: it("b") };
  const r = M.moveItem(lists, { list: "mon", index: 0 }, { list: "tue", index: 1 }, noRule, { copy: true });
  assert.deepEqual(ids(r.lists, "mon"), ["a", "a~2"]);
  assert.deepEqual(ids(r.lists, "tue"), ["b", "a~3"]);
  assert.equal(r.change.kind, "copy");
  assert.equal(r.change.source.id, "a");
  assert.equal(r.lists.tue[1].t, "A", "내용은 그대로");
  assert.notEqual(r.lists.tue[1], lists.mon[0]);
  const again = M.moveItem(r.lists, { list: "tue", index: 1 }, { list: "tue", index: 0 }, noRule, { copy: true });
  assert.equal(again.lists.tue[0].id, "a~4");
  const custom = M.moveItem(lists, { list: "mon", index: 0 }, { list: "mon", index: 1 }, noRule, { copy: true, newId: () => "a", clone: (x, id) => ({ ...x, id, copied: true }) });
  assert.notEqual(custom.change.item.id, "a", "newId 가 겹치면 다시 만듦");
  assert.equal(custom.change.item.copied, true);
  assert.equal(new Set(ids(custom.lists, "mon")).size, 3);
});

test("밖(서랍)에서 넣기 · 빼기", () => {
  const lists = week();
  const add = M.insertItem(lists, { id: "warm", t: "준비" }, "drawer", { list: "tue", index: 0 });
  assert.deepEqual(ids(add.lists, "tue"), ["warm", "e"]);
  assert.deepEqual(add.change, { kind: "add", item: { id: "warm", t: "준비" }, source: "drawer", to: { list: "tue", index: 0 } });
  const dup = M.insertItem(add.lists, { id: "warm" }, "drawer", { list: "tue", index: 9 });
  assert.equal(dup.change.item.id, "warm~2");
  assert.equal(M.insertItem(lists, { id: "z" }, "drawer", { list: "tue", index: 0 }, () => ({ max: 1 })).reason, "full");
  assert.equal(M.insertItem(lists, { id: "z" }, "drawer", { list: "tue", index: 0 }, () => ({ accepts: (_, from) => from !== "drawer" })).reason, "refused");
  const rm = M.removeItem(lists, { list: "mon", index: 2 });
  assert.deepEqual(ids(rm.lists, "mon"), ["a", "b", "d"]);
  assert.equal(rm.change.kind, "remove");
  assert.equal(M.removeItem(lists, { list: "mon", index: 7 }).reason, "missing");
});

test("되돌리기: 바로 전 한 번 — 옮기기 · 다른 목록 · 복사 · 넣기 · 빼기, 그리고 5초 창", () => {
  const lists = week();
  for (const [from, to, opts] of [
    [{ list: "mon", index: 1 }, { list: "mon", index: 3 }, {}],
    [{ list: "mon", index: 0 }, { list: "wed", index: 0 }, {}],
    [{ list: "mon", index: 2 }, { list: "tue", index: 0 }, { copy: true }],
  ]) {
    const r = M.moveItem(lists, from, to, noRule, opts);
    const u = M.undoChange(r.lists, r.change);
    assert.equal(u.ok, true);
    assert.deepEqual(u.lists, lists);
  }
  const add = M.insertItem(lists, { id: "w" }, "drawer", { list: "wed", index: 0 });
  assert.deepEqual(M.undoChange(add.lists, add.change).lists, lists);
  const rm = M.removeItem(lists, { list: "mon", index: 1 });
  assert.deepEqual(M.undoChange(rm.lists, rm.change).lists, lists);
  assert.equal(M.undoChange(lists, rm.change).reason, "same", "두 번 되돌리지 않음(이미 있음)");
  // 그 사이 다른 곳(다른 기기)에서 바뀌어도 id 로 찾아 되돌림
  const moved = M.moveItem(lists, { list: "mon", index: 0 }, { list: "tue", index: 1 });
  const elsewhere = M.removeItem(moved.lists, { list: "mon", index: 2 }).lists; // d 가 빠짐
  assert.deepEqual(ids(M.undoChange(elsewhere, moved.change).lists, "mon"), ["a", "b", "c"]);
  assert.equal(M.undoChange(M.removeItem(moved.lists, { list: "tue", index: 1 }).lists, moved.change).reason, "missing");
  const slot = { change: moved.change, at: 1000 };
  assert.equal(M.undoOpen(slot, 1000 + 4999), true);
  assert.equal(M.undoOpen(slot, 1000 + M.UNDO_MS), false);
  assert.equal(M.undoOpen(null, 0), false);
});

test("⋯ 메뉴: 첫 칸 위로 · 끝 칸 아래로는 막힘, 다른 날로는 받는 목록만", () => {
  const lists = week();
  const rule = (list) => (list === "tue" ? { max: 1 } : undefined);
  const label = (id) => ({ mon: "월", tue: "화", wed: "수" })[id];
  const first = M.menuEntries(lists, { list: "mon", index: 0 }, rule, ["mon", "tue", "wed"], label);
  const off = Object.fromEntries(first.main.map((e) => [e.action.type, e.disabled]));
  assert.deepEqual(off, { up: true, down: false, top: true, bottom: false, copy: false, remove: false });
  assert.deepEqual(first.toList.map((e) => [e.label, e.disabled]), [["화", true], ["수", false]]);
  const last = M.menuEntries(lists, { list: "mon", index: 3 }, rule);
  assert.equal(last.main.find((e) => e.action.type === "down").disabled, true);
  assert.equal(last.main.find((e) => e.action.type === "bottom").disabled, true);
  const tueFull = M.menuEntries(lists, { list: "tue", index: 0 }, rule);
  assert.equal(tueFull.main.find((e) => e.action.type === "copy").disabled, true, "가득 차면 복사 못 함");

  const at = { list: "mon", index: 1 };
  assert.deepEqual(ids(M.applyMenu(lists, at, { type: "up" }).lists, "mon"), ["b", "a", "c", "d"]);
  assert.deepEqual(ids(M.applyMenu(lists, at, { type: "down" }).lists, "mon"), ["a", "c", "b", "d"]);
  assert.deepEqual(ids(M.applyMenu(lists, at, { type: "top" }).lists, "mon"), ["b", "a", "c", "d"]);
  assert.deepEqual(ids(M.applyMenu(lists, at, { type: "bottom" }).lists, "mon"), ["a", "c", "d", "b"]);
  assert.deepEqual(ids(M.applyMenu(lists, at, { type: "copy" }).lists, "mon"), ["a", "b", "b~2", "c", "d"]);
  assert.deepEqual(ids(M.applyMenu(lists, at, { type: "remove" }).lists, "mon"), ["a", "c", "d"]);
  const toWed = M.applyMenu(lists, at, { type: "toList", list: "wed" });
  assert.deepEqual([ids(toWed.lists, "mon"), ids(toWed.lists, "wed")], [["a", "c", "d"], ["b"]]);
  assert.equal(M.applyMenu(lists, { list: "mon", index: 0 }, { type: "up" }).reason, "same");
  assert.equal(M.applyMenu(lists, { list: "mon", index: 3 }, { type: "down" }).reason, "same");
  assert.equal(M.applyMenu(lists, at, { type: "toList", list: "tue" }, rule).reason, "full");
});

test("알림 글: 2번째에서 4번째로 옮겼어요 · 다른 날 · 복사 · 넣기 · 빼기 · 막힘", () => {
  const lists = week();
  const same = M.moveItem(lists, { list: "mon", index: 1 }, { list: "mon", index: 3 }).change;
  assert.equal(M.describeChange(same), "2번째에서 4번째로 옮겼어요");
  const labels = { item: (x) => x.t, list: (id) => ({ mon: "월", tue: "화", wed: "수" })[id] };
  assert.equal(M.describeChange(same, labels), "B · 2번째에서 4번째로 옮겼어요");
  const other = M.moveItem(lists, { list: "mon", index: 0 }, { list: "tue", index: 0 }).change;
  assert.equal(M.describeChange(other, labels), "A · 월 1번째에서 화 1번째로 옮겼어요");
  const copy = M.moveItem(lists, { list: "mon", index: 0 }, { list: "tue", index: 1 }, noRule, { copy: true }).change;
  assert.equal(M.describeChange(copy, { list: labels.list }), "화 2번째에 복사했어요");
  assert.equal(M.describeChange(copy), "2번째에 복사했어요");
  assert.equal(M.describeChange(M.insertItem(lists, { id: "w" }, "drawer", { list: "wed", index: 0 }).change, { list: labels.list }), "수 1번째에 넣었어요");
  assert.equal(M.describeChange(M.removeItem(lists, { list: "mon", index: 0 }).change, labels), "A · 뺐어요");
  assert.equal(M.describeRefusal("full", "tue", { list: labels.list }), "화 가득 찼어요");
  assert.equal(M.describeRefusal("refused", "wed", { list: labels.list }), "수에는 놓을 수 없어요");
  assert.equal(M.CHANGE_SHORT.move, "옮겼어요");
});

// ── 키보드 ──
test("키 이름: 안 든 때는 화살표를 가로채지 않음 · 가로 목록은 ←→ 가 순서", () => {
  assert.equal(K.keyOf(" ", false), "toggle");
  assert.equal(K.keyOf("Enter", false), "toggle");
  assert.equal(K.keyOf("ArrowDown", false), null);
  assert.equal(K.keyOf("Escape", false), null);
  assert.equal(K.keyOf("ArrowDown", true), "down");
  assert.equal(K.keyOf("ArrowLeft", true), "left");
  assert.equal(K.keyOf("Escape", true), "cancel");
  assert.equal(K.keyOf("Home", true), "top");
  assert.equal(K.keyOf("ArrowRight", true, "x"), "down");
  assert.equal(K.keyOf("ArrowUp", true, "x"), "left");
  assert.equal(K.keyOf("a", true), null);
});

test("키보드 상태: 들기 → ↓↓ → 놓기 = 한 번 옮기기, 끝에서 더 못 감", () => {
  const lists = week();
  const ctx = { lists, rule: noRule };
  let out = K.keyStep(K.KEY_IDLE, "toggle", ctx, "b");
  assert.equal(out.state.mode, "lifted");
  assert.equal(out.say, "들었어요. 지금 2번째, 모두 4개");
  out = K.keyStep(out.state, "down", ctx);
  assert.equal(out.say, "3번째");
  out = K.keyStep(out.state, "down", ctx);
  assert.equal(out.say, "4번째");
  const atEnd = K.keyStep(out.state, "down", ctx);
  assert.equal(atEnd.say, "맨 끝이에요");
  assert.deepEqual(atEnd.state, out.state);
  assert.deepEqual(ids(K.previewLists(lists, out.state), "mon"), ["a", "c", "d", "b"]);
  assert.deepEqual(ids(lists, "mon"), ["a", "b", "c", "d"], "든 동안 자료는 그대로");
  const drop = K.keyStep(out.state, "toggle", ctx);
  assert.deepEqual(drop, { state: K.KEY_IDLE, commit: { from: { list: "mon", index: 1 }, to: { list: "mon", index: 3 } } });
  const r = M.moveItem(lists, drop.commit.from, drop.commit.to);
  assert.equal(M.describeChange(r.change), "2번째에서 4번째로 옮겼어요");
});

test("키보드 상태: 첫 칸 위로 막힘 · Home/End · Esc 취소 · 제자리 놓기 · 없는 id", () => {
  const lists = week();
  const ctx = { lists, rule: noRule };
  const lifted = K.keyStep(K.KEY_IDLE, "toggle", ctx, "a").state;
  assert.equal(K.keyStep(lifted, "up", ctx).say, "맨 위예요");
  assert.equal(K.keyStep(lifted, "top", ctx).say, "맨 위예요");
  const end = K.keyStep(lifted, "bottom", ctx);
  assert.deepEqual(end.state.at, { list: "mon", index: 3 });
  assert.deepEqual(K.keyStep(end.state, "cancel", ctx), { state: K.KEY_IDLE, say: "그만뒀어요. 제자리예요" });
  assert.deepEqual(K.keyStep(lifted, "toggle", ctx), { state: K.KEY_IDLE, say: "제자리예요" });
  assert.deepEqual(K.keyStep(K.KEY_IDLE, "toggle", ctx, "nope"), { state: K.KEY_IDLE });
  assert.deepEqual(K.keyStep(K.KEY_IDLE, "down", ctx, "a"), { state: K.KEY_IDLE });
  // 그 사이 아이템이 사라지면(다른 기기) 그만둠
  assert.equal(K.keyStep(lifted, "down", { lists: { mon: [], tue: [], wed: [] }, rule: noRule }).state.mode, "idle");
});

test("키보드 상태: ←→ 다른 목록 — 가득 찬 · 받지 않는 목록은 건너뜀, 자리는 줄 길이에 맞춤", () => {
  const lists = { mon: it("a", "b", "c"), tue: it("x"), wed: it("y", "z"), thu: [] };
  const rule = (list) => (list === "tue" ? { max: 1 } : list === "wed" ? { accepts: (item) => item.id !== "c" } : undefined);
  const labels = { list: (id) => ({ mon: "월", tue: "화", wed: "수", thu: "목" })[id] };
  const ctx = { lists, rule, order: ["mon", "tue", "wed", "thu"], labels };
  let s = K.keyStep(K.KEY_IDLE, "toggle", ctx, "c").state;
  const right = K.keyStep(s, "right", ctx);
  assert.deepEqual(right.state.at, { list: "thu", index: 0 }, "화(가득) · 수(안 받음) 건너뜀");
  assert.equal(right.say, "목 1번째");
  assert.equal(K.keyStep(right.state, "right", ctx).say, "더 갈 곳이 없어요");
  assert.equal(K.keyStep(right.state, "down", ctx).say, "맨 끝이에요", "빈 목록: 0 하나뿐");
  const back = K.keyStep(right.state, "left", ctx);
  assert.deepEqual(back.state.at, { list: "mon", index: 0 }, "제 목록으로 돌아올 수 있음");
  s = K.keyStep(K.KEY_IDLE, "toggle", ctx, "b").state;
  const toWed = K.keyStep(K.keyStep(s, "right", ctx).state, "down", ctx);
  assert.deepEqual(toWed.state.at, { list: "wed", index: 2 }, "다른 목록은 끝(개수) 자리까지");
  assert.deepEqual(K.previewLists(lists, toWed.state), { ...lists, mon: [lists.mon[0], lists.mon[2]], wed: [...lists.wed, lists.mon[1]] });
  const drop = K.keyStep(toWed.state, "toggle", ctx);
  const r = M.moveItem(lists, drop.commit.from, drop.commit.to, rule);
  assert.equal(M.describeChange(r.change, labels), "월 2번째에서 수 3번째로 옮겼어요");
});

// ── 포인터 판단 ──
const run = (events, g = P.GESTURE_IDLE) => {
  const outs = [];
  for (const ev of events) { const out = P.gestureStep(g, ev); g = out.g; outs.push(out); }
  return { g, outs };
};

test("PC: 손잡이로만 · 4px 넘게 움직이면 끌기 · 그냥 누르면 클릭", () => {
  assert.equal(run([{ type: "down", pointer: "mouse", x: 0, y: 0, t: 0, onHandle: false }]).g.phase, "idle");
  const click = run([{ type: "down", pointer: "mouse", x: 0, y: 0, t: 0, onHandle: true }, { type: "move", x: 2, y: 2, t: 10 }, { type: "up" }]);
  assert.equal(click.outs.at(-1).end, "click");
  const drag = run([{ type: "down", pointer: "mouse", x: 0, y: 0, t: 0, onHandle: true }, { type: "move", x: 0, y: 6, t: 10 }, { type: "move", x: 0, y: 40, t: 20 }, { type: "up" }]);
  assert.equal(drag.outs[1].start, true);
  assert.deepEqual(drag.outs[2].drag, { x: 0, y: 40 });
  assert.equal(drag.outs[3].end, "drop");
  assert.equal(run([{ type: "down", pointer: "mouse", x: 0, y: 0, t: 0, onHandle: true }, { type: "move", x: 9, y: 0, t: 5 }, { type: "cancel" }]).outs.at(-1).end, "cancel");
});

test("폰: 400ms 길게 누르면 끌기 · 그 전에 움직이면 스크롤 · 옆으로 밀면 빼기", () => {
  const down = { type: "down", pointer: "touch", x: 100, y: 100, t: 0, onHandle: false, canSwipe: true, width: 320 };
  const early = run([down, { type: "timer", t: 399 }]);
  assert.equal(early.g.phase, "press");
  const long = run([down, { type: "timer", t: P.LONG_PRESS_MS }, { type: "move", x: 100, y: 180, t: 500 }, { type: "up" }]);
  assert.equal(long.outs[1].start, true);
  assert.deepEqual(long.outs[2].drag, { x: 100, y: 180 });
  assert.equal(long.outs[3].end, "drop");
  const scroll = run([down, { type: "move", x: 101, y: 120, t: 80 }, { type: "timer", t: 400 }, { type: "move", x: 101, y: 300, t: 500 }, { type: "up" }]);
  assert.equal(scroll.g.phase, "idle");
  assert.ok(scroll.outs.every((o) => !o.start && !o.end), "스크롤과 싸우지 않음");
  const tiny = run([down, { type: "move", x: 104, y: 104, t: 80 }, { type: "timer", t: 400 }]);
  assert.equal(tiny.outs[2].start, true, "손떨림(8px 안)은 그대로 길게 누르기");
  const swipe = run([down, { type: "move", x: 70, y: 102, t: 60 }, { type: "move", x: -20, y: 104, t: 120 }, { type: "up" }]);
  assert.equal(swipe.outs[1].swipe, -30);
  assert.equal(swipe.outs[2].swipe, -120);
  assert.equal(swipe.outs[3].end, "remove", "320 너비의 35%(112) 넘음");
  const snap = run([down, { type: "move", x: 70, y: 102, t: 60 }, { type: "up" }]);
  assert.equal(snap.outs.at(-1).end, "snap");
  const noSwipe = run([{ ...down, canSwipe: false }, { type: "move", x: 60, y: 100, t: 60 }]);
  assert.equal(noSwipe.g.phase, "scroll", "밀어 빼기 끈 목록은 가로 움직임도 스크롤");
  assert.equal(P.swipeGone(90, 200), true, "좁은 줄은 88px");
  assert.equal(P.swipeGone(80, 200), false);
});

test("놓일 자리: 칸 가운데 기준 틈 · 아래로 옮기면 자기 자리 빠짐 · 가장 작은 놓는 곳", () => {
  const spans = [{ start: 0, size: 40 }, { start: 48, size: 40 }, { start: 96, size: 40 }];
  assert.equal(P.gapAt(spans, 5), 0);
  assert.equal(P.gapAt(spans, 21), 1);
  assert.equal(P.gapAt(spans, 120), 3);
  assert.equal(P.gapAt([], 50), 0);
  assert.equal(P.gapToIndex(true, 0, 2), 1);
  assert.equal(P.gapToIndex(true, 2, 1), 1);
  assert.equal(P.gapToIndex(false, 0, 2), 2);
  const zones = [{ id: "phone", box: { left: 0, top: 0, width: 300, height: 600 } }, { id: "list", box: { left: 10, top: 100, width: 280, height: 200 } }];
  assert.equal(P.pickZone(zones, 50, 150).id, "list");
  assert.equal(P.pickZone(zones, 50, 50).id, "phone");
  assert.equal(P.pickZone(zones, 500, 50), null);
});

test("부품 논리: 재어 둔 칸 + 점 → 놓일 곳(같은 목록 · 다른 목록 · 가득 · 서랍 · 놓는 곳)", () => {
  const lists = { mon: it("a", "b", "c"), tue: it("x") };
  const rule = (list) => (list === "tue" ? { max: 2 } : undefined);
  const spans = [{ start: 0, size: 40 }, { start: 48, size: 40 }, { start: 96, size: 40 }];
  const zones = [
    { id: "mon", kind: "list", axis: "y", box: { left: 0, top: 100, width: 200, height: 150 }, spans },
    { id: "tue", kind: "list", axis: "y", box: { left: 220, top: 100, width: 200, height: 150 }, spans: [spans[0]] },
    { id: "phone", kind: "zone", axis: "y", box: { left: 500, top: 0, width: 300, height: 600 }, spans: [] },
  ];
  const drag = { item: lists.mon[0], from: { pos: { list: "mon", index: 0 } }, copy: false };
  assert.deepEqual(P.targetAt(zones, 50, 100 + 130, drag, lists, rule), { kind: "list", zone: "mon", pos: { list: "mon", index: 2 }, refusal: null }, "맨 아래로 끌면 끝으로");
  assert.deepEqual(P.targetAt(zones, 300, 100 + 5, drag, lists, rule), { kind: "list", zone: "tue", pos: { list: "tue", index: 0 }, refusal: null });
  const full = { ...lists, tue: it("x", "y") };
  assert.equal(P.targetAt(zones, 300, 140, drag, full, rule).refusal, "full");
  assert.deepEqual(P.targetAt(zones, 50, 100 + 130, { ...drag, copy: true }, lists, rule).pos, { list: "mon", index: 3 }, "복사는 자기 자리가 안 빠짐");
  const drawer = { item: { id: "warm" }, from: { source: "drawer" }, copy: false };
  assert.deepEqual(P.targetAt(zones, 300, 100 + 30, drawer, lists, rule), { kind: "list", zone: "tue", pos: { list: "tue", index: 1 }, refusal: null });
  assert.deepEqual(P.targetAt(zones, 600, 10, drawer, lists, rule, (zone, item, from) => from === "drawer"), { kind: "zone", zone: "phone", refusal: null });
  assert.equal(P.targetAt(zones, 600, 10, drag, lists, rule, (zone, item, from) => from === "drawer").refusal, "refused");
  assert.equal(P.targetAt(zones, 210, 10, drag, lists, rule), null);
  // 같은 목록을 두 곳에 그림(폰 미리보기 월): 자료 목록은 mon, 화면 곳은 phone-mon
  const twin = [{ id: "phone-mon", list: "mon", kind: "list", axis: "y", box: { left: 0, top: 0, width: 100, height: 200 }, spans }];
  assert.deepEqual(P.targetAt(twin, 10, 130, drag, lists, rule), { kind: "list", zone: "phone-mon", pos: { list: "mon", index: 2 }, refusal: null });
  const at = (zone, index) => ({ kind: "list", zone, pos: { list: "a", index }, refusal: null });
  assert.equal(P.sameTarget(at("z", 1), at("z", 1)), true);
  assert.equal(P.sameTarget(at("z", 1), at("z", 2)), false);
  assert.equal(P.sameTarget(at("z", 1), at("y", 1)), false);
  assert.equal(P.sameTarget(null, null), true);
});

test("비켜 주기 · 코랄 선 자리", () => {
  const own = { pos: { list: "mon", index: 1 } };
  // 같은 목록 1 → 3: 2·3 이 한 칸 위로
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => P.shiftOf("mon", i, own, { list: "mon", index: 3 }, false)), [0, 0, -1, -1, 0]);
  // 3 → 0
  assert.deepEqual([0, 1, 2, 3].map((i) => P.shiftOf("mon", i, { pos: { list: "mon", index: 3 } }, { list: "mon", index: 0 }, false)), [1, 1, 1, 0]);
  // 다른 목록으로: 떠난 목록은 메우고 받는 목록은 비켜 줌
  assert.deepEqual([0, 1, 2].map((i) => P.shiftOf("mon", i, own, { list: "tue", index: 1 }, false)), [0, 0, -1]);
  assert.deepEqual([0, 1, 2].map((i) => P.shiftOf("tue", i, own, { list: "tue", index: 1 }, false)), [0, 1, 1]);
  // 복사 · 서랍: 떠난 목록은 그대로
  assert.deepEqual([0, 1, 2].map((i) => P.shiftOf("mon", i, own, { list: "mon", index: 1 }, true)), [0, 1, 1]);
  assert.deepEqual([0, 1].map((i) => P.shiftOf("mon", i, { source: "drawer" }, { list: "mon", index: 0 }, false)), [1, 1]);
  assert.equal(P.shiftOf("mon", 2, own, null, false), -1, "놓을 곳 밖이면 틈만 메움");

  const spans = [{ start: 8, size: 40 }, { start: 56, size: 40 }, { start: 104, size: 40 }];
  assert.deepEqual(P.slotSpan(spans, "mon", { pos: { list: "mon", index: 0 } }, { list: "mon", index: 2 }, false, 40, 8, 8), { start: 104, size: 40 });
  assert.deepEqual(P.slotSpan(spans, "mon", { pos: { list: "mon", index: 2 } }, { list: "mon", index: 0 }, false, 40, 8, 8), { start: 8, size: 40 });
  assert.deepEqual(P.slotSpan(spans, "mon", { pos: { list: "mon", index: 1 } }, { list: "mon", index: 1 }, false, 40, 8, 8), { start: 56, size: 40 });
  assert.deepEqual(P.slotSpan(spans, "tue", { pos: { list: "mon", index: 1 } }, { list: "tue", index: 3 }, false, 40, 8, 8), { start: 152, size: 40 }, "끝 뒤");
  assert.deepEqual(P.slotSpan([], "tue", { source: "drawer" }, { list: "tue", index: 0 }, false, 40, 8, 12), { start: 12, size: 40 }, "빈 목록은 앞 여백");
  assert.equal(P.autoScroll(10, 800), -15);
  assert.equal(P.autoScroll(400, 800), 0);
  assert.equal(P.autoScroll(799, 800), 18);
});

test("index 는 세 모듈을 한 번에", () => {
  for (const name of ["moveItem", "keyStep", "gestureStep", "describeChange", "UNDO_MS", "LONG_PRESS_MS"]) assert.ok(name in all, name);
});

test("안쪽 가로 스크롤 상자: 끄는 중 스크롤되면 상자만 다시 재서 놓일 곳이 맞고, 끝 가까이면 그 상자를 저절로 밀어요", () => {
  const lists = { mon: [{ id: "a" }], tue: [], sun: [] };
  const zone = (id, left) => ({ id, kind: "list", box: { left, top: 0, width: 80, height: 200 }, axis: "y", spans: id === "mon" ? [{ start: 0, size: 40 }] : [] });
  const zones = [zone("mon", 0), zone("tue", 88), zone("sun", 528)];
  const drag = { item: { id: "a" }, from: { pos: { list: "mon", index: 0 } }, copy: false };
  // 상자가 왼쪽으로 440px 밀린 뒤: 재기 전에는 옛 자리(tue)로 잘못 잡힘
  const x = 120;
  assert.equal(P.targetAt(zones, x, 20, drag, lists, () => undefined).pos.list, "tue");
  const moved = P.reboxZones(zones, (z) => ({ ...z.box, left: z.box.left - 440 }));
  assert.equal(P.targetAt(moved, x, 20, drag, lists, () => undefined).pos.list, "sun");
  assert.equal(moved[0].spans, zones[0].spans, "칸(spans)은 그대로");
  assert.deepEqual(P.reboxZones(zones, () => null), zones, "못 재면 그대로");
  // 끝 가까이: 오른쪽으로 밀고, 다 밀었으면 0, 상자 밖이면 0
  assert.ok(P.edgeScroll(395, 0, 400, 0, 300) > 0);
  assert.ok(P.edgeScroll(5, 0, 400, 100, 300) < 0);
  assert.equal(P.edgeScroll(395, 0, 400, 300, 300), 0);
  assert.equal(P.edgeScroll(5, 0, 400, 0, 300), 0);
  assert.equal(P.edgeScroll(200, 0, 400, 0, 300), 0);
  assert.equal(P.edgeScroll(500, 0, 400, 0, 300), 0);
  assert.equal(P.edgeScroll(395, 0, 400, 0, 0), 0, "넘치지 않는 상자");
  assert.ok(P.edgeScroll(399, 0, 400, 295, 300) <= 5, "남은 만큼만");
});
