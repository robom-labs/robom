// v2 틀: 창·시트 뒤로 = 닫기(lib/back-close.ts) — 가짜 history 로 칸 쌓기·되돌리기·여러 겹·유령 칸·주소 바뀜을 본다.
// 진짜 브라우저 확인은 scripts/e2e-page-frame.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";
import vm from "node:vm";

register("./support/ts-resolve.mjs", import.meta.url);
const { createBackStack, LAYER_MARK, POP_EVENT } = await import("../lib/back-close.ts");

const tick = () => new Promise((done) => setTimeout(done, 0));

/** 같은 주소 칸 사이를 오갈 때는 HASH_NAV_GUARD 처럼 "robom:pop" 만, 주소가 바뀌면 popstate 를 쏘는 가짜 창. */
function fakeHost(url = "https://robom.test/today/") {
  const entries = [{ state: { __vinext_scrollY: 0 }, url }];
  let index = 0;
  const listeners = new Map();
  const fire = (type, event) => { for (const fn of [...(listeners.get(type) ?? [])]) fn(event); };
  const traverse = (n) => setTimeout(() => {
    const target = Math.max(0, Math.min(entries.length - 1, index + n));
    if (target === index) return;
    const from = entries[index].url;
    index = target;
    const { state, url: to } = entries[index];
    if (to === from) fire(POP_EVENT, { detail: state }); else fire("popstate", { state });
  }, 0);
  const host = {
    location: { get href() { return entries[index].url; } },
    history: {
      get state() { return entries[index].state; },
      pushState(state, _title, next) { entries.splice(index + 1); entries.push({ state: structuredClone(state), url: next ?? entries[index].url }); index += 1; },
      go: traverse,
    },
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
  };
  return {
    host,
    get index() { return index; },
    get length() { return entries.length; },
    get state() { return entries[index].state; },
    get url() { return entries[index].url; },
    /** 사람이 누르는 뒤로·앞으로 */
    back: async () => { traverse(-1); await tick(); await tick(); },
    forward: async () => { traverse(1); await tick(); await tick(); },
    /** 화면 안 이동(라우터가 새 주소로 push) */
    navigate(next) { entries.splice(index + 1); entries.push({ state: { __vinext: next }, url: next }); index += 1; },
    entries,
  };
}

test("창을 열면 같은 주소로 한 칸(앱 라우터 state 는 그대로 복사) → 뒤로 = 그 창만 닫힘, 쪽은 그대로", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  let closed = 0;
  stack.open(() => { closed += 1; });
  assert.equal(win.length, 2);
  assert.equal(win.url, "https://robom.test/today/");
  assert.equal(win.state.__vinext_scrollY, 0, "라우터가 넣은 값을 지우지 않음");
  assert.equal(win.state[LAYER_MARK].depth, 1);
  await win.back();
  assert.equal(closed, 1);
  assert.equal(win.index, 0);
  assert.equal(win.url, "https://robom.test/today/");
  assert.equal(stack.depth(), 0);
  stack.dispose();
});

test("✕·바깥·Esc 로 닫으면 쌓은 칸을 되돌린다 → 다음 뒤로는 이전 쪽", async () => {
  const win = fakeHost("https://robom.test/races/");
  win.navigate("https://robom.test/today/");
  const stack = createBackStack(win.host);
  let closed = 0;
  const release = stack.open(() => { closed += 1; });
  assert.equal(win.index, 2);
  release(); // ✕
  await tick(); await tick();
  assert.equal(closed, 0, "✕ 로 닫힌 창의 닫기를 다시 부르지 않음");
  assert.equal(win.index, 1, "쌓은 칸을 되돌림");
  assert.equal(win.state?.[LAYER_MARK], undefined);
  await win.back();
  assert.equal(win.url, "https://robom.test/races/", "뒤로 한 번에 이전 쪽");
  stack.dispose();
});

test("앞으로 가기로 닫힌 창의 칸(유령 칸)에 오면 곧바로 되돌린다", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  let closed = 0;
  const release = stack.open(() => { closed += 1; });
  release();
  await tick(); await tick();
  assert.equal(win.index, 0);
  await win.forward(); // 유령 칸으로
  await tick(); await tick();
  assert.equal(win.index, 0, "유령 칸에 머무르지 않음");
  assert.equal(closed, 0);
  assert.equal(stack.depth(), 0);
  stack.dispose();
});

test("여러 겹: 뒤로는 위에서부터 하나씩", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  const closed = [];
  stack.open(() => closed.push("아래"));
  stack.open(() => closed.push("위"));
  assert.equal(win.length, 3);
  await win.back();
  assert.deepEqual(closed, ["위"]);
  assert.equal(stack.depth(), 1);
  await win.back();
  assert.deepEqual(closed, ["위", "아래"]);
  assert.equal(win.index, 0);
  stack.dispose();
});

test("같은 순간 A 를 닫고 B 를 열면(전체 → 찾기) A 의 칸을 B 가 물려받는다 — 칸이 늘지 않음", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  const closed = [];
  const releaseA = stack.open(() => closed.push("A"));
  releaseA();
  stack.open(() => closed.push("B"));
  await tick(); await tick();
  assert.equal(win.length, 2);
  assert.equal(win.index, 1);
  await win.back();
  assert.deepEqual(closed, ["B"]);
  assert.equal(win.index, 0);
  stack.dispose();
});

test("✕ 로 닫은 되돌리기가 아직 가는 중에 새 창을 열면(고르고 곧바로 다시 열기) 늦게 온 되돌리기가 새 창을 닫지 않는다", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  const closed = [];
  const releaseA = stack.open(() => closed.push("A"));
  releaseA(); // ✕ → 마이크로태스크에서 history.go(-1) — popstate 는 그 뒤 작업에서 온다
  await Promise.resolve();
  assert.equal(win.index, 1, "되돌리기가 아직 안 끝남");
  stack.open(() => closed.push("B"));
  assert.equal(stack.depth(), 1);
  await tick(); await tick();
  assert.deepEqual(closed, [], "늦게 온 되돌리기가 새 창 B 를 닫지 않음");
  assert.equal(stack.depth(), 1);
  assert.equal(win.length, 2, "A 칸은 되돌리고 B 칸 하나만 쌓음");
  assert.equal(win.index, 1);
  assert.equal(win.state[LAYER_MARK].depth, 1);
  await win.back();
  assert.deepEqual(closed, ["B"], "뒤로 = B 닫힘");
  assert.equal(win.index, 0);
  assert.equal(stack.depth(), 0);
  stack.dispose();
});

test("✕ · Esc 로 닫은 직후엔 칸 표시가 남고, 되돌리기가 끝나야 사라진다 — e2e settled(새로 고침 · 다른 쪽 가기 전)가 기다리는 신호", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  const release = stack.open(() => {});
  release();
  assert.equal(win.state[LAYER_MARK].depth, 1, "닫은 그 순간: 아직 창의 칸(되돌리기 전)");
  await Promise.resolve();
  assert.equal(win.state[LAYER_MARK].depth, 1, "history.go 를 불렀어도 끝나기 전엔 그대로 — 이때 새로 고치면 유령 칸에서 시작");
  await tick(); await tick();
  assert.equal(win.state?.[LAYER_MARK], undefined, "되돌리기가 끝나면 표시 없음 = 닫기 끝");
  assert.equal(win.index, 0);
  stack.dispose();
});

test("되돌리기를 기다리던 새 창이 칸을 쌓기 전에 닫히면 되돌릴 칸이 없다(쪽을 떠나지 않음)", async () => {
  const win = fakeHost("https://robom.test/races/");
  win.navigate("https://robom.test/today/");
  const stack = createBackStack(win.host);
  const releaseA = stack.open(() => {});
  releaseA();
  await Promise.resolve();
  const releaseB = stack.open(() => {});
  releaseB();
  await tick(); await tick(); await tick();
  assert.equal(win.index, 1, "A 칸만 되돌리고 쪽은 그대로");
  assert.equal(win.url, "https://robom.test/today/");
  assert.equal(win.state?.[LAYER_MARK], undefined);
  assert.equal(stack.depth(), 0);
  stack.dispose();
});

test("아래 창이 먼저 사라지면(부모가 닫힘) 위 창을 닫을 때 두 칸을 함께 되돌린다", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  const releaseA = stack.open(() => {});
  const releaseB = stack.open(() => {});
  releaseA();
  await tick(); await tick();
  assert.equal(win.index, 2, "위 창이 열려 있는 동안은 그대로");
  releaseB();
  await tick(); await tick();
  assert.equal(win.index, 0);
  stack.dispose();
});

test("창이 열린 채 화면 안 이동으로 주소가 바뀌면 되돌리지 않는다(쪽을 떠나게 하지 않음)", async () => {
  const win = fakeHost();
  const stack = createBackStack(win.host);
  const release = stack.open(() => {});
  win.navigate("https://robom.test/races/");
  release();
  await tick(); await tick();
  assert.equal(win.url, "https://robom.test/races/");
  stack.dispose();
});

test("창을 연 채 새로 고친 쪽(예전 칸에서 시작)은 그 칸을 되돌린다", async () => {
  const win = fakeHost();
  win.host.history.pushState({ [LAYER_MARK]: { doc: "old", depth: 1 } }, "", win.url);
  const stack = createBackStack(win.host);
  await tick(); await tick();
  assert.equal(win.index, 0);
  stack.dispose();
});

test("app/layout HASH_NAV_GUARD: 같은 주소 칸으로 오가면 라우터에 안 넘기고 robom:pop 을 쏜다 · 해시가 같으면 스크롤도 안 함", async () => {
  const source = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const guard = source.match(/const HASH_NAV_GUARD = `([^`]+)`/)[1];
  const listeners = {};
  const location = { pathname: "/today/", search: "", hash: "" };
  const fired = [];
  let scrolled = 0;
  const win = {
    location,
    history: { pushState() {}, replaceState() {} },
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    dispatchEvent(event) { fired.push(event); },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    document: { getElementById: () => ({ scrollIntoView() { scrolled += 1; } }) },
    decodeURIComponent,
  };
  vm.runInNewContext(guard, win);
  const pop = (state) => { let stopped = false; listeners.popstate[0]({ state, stopImmediatePropagation() { stopped = true; } }); return stopped; };
  assert.equal(pop({ [LAYER_MARK]: { doc: "x", depth: 1 } }), true, "같은 주소: 라우터에 안 넘김");
  assert.equal(fired.at(-1).type, POP_EVENT);
  assert.equal(fired.at(-1).detail[LAYER_MARK].depth, 1);
  assert.equal(scrolled, 0, "주소가 완전히 같으면 스크롤 안 함");
  location.hash = "#races";
  assert.equal(pop(null), true);
  assert.equal(scrolled, 1, "# 만 바뀌면 그 자리로 스크롤(전과 같음)");
  location.pathname = "/races/";
  const before = fired.length;
  assert.equal(pop(null), false, "주소가 바뀌면 라우터에 넘김");
  assert.equal(fired.length, before, "그때는 robom:pop 을 쏘지 않음(창 관리자는 popstate 로 들음)");
});

test("공용 창 부품에 기본으로 붙어 있다(화면 묶음이 따로 만들지 않게)", async () => {
  for (const file of ["../components/ui/ds/Sheet.tsx", "../components/ui/Modal.tsx", "../components/shell/ShellOverlays.tsx"]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /useBackClose\(/, `${file} 에 뒤로 = 닫기가 없음`);
  }
});

test("창을 닫으며 다른 쪽으로 떠나는 중이면(beforeunload · navigate) 되돌리지 않는다 — 떠나는 이동을 끊지 않음", async () => {
  for (const how of ["beforeunload", "navigate"]) {
    const win = fakeHost("https://robom.test/meet/chat/");
    const navListeners = new Set();
    win.host.navigation = { addEventListener: (_t, fn) => navListeners.add(fn), removeEventListener: (_t, fn) => navListeners.delete(fn) };
    const fires = { beforeunload: [] };
    const add = win.host.addEventListener;
    win.host.addEventListener = (type, fn) => { if (type === "beforeunload") fires.beforeunload.push(fn); add(type, fn); };
    const stack = createBackStack(win.host);
    const close = stack.open(() => {});
    assert.equal(win.length, 2);
    // 크루방 만들기: 버튼 안에서 location.assign(방 주소) → 그 뒤 창이 닫힘
    if (how === "beforeunload") for (const fn of fires.beforeunload) fn(new Event("beforeunload"));
    else for (const fn of navListeners) fn(Object.assign(new Event("navigate"), { navigationType: "push", destination: { url: "https://robom.test/meet/chat/room/x/" } }));
    close();
    await tick(); await tick();
    assert.equal(win.index, 1, `${how}: 떠나는 중엔 history.go 하지 않음`);
    stack.dispose();
  }
});

test("내려받기 navigate(downloadRequest 있음 · 그림 저장)는 떠남이 아님 → 닫으면 되돌림", async () => {
  const win = fakeHost("https://robom.test/log/");
  const navListeners = new Set();
  win.host.navigation = { addEventListener: (_t, fn) => navListeners.add(fn), removeEventListener: (_t, fn) => navListeners.delete(fn) };
  const stack = createBackStack(win.host);
  const close = stack.open(() => {});
  assert.equal(win.length, 2);
  for (const fn of navListeners) fn(Object.assign(new Event("navigate"), { navigationType: "push", destination: { url: "blob:https://robom.test/1234" }, downloadRequest: "robom-2026-12-12-run.png" }));
  close();
  await tick(); await tick();
  assert.equal(win.index, 0, "내려받기 뒤 ✕ · Esc 로 닫아도 쌓은 칸을 되돌림(유령 칸 없음)");
  stack.dispose();
});

test("같은 주소 navigate(우리 칸 쌓기)는 떠나는 것으로 보지 않는다", async () => {
  const win = fakeHost();
  const navListeners = new Set();
  win.host.navigation = { addEventListener: (_t, fn) => navListeners.add(fn), removeEventListener: (_t, fn) => navListeners.delete(fn) };
  const stack = createBackStack(win.host);
  const close = stack.open(() => {});
  for (const fn of navListeners) fn(Object.assign(new Event("navigate"), { navigationType: "push", destination: { url: win.url } }));
  close();
  await tick(); await tick();
  assert.equal(win.index, 0, "✕ 로 닫으면 쌓은 칸을 되돌림");
  stack.dispose();
});
