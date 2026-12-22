// ㉒ 대회 접수 알림 · 내 대회: 여는 단계 스위치(lib/site LAUNCH_PHASE · PREMIUM_VISIBLE) 두 갈래를 다 본다.
//   open(기본) = 화면에 숫자 한도 없음 · 숨은 천장(알림 30 · 내 대회 100) · 서버가 숫자를 주면 그 숫자 · 닿았을 때만 "알림은 N개까지 켤 수 있어요".
//   paid       = 옛 화면 그대로: 무료 3개까지 · n/3 막대 · "프리미엄 30개" 길 · "(곧 오픈)" 안내(지우지 않고 가림 · ㉒ 규칙).
// 단계마다 새 node 를 띄워 빌드 값(NEXT_PUBLIC_LAUNCH_PHASE)을 바꿔 넣는다(tests/launch-phase.test.mjs 와 같은 방법).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

register("./support/ts-resolve.mjs", import.meta.url);
const { FREE_RACE_ALERTS, MY_RACE_CAP, RACE_ALERT_CAP, capFrom, myRaceLimit, raceAlertFull, raceAlertLimit, raceAlertLimitText } = await import("../lib/race-alert-limit.ts");

const SITE = fileURLToPath(new URL("..", import.meta.url));
const at = (path) => pathToFileURL(`${SITE}${path}`).href;
const src = (path) => readFileSync(`${SITE}${path}`, "utf8");

/** 단계 하나로 새 node 를 띄워 lib/race-alert-limit 를 부른 결과(JSON). */
function inPhase(phase) {
  const code = `
    import { register } from "node:module";
    register(${JSON.stringify(at("tests/support/ts-resolve.mjs"))});
    const site = await import(${JSON.stringify(at("lib/site.ts"))});
    const lim = await import(${JSON.stringify(at("lib/race-alert-limit.ts"))});
    const fullAt = Object.fromEntries([0, 1, 2, 3, 4, 10, 29, 30, 31].map((count) => [count, lim.raceAlertFull(count)]));
    process.stdout.write(JSON.stringify({ phase: site.LAUNCH_PHASE, visible: site.PREMIUM_VISIBLE, fullAt, withServer3: lim.raceAlertFull(3, 3), withServer50: lim.raceAlertFull(40, 50), premiumAlerts: site.PREMIUM_LIMITS.raceAlerts, premiumHas: site.premiumHas(site.PREMIUM_LIMITS.raceAlerts) }));
  `;
  const env = { ...process.env, NEXT_PUBLIC_LAUNCH_PHASE: phase };
  return JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { cwd: SITE, env, encoding: "utf8" }));
}

const open = inPhase("");
const paid = inPhase("paid");
const notice = inPhase("notice");

test("숨은 천장 = 서버 launch.free_open 의 race_alerts 30 · my_races 100 · paid 의 옛 무료 한도 3", () => {
  assert.equal(RACE_ALERT_CAP, 30);
  assert.equal(MY_RACE_CAP, 100);
  assert.equal(FREE_RACE_ALERTS, 3);
  assert.equal(raceAlertLimit(), 30);
  assert.equal(myRaceLimit(), 100);
});

test("open: 4번째 알림도 켤 수 있다(옛 3개 한도 없음) · 천장 30", () => {
  assert.equal(open.phase, "open");
  assert.equal(open.visible, false);
  for (const count of [0, 1, 2, 3, 4, 10, 29]) assert.equal(open.fullAt[count], null, `open: ${count}개 켠 뒤 하나 더`);
  assert.equal(open.fullAt[30], 30, "open: 천장 30");
  assert.equal(open.fullAt[31], 30);
  // 같은 함수를 갈래 값으로 직접 불러도 같다.
  for (const count of [3, 4, 29]) assert.equal(raceAlertFull(count, undefined, false), null, `visible=false: ${count}`);
  assert.equal(raceAlertFull(30, undefined, false), 30);
});

test("notice: 프리미엄은 open 과 같이 가림 → 알림 한도도 open 과 같다", () => {
  assert.equal(notice.visible, false);
  assert.deepEqual(notice.fullAt, open.fullAt);
  assert.equal(notice.withServer3, open.withServer3);
});

test("paid: 옛 무료 한도 3개 그대로 — 3개 켠 뒤 4번째는 막힘 · 프리미엄 30개", () => {
  assert.equal(paid.phase, "paid");
  assert.equal(paid.visible, true);
  for (const count of [0, 1, 2]) assert.equal(paid.fullAt[count], null, `paid: ${count}개 켠 뒤 하나 더`);
  for (const count of [3, 4, 10, 30]) assert.equal(paid.fullAt[count], 3, `paid: ${count}개면 3에서 막힘`);
  assert.equal(paid.withServer50, 3, "paid 는 옛 화면 그대로(서버 숫자와 상관없이 무료 3)");
  assert.equal(paid.premiumAlerts, 30);
  assert.equal(paid.premiumHas, "프리미엄은 30개");
  assert.equal(raceAlertFull(3, undefined, true), 3);
  assert.equal(raceAlertFull(2, undefined, true), null);
});

test("open: 서버가 준 숫자를 따른다 · 없거나 무제한(null)이면 천장", () => {
  assert.equal(open.withServer3, 3, "서버 3이면 4번째에서 그 숫자");
  assert.equal(raceAlertFull(3, 3, false), 3);
  assert.equal(raceAlertFull(2, 3, false), null);
  assert.equal(open.withServer50, null, "서버가 더 크면 서버 값");
  assert.equal(raceAlertFull(30, null, false), 30, "무제한(null) → 천장");
  for (const bad of [undefined, null, -1, 2.5, Number.NaN, Infinity]) assert.equal(capFrom(bad, 7), 7, String(bad));
  assert.equal(capFrom(0, 7), 0);
});

test("open: 닿았을 때 한 줄 — 숫자는 받은 값 · 무료 · 유료 · 프리미엄 낱말 없음", () => {
  assert.equal(raceAlertLimitText(30), "알림은 30개까지 켤 수 있어요");
  assert.equal(raceAlertLimitText(3), "알림은 3개까지 켤 수 있어요");
  assert.doesNotMatch(raceAlertLimitText(30), /무료|유료|프리미엄|업그레이드/);
});

// 프리미엄 · 옛 한도 글(65-1 가). 대회 · 코스 화면 소스에서는 PREMIUM_VISIBLE 로 가린 줄에만 있어야 한다.
const PREMIUM_COPY = /프리미엄|PREMIUM_LIMITS|premiumHas|IconPremium|\/premium\/|곧 오픈|사전 체험|무료 알림|rd-alert-pm/;
const RACE_SOURCES = ["app/races/RacesBrowser.tsx", "app/races/RacePanel.tsx", "components/race-detail/live.tsx", "components/race-detail/sections.tsx", "components/race-detail/RaceCourseExplorer.tsx", "components/race-detail/CourseMap.tsx", "lib/race-prefs.ts", "lib/race-alert-limit.ts"];
const codeLines = (source) => source.split("\n").map((line, index) => ({ line, no: index + 1 }))
  .filter(({ line }) => !/^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line) && !/^import\b/.test(line));

test("대회 · 코스 화면 소스: 프리미엄 · 옛 한도 글은 PREMIUM_VISIBLE 로 가린 줄에만 있다(open 빌드에 안 나옴)", () => {
  for (const file of RACE_SOURCES) {
    for (const { line, no } of codeLines(src(file))) {
      if (PREMIUM_COPY.test(line)) assert.match(line, /PREMIUM_VISIBLE \?|PREMIUM_VISIBLE &&/, `${file}:${no} 가리지 않은 프리미엄 글: ${line.trim().slice(0, 120)}`);
    }
  }
  // 옛 상수 이름(ALERT_LIMIT)은 쓰지 않는다 — 한도는 lib/race-alert-limit 한 곳(FREE_RACE_ALERTS · 천장).
  for (const file of RACE_SOURCES) assert.doesNotMatch(src(file), /\bALERT_LIMIT\b/, file);
});

test("paid 갈래 = 옛 화면 그대로: 안내 · n/3 · 막대 · 프리미엄 30개 길이 PREMIUM_VISIBLE 쪽에 남아 있다(지운 것 0)", () => {
  const list = src("app/races/RacesBrowser.tsx");
  assert.match(list, /toast\(PREMIUM_VISIBLE \? `무료 알림 \$\{full\}개까지 · \$\{premiumHas\(PREMIUM_LIMITS\.raceAlerts\)\}\(곧 오픈\)` : raceAlertLimitText\(full\)\)/, "목록: 한도 안내");
  // 시안 2판(12/21): open 은 「알림을 켰어요 되돌리기」, paid 는 n/3 안내 그대로.
  assert.match(list, /if \(PREMIUM_VISIBLE\) toast\(`접수 알림 \$\{alerts\.length \+ 1\}\/\$\{FREE_RACE_ALERTS\} · 실제 알림은 앱에서`\);\s*else setUndo\(\{ text: "알림을 켰어요"/, "목록: n/3 켬 안내");
  const live = src("components/race-detail/live.tsx");
  assert.match(live, /toast\(PREMIUM_VISIBLE \? `무료 알림 \$\{full\}개까지 · 프리미엄 무제한\(곧 오픈\)` : raceAlertLimitText\(full\)\)/, "상세: 한도 안내");
  assert.match(live, /PREMIUM_VISIBLE \? `\$\{race\.name\} 알림 미리 보기 \$\{alerts\.length \+ 1\}\/\$\{FREE_RACE_ALERTS\} · 실제 알림은 새 로봄 앱`/, "상세: n/3 켬 안내");
  assert.match(live, /\{PREMIUM_VISIBLE \? <span aria-label=\{`무료 알림 \$\{used\}\/\$\{FREE_RACE_ALERTS\} · 미리 보기`\}>무료 알림 <b className="num">\{used\}<\/b>\/\{FREE_RACE_ALERTS\}<i aria-hidden="true">\{Array\.from\(\{ length: FREE_RACE_ALERTS \}/, "상세: n/3 막대");
  assert.match(live, /\{PREMIUM_VISIBLE && <A className="rd-alert-pm" href="\/premium\/"><IconPremium size=\{14\} \/>프리미엄 \{PREMIUM_LIMITS\.raceAlerts\}개<\/A>\}/, "상세: 프리미엄 30개 길");
  assert.match(live, /: <span>실제 알림은 새 로봄 앱<small>미리 보기<\/small><\/span>\}/, "상세: open 은 한도 없이 한 줄");
  // 막대 · 프리미엄 길 모양도 그대로 남김(paid 에서 그려짐).
  const css = src("app/races/[slug]/race-detail.css");
  for (const rule of [".rd-alert-foot .num {", ".rd-alert-foot i {", ".rd-alert-foot em {", ".rd-alert-foot em[data-on] {", ".rd-alert-pm {"]) assert.ok(css.includes(rule), `race-detail.css: ${rule}`);
});
