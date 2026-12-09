// 0-A 디자인 바탕: 숫자 글자(lib/format.ts), 훈련 7종 표, 규칙 검사(check-tokens), 검색용 글 막음(S3).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DEFAULT_FORMAT, distanceParts, formatClock, formatDistance, formatDuration, formatDurationWords, formatPace, weekDays } from "../lib/format.ts";
import { WORKOUTS, WORKOUT_ORDER, isWorkoutKind } from "../components/ui/ds/workout.ts";
import { RULES, compare, countCss, scan } from "../scripts/check-tokens.mjs";

test("시간·거리·페이스 글자", () => {
  assert.equal(formatDuration(6930), "1:55:30");
  assert.equal(formatDuration(3130), "52:10");
  assert.equal(formatDuration(-3), "0:00");
  assert.equal(formatDurationWords(90), "1분 30초");
  assert.equal(formatDurationWords(3720), "1시간 2분");
  assert.equal(formatDistance(10500), "10.5km");
  assert.equal(formatDistance(5000), "5km");
  assert.equal(formatDistance(800), "800m");
  assert.equal(formatDistance(42195), "42.2km");
  assert.deepEqual(distanceParts(1609.344, { unit: "mile" }), { value: "1", unit: "mi" });
  assert.equal(formatPace(313), "5:13/km");
  assert.equal(formatPace(300, { unit: "km", pace: "speed" }), "12.0km/h");
  assert.equal(formatPace(300, { unit: "mile", pace: "per" }), "8:03/mi");
  assert.equal(formatClock(new Date(2026, 11, 10, 14, 8)), "오후 2:08");
  assert.equal(formatClock(new Date(2026, 11, 10, 0, 5), { clock: "24h" }), "00:05");
});

test("주 7일은 설정의 주 시작 요일부터", () => {
  const wed = new Date(2026, 11, 9); // 2026-12-09 수요일
  const mon = weekDays(wed, DEFAULT_FORMAT);
  assert.equal(mon.length, 7);
  assert.deepEqual(mon.map((d) => d.dow), ["월", "화", "수", "목", "금", "토", "일"]);
  assert.equal(mon[0].date, "2026-12-07");
  const sun = weekDays(wed, { weekStart: "sun" });
  assert.equal(sun[0].dow, "일");
  assert.equal(sun[0].date, "2026-12-06");
});

test("훈련 7종: 이름·띠 높이가 힘든 순서로 두꺼워진다", () => {
  assert.equal(WORKOUT_ORDER.length, 7);
  assert.equal(new Set(WORKOUT_ORDER).size, 7);
  for (let i = 1; i < WORKOUT_ORDER.length; i += 1) assert.ok(WORKOUTS[WORKOUT_ORDER[i]].band >= WORKOUTS[WORKOUT_ORDER[i - 1]].band);
  assert.ok(isWorkoutKind("lsd"));
  assert.ok(!isWorkoutKind("jog"));
});

test("토큰 CSS: 훈련 7색과 띠 높이가 부품 표와 같다", async () => {
  const css = await readFile(new URL("../styles/tokens.css", import.meta.url), "utf8");
  for (const kind of WORKOUT_ORDER) {
    assert.match(css, new RegExp(`--t-${kind}:\\s*#`), kind);
    assert.match(css, new RegExp(`--t-${kind}-band:\\s*${WORKOUTS[kind].band}px`), `${kind} 띠`);
  }
  // 글자 6단계(rem)
  for (const [name, rem] of [["display", "2.5rem"], ["title", "1.5rem"], ["subtitle", "1.25rem"], ["body", "1rem"], ["sub", ".875rem"], ["tag", ".8125rem"]]) assert.match(css, new RegExp(`--fs-${name}:\\s*${rem.replace(".", "\\.")}`));
  // 다크 값이 같은 이름으로 있다
  const dark = css.slice(css.indexOf('[data-theme="dark"]'));
  for (const name of ["--c-text", "--c-bg", "--c-surface", "--c-accent", "--c-ok", "--t-easy-ink"]) assert.ok(dark.includes(`${name}:`), name);
});

test("check-tokens: 세는 규칙", () => {
  assert.deepEqual(countCss(".a { font-size: 13px; color: #fff; }", "x.css"), { pxFont: 1, rawColor: 1, smallTap: 0, breakpoint: 0 });
  assert.equal(countCss(".a { font: 700 12.5px/1.4 var(--font); }").pxFont, 1);
  assert.equal(countCss(".a { font-size: var(--fs-body); color: var(--c-text); }").pxFont, 0);
  assert.equal(countCss("#main { color: var(--c-text); }").rawColor, 0, "#id 선택자는 색이 아님");
  assert.equal(countCss(".x { background: rgba(0,0,0,.5); }").rawColor, 1);
  assert.equal(countCss(".x { background: url(\"data:image/svg+xml,%23fff\"); }").rawColor, 0);
  assert.equal(countCss(".my-btn { min-height: 36px; }").smallTap, 1);
  assert.equal(countCss("button.x { height: 40px; }").smallTap, 1);
  assert.equal(countCss(".my-btn { min-height: 44px; }").smallTap, 0);
  assert.equal(countCss(".my-chip { /* not-tap */ min-height: 26px; }").smallTap, 0);
  assert.equal(countCss(".card { height: 30px; }").smallTap, 0);
  assert.equal(countCss("@media (max-width: 767px) { .a { color: var(--c-text); } }").breakpoint, 1);
  assert.equal(countCss("@media (max-width: 599px) { .a { color: var(--c-text); } }").breakpoint, 0);
  assert.equal(countCss(".a{color:#123456}", "styles/tokens.css").rawColor, 0, "tokens.css 는 색을 정하는 곳");
});

test("check-tokens: 지금 저장소가 기준선을 넘지 않고, 새 부품 CSS 는 0", async () => {
  const baseline = JSON.parse(await readFile(new URL("../scripts/check-tokens-baseline.json", import.meta.url), "utf8"));
  const files = scan();
  const problems = compare(files, baseline);
  assert.deepEqual(problems, [], problems.map((p) => `${p.file} ${p.rule} ${p.count}>${p.limit}`).join("\n"));
  // 대개편 새 CSS(공용 부품·견본)는 기준선에 없고(0 강제) 실제로 0
  for (const file of ["styles/tokens.css", "styles/ds.css", "components/ui/gallery/gallery.css"]) {
    if (!files[file]) continue;
    assert.equal(baseline.files[file], undefined, `${file} 는 기준선에 넣지 않는다`);
    for (const rule of RULES) assert.equal(files[file][rule], 0, `${file} ${rule}`);
  }
});

