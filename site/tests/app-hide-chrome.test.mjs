// 로봄 앱 웹 화면(UA 에 RobomApp/)에서는 사이트 왼쪽 메뉴 줄과 휴대폰으로 보내기·앱 받기(QR)를 숨긴다.
// app/layout.tsx 머리 인라인 스크립트가 <html data-robom-app="1"> 을 달고, styles/shell.css 끝 규칙이 숨긴다. 보통 브라우저는 그대로.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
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
  for (const sel of ['[data-overlay="phone"]', "[data-app-off]", ".rd-phone", ".plan-send-note"]) assert.ok(hide[1].includes(`html[data-robom-app] ${sel}`), sel);
  // 앱 규칙은 모두 html[data-robom-app] 아래에만 — 다른 overlay(찾기·동네·전체 메뉴)는 숨기지 않는다.
  const appRules = shell.split("\n").filter((line) => line.startsWith("html[data-robom-app]"));
  assert.equal(appRules.length, 5);
  assert.ok(!/data-overlay="(search|region|more|menu)"/.test(shell));
  assert.ok(!/sh-top/.test(appRules.join("\n")), "위 줄은 건드리지 않음");
});

test("CSS: 앱일 때만 사이트 아래 탭을 숨기고 탭 몫 여백(--tabs-h)을 0 으로", () => {
  assert.match(shell, /^html\[data-robom-app\] \.sh-tabs \{ display: none; \}$/m);
  assert.match(shell, /^html\[data-robom-app\] \{ --tabs-h: 0px; \}$/m);
  // 아래 여백은 --tabs-h 로만 잡는다: 휴대폰 폭 본문 아래 여백과 아래 탭 높이 모두 그 값을 쓴다.
  assert.match(shell, /@media \(max-width: 767px\) \{\n  :root \{ --top-h: 56px; --tabs-h: 66px; \}\n  \.sh-side \{ display: none; \}\n  \.sh-main \{ margin-left: 0; padding-bottom: calc\(var\(--tabs-h\) \+ env\(safe-area-inset-bottom, 0px\)\); \}/);
  assert.match(shell, /\n  \.sh-tabs \{ position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; display: grid;/);
  // html[data-robom-app](특정도 0,1,1)이 :root(0,1,0)보다 세서 휴대폰 폭 --tabs-h: 66px 을 이긴다. 다른 곳은 --tabs-h 를 다시 정하지 않는다.
  const css = ["app", "components", "styles"].flatMap((dir) => readdirSync(new URL(dir + "/", root), { recursive: true }).filter((f) => f.endsWith(".css")).map((f) => `${dir}/${f}`));
  const setters = css.filter((f) => /--tabs-h\s*:/.test(read(f))).sort();
  assert.deepEqual(setters, ["styles/shell.css", "styles/tokens.css"]);
  assert.equal(read("styles/shell.css").match(/--tabs-h\s*:/g).length, 2);
});

test("보통 규칙(data 없음)은 그대로: 왼쪽 메뉴 248/76(76 = 768–1439), 768 아래에서만 숨김", () => {
  assert.match(shell, /^\.sh-main \{ margin-left: var\(--side-w\);/m);
  assert.match(shell, /^\.sh-side \{ position: fixed; left: 0; top: 0; bottom: 0; z-index: 40; display: flex;/m);
  // ⑱-15: 아이콘 줄은 태블릿 세로·가로 768–1439(PC 왼쪽 메뉴는 1440 부터).
  assert.match(shell, /@media \(max-width: 1439px\) \{\n  \.sh-main \{ margin-left: var\(--rail-w\); \}\n  \.sh-side \{ width: var\(--rail-w\);/);
  assert.match(shell, /@media \(max-width: 767px\) \{[\s\S]*?\n  \.sh-side \{ display: none; \}/);
  // data-robom-app 없는 규칙이 data-overlay 로 무엇을 숨기지 않는다.
  for (const line of shell.split("\n")) if (line.includes("data-overlay")) assert.ok(line.includes("html[data-robom-app]"), line);
});

test("앱 안에서는 '앱으로 가라'는 QR·앱 받기·Play 링크가 하나도 없다(소스 훑기)", () => {
  // 앱으로 넘기는 것을 그리는 줄을 모두 찾아, 각각 숨김 표시가 있거나 앱일 때 안 그리도록 막혔는지 본다. 새 줄이 생기면 여기서 걸린다.
  const PATTERN = String.raw`openOverlay\("phone"\)|overlay="phone"|<AppLink|href=\{PLAY_URL\}|INSTALL_QR_SRC|openQr\(|onQr\(`;
  const out = execFileSync("git", ["grep", "-n", "-E", PATTERN, "--", "app/*.tsx", "components/*.tsx"], { cwd: new URL(".", root), encoding: "utf8" });
  const hits = out.split("\n").filter(Boolean).filter((line) => !/^[^:]+:\d+:\s*(\/\/|\/\*|\{\/\*|import )/.test(line));
  /** 줄마다 왜 앱 안에서 안 보이는지. 값: 줄에 있어야 하는 글(정규식). */
  const OK = [
    [/overlay="phone"/, "OverlayButton → data-overlay=\"phone\" → CSS 숨김"],
    [/data-overlay="phone"/, "직접 단 data-overlay=\"phone\" → CSS 숨김"],
    [/<AppLink/, "AppLink → data-overlay=\"phone\" → CSS 숨김"],
    [/^components\/shell\/OverlayButton\.tsx:/, "AppLink 정의(위 data-overlay)"],
    [/^components\/shell\/ShellOverlays\.tsx:\d+:.*(INSTALL_QR_SRC|href=\{PLAY_URL\}>Google Play 열기)/, "휴대폰 QR 창 안쪽 — 여는 버튼이 모두 숨음"],
    [/^components\/settings\/AppQrModal\.tsx:/, "설정 QR 창 안쪽 — 여는 버튼은 앱이면 안 그림"],
    [/^components\/welcome\/AppStep\.tsx:/, "가입 마지막 단계 QR·Play 칸 — data-app-off"],
    [/^components\/settings\/SettingsScreen\.tsx:\d+:.*<ConnectList onQr=/, "ConnectList 가 앱이면 onQr 을 안 부름(기록 화면이 지워진 뒤 ConnectList 는 설정에서만 그림)"],
    [/^app\/log\/\[id\]\/RunDetailView\.tsx:\d+:\s*const send = /, "보내기 버튼(data-overlay=\"phone\")만 부름"],
    [/^components\/insights\/ConnectList\.tsx:\d+:\s*(else actions = on \? null : <button|actions = app \? null : <button)/, "앱이면 다리 버튼 또는 없음"],
    // ㉒ §65-3(#262) 의 정한 줄 "actions = PREMIUM_VISIBLE ? <button … : null;" — 앱 막기는 바로 다음 줄 if (app) actions = null(아래에서 확인).
    [/^components\/insights\/ConnectList\.tsx:\d+:\s*actions = PREMIUM_VISIBLE \? <button[^\n]*onQr\("가민 연결 · 열리면 알림"/, "paid 일 때만 · 앱이면 바로 아래 줄에서 없음"],
    [/^components\/settings\/SettingsScreen\.tsx:\d+:.*(\{!app && <button|^\S+\s*: <button|\{!app && <Panel k="export")/, "앱이면 안 그림"],
    [/^components\/settings\/SettingsScreen\.tsx:\d+:\s+: <button[^\n]*openQr\("앱에서 프로필 고치기"/, "앱이면 /account/ 링크"],
  ];
  assert.ok(hits.length >= 20, `훑은 줄 ${hits.length}`);
  for (const line of hits) assert.ok(OK.some(([re]) => re.test(line)), `앱 안에서 보일 수 있는 앱 넘기기: ${line}`);
  // 손으로 막은 곳은 지금 그대로인지.
  const read2 = (path) => readFileSync(new URL(path, root), "utf8");
  assert.match(read2("components/settings/SettingsScreen.tsx"), /head=\{<><InApp \/>\{!app && <button[^\n]*openQr\("앱에서 알림 정하기"/);
  assert.match(read2("components/insights/ConnectList.tsx"), /actions = PREMIUM_VISIBLE \? <button[^\n]*onQr\("가민 연결 · 열리면 알림"[^\n]*: null;\n\s*if \(app\) actions = null;\n/, "가민 [열리면 알림]: 앱이면 바로 다음 줄에서 없앰");
  assert.match(read2("components/insights/ConnectList.tsx"), /\{\(actions \|\| !app\) && <div className="st-row-v">\{actions\}<\/div>\}/, "앱 안 빈 칸 없음 · 보통 브라우저는 전과 같음");
  assert.match(read2("components/welcome/AppStep.tsx"), /<div className="wc-phone" data-app-off="">/);
  const sheet = read2("components/shell/ShellOverlays.tsx");
  assert.match(sheet, /<a href=\{PLAY_URL\} target="_blank" rel="noopener noreferrer" data-overlay="phone">/);
  // ⑲ 62-2: 앱 틀 "전체" 시트(작은 줄 [앱 받기] 단추)는 "나"로 합쳐 없앴다 — 남은 공개 메뉴의 Play 링크만 위 줄.
  assert.doesNotMatch(sheet, /openOverlay\("phone"\)/, "겹창 모음에 QR 여는 단추 없음");
});

// ── 앱 안 메뉴로 가는 길(폭마다 정확히 하나) ──
// shell.css · me-hub.css 를 규칙 단위로 읽어, 폭(min/max-width)과 앱 여부(html[data-robom-app])마다 그 요소의 display 를 셈한다.
// 같은 요소 규칙끼리는 더 센 선택자(html[…] 앞붙임) → 나중 규칙이 이긴다. 높이 · 포인터 같은 다른 조건이 걸린 규칙이 이 요소들에 있으면 셈이 틀릴 수 있어 실패로 본다.
function cssRules(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  const stack = [];
  let buf = "";
  for (let index = 0; index < clean.length; index += 1) {
    const ch = clean[index];
    if (ch === "{") {
      const head = buf.trim();
      buf = "";
      if (head.startsWith("@")) { stack.push(head); continue; }
      const end = clean.indexOf("}", index);
      out.push({ media: [...stack], selectors: head.split(",").map((sel) => sel.trim()), body: clean.slice(index + 1, end) });
      index = end;
    } else if (ch === "}") { stack.pop(); buf = ""; }
    else buf += ch;
  }
  return out;
}
function mediaFits(media, width) {
  for (const head of media) {
    if (head.startsWith("@supports")) continue;
    if (!head.startsWith("@media")) return false;
    const cond = head.slice(6).trim();
    const parts = cond.split(/\s+and\s+/);
    for (const part of parts) {
      const m = part.match(/^\((min|max)-width: (\d+)px\)$/);
      if (!m) return "other";
      if (m[1] === "min" ? width < Number(m[2]) : width > Number(m[2])) return false;
    }
  }
  return true;
}
const SHOW_CSS = cssRules(`${shell}\n${read("components/me/me-hub.css")}`);
function displayOf(target, width, app) {
  let best = null;
  for (const rule of SHOW_CSS) {
    for (const sel of rule.selectors) {
      const rank = sel === target ? 1 : sel === `html[data-robom-app] ${target}` ? (app ? 2 : 0) : sel === `html:not([data-robom-app]) ${target}` ? (app ? 0 : 2) : 0;
      if (!rank) continue;
      const display = [...rule.body.matchAll(/(?:^|;)\s*display:\s*([^;!]+)/g)].map((m) => m[1].trim()).pop();
      if (!display) continue;
      const fits = mediaFits(rule.media, width);
      assert.notEqual(fits, "other", `${target}: 폭 말고 다른 조건이 걸린 display 규칙(${rule.media.join(" / ")})`);
      if (fits && (!best || rank >= best.rank)) best = { rank, display };
    }
  }
  return best?.display ?? null;
}

test("앱 안: 폭마다(390 · 768 · 1024 · 1440) 메뉴로 가는 길이 정확히 하나 = 윗줄 프로필 → \"나\"(MeHub) · 앱 바깥 배치는 그대로", () => {
  const WAYS = [".sh-side", ".sh-tabs", ".sh-me"];
  for (const width of [390, 768, 1024, 1440]) {
    const app = WAYS.filter((sel) => { const d = displayOf(sel, width, true); assert.ok(d, `${sel} ${width} 규칙 있음`); return d !== "none"; });
    assert.deepEqual(app, [".sh-me"], `앱 ${width}: 메뉴로 가는 길 ${JSON.stringify(app)}`);
    assert.notEqual(displayOf(".me-hub", width, true), "none", `앱 ${width}: 프로필이 여는 "나" 전체 메뉴가 보임`);
    // 앱 바깥(보통 브라우저): 폰 = 아래 탭 + 프로필(⑲ 62-2), 태블릿 · PC = 왼쪽 메뉴(레일 · 13줄)만 · 프로필 · "나" 화면 숨김(바뀌지 않음).
    const web = WAYS.filter((sel) => displayOf(sel, width, false) !== "none");
    assert.deepEqual(web, width < 768 ? [".sh-tabs", ".sh-me"] : [".sh-side"], `웹 ${width}: ${JSON.stringify(web)}`);
    assert.equal(displayOf(".me-hub", width, false) === "none", width >= 768, `웹 ${width}: "나" 화면은 폰에서만`);
  }
});
