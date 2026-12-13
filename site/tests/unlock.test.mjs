// 22-P1(REVISION §65-1 · 65-3): 훈련 · 플랜 · 기록 · 분석 잠금 풀기 단위 시험. 빌드 없이 .ts 를 바로 불러온다.
// 열림(open) = 한도 · 잠금 · 흐림 없음, 옛 길(paid) = 옛 잠금 그대로. 두 길을 같은 함수로 함께 본다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const U = await import("../lib/unlock.ts");
const S = await import("../lib/site.ts");
const { WORKOUT_LIBRARY } = await import("../data/train-library.ts");

const OPEN = false; // 잠금 꺼짐
const PAID = true; // 잠금 켜짐(옛 길)
/** 이번에 불러온 단계의 잠금(기본값 open → 꺼짐). 기본값 시험은 이것과 견줘요. */
const NOW = S.LAUNCH_PHASE === "paid";

const SITE = fileURLToPath(new URL("..", import.meta.url));
/** 단계 하나로 새 node 를 띄워 LOCKS_ON 을 읽어요(빌드 값 NEXT_PUBLIC_LAUNCH_PHASE 를 바꿔 넣음). */
function locksIn(phase) {
  const at = (path) => JSON.stringify(pathToFileURL(`${SITE}${path}`).href);
  const code = `
    import { register } from "node:module";
    register(${at("tests/support/ts-resolve.mjs")});
    const site = await import(${at("lib/site.ts")});
    const unlock = await import(${at("lib/unlock.ts")});
    process.stdout.write(JSON.stringify({ phase: site.LAUNCH_PHASE, visible: site.PREMIUM_VISIBLE, locks: unlock.LOCKS_ON }));
  `;
  const env = { ...process.env, NEXT_PUBLIC_LAUNCH_PHASE: phase };
  return JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { cwd: SITE, env, encoding: "utf8" }));
}

test("스위치: 잠금은 paid 일 때만 · open · notice · 기본값은 꺼짐", () => {
  assert.deepEqual(locksIn(""), { phase: "open", visible: false, locks: false }, "기본값 open");
  assert.deepEqual(locksIn("notice"), { phase: "notice", visible: false, locks: false }, "notice = open 과 같음");
  assert.deepEqual(locksIn("paid"), { phase: "paid", visible: true, locks: true }, "paid = 옛 잠금");
  assert.equal(U.LOCKS_ON, NOW);
  assert.equal(U.LOCKS_ON, S.PREMIUM_VISIBLE);
  // 옛 값은 지우지 않고 그대로(§65-3 가)
  assert.equal(S.TASTE_LIMIT, 3);
  assert.equal(S.PREMIUM_OPEN, false);
});

test("분석 칸: 열림이면 센 칸과 상관없이 늘 열림 · 옛 길은 사전 체험 3개까지", () => {
  assert.deepEqual(U.insightUnlock("predict", [], OPEN), { open: true, left: 0 });
  assert.deepEqual(U.insightUnlock("predict", ["vo2", "goal", "shoe"], OPEN), { open: true, left: 0 });
  assert.deepEqual(U.insightUnlock("vo2"), U.insightUnlock("vo2", [], NOW), "기본값 = 지금 스위치");
  assert.deepEqual(U.insightUnlock("predict", [], PAID), { open: false, left: 3 });
  assert.deepEqual(U.insightUnlock("predict", ["predict"], PAID), { open: true, left: 2 });
  assert.deepEqual(U.insightUnlock("report", ["vo2", "goal", "shoe"], PAID), { open: false, left: 0 });
});

test("러닝 훈련: 열림이면 대회 속도 훈련 3개도 안 잠김 · 옛 길은 3개만 잠김", () => {
  const premium = WORKOUT_LIBRARY.filter((w) => w.premium);
  assert.equal(premium.length, 3, "premium 칸은 지우지 않고 둠");
  assert.equal(WORKOUT_LIBRARY.filter((w) => U.workoutLocked(w, OPEN)).length, 0);
  assert.equal(WORKOUT_LIBRARY.filter((w) => U.workoutLocked(w)).length, NOW ? 3 : 0, "기본값 = 지금 스위치");
  assert.deepEqual(WORKOUT_LIBRARY.filter((w) => U.workoutLocked(w, PAID)).map((w) => w.id), premium.map((w) => w.id));
});

test("내 훈련 담기: 열림이면 4개째도 담김 · 옛 길은 3개까지", () => {
  assert.equal(U.canSaveMore(3, 3, OPEN), true);
  assert.equal(U.canSaveMore(150, 3, OPEN), true);
  assert.equal(U.canSaveMore(3, 3), !NOW, "기본값 = 지금 스위치");
  assert.equal(U.canSaveMore(2, 3, PAID), true);
  assert.equal(U.canSaveMore(3, 3, PAID), false);
});

test("기록 › 분석 주간 거리: 열림이면 12주 모두 · 옛 길은 앞 7주 흐림", () => {
  const locked = (on) => Array.from({ length: 12 }, (_, i) => U.weekLocked(i, 12, 5, on)).filter(Boolean).length;
  assert.equal(locked(OPEN), 0);
  assert.equal(locked(undefined), NOW ? 7 : 0, "기본값 = 지금 스위치");
  assert.equal(locked(PAID), 7);
  assert.equal(U.weekLocked(6, 12, 5, PAID), true);
  assert.equal(U.weekLocked(7, 12, 5, PAID), false);
});

test("플랜 고르기 헬스: 열림이면 주차표가 있는 것만 · 옛 길은 전부(잠금 칩)", async () => {
  const { GYM_GALLERY } = await import("../data/plan.ts");
  const { PROGRAMS } = await import("../data/train-gym.ts");
  const shown = U.shownGymPlans(GYM_GALLERY, OPEN);
  assert.equal(shown.length, 6);
  assert.ok(shown.every((plan) => plan.free));
  // 보이는 것은 모두 훈련 › 헬스에 주차표(내용)가 있다.
  for (const plan of shown) assert.ok(PROGRAMS.some((p) => p.name === plan.name), `주차표 있음: ${plan.name}`);
  assert.equal(U.shownGymPlans(GYM_GALLERY).length, NOW ? GYM_GALLERY.length : 6, "기본값 = 지금 스위치");
  assert.equal(U.shownGymPlans(GYM_GALLERY, PAID).length, GYM_GALLERY.length);
});

test("화면 파일: 잠금 · 칩 · 사전 체험 · 한도 글은 모두 LOCKS_ON 뒤에 있음(옛 길은 지우지 않음)", async () => {
  const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
  const files = {
    "components/insights/Premium.tsx": ["if (!LOCKS_ON) return null;", "LOCKS_ON ? useInsightTaste : () => NO_TASTE", "tasteTryLabel(left)"],
    "components/insights/AnalysisCards.tsx": ["{LOCKS_ON && <span className=\"ins-free\">무료</span>}", "{LOCKS_ON && <Row k=\"템포 목표\""],
    "app/log/LogAnalysis.tsx": ["{LOCKS_ON && <div className=\"lg-wlock\"", "hrLock={LOCKS_ON &&", "weekLocked(index, WEEKS, FREE_WEEKS)"],
    "app/log/[id]/RunDetailView.tsx": ["{LOCKS_ON && <DeeperCard d={d} />}"],
    "components/train/RunTab.tsx": ["!canSaveMore(saved.length, MY_FREE)", "locked={workoutLocked(w)}", "{LOCKS_ON && ` (${MY_FREE}개까지 무료)`}"],
    "components/train/GymTab.tsx": ["{LOCKS_ON && <li className=\"tr-pglk\">"],
    "components/train/DietTab.tsx": ["{LOCKS_ON && <NoticeButton", "{!LOCKS_ON && <em className=\"tr-carb-g\">"],
    "app/plan/PlanScreen.tsx": ["{LOCKS_ON && <span className=\"plan-quota\">", "{LOCKS_ON && <PremiumChip />}", "return LOCKS_ON ? <LockedValue"],
    "app/plan/PlanGallery.tsx": ["shownGymPlans(GYM_GALLERY)", "{LOCKS_ON && !plan.free && <PremiumChip />}"],
    "app/plan/new/PlanMaker.tsx": ["{LOCKS_ON && <Chip tone=\"coral\">사전 체험</Chip>}", "{LOCKS_ON && <p className=\"pn-swap-more\">", "{LOCKS_ON && <Button variant=\"light\" href=\"/premium/\">"],
  };
  for (const [path, needles] of Object.entries(files)) {
    const src = await read(path);
    for (const needle of needles) assert.ok(src.includes(needle), `${path}: ${needle}`);
  }
  // 새 저장 칸을 만들지 않음: 잠금 풀기 파일에 localStorage 쓰기 없음.
  assert.doesNotMatch(await read("lib/unlock.ts"), /localStorage|sessionStorage/);
});
