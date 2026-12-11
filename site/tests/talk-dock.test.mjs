// 톡방 여러 창(⑱-19) 계산 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 기기 나누기 · 창 수(PC 1440 펼친 3 + 접힌 2 · 1680 펼친 4 · 태블릿 가로 3~4 · 세로 2 · 폰 1 + 칩) · 겹침 0(쓸 수 있는 폭 안)
// ② 접기 · 펼치기 · 닫기 · 순서 옮기기 · 크게 · 분할 · 저장 모양 검사 · 치던 글 ③ 새 글 띠(숫자 · @) ④ 실시간은 펼친 창만 · 숫자는 한 시계
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const d = await import("../lib/talk/dock.ts");
const { createTalkStore, DOCK_KEY, DRAFT_KEY } = await import("../lib/talk/store.ts");
const { createRoomsPoll } = await import("../lib/talk/poll.ts");
const { toTalkLines, showsHead } = await import("../lib/talk/lines.ts");

const wins = (n, collapsed = []) => Array.from({ length: n }, (_, i) => ({ roomId: `r${i}`, collapsed: collapsed.includes(i), focusAt: i + 1, seenAt: 0 }));
/** 화면 폭 → 창 줄이 쓸 수 있는 폭(옆 메뉴: 1280 이상 248 · 768~1279 76 · 폰 0, 양옆 8). */
const availOf = (vw, frameRight = 0) => d.dockAvail(vw, vw >= 1280 ? 248 : vw >= 768 ? 76 : 0, frameRight);
const shapes = (layout) => layout.placed.map((win) => win.shape);
const count = (layout, shape) => layout.placed.filter((win) => win.shape === shape).length;
const totalWidth = (layout) => layout.placed.reduce((sum, win, i) => sum + win.width + (i ? d.TALK_SIZE.gap : 0), 0) + (layout.overflow.length ? (layout.placed.length ? d.TALK_SIZE.gap : 0) + d.TALK_SIZE.more : 0);

test("오른쪽 곁칸(--frame-right): 창 수는 곁칸을 뺀 폭 안에서 · 모자라면 펼친 창 하나를 접힌 띠로", () => {
  assert.equal(availOf(1440), 1176);
  assert.equal(availOf(1440, 360), 816);
  assert.equal(d.dockAvail(1440, 248, -5), 1176, "음수 곁칸은 0");
  const shape = (layout) => [count(layout, "open"), count(layout, "bar"), layout.overflow.length];
  // 곁칸 0: ⑱-19 숫자 그대로.
  assert.deepEqual(shape(d.layoutDock("pc", availOf(1440, 0), wins(5))), [3, 2, 0]);
  assert.deepEqual(shape(d.layoutDock("pc", availOf(1680, 0), wins(5))), [4, 1, 0]);
  // 곁칸 360: 1440 → 펼친 2 + 접힌 1 + ＋2 · 1680 → 펼친 3 + 접힌 1 + ＋1. 언제나 곁칸 왼쪽 폭 안.
  const a = d.layoutDock("pc", availOf(1440, 360), wins(5));
  assert.deepEqual(shape(a), [2, 1, 2]);
  assert.ok(a.placed.some((win) => win.forced), "자리가 모자라 접힌 창");
  const b = d.layoutDock("pc", availOf(1680, 360), wins(5));
  assert.deepEqual(shape(b), [3, 1, 1]);
  for (const [vw, frame] of [[1440, 0], [1440, 360], [1680, 0], [1680, 360], [1280, 360], [1920, 480]]) {
    for (const n of [1, 3, 5, 8]) {
      const layout = d.layoutDock(d.talkDevice(vw), availOf(vw, frame), wins(n));
      assert.ok(totalWidth(layout) <= availOf(vw, frame), `${vw} 곁칸 ${frame} 창 ${n}: 폭 안`);
    }
  }
});

test("기기 나누기: 폰 · 태블릿 세로 · 태블릿 가로(PC 1024~1280 포함) · PC", () => {
  assert.deepEqual([320, 360, 390, 430, 767].map(d.talkDevice), Array(5).fill("phone"));
  assert.deepEqual([768, 800, 820, 1023].map(d.talkDevice), Array(4).fill("tabletPortrait"));
  assert.deepEqual([1024, 1180, 1280, 1439].map(d.talkDevice), Array(4).fill("tabletLandscape"));
  assert.deepEqual([1440, 1680, 1920].map(d.talkDevice), Array(3).fill("pc"));
});

test("PC 1440: 창 5개 = 펼친 3(260) + 접힌 2(150), 넘치면 ＋N · 1680: 펼친 4", () => {
  const a = d.layoutDock("pc", availOf(1440), wins(5));
  assert.equal(count(a, "open"), 3);
  assert.equal(count(a, "bar"), 2);
  assert.deepEqual(a.placed.filter((w) => w.shape === "open").map((w) => w.width), [260, 260, 260]);
  assert.deepEqual(a.placed.filter((w) => w.shape === "bar").map((w) => w.width), [150, 150]);
  assert.equal(a.overflow.length, 0);
  // 7개: 펼친 3 + 접힌 2 + ＋2(판 Talk 와 같음). 가장 오래 안 본 창이 묶음으로.
  const b = d.layoutDock("pc", availOf(1440), wins(7));
  assert.deepEqual([count(b, "open"), count(b, "bar"), b.overflow.length], [3, 2, 2]);
  assert.deepEqual(b.overflow, ["r0", "r1"]);
  const c = d.layoutDock("pc", availOf(1680), wins(5));
  assert.deepEqual([count(c, "open"), count(c, "bar"), c.overflow.length], [4, 1, 0]);
  const e = d.layoutDock("pc", availOf(1680), wins(8));
  assert.equal(count(e, "open"), 4);
  assert.equal(e.placed.length, 5, "PC 는 한 번에 5개");
  assert.equal(e.overflow.length, 3);
});

test("태블릿 가로 1024~1280: 3~4개 · 너비 280 / 세로: 아래 반반 2개 / 폰: 1개 + 칩", () => {
  const a = d.layoutDock("tabletLandscape", availOf(1024), wins(4));
  assert.equal(count(a, "open"), 3);
  assert.ok(a.placed.every((w) => w.shape !== "open" || w.width === 280));
  // 1180 · 1280: 펼친 3 + 접힌 1 = 4개(1024 는 펼친 3 + ＋1).
  for (const vw of [1180, 1280]) {
    const b = d.layoutDock("tabletLandscape", availOf(vw), wins(4));
    assert.deepEqual([count(b, "open"), count(b, "bar"), b.overflow.length], [3, 1, 0], `${vw}`);
  }
  assert.equal(a.overflow.length, 1);
  const c = d.layoutDock("tabletPortrait", availOf(820), wins(2));
  assert.deepEqual(shapes(c), ["open", "open"]);
  assert.equal(c.placed[0].width, c.placed[1].width, "반반");
  const c3 = d.layoutDock("tabletPortrait", availOf(820), wins(3));
  assert.equal(c3.placed.length, 2);
  assert.equal(c3.overflow.length, 1);
  const p = d.layoutDock("phone", 360, wins(3));
  assert.equal(p.placed.length, 1, "폰은 한 창");
  assert.equal(p.placed[0].roomId, "r2", "가장 최근 방");
  assert.deepEqual(p.chips, ["r0", "r1", "r2"], "위 칩 줄 = 열린 방 전부");
});

test("겹침 0: 어느 폭 · 어느 창 수에도 놓인 것 전체 너비 ≤ 쓸 수 있는 폭", () => {
  for (const vw of [768, 800, 820, 1024, 1180, 1280, 1366, 1440, 1536, 1680, 1920, 2560]) {
    const device = d.talkDevice(vw);
    for (let n = 1; n <= 8; n += 1) {
      for (const collapsed of [[], [0], [0, 1, 2], Array.from({ length: n }, (_, i) => i)]) {
        const layout = d.layoutDock(device, availOf(vw), wins(n, collapsed));
        assert.ok(totalWidth(layout) <= availOf(vw), `${vw} · ${n}개: ${totalWidth(layout)} > ${availOf(vw)}`);
        assert.equal(layout.placed.length + layout.overflow.length, n, `${vw} · ${n}개: 빠진 창 없음`);
        assert.ok(layout.placed.length <= d.TALK_MAX[device]);
        assert.ok(layout.placed.length >= 1, `${vw} · ${n}개: 하나는 보임`);
      }
    }
  }
});

test("사용자가 접은 창은 접힌 띠로 · 펼친 수가 차면 오래된 창이 저절로 접힘(forced)", () => {
  const a = d.layoutDock("pc", availOf(1440), wins(3, [2]));
  assert.deepEqual(shapes(a), ["open", "open", "bar"]);
  assert.equal(a.placed[2].forced, false);
  const b = d.layoutDock("pc", availOf(1440), wins(4));
  assert.equal(b.placed.find((w) => w.roomId === "r0").shape, "bar");
  assert.equal(b.placed.find((w) => w.roomId === "r0").forced, true);
});

test("상태: 열기 · 펼치기 · 접기 · 닫기 · 순서 옮기기 · 크게 · 분할", () => {
  let s = d.EMPTY_DOCK;
  s = d.openWin(s, "a", 1); s = d.openWin(s, "b", 2); s = d.openWin(s, "c", 3);
  assert.deepEqual(s.wins.map((w) => w.roomId), ["a", "b", "c"], "새 창은 오른쪽 끝");
  s = d.openWin(s, "a", 4);
  assert.equal(s.wins.length, 3, "같은 방은 한 창");
  assert.equal(s.wins[0].focusAt, 4);
  s = d.collapseWin(s, "b", 5);
  assert.equal(s.wins[1].collapsed, true);
  assert.equal(s.wins[1].seenAt, 5);
  s = d.focusWin(s, "b", 6);
  assert.equal(s.wins[1].collapsed, false);
  s = d.moveWin(s, "c", -1);
  assert.deepEqual(s.wins.map((w) => w.roomId), ["a", "c", "b"]);
  s = d.moveWin(s, "a", -1);
  assert.deepEqual(s.wins.map((w) => w.roomId), ["a", "c", "b"], "맨 왼쪽은 그대로");
  s = d.moveWinTo(s, "a", 9);
  assert.deepEqual(s.wins.map((w) => w.roomId), ["c", "b", "a"]);
  s = d.setBig(d.setSplit(s, 3), true);
  assert.equal(s.big, true);
  assert.deepEqual(d.bigPanes(s, "pc"), ["c", "b", "a"]);
  assert.deepEqual(d.bigPanes(d.setSplit(s, 4), "tabletPortrait").length, 2, "태블릿 세로는 2칸까지");
  assert.deepEqual(d.splitChoices("pc"), [1, 2, 3, 4]);
  s = d.closeWin(d.closeWin(d.closeWin(s, "a"), "b"), "c");
  assert.equal(s.big, false, "다 닫으면 크게도 끝");
  let many = d.EMPTY_DOCK;
  for (let i = 0; i < 10; i += 1) many = d.openWin(many, `x${i}`, i + 1);
  assert.equal(many.wins.length, d.TALK_REMEMBER);
  assert.equal(many.wins[0].roomId, "x2", "가장 오래 안 본 창부터 닫힘");
});

test("실시간은 펼쳐 보이는 창만(접힌 띠 · ＋N 은 받지 않음) — 창 5개 열면 1440 은 3 · 1680 은 4", () => {
  let s = d.EMPTY_DOCK;
  for (let i = 0; i < 5; i += 1) s = d.openWin(s, `r${i}`, i + 1);
  assert.equal(d.liveRooms(s, d.layoutDock("pc", availOf(1440), s.wins)).length, 3);
  assert.equal(d.liveRooms(s, d.layoutDock("pc", availOf(1680), s.wins)).length, 4);
  assert.equal(d.liveRooms(s, d.layoutDock("tabletPortrait", availOf(820), s.wins)).length, 2);
  assert.equal(d.liveRooms(s, d.layoutDock("phone", 390, s.wins)).length, 1);
  s = d.collapseWin(s, "r4", 9);
  assert.equal(d.liveRooms(s, d.layoutDock("pc", availOf(1440), s.wins)).length, 3);
  assert.equal(d.liveRooms(d.setBig(d.setSplit(s, 2), true), d.layoutDock("pc", availOf(1440), s.wins)).length, 2, "크게 = 칸에 보이는 방");
});

test("저장 모양: 틀린 값은 버림 · 같은 방 한 번 · 기억 수까지", () => {
  assert.deepEqual(d.parseDock(null), d.EMPTY_DOCK);
  assert.deepEqual(d.parseDock("x"), d.EMPTY_DOCK);
  const s = d.parseDock({ wins: [{ roomId: "a", collapsed: true, focusAt: 3, seenAt: 2 }, { roomId: "a" }, { roomId: "../x" }, { roomId: "b", focusAt: "z" }, 7], big: true, split: 9 });
  assert.deepEqual(s.wins.map((w) => w.roomId), ["a", "b"]);
  assert.equal(s.wins[1].focusAt, 0);
  assert.equal(s.split, 2);
  assert.equal(s.big, true);
  assert.equal(d.parseDock({ wins: [], big: true }).big, false);
});

test("store: 이 브라우저에 저장 · 다시 읽기 · 치던 글은 창마다 · 닫으면 치던 글도 지움", () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) };
  let t = 100;
  const a = createTalkStore(storage, () => (t += 1));
  let heard = 0;
  a.subscribe(() => { heard += 1; });
  a.open("room-a"); a.open("room-b"); a.collapse("room-a");
  assert.equal(heard, 3);
  a.setDraft("room-a", "저는 5K만 뛰고");
  a.setDraft("room-b", "");
  const b = createTalkStore(storage);
  assert.deepEqual(b.get().wins.map((w) => [w.roomId, w.collapsed]), [["room-a", true], ["room-b", false]], "다시 열어도 창 모양 그대로");
  assert.equal(b.draft("room-a"), "저는 5K만 뛰고");
  assert.equal(b.draft("room-b"), "");
  b.close("room-a");
  assert.equal(JSON.parse(box.get(DRAFT_KEY))["room-a"], undefined);
  a.reload();
  assert.deepEqual(a.get().wins.map((w) => w.roomId), ["room-b"], "다른 탭이 바꾼 것을 다시 읽음");
  assert.ok(box.has(DOCK_KEY));
  const blocked = createTalkStore({ getItem: () => { throw new Error("막힘"); }, setItem: () => { throw new Error("막힘"); }, removeItem: () => {} });
  blocked.open("x");
  assert.equal(blocked.get().wins.length, 1, "저장이 막혀도 이번 화면에서는 됨");
});

test("새 글 띠: 마지막으로 본 뒤 받은 숫자만 · @ 내 이름", () => {
  assert.deepEqual(d.barBadge({ unread: 3, lastBody: "좋아요", nickname: "새벽러너", seenAt: 10, countsAt: 20 }), { count: 3, mention: false });
  assert.deepEqual(d.barBadge({ unread: 3, lastBody: "@새벽러너 내일 봬요", nickname: "새벽러너", seenAt: 10, countsAt: 20 }), { count: 3, mention: true });
  assert.deepEqual(d.barBadge({ unread: 3, lastBody: "@새벽러너 내일 봬요", nickname: "새벽러너", seenAt: 30, countsAt: 20 }), { count: 0, mention: false }, "읽고 접은 뒤 새 숫자가 오기 전엔 0");
  assert.equal(d.barBadge({ unread: 250, lastBody: null, nickname: "a", seenAt: 0, countsAt: 1 }).count, 99);
  assert.equal(d.mentions("@새벽러너님 안녕", "새벽러너"), false, "뒤에 이름 글자가 더 붙으면 다른 사람");
  assert.equal(d.mentions("안녕 @새벽러너!", "새벽러너"), true);
  assert.equal(d.mentions("@새벽러너", ""), false);
});

test("방 목록 숫자 시계: 여러 곳이 써도 시계 하나 · 처음 한 번은 건너뜀 · 다 떠나면 멈춤", () => {
  let started = 0, stopped = 0, tick = null;
  const hub = createRoomsPoll((fn) => { started += 1; tick = fn; return () => { stopped += 1; }; });
  const ran = [];
  const offA = hub(() => ran.push("a"));
  const offB = hub(() => ran.push("b"));
  assert.equal(started, 1, "톡방 목록 + 톡 창 = 시계 하나");
  tick(); // 켜자마자 한 번(이미 받은 숫자) — 건너뜀
  tick(); tick();
  assert.deepEqual(ran, ["b", "b"], "1분에 한 번씩 한 곳만 부름");
  offB();
  tick();
  assert.deepEqual(ran, ["b", "b", "a"]);
  offA();
  assert.equal(stopped, 1);
});

test("톡 창 줄: 내 말 · 가린 글 · @ · 같은 사람 잇단 말은 이름 한 번", () => {
  const items = [
    { k: "date", id: "d", text: "오늘" },
    { k: "msg", id: "1", who: "한강새벽", parts: [{ t: "text", v: "내일 새벽 6시" }], time: "오전 9:00" },
    { k: "msg", id: "2", who: "한강새벽", parts: [{ t: "text", v: "@피리 오세요" }], time: "오전 9:01" },
    { k: "filtered", id: "3", who: "번개다리", shown: "**", time: "오전 9:02" },
    { k: "msg", id: "4", who: "피리", parts: [{ t: "text", v: "저도 갈게요!" }], time: "오전 9:03" },
  ];
  const lines = toTalkLines(items, "피리", (body) => d.mentions(body, "피리"));
  assert.deepEqual(lines.map((l) => l.k), ["day", "msg", "msg", "hidden", "msg"]);
  assert.equal(lines[2].mention, true);
  assert.equal(lines[4].mine, true);
  assert.deepEqual(lines.map((_, i) => showsHead(lines, i)), [false, true, false, true, false]);
});
