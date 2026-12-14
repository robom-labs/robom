// 그리기 전 누름 살리기(lib/early-tap-script.ts · lib/early-tap.ts): 기록 상세 [공유 카드 만들기]는 React 가 붙기 전에 눌러도 열린다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("쪽 스크립트: 붙기 전(__robomTapReady 없음) data-early-tap 누름만 이름으로 적는다", async () => {
  const { EARLY_TAP_SCRIPT } = await import("../lib/early-tap-script.ts");
  let listener = null;
  const document = { addEventListener: (type, fn, capture) => { assert.equal(type, "click"); assert.equal(capture, true); listener = fn; } };
  const window = {};
  new Function("window", "document", EARLY_TAP_SCRIPT)(window, document);
  const button = { getAttribute: () => "share", closest: (sel) => (sel === "[data-early-tap]" ? button : null) };
  const other = { closest: () => null };
  listener({ target: other });
  listener({ target: button });
  listener({ target: button });
  assert.deepEqual(window.__robomTaps, ["share"], "한 번만");
  window.__robomTapReady = true;
  window.__robomTaps.length = 0;
  listener({ target: button });
  assert.deepEqual(window.__robomTaps, [], "붙은 뒤에는 적지 않음(React 가 받음)");
});

test("기록 상세: 쪽 HTML 에 스크립트 · 공유 단추 둘 다 data-early-tap · 화면이 붙으면 다시 누름", () => {
  assert.match(read("app/log/[id]/page.tsx"), /<script dangerouslySetInnerHTML=\{\{ __html: EARLY_TAP_SCRIPT \}\} \/>/);
  const view = read("app/log/[id]/RunDetailView.tsx");
  assert.equal(view.match(/onClick=\{\(\) => setShare\(true\)\} aria-haspopup="dialog" data-early-tap="share"/g)?.length, 2);
  assert.match(view, /useEarlyTap\(\["share"\]\)/);
  assert.match(read("lib/early-tap.ts"), /^"use client";/);
});
