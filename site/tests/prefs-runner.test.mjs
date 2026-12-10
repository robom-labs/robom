// 대개편 0-B: 표시 설정 한 창구(lib/prefs/display)와 내 자료 한 창구(lib/runner) — 12/9 급한 것 4·5.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const display = await import("../lib/prefs/display.ts");

test("거리: km 그대로, 마일 설정이면 mi(10 아래는 소수 한 자리)", () => {
  assert.deepEqual(display.kmParts(4.2), { value: "4.2", unit: "km" });
  assert.deepEqual(display.kmParts(21.0975), { value: "21", unit: "km" });
  assert.deepEqual(display.kmParts(10, { unit: "mile" }), { value: "6.2", unit: "mi" });
  assert.deepEqual(display.kmParts(42.195, { unit: "mile" }), { value: "26", unit: "mi" });
});

test("페이스 글: 1km당 → 마일·시속(범위는 순서 맞춤), 못 읽는 글은 그대로", () => {
  assert.deepEqual(display.paceTextParts("5:00"), { value: "5:00", unit: "/km" });
  assert.deepEqual(display.paceTextParts("5:00", { unit: "mile", pace: "per" }), { value: "8:03", unit: "/mi" });
  assert.deepEqual(display.paceTextParts("6:00~5:00", { unit: "km", pace: "speed" }), { value: "10.0~12.0", unit: "km/h" });
  assert.deepEqual(display.paceTextParts("편하게"), { value: "편하게", unit: "/km" });
});

test("설정 값 읽기: 모르는 값은 기본으로, 예전 주소(components/settings/display-prefs)도 같은 창구", async () => {
  assert.deepEqual(display.parseDisplay('{"unit":"mile","weekStart":"sun","pace":"x"}'), { ...display.DEFAULT_DISPLAY, unit: "mile", weekStart: "sun" });
  assert.deepEqual(display.parseDisplay("깨짐"), display.DEFAULT_DISPLAY);
  const old = await readFile(new URL("../components/settings/display-prefs.ts", import.meta.url), "utf8");
  assert.match(old, /export \* from "@\/lib\/prefs\/display"/);
});

test("예시 러너 파일은 lib/runner 뒤로: 새 화면 파일이 직접 부르면 ESLint 가 막는다(옮기는 중인 파일만 예외 목록)", async () => {
  const config = await readFile(new URL("../eslint.config.mjs", import.meta.url), "utf8");
  assert.match(config, /no-restricted-imports/);
  assert.match(config, /@\/data\/preview-runner/);
  const runner = await readFile(new URL("../lib/runner/index.ts", import.meta.url), "utf8");
  assert.match(runner, /status: "checking"/, "확인 중에는 예시 대신 뼈대");
  const settings = await readFile(new URL("../components/settings/SettingsScreen.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(settings, /data\/preview-runner/, "설정은 useRunner 로(급한 것 4)");
});
