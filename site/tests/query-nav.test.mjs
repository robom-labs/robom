// 틀: 같은 경로에서 ? 만 다른 칸으로 뒤로·앞으로 → 라우터(.rsc 요청)에 넘기지 않는다(app/layout.tsx HASH_NAV_GUARD · lib/query-nav.ts).
// 다루는 화면이 있으면 "robom:query-nav", 없으면 location.reload(). 다른 경로 · # 만 다름은 전과 같다.
// 진짜 브라우저 확인은 scripts/e2e-page-hash.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const { subscribeQueryNav, QUERY_NAV_EVENT, QUERY_NAV_MARK } = await import("../lib/query-nav.ts");
const { POP_EVENT } = await import("../lib/back-close.ts");

const source = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
const GUARD = source.match(/const HASH_NAV_GUARD = `([^`]+)`/)[1];

/**
 * 가짜 창에 guard 를 돌린다. 진짜 브라우저처럼 window 의 popstate 듣기를 capture 먼저(붙인 차례), 다음 보통 단계(붙인 차례)로 부르고
 * stopImmediatePropagation 이면 멈춘다. 라우터(vinext)는 guard 뒤에 붙은 보통 단계 듣기 = router 로 센다.
 */
function guardedWindow(path = "/races/", search = "") {
  const location = { pathname: path, search, hash: "", reloads: 0, reload() { this.reloads += 1; } };
  const capture = [];
  const bubble = [];
  const fired = [];
  const others = {};
  let scrolled = 0;
  const win = {
    location,
    history: { pushState() {}, replaceState() {} },
    addEventListener(type, fn, useCapture) {
      if (type === "popstate") (useCapture ? capture : bubble).push(fn);
      else (others[type] ??= []).push(fn);
    },
    removeEventListener(type, fn) { const list = others[type]; const at = list ? list.indexOf(fn) : -1; if (at >= 0) list.splice(at, 1); },
    dispatchEvent(event) { fired.push(event); for (const fn of [...(others[event.type] ?? [])]) fn(event); },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    document: { getElementById: () => ({ scrollIntoView() { scrolled += 1; } }) },
    decodeURIComponent,
  };
  win.window = win;
  vm.runInNewContext(GUARD, win);
  const router = [];
  win.addEventListener("popstate", (event) => router.push(event.state), false); // vinext 는 guard(머리 스크립트) 뒤에 붙는다
  return {
    win,
    fired,
    router,
    get scrolled() { return scrolled; },
    /** 주소를 바꾸고(브라우저가 칸을 옮긴 뒤) popstate 를 보낸다. 라우터까지 갔는지 돌려준다. */
    pop(next, state = null, extraCapture = null) {
      Object.assign(location, { search: "", hash: "", ...next });
      const event = { state, stopped: false, stopImmediatePropagation() { this.stopped = true; } };
      const before = router.length;
      for (const fn of [...capture, ...(extraCapture ? [extraCapture] : []), ...bubble]) { fn(event); if (event.stopped) break; }
      return router.length > before;
    },
    /** pushState 로 칸을 쌓은 것처럼(guard 가 지금 주소를 다시 안다). */
    push(next) { Object.assign(location, { search: "", hash: "", ...next }); win.history.pushState(null, "", ""); },
  };
}

test("lib/query-nav 이름이 layout guard 와 같다", () => {
  assert.equal(QUERY_NAV_EVENT, "robom:query-nav");
  assert.ok(GUARD.includes(`"${QUERY_NAV_EVENT}"`), "guard 가 robom:query-nav 를 쏜다");
  assert.ok(GUARD.includes(`window.${QUERY_NAV_MARK}`), "guard 가 window.__robomQueryNav 표시를 읽는다");
  assert.ok(GUARD.includes(`"${POP_EVENT}"`));
});

test("같은 경로 · ? 만 다름 · 다루는 화면 있음 → 라우터에 안 넘기고 robom:pop · robom:query-nav, 새로 읽지 않음", () => {
  const w = guardedWindow("/races/");
  const got = [];
  const stop = subscribeQueryNav((detail) => got.push(detail), w.win);
  assert.equal(w.win[QUERY_NAV_MARK]["/races/"], 1, "구독하면 그 경로에 표시");
  w.push({ pathname: "/races/", search: "?m=3" });
  assert.equal(w.pop({ pathname: "/races/", search: "" }, { a: 1 }), false, "뒤로: 라우터(.rsc)로 안 감");
  assert.equal(w.win.location.reloads, 0);
  assert.deepEqual(w.fired.map((e) => e.type), [POP_EVENT, QUERY_NAV_EVENT], "창 관리자(robom:pop) 다음 화면(robom:query-nav)");
  assert.deepEqual(JSON.parse(JSON.stringify(got)), [{ state: { a: 1 }, from: "/races/?m=3", to: "/races/" }], "guard 안(다른 realm)에서 만든 값이라 JSON 으로 견줌");
  assert.equal(w.pop({ pathname: "/races/", search: "?m=3", hash: "#x" }), false, "앞으로도 같음");
  assert.equal(got.at(-1).from, "/races/");
  assert.equal(got.at(-1).to, "/races/?m=3#x");
  assert.equal(w.scrolled, 0, "? 칸에서는 틀이 스크롤하지 않음(화면 몫)");
  stop();
  stop(); // 두 번 불러도 한 번만 뗀다
  assert.equal(w.win[QUERY_NAV_MARK]["/races/"], undefined, "그만 들으면 표시도 뗌");
});

test("같은 경로 · ? 만 다름 · 다루는 화면 없음 → 라우터에 안 넘기고 location.reload()(404 없이 지금과 같은 새로 읽기)", () => {
  const w = guardedWindow("/log/");
  w.push({ pathname: "/log/", search: "?m=2026-09" });
  assert.equal(w.pop({ pathname: "/log/" }), false);
  assert.equal(w.win.location.reloads, 1);
  assert.deepEqual(w.fired, [], "새로 읽을 때는 이벤트를 쏘지 않음");
  // 다른 경로(/races/)를 다루는 표시는 이 경로에 쓰이지 않는다.
  w.win[QUERY_NAV_MARK] = { "/races/": 1 };
  assert.equal(w.pop({ pathname: "/log/", search: "?m=2026-09" }), false);
  assert.equal(w.win.location.reloads, 2);
  assert.deepEqual(w.fired, []);
});

test("다른 경로로 가는 popstate 는 그대로 라우터에 넘긴다(이벤트 · 새로 읽기 없음)", () => {
  const w = guardedWindow("/races/");
  const stop = subscribeQueryNav(() => {}, w.win);
  w.push({ pathname: "/races/", search: "?m=3" });
  assert.equal(w.pop({ pathname: "/today/" }), true, "경로가 바뀌면 라우터에 넘김");
  assert.equal(w.pop({ pathname: "/today/", search: "?view=empty" }), false, "그 뒤 /today/ 안의 ? 칸은 막음(/today/ 를 다루는 화면 없음 → 새로 읽기)");
  assert.equal(w.win.location.reloads, 1);
  assert.equal(w.pop({ pathname: "/races/", search: "?m=3" }), true, "다시 경로가 바뀌면 라우터에 넘김");
  assert.deepEqual(w.fired, []);
  stop();
});

test("# 만 다름 · 주소 완전히 같음은 전처럼(capture 에서 막고 robom:pop · # 바뀌면 스크롤)", () => {
  const w = guardedWindow("/places/busan/");
  w.push({ pathname: "/places/busan/", hash: "#main" });
  assert.equal(w.pop({ pathname: "/places/busan/" }), false);
  assert.equal(w.scrolled, 0, "# 가 비면 스크롤할 곳 없음");
  assert.equal(w.pop({ pathname: "/places/busan/", hash: "#main" }), false);
  assert.equal(w.scrolled, 1);
  assert.equal(w.pop({ pathname: "/places/busan/", hash: "#main" }, { __robomLayer: { doc: "d", depth: 1 } }), false, "창 칸(주소 같음)");
  assert.equal(w.scrolled, 1, "주소가 같으면 스크롤 안 함");
  assert.deepEqual(w.fired.map((e) => e.type), [POP_EVENT, POP_EVENT, POP_EVENT]);
  assert.equal(w.win.location.reloads, 0);
});

test("화면 안에서 먼저 막는 capture 듣기(플랜 시작 ?step= 방식)가 있으면 틀은 손대지 않는다", () => {
  const w = guardedWindow("/plan/new/");
  w.push({ pathname: "/plan/new/", search: "?step=2" });
  const own = (event) => { event.stopImmediatePropagation(); };
  assert.equal(w.pop({ pathname: "/plan/new/", search: "?step=1" }, null, own), false);
  assert.equal(w.win.location.reloads, 0, "틀이 새로 읽지 않음");
  assert.deepEqual(w.fired, [], "틀이 이벤트를 쏘지 않음");
  // 그 화면이 안 가져간 칸(?step 없음)은 틀이 막는다.
  assert.equal(w.pop({ pathname: "/plan/new/" }, null, () => {}), false);
  assert.equal(w.win.location.reloads, 1);
});
