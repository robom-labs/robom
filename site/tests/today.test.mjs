// 오늘 화면 계산(lib/today-model.ts) — 대개편 묶음 1 1단계: 밤에는 내일 아침, 추천 한 문장, 훈련 하는 법 주소, 예시 러너는 손님 자료로만.
// 빌드 없이 .ts 를 바로 불러온다(`node --experimental-strip-types --test`).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const model = await import("../lib/today-model.ts");
const { previewRunner } = await import("../data/preview-runner.ts");

/** 하루 24시간 점수: scoreAt(hour) → 점수 */
const day = (date, scoreAt) => Array.from({ length: 24 }, (_, hour) => ({ time: `${date}T${String(hour).padStart(2, "0")}:00`, hour, score: scoreAt(hour), level: { key: "ok", word: "보통" } }));
const evening = (hour) => (hour >= 18 && hour <= 22 ? 82 : 55);
const morning = (hour) => (hour >= 6 && hour <= 8 ? 80 : 50);

test("topWindows: 낮에는 오늘 남은 시간에서 1·2·3등", () => {
  const top = model.topWindows([day("2026-12-10", evening), day("2026-12-11", morning)], 14);
  assert.equal(top.tomorrow, false);
  assert.ok(top.ranks[0].a >= 18 && top.ranks[0].a <= 21, `1등 ${top.ranks[0].a}시`);
  assert.equal(top.later, null);
});

test("topWindows: 밤 9시가 넘으면 남은 시간이 있어도 내일(지난 시각·밤 10시를 권하지 않음)", () => {
  for (const now of [21, 22, 23]) {
    const top = model.topWindows([day("2026-12-10", evening), day("2026-12-11", morning)], now);
    assert.equal(top.tomorrow, true, `${now}시`);
    assert.ok(top.ranks.every((run) => run.a >= 5 && run.b <= 11), "내일 아침(새벽 5시~오전 11시)에서만");
    assert.equal(top.ranks[0].a, 6, "내일 아침 6시대가 1등");
  }
});

test("topWindows: 내일 오후가 더 좋아도 밤에는 내일 아침에서 고른다", () => {
  const top = model.topWindows([day("2026-12-10", evening), day("2026-12-11", (hour) => (hour === 14 || hour === 15 ? 95 : 60))], 22);
  assert.equal(top.tomorrow, true);
  assert.ok(top.ranks[0].a < 11, `1등 ${top.ranks[0].a}시`);
});

test("topWindows: 오늘 남은 1등이 60점 아래이고 내일이 더 좋으면 내일, 오늘 남은 것은 later 로", () => {
  const top = model.topWindows([day("2026-12-10", () => 45), day("2026-12-11", morning)], 15);
  assert.equal(top.tomorrow, true);
  assert.equal(top.later?.avg, 45);
  const same = model.topWindows([day("2026-12-10", () => 45), day("2026-12-11", () => 40)], 15);
  assert.equal(same.tomorrow, false, "내일이 더 나쁘면 오늘 그대로");
});

test("todayAnswer: 한 문장 — 밤엔 내일 시각, 비엔 실내, 쉬는 날, 지금", () => {
  const base = { loading: false, rain: { wet: false, now: false, soon: false, head: "오늘은 비 없어요" }, best: { a: 7, avg: 80 }, tomorrow: true, nowHour: 22, doing: "가볍게 20분", indoor: "실내에서 몸 풀기 20분", restDay: false };
  const text = (input) => { const answer = model.todayAnswer({ ...base, ...input }); return answer.em + answer.rest; };
  assert.equal(text({}), "내일 오전 7시에 가볍게 20분 어때요");
  assert.equal(text({ rain: { wet: true, now: true, soon: true, head: "지금 비" } }), "내일 오전 7시에 가볍게 20분 어때요", "밤엔 지금 비보다 내일이 먼저");
  assert.equal(text({ tomorrow: false, nowHour: 14, best: { a: 17, avg: 80 }, rain: { wet: true, now: true, soon: true, head: "지금 비" } }), "지금 비가 와요, 오늘은 실내에서 몸 풀기 20분 어때요");
  assert.equal(text({ tomorrow: false, nowHour: 14, best: { a: 17, avg: 80 } }), "오후 5시에 가볍게 20분 어때요");
  assert.equal(text({ tomorrow: false, nowHour: 17, best: { a: 17, avg: 80 }, doing: "롱런 90분" }), "지금 롱런 90분 하기 좋아요");
  assert.equal(text({ tomorrow: false, nowHour: 17, best: { a: 17, avg: 62 } }), "지금 가볍게 20분 해 볼 만해요");
  assert.equal(text({ tomorrow: false, nowHour: 14, best: { a: 14, avg: 29 } }), "오늘은 바깥이 별로예요, 실내에서 몸 풀기 20분 어때요", "미세먼지·더위로 다 나쁘면 실내");
  assert.equal(text({ tomorrow: false, nowHour: 9, restDay: true }), "오늘은 쉬는 날, 가볍게 걷기만 해요");
  assert.equal(text({ loading: true }), "오늘 날씨를 보는 중이에요");
  for (const input of [{}, { tomorrow: false, nowHour: 14, best: { a: 17, avg: 80 } }, { best: null, tomorrow: false }]) assert.doesNotMatch(text(input), /\.\s\S/, "문장 하나(마침표로 나뉘지 않음)");
});

test("workoutHref: 훈련 하는 법은 훈련 사전의 그 훈련으로(막다른 길 없음)", async () => {
  const { LIBRARY } = await import("../lib/train-week/library.ts");
  const tagOf = new Map(LIBRARY.map((item) => [item.id, item.tag]));
  const want = { long: "ls", easy: "jog", tempo: "tp", interval: "iv", recovery: "rc" };
  for (const kind of ["long", "easy", "tempo", "interval", "recovery"]) {
    const href = model.workoutHref({ kind, title: "x", run: true });
    const id = href.split("#")[1];
    assert.equal(tagOf.get(id), want[kind], `${kind} → ${href}`);
  }
  assert.equal(model.workoutHref({ kind: "easy", title: "러닝머신 이지 40분", run: true }), model.workoutHref({ kind: "easy", title: "x", run: true }), "러닝머신 = 이지런");
  assert.equal(model.workoutHref({ kind: "gymA", title: "헬스 A 25분", run: false }), "/train/#strength");
});

test("exampleDay: 예시 러너 자료를 받아야만 훈련을 꺼낸다(오늘 = 일요일 칸 롱런, 내일 = 다음 주 월)", () => {
  assert.equal(model.exampleDay(previewRunner, 6)[0].title, "LSD 90분");
  assert.equal(model.exampleDay(previewRunner, 7)[0].kind, "gymA");
  assert.equal(model.exampleIndoor(previewRunner).title, "러닝머신 이지런 40분");
});

test("오늘 화면: 예시 러너 파일을 직접 부르지 않고(useRunner), 거리·페이스는 useUnits, 막다른 버튼 없음", async () => {
  const screen = await readFile(new URL("../app/today/TodayScreen.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(screen, /@\/data\/preview-runner/);
  assert.match(screen, /useRunner\(\)/);
  assert.match(screen, /useUnits\(\)/);
  assert.doesNotMatch(screen, /AppLink|OverlayButton|NoticeButton|오늘 몸 어때요|내일로 옮기기|알림 받기/, "앱·알림·몸 상태 같은 안 되는 버튼 없음");
  assert.doesNotMatch(screen, /findMyRegion|getCurrentPosition|startLocating/, "쪽이 위치를 묻지 않음");
  // 지도는 열릴 때 마운트만(동적 import 없음): 실행 중 CSS 미리 받기가 쪽을 떠나며 끊기면 webkit 이 "Unable to preload CSS" 콘솔 오류(b4x)
  assert.doesNotMatch(screen, /next\/dynamic|\bimport\(\s*["']/, "오늘 화면은 동적 import 를 쓰지 않는다");
  assert.doesNotMatch(screen, /RainLegend|td-wxleg|위 막대 =|막대를 누르면|새 앱에서 내 기록으로/, "그림 아래 범례·쓰는 법 글 없음(v2 ④-1)");
  for (const part of ["../components/sky/DayBand.tsx", "../components/sky/SkyWindow.tsx", "../components/outfit/Mannequin.tsx"]) {
    const code = await readFile(new URL(part, import.meta.url), "utf8");
    assert.doesNotMatch(code, /RainLegend|물방울이 있는 때만|범례|막대를 누르면|출처/, `${part}: 하늘 띠 · 창 · 마네킹에 범례 · 쓰는 법 · 출처 글 없음`);
  }
  const lint = await readFile(new URL("../eslint.config.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(lint, /"app\/today\/TodayScreen\.tsx"/, "예외 목록에서 빠짐");
});
