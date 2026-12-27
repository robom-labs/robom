// 움직임 줄이기 뿌리 고침(styles/base.css): 전환 · 움직임 0s.
// 예전 규칙(모든 요소 transition-duration .01ms, 속성 all)은 폭 · 여백 · 칸 나눔 같은 자리 값까지 0.01ms 전환을 걸어,
// 값이 바뀐 첫 프레임에 옛 값이 남았다(e2e 는 늘 reducedMotion "reduce" · webkit 에서 잦음).
// 0s 전환은 아예 시작하지 않아 transitionend 가 오지 않는다 → 그 이벤트를 기다리는 코드가 있으면 멈춘다. 그런 코드가 없는지,
// 있으면 줄임 동작 길(matchMedia reduce)과 시간 초과 대체(setTimeout)를 갖는지 여기서 지킨다.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(SITE, rel), "utf8");
const SKIP = new Set(["node_modules", ".next", "build", "dist", "out", "public", "tests", ".vite", "coverage"]);

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith(".")) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, exts, out);
    else if (exts.some((ext) => name.endsWith(ext))) out.push(full);
  }
  return out;
}
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
/** 줄임 동작(@media reduce) 안의 `*, *::before, *::after` 선언들. */
function rootReduceDecls() {
  const css = stripComments(read("styles/base.css"));
  const block = css.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{([^}]*)\}/);
  assert.ok(block, "base.css: 줄임 동작 공용 규칙(*, *::before, *::after)");
  return new Map(block[1].split(";").map((d) => d.trim()).filter(Boolean).map((d) => {
    const at = d.indexOf(":");
    return [d.slice(0, at).trim(), d.slice(at + 1).trim()];
  }));
}
const isZeroTime = (value) => /^(0|0s|0ms|none)(\s*!important)?$/.test(value.trim());

// transitionend 등 CSS 전환 · 움직임 끝을 기다리는 꼴. WAAPI(.animate · onfinish · finished)는 CSS 줄임 규칙을 받지 않지만 같은 기준으로 본다.
const WAIT = /transitionend|transitionrun|transitionstart|transitioncancel|animationend|animationiteration|animationstart|animationcancel|onTransition(?:End|Run|Start|Cancel)|onAnimation(?:End|Iteration|Start)|getAnimations\s*\(|\.onfinish\b|\.finished\s*\.then|await\s+[\w.]+\.finished\b|\.animate\s*\(/;
const REDUCE = /reducedMotion\s*\(\)|prefers-reduced-motion:\s*reduce/;

// 찾은 곳(origin/next 8e52d8990 · fc2e4d2b, site/ 의 .ts · .tsx · .mjs · .js 전체). WAAPI 날기 둘뿐이고 CSS 이벤트를 기다리는 곳은 0.
const FOUND = {
  "components/plan-day/PlanDay.tsx": "fly(): ghost.animate + onfinish — reducedMotion() 이면 아예 안 하고, onfinish 가 안 와도 700ms setTimeout 으로 지움",
  "components/train/phone/TrainPhone.tsx": "flyInto(): 같은 꼴(#274, next fc2e4d2b) — reducedMotion() 이면 안 함 + 700ms setTimeout 대체",
};

// 바깥에서 받은 3D 라이브러리: 제 안내 글에 「.animate()」라는 옛 이름이 적혀 있을 뿐이라 기다리는 코드로 안 센다. 이벤트를 기다리지 않는지는 아래에서 따로 본다.
const LIB = join(SITE, "ui/m9/three.min.js");
const sources = () => walk(SITE, [".ts", ".tsx", ".mjs", ".js"]).filter((file) => !file.endsWith(".d.ts") && file !== LIB);

test("바깥에서 받은 3D 라이브러리도 움직임의 끝을 기다리지 않는다", { skip: !existsSync(LIB) }, () => {
  const left = readFileSync(LIB, "utf8").replace('console.warn("THREE.WebGLRenderer: .animate() is now .setAnimationLoop().")', "");
  assert.doesNotMatch(left, WAIT);
});

test("base.css 줄임 동작: 전환 · 늦춤은 0(자리 값이 그 프레임에 바로 바뀜), scroll-behavior auto", () => {
  const decls = rootReduceDecls();
  assert.equal(decls.get("transition-duration"), "0s !important", "transition-duration 0s");
  assert.equal(decls.get("transition-delay"), "0s !important", "transition-delay 0s(늦게 끄는 visibility 도 바로)");
  assert.equal(decls.get("scroll-behavior"), "auto !important");
  for (const [prop, value] of decls) {
    if (/^transition(-duration|-delay)?$/.test(prop)) assert.ok(isZeroTime(value), `${prop}: ${value} — 0 이 아닌 전환 시간`);
  }
});

test("base.css 줄임 동작: animationend 를 기다리는 곳이 없으니 움직임도 0s · 한 번 · 늦춤 0", () => {
  const decls = rootReduceDecls();
  assert.equal(decls.get("animation-duration"), "0s !important");
  assert.equal(decls.get("animation-delay"), "0s !important");
  assert.equal(decls.get("animation-iteration-count"), "1 !important");
});

test("다른 CSS 가 !important 로 0 이 아닌 전환 · 움직임 시간을 다시 걸지 않음(공용 0s 를 이기는 길)", () => {
  const bad = [];
  for (const file of walk(SITE, [".css"])) {
    const rel = relative(SITE, file);
    if (rel === "styles/base.css") continue;
    for (const m of stripComments(readFileSync(file, "utf8")).matchAll(/(transition|animation)(-duration|-delay)?\s*:\s*([^;}]*)!important/g)) {
      const value = m[3].trim();
      if (value === "none" || isZeroTime(value)) continue;
      bad.push(`${rel}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("transitionend · animationend 등에 기대는 코드: 찾은 목록 그대로이고, 모두 줄임 동작 길 + 시간 초과 대체를 가짐", () => {
  const hits = sources().map((file) => [relative(SITE, file), readFileSync(file, "utf8")]).filter(([, src]) => WAIT.test(src));
  const names = hits.map(([rel]) => rel).sort();
  for (const [rel, src] of hits) {
    assert.ok(REDUCE.test(src), `${rel}: 줄임 동작 길(matchMedia reduce · reducedMotion()) 없음 — 0s 에서 이벤트가 안 와 멈출 수 있음`);
    assert.ok(/setTimeout\s*\(/.test(src), `${rel}: 이벤트가 안 와도 다음으로 가는 시간 초과 대체(setTimeout) 없음`);
  }
  for (const rel of Object.keys(FOUND)) assert.ok(names.includes(rel), `${rel}: 목록에 있는데 더는 안 보임 — FOUND 를 고치기`);
  // CSS 전환 · 움직임 이벤트(transitionend · animationend …)를 기다리는 곳은 지금 0. 새로 생기면 위 두 조건을 갖춘 뒤 FOUND 에 적는다.
  const cssWait = /transitionend|transitionrun|transitionstart|transitioncancel|animationend|animationiteration|animationstart|animationcancel|onTransition(?:End|Run|Start|Cancel)|onAnimation(?:End|Iteration|Start)|getAnimations\s*\(/;
  const cssHits = hits.filter(([, src]) => cssWait.test(src)).map(([rel]) => rel);
  assert.deepEqual(cssHits.filter((rel) => !(rel in FOUND)), [], "CSS 전환 · 움직임 끝을 기다리는 새 코드 — 줄임 동작 길 확인 뒤 FOUND 에 적기");
});

// 여닫는 부품: 메뉴 접기 · 서랍 · 시트 · 토스트. 열기 · 닫기 · 다시 접기가 전환 끝을 기다리지 않고 그 자리에서 바뀌는지(0s 에서 멈출 일 없음).
const OPEN_CLOSE = [
  "components/shell/side-fold.ts", // 메뉴 접기(폭 900) — 아직 next 에 없으면 건너뜀(#172 · #175)
  "components/shell/SideFold.tsx",
  "components/ui/ds/Panes.tsx", // 서랍 · 칸(#175)
  "components/ui/ds/dock.ts",
  "components/plan-day/Drawer.tsx",
  "components/plan-day/PlanDay.tsx",
  "lib/plan-day/drawer.ts",
  "components/train/fit/FitPicker.tsx",
  "components/train/phone/TrainPhone.tsx", // #274
  "components/ui/ds/Sheet.tsx",
  "components/meet/Sheet.tsx",
  "components/auth/LoginSheet.tsx",
  "components/region/RegionSheet.tsx",
  "components/train/fit/LevelSheet.tsx",
  "components/train/fit/QuickSheet.tsx",
  "components/ui/ds/Toast.tsx",
  "components/ui/Toast.tsx",
];
const CSS_EVENT = /transitionend|transitionrun|transitionstart|transitioncancel|animationend|animationiteration|animationstart|animationcancel|onTransition(?:End|Run|Start|Cancel)|onAnimation(?:End|Iteration|Start)|getAnimations\s*\(/;

test("여닫는 부품(메뉴 접기 · 서랍 · 시트 · 토스트)은 CSS 전환 끝을 기다리지 않음", () => {
  const present = OPEN_CLOSE.filter((rel) => existsSync(join(SITE, rel)));
  for (const must of ["components/ui/ds/Sheet.tsx", "components/plan-day/Drawer.tsx", "components/train/fit/FitPicker.tsx", "components/ui/ds/Toast.tsx", "components/ui/Toast.tsx"]) {
    assert.ok(present.includes(must), `${must} 가 있어야 함(옮겼으면 목록 고치기)`);
  }
  for (const rel of present) assert.ok(!CSS_EVENT.test(read(rel)), `${rel}: CSS 전환 · 움직임 이벤트를 기다림 — 줄임 동작(0s)에서 멈출 수 있음`);
});

test("시트: 열기 showModal · 닫기 dialog.close() 가 그 자리에서(전환 기다림 없이)", () => {
  const src = read("components/ui/ds/Sheet.tsx");
  assert.match(src, /if \(open && !dialog\.open\) dialog\.showModal\(\);/);
  assert.match(src, /if \(!open && dialog\.open\) dialog\.close\(\);/);
});

test("토스트: 사라짐은 시간(setTimeout)으로만 — 움직임 끝을 기다리지 않음", () => {
  for (const rel of ["components/ui/ds/Toast.tsx", "components/ui/Toast.tsx"]) {
    assert.match(read(rel), /window\.setTimeout\(\(\) => \{ items = items\.filter\(\(item\) => item\.id !== id\); emit\(\); \}, ms\);/, rel);
  }
});

test("핏 서랍: 보임은 렌더 중 계산(drawerShown) · 닫기는 setDrawer(false) 바로", () => {
  const src = read("components/train/fit/FitPicker.tsx");
  assert.match(src, /const drawerShown = band && drawer && !easy && sel != null && detail != null;/);
  assert.match(src, /const closeDrawer = useCallback\(\(\) => \{\s*setDrawer\(false\);/);
});

test("메뉴 접기(side-fold): 재기는 그 자리에서 — data-open 을 떼고 바로 scrollHeight 를 잼(있을 때)", (t) => {
  const rel = "components/shell/side-fold.ts";
  if (!existsSync(join(SITE, rel))) return t.skip("side-fold.ts 는 #172 · #175 가 들어간 뒤");
  const src = read(rel);
  assert.ok(!CSS_EVENT.test(src));
  assert.match(src, /side\.removeAttribute\("data-open"\);/);
  assert.ok(!/await|Promise|requestAnimationFrame|setTimeout/.test(src), "접기 계산은 동기(전환 끝을 기다리지 않음)");
});
