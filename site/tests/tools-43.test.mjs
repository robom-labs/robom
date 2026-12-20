// 러닝 도구 43칸(⑱-9): 등록부 탭 · 내 수준 탭 · 입문 · 공통 · 고수 새 계산 · 틀린 입력은 오류 한 줄.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const T = await import("../lib/tools-engine/index.ts");
const P = await import("../components/tools/open-pages.ts");
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} ${a} ≠ ${b}`);
/** 오류는 한 줄(줄바꿈 없음 · 비어 있지 않음). 센 수를 끝에 보인다. */
let errorChecks = 0;
const oneLine = (made, msg) => {
  assert.equal(made.ok, false, msg);
  assert.ok(typeof made.error === "string" && made.error.length > 0 && !made.error.includes("\n"), msg);
  errorChecks += 1;
};

test("등록부: 42개 도구 + 러닝머신 속도가 입문에도 = 탭 칸 43 · 입문 16 · 공통 14 · 고수 12 · 이름은 ⑱-9 표", () => {
  assert.equal(T.TOOLS.length, 42);
  const by = (tier) => T.TOOLS.filter((tool) => tool.tier === tier).map((tool) => tool.title);
  assert.deepEqual(by("intro"), ["걷기·달리기 타이머", "내 편한 속도 찾기", "내 걷기 빠르기", "주 몇 번 · 무슨 요일", "처음 준비물", "러닝화 고르기", "몇 바퀴", "30분 달리기까지", "내 속도로 5K는", "첫 대회 고르기", "쉬어야 할 신호", "해 지기 전에", "밥 먹고 언제 뛰지", "걷기와 달리기", "만 보는 몇 km", "뛰기 전 · 뒤 5분"]);
  assert.equal(by("common").length, 14);
  assert.equal(by("pro").length, 12);
  for (const title of ["페이스 3방향", "단위 · 트랙 랩", "기록 예측", "칼로리", "러닝머신 속도", "러닝화 주행거리", "케이던스", "제한시간 체크", "D-day · 테이퍼", "수분 · 땀 손실", "물 얼마나", "대회 날 시간표", "응원 시각표", "출발해요"]) assert.ok(by("common").includes(title), title);
  for (const title of ["스플릿 · 페이스 밴드", "훈련 페이스", "심박 구간", "VO2max 추정", "주간 거리 · 부하", "보급 계획", "카보로딩", "더위 보정 페이스", "나이 · 성별 보정", "언덕 보정", "목표에서 거꾸로", "트레일 환산 거리"]) assert.ok(by("pro").includes(title), title);
  const cells = T.TOOL_TIERS.reduce((sum, tier) => sum + T.TOOLS.filter((tool) => tool.tier === tier || tool.alsoIn?.includes(tier)).length, 0);
  assert.equal(cells, 43);
  assert.ok(T.toolsOfTier("intro").some((tool) => tool.slug === "treadmill"), "러닝머신 속도는 입문 탭에도");
  // 뺀 것(⑱-9): 체질량지수 · 살 빼기
  assert.ok(!T.TOOLS.some((tool) => /bmi|체질량|살 빼/i.test(`${tool.slug}${tool.title}`)));
  // 닫힌 것은 까닭이 있고 탭에 안 보임
  const closed = T.TOOLS.filter((tool) => !tool.ready).map((tool) => tool.slug);
  assert.deepEqual(closed, ["age-grade", "rest-signs", "race-day"]);
  for (const tier of T.TOOL_TIERS) assert.ok(T.toolsOfTier(tier).every((tool) => tool.ready));
});

test("내 수준 탭: 0~3 입문 · 4~6 공통 · 7~8 고수 · 모르면 입문", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((level) => T.tierOfLevel(level)), ["intro", "intro", "intro", "intro", "common", "common", "common", "pro", "pro"]);
  assert.equal(T.tierOfLevel(null), "intro");
  assert.equal(T.tierOfLevel(undefined), "intro");
  assert.ok(T.isToolTier("pro") && !T.isToolTier("x"));
});

test("열린 쪽: 등록부 ready 안에서만 · 쪽 파일이 있음 · 옛 쪽 이어 두기", () => {
  for (const slug of P.OPEN_TOOL_SLUGS) {
    const tool = T.toolBySlug(slug);
    assert.ok(tool?.ready, `${slug} ready`);
    const href = P.openToolHref(slug);
    assert.ok(existsSync(new URL(`../app${href}page.tsx`, import.meta.url)), `${href} 쪽 파일`);
  }
  assert.equal(P.openToolHref("vdot"), "/tools/vdot/");
  assert.equal(P.openToolHref("convert"), "/tools/convert/");
  assert.equal(P.openToolHref("calorie"), "/tools/calorie/");
  // 다 열림: ready 도구는 모두 쪽이 있음(43칸 가운데 닫힌 3개만 빠짐)
  assert.deepEqual(T.TOOLS.filter((tool) => tool.ready && !P.isOpenTool(tool.slug)).map((tool) => tool.slug), []);
  const tiles = T.TOOL_TIERS.reduce((sum, tier) => sum + T.toolsOfTier(tier).filter((tool) => P.isOpenTool(tool.slug)).length, 0);
  assert.equal(tiles, 40, "43칸 가운데 열린 칸");
  assert.equal(P.openToolHref("pace"), "/tools/pace/");
});

test("옛 도구 주소(training-pace · track · calories): 하이드레이션 없이 쪽 글 안 스크립트로 바로 넘김(값 그대로)", () => {
  const page = readFileSync(new URL("../components/tools/MovedToolPage.tsx", import.meta.url), "utf8");
  assert.match(page, /<script dangerouslySetInnerHTML=\{\{ __html: movedToolScript\(tool\.href\) \}\} \/>/);
  assert.match(page, /location\.replace\(\$\{JSON\.stringify\(to\)\}\+location\.search\+location\.hash\)/);
  for (const old of ["training-pace", "track", "calories"]) assert.match(readFileSync(new URL(`../app/tools/${old}/page.tsx`, import.meta.url), "utf8"), /<MovedToolPage id=/, old);
});

test("걷기·달리기 타이머: 전체 = 넣은 분 · 달리기/걷기 번갈아 · 틀린 입력 한 줄", () => {
  for (const min of [10, 20, 30, 40]) for (const ratio of T.WALK_RUN_RATIOS) {
    const made = T.walkRunPlan(min, ratio.key);
    assert.ok(made.ok);
    assert.equal(made.totalSec, min * 60, `${min} ${ratio.key}`);
    assert.equal(made.phases.length, made.rounds * 2);
    made.phases.forEach((phase, i) => assert.equal(phase.type, i % 2 ? "rest" : "work"));
  }
  const p = T.walkRunPlan(20, "1-2");
  assert.ok(p.ok && p.rounds === 6 && p.run === 60 && p.walk === 120);
  oneLine(T.walkRunPlan(20, "9-9"));
  oneLine(T.walkRunPlan(2, "1-2"));
  oneLine(T.walkRunPlan(Number.NaN, "1-2"));
});

test("편한 속도 · 두드려 재기 · 케이던스 소리", () => {
  assert.deepEqual(T.easyPace("talk", 7.5), { ok: true, verdict: "keep", easyKmh: 7.5, pace: 480 });
  assert.equal(T.easyPace("short", 9).verdict, "slower");
  assert.equal(T.easyPace("short", 9).easyKmh, null);
  assert.equal(T.easyPace("none").verdict, "walk");
  oneLine(T.easyPace("talk", 40));
  oneLine(T.easyPace("x"));
  const taps = Array.from({ length: 10 }, (_, i) => i * 500); // 0.5초마다 = 120걸음
  const c = T.tapCadence(taps);
  assert.ok(c.ok && c.spm === 120 && c.band === "brisk");
  const slow = T.tapCadence([0, 700, 1400, 2100, 2800, 3500, 6000]); // 한 번 늦게 눌러도 가운데 값
  assert.ok(slow.ok && slow.spm === 86 && slow.band === "easy");
  assert.equal(T.walkBand(130), "fast");
  oneLine(T.tapCadence([0, 500, 1000]));
  oneLine(T.tapCadence([0, 10, 20, 30, 40, 50]));
  near(T.metronome(180, "run").intervalMs, 333.33, 0.01);
  assert.ok(T.metronome(110, "walk").ok);
  oneLine(T.metronome(120, "run"));
  oneLine(T.metronome(160, "walk"));
});

test("주 몇 번 · 무슨 요일: 이틀 연달아 없음 · 안 되는 요일 피함", () => {
  const two = T.pickRunDays(2, []);
  assert.ok(two.ok);
  const three = T.pickRunDays(3, []);
  assert.deepEqual(three.days, [0, 2, 5], "월 · 수 · 토");
  for (const [count, blocked] of [[2, []], [3, []], [3, [0, 2]], [4, []], [2, [0, 1, 2, 3]]]) {
    const made = T.pickRunDays(count, blocked);
    assert.ok(made.ok, `${count} ${blocked}`);
    assert.equal(made.days.length, count);
    assert.ok(made.days.every((day, i) => i === 0 || day - made.days[i - 1] >= 2), "연달아 없음");
    assert.ok(made.days.every((day) => !blocked.includes(day)), "안 되는 요일");
  }
  assert.deepEqual(T.pickRunDays(4, []).days, [0, 2, 4, 6]);
  oneLine(T.pickRunDays(4, [0, 2, 4]));
  oneLine(T.pickRunDays(5, []));
});

test("준비물 · 러닝화: 밤에만 밝은 옷 · 산길은 트레일화 · 주 4번부터 번갈아", () => {
  assert.equal(T.firstKit("day").night.length, 0);
  assert.deepEqual(T.firstKit("night").night.map((item) => item.label), ["밝은 옷", "라이트"]);
  assert.ok(T.firstKit("day").must.some((item) => item.label === "운동화"));
  assert.equal(T.shoePick("trail", 2, "normal").kind, "trail");
  assert.equal(T.shoePick("treadmill", 2, "normal").kind, "road");
  assert.equal(T.shoePick("road", 4, "wide").rotate, true);
  assert.equal(T.shoePick("road", 4, "wide").wide, true);
  oneLine(T.shoePick("road", 0, "normal"));
  oneLine(T.shoePick("sand", 2, "normal"));
});

test("몇 바퀴: 1레인 400m · 레인마다 약 7.7m · 분 + 1km 시간", () => {
  near(T.laneLapM(1), 400, 1e-9);
  near(T.laneLapM(2) - 400, 7.665, 0.001);
  const a = T.lapsFor(1, { km: 2 });
  assert.ok(a.ok && a.laps === 5);
  const b = T.lapsFor(1, { min: 20, pace: 600 }); // 10분/km 로 20분 = 2km
  assert.ok(b.ok && b.whole === 5);
  assert.ok(T.lapsFor(8, { km: 2 }).laps < 5);
  oneLine(T.lapsFor(9, { km: 2 }));
  oneLine(T.lapsFor(1, { km: 0 }));
  oneLine(T.lapsFor(1, { min: 20, pace: 60 }));
});

test("30분 달리기까지 · 첫 대회: ⑱-2 프로그램 길이 · 그 뒤 대회만", () => {
  assert.equal(T.toThirty("none", 3).weeks, 12);
  assert.equal(T.toThirty("short", 2).weeks, 8);
  assert.equal(T.toThirty("short", 2).sessions, 16);
  assert.equal(T.toThirty("mid", 3).weeks, 4);
  assert.equal(T.toThirty("long", 3).weeks, 0);
  oneLine(T.toThirty("short", 5));
  oneLine(T.toThirty("x", 2));
  const races = [
    { id: "a", name: "가", date: "2027-01-10", sido: "서울" },
    { id: "b", name: "나", date: "2027-03-07", sido: "부산" },
    { id: "c", name: "다", date: "2027-02-14", sido: "서울" },
    { id: "d", name: "라", date: "2027-04-01", sido: "대구" },
    { id: "e", name: "마", date: "2027-05-01", sido: "대구" },
  ];
  const made = T.firstRace("short", 3, "2026-12-11", races);
  assert.ok(made.ok && made.weeks === 8 && made.readyOn === "2027-02-05");
  assert.deepEqual(made.races.map((race) => race.id), ["c", "b", "d"]);
  assert.equal(T.firstRace("none", 2, "2026-12-11", races).weeks, 12);
  oneLine(T.firstRace("short", 3, "어제", races));
  oneLine(T.firstRace("short", 4, "2026-12-11", races));
});

test("내 속도로 5K · 해 지기 전에(NOAA) · 밥 먹고 언제", () => {
  const r = T.myRaceTimes(450);
  assert.deepEqual(r.rows, [{ km: 3, sec: 1350 }, { km: 5, sec: 2250 }, { km: 10, sec: 4500 }]);
  oneLine(T.myRaceTimes(100));
  // 서울 2026-12-11: 천문연 해 뜸 07:37 · 해 짐 17:14(2분 안)
  const sun = T.sunTimes("2026-12-11", 37.5665, 126.978);
  near(sun.rise, 7 * 60 + 37, 2, "해 뜸");
  near(sun.set, 17 * 60 + 14, 2, "해 짐");
  // 서울 하지: 천문연 해 짐 19:57
  near(T.sunTimes("2026-06-21", 37.5665, 126.978).set, 19 * 60 + 57, 2, "하지 해 짐");
  const d = T.daylight("2026-12-11", 37.5665, 126.978, 30);
  assert.ok(d.ok && d.startBy === d.set - 30);
  oneLine(T.daylight("2026-12-11", 37.5, 127, 0));
  oneLine(T.daylight("12월", 37.5, 127, 30));
  const m = T.afterMeal(12 * 60, "meal");
  assert.ok(m.ok && m.from === 14 * 60 && m.to === 15 * 60);
  assert.equal(T.afterMeal(23 * 60 + 30, "snack").to, 30, "자정 넘김");
  oneLine(T.afterMeal(1500, "meal"));
  oneLine(T.afterMeal(600, "x"));
});

test("걷기와 달리기(MET) · 만 보는 몇 km · 뛰기 전 · 뒤 5분", () => {
  const w = T.walkVsRun(30);
  assert.ok(w.ok && w.assumed && w.weightKg === 60);
  assert.deepEqual(w.rows.map((row) => row.kcal), [105, 150, 180, 249]); // MET × 60kg × 0.5h
  assert.deepEqual(w.rows.map((row) => row.km), [2.4, 3.2, 2.9, 4]);
  assert.equal(T.walkVsRun(60, 70).rows[3].kcal, 581);
  oneLine(T.walkVsRun(1));
  oneLine(T.walkVsRun(30, 10));
  const s = T.stepsToKm(10000);
  assert.ok(s.ok && s.assumed && s.km === 6.8 && s.minutes === 100);
  assert.equal(T.stepsToKm(10000, 180).km, 7.4);
  oneLine(T.stepsToKm(10));
  oneLine(T.stepsToKm(10000, 300));
  for (const when of ["before", "after"]) {
    const phases = T.warmupPhases(when);
    assert.equal(phases.length, 6);
    assert.equal(phases.reduce((sum, phase) => sum + phase.sec, 0), 300, `${when} 5분`);
  }
});

test("공통 · 고수 새 계산: 물 · 응원 · 출발 · 거꾸로 · 트레일 · 신발", () => {
  assert.equal(T.waterPlan(30, 15).level, "around");
  assert.equal(T.waterPlan(30, 28).level, "carry");
  assert.equal(T.waterPlan(70, 15).level, "carry");
  assert.deepEqual(T.waterPlan(120, 10).perHourL, [0.4, 0.8]);
  assert.equal(T.waterPlan(120, 30).level, "drink");
  oneLine(T.waterPlan(5, 20));
  oneLine(T.waterPlan(60, 60));
  const c = T.cheerTimes(9 * 60, 10, 3600);
  assert.ok(c.ok);
  assert.deepEqual(c.points, [{ km: 5, at: 9 * 60 + 30 }, { km: 10, at: 10 * 60 }]);
  assert.equal(T.cheerTimes(8 * 60, 42.195, 4 * 3600).points.length, 9);
  oneLine(T.cheerTimes(9 * 60, 10, 100));
  const g = T.goOut(23 * 60 + 40, 40);
  assert.ok(g.ok && g.end === 20);
  oneLine(T.goOut(600, 0));
  const r = T.reverseGoal(42.195, 4 * 3600);
  assert.ok(r.ok);
  assert.deepEqual(r.need.map((row) => row.key), ["5k", "10k", "half"]);
  near(r.need[1].sec, 4 * 3600 * (10 / 42.195) ** 1.06, 1e-6, "10K 필요 기록");
  assert.ok(r.easy[0] > r.tempo && r.tempo > r.interval);
  oneLine(T.reverseGoal(42.195, 100));
  const t = T.trailEffort(20, 1500, 360);
  assert.ok(t.ok && t.effortKm === 35 && t.sec === 12600);
  assert.equal(T.trailEffort(10, 0).sec, null);
  oneLine(T.trailEffort(20, -1));
  oneLine(T.trailEffort(0, 100));
  const s = T.shoeLife(500, 25);
  assert.ok(s.ok && s.leftKm === 300 && s.weeks === 12 && s.state === "괜찮음");
  assert.equal(T.shoeLife(650, 25).state, "곧 교체 시기");
  assert.equal(T.shoeLife(820, 25).weeks, null);
  oneLine(T.shoeLife(100, 0));
});

test("값 기억 · 주소: 기본 < 기기 < 주소 · 몸 값은 주소로 안 감 · 깨진 기억은 버림", () => {
  const defaults = { min: 30, kg: 60, w: "day" };
  const share = ["min", "w"];
  const stored = T.readStoredState(JSON.stringify({ min: 40, kg: 72, w: "night", bad: 1 }), T.shapeOf(defaults));
  assert.deepEqual(stored, { min: 40, kg: 72, w: "night" });
  assert.deepEqual(T.startState(defaults, stored, "", share), { min: 40, kg: 72, w: "night" }, "새로고침 뒤 기기 값");
  assert.deepEqual(T.startState(defaults, stored, "?min=20&kg=99", share), { min: 20, kg: 72, w: "night" }, "주소가 앞서고 몸무게는 주소로 안 받음");
  assert.equal(T.shareQuery({ min: 20, kg: 72, w: "night" }, share), "min=20&w=night");
  assert.deepEqual(T.readStoredState("{깨짐", T.shapeOf(defaults)), {});
  assert.deepEqual(T.readStoredState(JSON.stringify({ min: "x", w: 3 }), T.shapeOf(defaults)), {});
});

test("오류 한 줄 시험 수", () => {
  assert.ok(errorChecks >= 37, `오류 한 줄 ${errorChecks}`);
  console.log(`오류 한 줄 시험 ${errorChecks}개`);
});

test("⑥-4 주소가 정식: 옛 #128 주소는 canonical 새 주소 · noindex · 사이트맵에 없음", async () => {
  const { readFileSync } = await import("node:fs");
  const R = await import("../scripts/site-routes.mjs");
  const moved = { "/tools/training-pace/": "/tools/vdot/", "/tools/track/": "/tools/convert/", "/tools/calories/": "/tools/calorie/" };
  assert.deepEqual(P.MOVED_TOOL_PAGES, moved);
  assert.deepEqual(R.movedToolRoutes, Object.keys(moved));
  for (const [from, to] of Object.entries(moved)) {
    assert.ok(R.sitemapRoutes.includes(to) && R.prerenderRoutes.includes(to), `${to} 사이트맵 · 굽기`);
    assert.ok(!R.sitemapRoutes.includes(from) && R.prerenderRoutes.includes(from), `${from} 사이트맵에 없음 · 굽기`);
    const oldPage = readFileSync(new URL(`../app${from}page.tsx`, import.meta.url), "utf8");
    assert.match(oldPage, /movedToolMeta\(/, `${from} canonical 새 주소 · noindex`);
    const newPage = readFileSync(new URL(`../app${to}page.tsx`, import.meta.url), "utf8");
    assert.match(newPage, /= toolMeta\(/, `${to} 정식 쪽`);
  }
  const tools = readFileSync(new URL("../components/tools/tools.ts", import.meta.url), "utf8");
  for (const from of Object.keys(moved)) assert.ok(!tools.includes(`href: "${from}"`), `${from} 목록에 없음`);
  assert.equal(new Set(R.prerenderRoutes).size, R.prerenderRoutes.length, "굽는 주소 겹침 없음");
});
