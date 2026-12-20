// 인증 카드 자동 제목 · 숫자 표기(lib/runcard/title.ts · format.ts) 시험 — REVISION_v24 §63-4 자동 제목 표 · §63-A ⑤.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const RC = await import("../lib/runcard/index.ts");

const D = "2026-12-12"; // 토요일

test("자동 제목 표 7줄(§63-4)", () => {
  const rows = [
    // 그냥 달리기
    [{ date: D, items: [{ kind: "run", km: 5.214, sec: 1720 }] }, "12/12 토 · 러닝 5.2km"],
    // 훈련(훈련 이름)
    [{ date: D, items: [{ kind: "run", label: "템포런", km: 5.18, sec: 1650 }] }, "12/12 토 · 템포런 5.2km"],
    // 걷기
    [{ date: D, items: [{ kind: "walk", km: 3.12, sec: 2400 }] }, "12/12 토 · 걷기 3.1km"],
    // 실내(거리 없음)
    [{ date: D, items: [{ kind: "run", sec: 1800 }] }, "12/12 토 · 러닝 30분"],
    // 근력
    [{ date: D, items: [{ kind: "strength", sec: 1800 }] }, "12/12 토 · 근력 30분"],
    // 묶음
    [{ date: D, items: [{ kind: "run", km: 5.21, sec: 1720 }, { kind: "strength", sec: 1790 }] }, "12/12 토 · 러닝 5.2km + 근력 30분"],
    // 내 대회 날
    [{ date: D, items: [{ kind: "run", km: 21.1, sec: 6930 }], race: "○○마라톤 하프" }, "12/12 토 · ○○마라톤 하프"],
    // 도장
    [{ date: D, items: [{ kind: "run", km: 5.0, sec: 1690 }], stamp: "첫 5K" }, "12/12 토 · 첫 5K"],
  ];
  for (const [input, want] of rows) assert.equal(RC.autoTitle(input), want);
});

test("앞섬: 대회 날 > 도장 > 훈련 이름 > 그냥 종류", () => {
  const items = [{ kind: "run", label: "템포런", km: 5.2, sec: 1650 }];
  assert.equal(RC.autoTitle({ date: D, items, race: "서울마라톤 10K", stamp: "첫 5K" }), "12/12 토 · 서울마라톤 10K");
  assert.equal(RC.autoTitle({ date: D, items, race: "  ", stamp: "첫 5K" }), "12/12 토 · 첫 5K", "빈 대회 이름은 없는 것");
  assert.equal(RC.autoTitle({ date: D, items, race: null, stamp: "" }), "12/12 토 · 템포런 5.2km");
  assert.equal(RC.autoTitle({ date: D, items: [{ kind: "run", label: "  ", km: 5.2, sec: 1650 }] }), "12/12 토 · 러닝 5.2km", "빈 이름 = 종류 이름");
  assert.equal(RC.autoTitle({ date: D, items: [{ kind: "walkrun", km: 3.1, sec: 1650 }] }), "12/12 토 · 걷기·달리기 3.1km");
});

test("날짜 = 달린 날 · 한국 요일", () => {
  const one = (date) => RC.autoTitle({ date, items: [{ kind: "run", km: 5, sec: 1500 }] });
  assert.equal(one("2026-12-13"), "12/13 일 · 러닝 5.0km");
  assert.equal(one("2026-12-07"), "12/7 월 · 러닝 5.0km");
  assert.equal(one("2027-01-01"), "1/1 금 · 러닝 5.0km");
  assert.equal(one("2028-02-29"), "2/29 화 · 러닝 5.0km");
  assert.equal(RC.dayText("2026-12-12"), "12/12 토");
  assert.equal(RC.dayText("2026-13-40"), "");
  assert.equal(one("어제"), "러닝 5.0km", "날짜가 이상하면 날짜를 빼요");
});

test("60자를 넘는 제목은 없어요(글자 단위로 안전하게 자름)", () => {
  const long = RC.autoTitle({ date: D, items: [{ kind: "run", km: 5, sec: 1500 }], race: "가".repeat(100) });
  assert.equal(Array.from(long).length, 60);
  assert.ok(long.endsWith("…"));
  const emoji = RC.autoTitle({ date: D, items: [], stamp: "🏃".repeat(80) });
  assert.ok(Array.from(emoji).length <= 60);
  assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(emoji), "반쪽 글자 없음");
  // 여러 묶음 · 긴 훈련 이름 · 큰 숫자 · 이상한 값 모두
  const kinds = ["run", "walk", "walkrun", "strength"];
  for (let i = 0; i < 500; i += 1) {
    const items = [];
    for (let k = 0; k <= i % 6; k += 1) items.push({ kind: kinds[(i + k) % 4], label: k % 2 ? "인터벌 400m × 10 회복 조깅".slice(0, (i * 7) % 20) : undefined, km: (i * 0.731 + k) % 300, sec: 60 + ((i * 977) % 50000) });
    const title = RC.autoTitle({ date: D, items, stamp: i % 5 === 0 ? "첫 하프" : null });
    assert.ok(Array.from(title).length <= 60, title);
    assert.ok(!/\s{2}|^\s|\s$/.test(title), `빈칸 정리: "${title}"`);
  }
  assert.equal(RC.clipTitle("가 · 나 ".repeat(30)).length <= 60, true);
});

test("이름에 섞인 줄바꿈 · 제어 문자는 빈칸 하나로", () => {
  assert.equal(RC.autoTitle({ date: D, items: [{ kind: "run", label: "템포\n런\t", km: 5.2, sec: 1650 }] }), "12/12 토 · 템포 런 5.2km");
});

test("표기 한 벌(§63-A ⑤): 카드 거리 소수 둘째 · 제목 소수 첫째 · 페이스 5'32\" · 시간 4:35 / 1:02:10", () => {
  assert.equal(RC.kmCardText(5.214), "5.21");
  assert.equal(RC.kmCardText(42.195), "42.20");
  assert.equal(RC.kmCardText(0), "0.00");
  assert.equal(RC.kmTitleText(5.214), "5.2");
  assert.equal(RC.kmTitleText(9.96), "10.0");
  assert.equal(RC.paceText(332), "5'32\"");
  assert.equal(RC.paceText(359.6), "6'00\"", "반올림이 분으로 넘어가요");
  assert.equal(RC.paceText(65), "1'05\"");
  assert.equal(RC.paceText(0), "");
  assert.equal(RC.paceText(Number.NaN), "");
  assert.equal(RC.timeText(275), "4:35");
  assert.equal(RC.timeText(3730), "1:02:10");
  assert.equal(RC.timeText(59.6), "1:00");
  assert.equal(RC.timeText(3599.7), "1:00:00");
  assert.equal(RC.timeText(-5), "");
  assert.equal(RC.minutesText(1790), "30분");
  assert.equal(RC.minutesText(5400), "1시간 30분");
  assert.equal(RC.minutesText(3600), "1시간");
  assert.equal(RC.minutesText(10), "1분");
});

test("대회 자리 글: raceForRun(#239) 답 → '이름 종목' · 없으면 대회 없는 제목", () => {
  const items = [{ kind: "run", km: 21.2, sec: 6930 }];
  assert.equal(RC.raceTitleText({ titleName: "성남 헤리티지 런", distance: "하프" }), "성남 헤리티지 런 하프");
  assert.equal(RC.raceTitleText({ titleName: "성남 헤리티지 런", distance: null }), "성남 헤리티지 런");
  assert.equal(RC.raceTitleText(null), null, "맞는 대회 없음(raceForRun → null)");
  assert.equal(RC.raceTitleText({ titleName: "  ", distance: null }), null);
  assert.equal(RC.autoTitle({ date: D, items, race: RC.raceTitleText({ titleName: "성남 헤리티지 런", distance: "하프" }) }), "12/12 토 · 성남 헤리티지 런 하프");
  assert.equal(RC.autoTitle({ date: D, items, race: RC.raceTitleText(null) }), "12/12 토 · 러닝 21.2km");
});
