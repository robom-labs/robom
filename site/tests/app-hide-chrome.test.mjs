// 로봄 앱 웹 화면(UA 에 RobomApp/)에서는 사이트 왼쪽 메뉴 줄과 휴대폰으로 보내기·앱 받기(QR)를 숨긴다.
// app/layout.tsx 머리 인라인 스크립트가 <html data-robom-app="1"> 을 달고, styles/shell.css 끝 규칙이 숨긴다. 보통 브라우저는 그대로.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";
import vm from "node:vm";

register("./support/ts-resolve.mjs", import.meta.url);
const { APP_UA } = await import("../lib/auth/app-handoff.ts");

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const layout = read("app/layout.tsx");
const shell = read("styles/shell.css");
const overlayButton = read("components/shell/OverlayButton.tsx");

const APP = "Mozilla/5.0 (Linux; Android 14; SM-X710N; wv) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 RobomApp/1";
const CHROME = "Mozilla/5.0 (Linux; Android 14; SM-X710N) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";

/** layout.tsx 의 APP_FLAG 템플릿을 그대로 꺼내 ${APP_UA} 를 채운 뒤, 가짜 navigator·document 로 돌린다. */
function runFlag(userAgent) {
  const m = layout.match(/export const APP_FLAG = `([^`]*)`;/);
  assert.ok(m, "APP_FLAG 템플릿");
  const code = m[1].replace("${APP_UA}", String(APP_UA));
  assert.ok(!code.includes("${"), "채우지 않은 자리 없음");
  const documentElement = { dataset: {} };
  vm.runInNewContext(code, { navigator: { userAgent }, document: { documentElement } });
  return documentElement.dataset;
}

test("판별 정규식은 기존 APP_UA 와 같다", () => {
  assert.equal(String(APP_UA), String(/\bRobomApp\/\d/));
  assert.match(layout, /import \{ APP_UA \} from "@\/lib\/auth\/app-handoff";/);
  assert.match(layout, /\$\{APP_UA\}\.test\(navigator\.userAgent\)/);
});

test("앱 UA 면 html 에 data-robom-app 을 달고, 보통 브라우저는 안 단다", () => {
  assert.equal(runFlag(APP).robomApp, "1");
  assert.equal(runFlag("RobomApp/0.24.0").robomApp, "1");
  assert.equal(runFlag(CHROME).robomApp, undefined);
  assert.equal(runFlag("NotRobomApp/1").robomApp, undefined);
  assert.equal(runFlag("RobomApp/x").robomApp, undefined);
});

test("인라인 스크립트는 머리에서 다른 스크립트보다 먼저 돈다(첫 그림 전 깜빡임 없음)", () => {
  const head = layout.slice(layout.indexOf("<head>"), layout.indexOf("</head>"));
  const at = head.indexOf("__html: APP_FLAG");
  assert.ok(at > 0, "head 안 APP_FLAG");
  assert.ok(at < head.indexOf("__html: RSC_CHUNKS_EARLY"), "RSC 줄보다 앞");
  assert.match(layout, /<html lang="ko" suppressHydrationWarning>/);
});

test("OverlayButton 과 앱 받기 링크가 data-overlay 를 단다", () => {
  assert.match(overlayButton, /<button type="button" data-overlay=\{overlay\} onClick=\{\(\) => openOverlay\(overlay\)\} \{\.\.\.rest\}>/);
  assert.match(overlayButton, /data-overlay="phone"\s*\n\s*href=\{PLAY_URL\}/);
  assert.match(read("app/log/[id]/RunDetailView.tsx"), /data-overlay="phone" onClick=\{send\}>휴대폰으로 보내기</);
});

test("CSS: 앱일 때만 왼쪽 메뉴 줄·보내기 버튼을 숨기고 본문을 왼쪽 끝까지", () => {
  assert.match(shell, /^html\[data-robom-app\] \.sh-side \{ display: none; \}$/m);
  assert.match(shell, /^html\[data-robom-app\] \.sh-main \{ margin-left: 0; \}$/m);
  const hide = shell.match(/^(html\[data-robom-app\] \[data-overlay="phone"\][^{]*)\{ display: none !important; \}$/m);
  assert.ok(hide, "보내기 숨김 규칙");
  for (const sel of ['[data-overlay="phone"]', ".rd-phone", ".plan-send-note"]) assert.ok(hide[1].includes(`html[data-robom-app] ${sel}`), sel);
  // 앱 규칙은 모두 html[data-robom-app] 아래에만 — 다른 overlay(찾기·동네·전체 메뉴)는 숨기지 않는다.
  const appRules = shell.split("\n").filter((line) => line.startsWith("html[data-robom-app]"));
  assert.equal(appRules.length, 3);
  assert.ok(!/data-overlay="(search|region|more|menu)"/.test(shell));
  assert.ok(!/sh-top|sh-tabs/.test(appRules.join("\n")), "위 줄·아래 탭은 건드리지 않음");
});

test("보통 규칙(data 없음)은 그대로: 왼쪽 메뉴 248/76, 768 아래에서만 숨김", () => {
  assert.match(shell, /^\.sh-main \{ margin-left: var\(--side-w\);/m);
  assert.match(shell, /^\.sh-side \{ position: fixed; left: 0; top: 0; bottom: 0; z-index: 40; display: flex;/m);
  assert.match(shell, /@media \(max-width: 1279px\) \{\n  \.sh-main \{ margin-left: var\(--rail-w\); \}\n  \.sh-side \{ width: var\(--rail-w\);/);
  assert.match(shell, /@media \(max-width: 767px\) \{[\s\S]*?\n  \.sh-side \{ display: none; \}/);
  // data-robom-app 없는 규칙이 data-overlay 로 무엇을 숨기지 않는다.
  for (const line of shell.split("\n")) if (line.includes("data-overlay")) assert.ok(line.includes("html[data-robom-app]"), line);
});
