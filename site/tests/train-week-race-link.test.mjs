// 대회 상세 [이 대회로 플랜 만들기] · 옛 플랜 만들기 주소 → 훈련 › 프로그램.  node --experimental-strip-types --test tests/train-week-*.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";

register("./support/ts-resolve.mjs", import.meta.url);
const { raceProgramHref, readRaceAsk, distForRace, OLD_PLAN_SCRIPT } = await import("../lib/train-week/race-link.ts");

const TODAY = "2026-12-20";

test("대회 주소: 종목은 긴 것부터, 도로 종목이 없으면 대회만", () => {
  assert.equal(raceProgramHref({ id: "young-race", groups: ["5k", "10k", "half", "etc"] }), "/train/?race=young-race&dist=half,10k,5k#program");
  assert.equal(raceProgramHref({ id: "gwanaksan-trail-run", groups: ["trail"] }), "/train/?race=gwanaksan-trail-run#program");
});

test("?값 읽기: 새 주소 · 옛 주소(거리 이름 · 날짜) · 엉뚱한 값", () => {
  assert.deepEqual(readRaceAsk("?race=young-race&dist=half,10k,5k"), { race: "young-race", date: "", dists: ["half", "10k", "5k"] });
  assert.deepEqual(readRaceAsk("?dist=10K&date=2027-03-14"), { race: "", date: "2027-03-14", dists: ["10k"] });
  assert.deepEqual(readRaceAsk(`?dist=${encodeURIComponent("풀")}`), { race: "", date: "", dists: ["full"] });
  for (const search of ["", "?step=1", "?dist=abc&date=3월", "?utm_source=x"]) assert.equal(readRaceAsk(search), null, search);
});

test("거리 고르기: 고른 종목 → 내 기록의 거리 → 긴 종목. 남은 주에 준비할 수 있는 것부터", () => {
  const all = ["full", "half", "10k", "5k"];
  assert.equal(distForRace(all, null, "10k", TODAY, "2027-03-14"), "10k", "10K 기록이면 10K");
  assert.equal(distForRace(all, "half", "10k", TODAY, "2027-03-14"), "half", "내 대회에서 고른 종목이 먼저");
  assert.equal(distForRace(["full", "half"], null, "10k", TODAY, "2027-03-14"), "full", "내 거리가 없으면 긴 종목");
  assert.equal(distForRace(["full", "half"], null, "10k", TODAY, "2027-01-31"), "half", "풀은 12주부터라 7주 남으면 하프");
  assert.equal(distForRace(all, null, "10k", TODAY, "2027-01-17"), "5k", "5주 남으면 10K(6주부터) 대신 5K");
  assert.equal(distForRace(all, "10k", "10k", TODAY, "2027-01-17"), "10k", "직접 고른 종목은 안 바꿈");
  assert.equal(distForRace(["full"], null, "10k", TODAY, "2027-01-17"), "full", "맞는 것이 없으면 그 대회 거리 그대로");
  assert.equal(distForRace([], "10k", "10k", TODAY, "2027-03-14"), null, "트레일처럼 도로 종목이 없으면 내 거리에 맡김");
  assert.equal(distForRace(all, null, "half", TODAY, null), "half", "날짜 발표 전");
});

test("옛 주소 스크립트: ?값을 그대로 실어 넘기고, 시험용 멈춤이 있으면 그대로 둠", () => {
  const openOld = (search, stay) => {
    const went = [];
    const location = { search, replace: (to) => went.push(to) };
    runInNewContext(OLD_PLAN_SCRIPT, { window: stay ? { __robomStay: true } : {}, location, document: { documentElement: { style: {} } } });
    return went;
  };
  assert.deepEqual(openOld("", false), ["/train/#program"]);
  assert.deepEqual(openOld("?dist=10K&date=2027-03-14", false), ["/train/?dist=10K&date=2027-03-14#program"]);
  assert.deepEqual(openOld("", true), []);
});
