import assert from "node:assert/strict";
import test from "node:test";

const { isMissingFile, shouldReopen } = await import("../lib/missing-file.ts");

test("화면 파일을 못 받은 오류만 골라낸다(크롬 · 사파리 · 파이어폭스 · 모양 파일)", () => {
  for (const message of [
    "Failed to fetch dynamically imported module: https://robom.kr/assets/TodayScreen-abc.js",
    "Importing a module script failed.",
    "error loading dynamically imported module: https://robom.kr/assets/a.js",
    "Unable to preload CSS for /assets/a.css",
  ]) assert.equal(isMissingFile(new Error(message)), true, message);
  assert.equal(isMissingFile(new Error("Cannot read properties of undefined (reading 'title')")), false);
  assert.equal(isMissingFile(undefined), false);
});

test("스스로 새로 여는 것은 한 번만이고, 인터넷이 끊겼으면 열지 않는다", () => {
  const error = new Error("Importing a module script failed.");
  assert.equal(shouldReopen(error, { online: true, openedBy: "navigate" }), true);
  assert.equal(shouldReopen(error, { online: true, openedBy: "reload" }), false);
  assert.equal(shouldReopen(error, { online: false, openedBy: "navigate" }), false);
  assert.equal(shouldReopen(new Error("다른 오류"), { online: true, openedBy: "navigate" }), false);
});
