// 인증 제목용 대회 찾기(lib/race-of-run.ts · WORK_PACKAGES_V2 9-6 20-D1 ②) 단위 시험.
// 합격선: 내 대회 날 = 이름 · 아니면 빈 값(null). 진짜 대회 줄은 tests/fixtures/race-rows.snapshot.json(data/races.json 에서 그대로 옮김),
// 달린 길은 tests/fixtures/run-routes.v1.json(만든 시험 길 60개).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { distanceKmOf, fitsDistance, raceForRun, raceTitleName, racesOnRunDay, regionKey, runDayKst } from "../lib/race-of-run.ts";

const snap = JSON.parse(await readFile(new URL("./fixtures/race-rows.snapshot.json", import.meta.url), "utf8"));
const RACES = snap.races;
const LIVE = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8")).races;
const ROUTES = JSON.parse(await readFile(new URL("./fixtures/run-routes.v1.json", import.meta.url), "utf8")).routes;
const byId = (id) => RACES.find((race) => race.id === id);

test("한국 날짜: 자정(UTC 15:00) 경계 · 날짜 글자 그대로 · 못 읽으면 null", () => {
  assert.equal(runDayKst("2026-12-11T14:59:59Z"), "2026-12-11");
  assert.equal(runDayKst("2026-12-11T15:00:00Z"), "2026-12-12");
  assert.equal(runDayKst("2026-12-12T00:10:00+09:00"), "2026-12-12");
  assert.equal(runDayKst("2026-12-12"), "2026-12-12", "이미 한국 날짜면 그대로(시간대 바꾸지 않음)");
  assert.equal(runDayKst(Date.parse("2026-12-12T23:59:00+09:00")), "2026-12-12");
  assert.equal(runDayKst(new Date("2026-12-12T15:00:00Z")), "2026-12-13");
  assert.equal(runDayKst("어제"), null);
  assert.equal(runDayKst(Number.NaN), null);
});

test("시·군·구 열쇠: 긴 시·도 이름 · 통합 이름 · 세종, 시·군·구 없으면 null", () => {
  assert.equal(regionKey("서울 마포구"), "서울 마포구");
  assert.equal(regionKey("  서울특별시   마포구 "), "서울 마포구");
  assert.equal(regionKey("광주광역시 서구"), "전남광주 서구");
  assert.equal(regionKey("전라남도 여수시"), "전남광주 여수시");
  assert.equal(regionKey("세종시"), "세종 세종시");
  assert.equal(regionKey("세종특별자치시"), "세종 세종시");
  assert.equal(regionKey("마포구"), null, "시·도 없는 구 이름은 겹칠 수 있어 안 읽음(중구 · 동구 …)");
  assert.equal(regionKey("서울"), null);
  assert.equal(regionKey(""), null);
  assert.equal(regionKey(null), null);
});

test("종목 거리 · 거리 맞음(모든 종목 ±15%)", () => {
  assert.equal(distanceKmOf({ label: "풀", group: "full" }), 42.195);
  assert.equal(distanceKmOf({ label: "하프", group: "half" }), 21.0975);
  assert.equal(distanceKmOf({ label: "10K", group: "10k" }), 10);
  assert.equal(distanceKmOf({ label: "트레일 28K", group: "trail" }), 28);
  assert.equal(distanceKmOf({ label: "7.5K", group: "etc" }), 7.5);
  assert.equal(distanceKmOf({ label: "건강달리기", group: "etc" }), null);
  assert.ok(fitsDistance({ label: "10K", group: "10k" }, 8.5));
  assert.ok(fitsDistance({ label: "10K", group: "10k" }, 11.5));
  assert.ok(!fitsDistance({ label: "10K", group: "10k" }, 8.4));
  assert.ok(!fitsDistance({ label: "10K", group: "10k" }, 11.6));
  assert.ok(fitsDistance({ label: "하프", group: "half" }, 21.43));
  assert.ok(fitsDistance({ label: "트레일 28K", group: "trail" }, 23.8), "트레일도 같은 ±15%");
  assert.ok(!fitsDistance({ label: "트레일 28K", group: "trail" }, 23.7));
  assert.ok(!fitsDistance({ label: "건강달리기", group: "etc" }, 5));
  assert.ok(!fitsDistance({ label: "5K", group: "5k" }, 0));
});

test("제목 이름: 앞 연도 · 회차만 뗌", () => {
  assert.equal(raceTitleName("2026 성남 헤리티지 런"), "성남 헤리티지 런");
  assert.equal(raceTitleName("2027 전마협 청주 무심천 투데이 마라톤대회(토)"), "전마협 청주 무심천 투데이 마라톤대회(토)");
  assert.equal(raceTitleName("제12회 2027년 어떤 마라톤"), "어떤 마라톤");
  assert.equal(raceTitleName("2027"), "2027", "다 떼면 빈 글이 되는 이름은 그대로");
});

test("내 대회 날 = 이름 · 종목, 아니면 null(합격선)", () => {
  const mine = { myRaceId: "seongnam-heritage-run", myDistance: "10K" };
  assert.deepEqual(raceForRun({ start: "2026-12-12T08:31:00+09:00", regions: "경기 성남시", km: 10.1, ...mine }, RACES), {
    raceId: "seongnam-heritage-run", name: "2026 성남 헤리티지 런", titleName: "성남 헤리티지 런", distance: "10K", mine: true,
  });
  assert.equal(raceForRun({ start: "2026-12-13", regions: "경기 성남시", km: 10, ...mine }, RACES), null, "다음 날");
  assert.equal(raceForRun({ start: "2026-12-11", regions: "경기 성남시", km: 10, ...mine }, RACES), null, "전날");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "서울 송파구", km: 10, ...mine }, RACES), null, "다른 시·군·구(달리지 않은 대회를 붙이지 않음)");
  // 내 대회 종목: 고른 것 → (그 대회 종목이 아니면) 달린 거리 → 없으면 null
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: 5.2, myRaceId: "seongnam-heritage-run", myDistance: "하프" }, RACES).distance, "5K");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: 5.2, myRaceId: "seongnam-heritage-run", myDistance: "10K" }, RACES).distance, "10K", "고른 종목이 먼저");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: null, myRaceId: "seongnam-heritage-run" }, RACES).distance, null, "거리 모름 · 종목 안 고름");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: 3, myRaceId: "seongnam-heritage-run" }, RACES).distance, null, "어느 종목에도 안 맞는 거리");
});

test("한국 자정 경계: 전날 밤 23:30 시작은 그 전날", () => {
  const q = { regions: "경기 성남시", km: 10, myRaceId: "seongnam-heritage-run" };
  assert.equal(raceForRun({ ...q, start: "2026-12-12T23:30:00+09:00" }, RACES)?.raceId, "seongnam-heritage-run");
  assert.equal(raceForRun({ ...q, start: "2026-12-11T23:30:00+09:00" }, RACES), null);
  assert.equal(raceForRun({ ...q, start: "2026-12-11T14:30:00Z" }, RACES), null, "UTC 로는 12-11 14:30 = 한국 12-11 23:30");
  assert.equal(raceForRun({ ...q, start: "2026-12-11T15:10:00Z" }, RACES)?.raceId, "seongnam-heritage-run", "UTC 12-11 15:10 = 한국 12-12 00:10");
});

test("내 대회가 아니면: 확정 대회 · 거리 맞음 · 딱 하나일 때만", () => {
  assert.deepEqual(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: 10.09 }, RACES), {
    raceId: "seongnam-heritage-run", name: "2026 성남 헤리티지 런", titleName: "성남 헤리티지 런", distance: "10K", mine: false,
  });
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: 7.5 }, RACES), null, "어느 종목에도 안 맞음");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: null }, RACES), null, "거리 모름 = auto 없음");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 성남시", km: 10, auto: false }, RACES), null, "auto 끔 = 내 대회만");
  // 트레일: 산길 오차 폭
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 하남시", km: 25.5 }, RACES)?.distance, "트레일 28K");
  assert.equal(raceForRun({ start: "2026-12-12", regions: "경기 하남시", km: 10.4 }, RACES)?.distance, "10K");
  // 길이 지난 여러 시·군·구 가운데 하나
  assert.equal(raceForRun({ start: "2026-12-12", regions: ["서울 송파구", "경기 성남시"], km: 10 }, RACES)?.raceId, "seongnam-heritage-run");
});

test("같은 날 같은 곳 대회 여럿: 내 대회 → 그것 · 거리로 하나만 남으면 그것 · 아니면 null", () => {
  const day = { start: "2027-02-20", regions: "충북 청주시" };
  assert.deepEqual(racesOnRunDay(day, RACES).map((race) => race.id), ["cheongju-musimcheon-sunset-marathon", "cheongju-musimcheon-today-sat"]);
  assert.equal(raceForRun({ ...day, km: 10.2 }, RACES), null, "10K 가 두 대회에 다 있음 → 고르지 않음");
  assert.equal(raceForRun({ ...day, km: 5.1 }, RACES), null, "5K 도 둘 다");
  assert.deepEqual(raceForRun({ ...day, km: 21.3 }, RACES), {
    raceId: "cheongju-musimcheon-today-sat", name: "2027 전마협 청주 무심천 투데이 마라톤대회(토)", titleName: "전마협 청주 무심천 투데이 마라톤대회(토)", distance: "하프", mine: false,
  });
  assert.equal(raceForRun({ ...day, km: 10.2, myRaceId: "cheongju-musimcheon-sunset-marathon" }, RACES)?.raceId, "cheongju-musimcheon-sunset-marathon");
  assert.equal(raceForRun({ ...day, km: 10.2, myRaceId: "cheongju-musimcheon-today-sun" }, RACES), null, "내 대회는 다음 날 대회 → 오늘 둘은 auto 로도 못 고름");
});

test("날짜 예정(tentative): 내 대회일 때만 · 날짜 없는(tba) · 지난 대회 날(prevDate)은 절대 안 맞음", () => {
  const q = { start: byId("busan-hoedongho-trail-run").date, regions: "부산 금정구", km: 19.5 };
  assert.equal(raceForRun(q, RACES), null, "예정 날짜는 auto 로 붙이지 않음");
  assert.equal(raceForRun({ ...q, myRaceId: "busan-hoedongho-trail-run" }, RACES)?.distance, "트레일 20K");
  const tba = byId("cheonan-yugwansun-peace-marathon");
  assert.equal(tba.date, null);
  for (const start of ["2026-12-12", "2027-04-04", "2027-10-10"]) {
    assert.equal(raceForRun({ start, regions: "충남 천안시", km: 10, myRaceId: tba.id }, RACES), null);
    assert.deepEqual(racesOnRunDay({ start, regions: "충남 천안시" }, RACES), []);
  }
  const old = byId("geoje-sanbangsan-imdorun");
  assert.ok(old.prevDate && !old.date);
  assert.equal(raceForRun({ start: old.prevDate, regions: "경남 거제시", km: 10, myRaceId: old.id }, RACES), null, "prevDate 날 달려도 안 맞음");
});

test("대회 시·군·구가 빈 줄: 세종(하나뿐)은 맞춤 · 그 밖은 내 대회일 때 시·도로만", () => {
  assert.equal(raceForRun({ start: "2027-02-27", regions: "세종시", km: 10.2 }, RACES)?.raceId, "just-run10-sejong-spring");
  const daegu = { start: "2027-02-28", regions: "대구 중구", km: 42.4 };
  assert.equal(raceForRun(daegu, RACES), null, "auto 는 시·도만으로 안 붙임");
  assert.equal(raceForRun({ ...daegu, myRaceId: "daegu-marathon" }, RACES)?.distance, "풀");
  assert.equal(raceForRun({ ...daegu, regions: "경북 경산시", myRaceId: "daegu-marathon" }, RACES), null, "다른 시·도");
  assert.deepEqual(racesOnRunDay({ start: "2027-02-28", regions: "대구 중구" }, RACES), [], "목록에도 안 넣음(곳을 모름)");
});

test("시험 길로: 대회 날 길 = 대회 · 나머지 57개 = null", () => {
  const ask = (route, extra = {}) => raceForRun({ start: route.startedAt, regions: route.regions, km: route.distanceKm, ...extra }, RACES);
  const raceDays = ROUTES.filter((route) => route.category === "raceday");
  assert.equal(raceDays.length, 3);
  for (const route of raceDays) {
    const got = ask(route);
    assert.equal(got?.raceId ?? null, route.race.raceId, route.id);
    assert.equal(got?.distance ?? null, route.race.distance, route.id);
  }
  // 전날 밤 길은 내 대회로 넣어도 날짜가 달라 안 맞음
  const eve = ROUTES.find((route) => route.id === "rt58-raceday-midnight-eve");
  assert.equal(ask(eve, { myRaceId: "bamseom-marathon" }), null);
  for (const route of ROUTES.filter((item) => item.category !== "raceday")) assert.equal(ask(route), null, route.id);
});

test("지금 대회 자료 전부: 확정 · 예정 대회는 그날 그 시·군·구 내 대회로 맞고, 하루 앞뒤 · 날짜 없는 대회는 안 맞음", () => {
  let checked = 0;
  for (const race of LIVE) {
    const region = race.city ? `${race.sido} ${race.city}` : null;
    if (!race.date) {
      for (const start of [race.prevDate, "2027-05-05"].filter(Boolean)) assert.equal(raceForRun({ start, regions: region ?? `${race.sido} 아무구`, km: 10, myRaceId: race.id }, LIVE), null, race.id);
      continue;
    }
    if (!region || race.status === "tba") continue;
    const got = raceForRun({ start: race.date, regions: region, km: null, myRaceId: race.id }, LIVE);
    assert.equal(got?.raceId, race.id, race.id);
    assert.ok(got.titleName.length > 0 && got.titleName.length <= race.name.length);
    const next = new Date(Date.parse(`${race.date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    assert.equal(raceForRun({ start: next, regions: region, km: null, myRaceId: race.id }, LIVE), null, race.id);
    checked += 1;
  }
  assert.ok(checked >= 50, `날짜 있는 대회 ${checked}개`);
});

test("길 없는 기록(시·군·구 모름): 내 대회 날 + 거리 ±15% 일 때만 · auto 없음", () => {
  const base = { start: "2026-12-12T09:20:00+09:00", regions: null, myRaceId: "seongnam-heritage-run" };
  // 고른 종목(10K) 기준: 8.5 ~ 11.5km
  assert.deepEqual(raceForRun({ ...base, km: 8.6, myDistance: "10K" }, RACES), {
    raceId: "seongnam-heritage-run", name: "2026 성남 헤리티지 런", titleName: "성남 헤리티지 런", distance: "10K", mine: true,
  });
  assert.equal(raceForRun({ ...base, regions: [], km: 11.5, myDistance: "10K" }, RACES)?.distance, "10K", "빈 목록도 길 없음");
  assert.equal(raceForRun({ ...base, km: 8.4, myDistance: "10K" }, RACES), null, "15% 밖(아래)");
  assert.equal(raceForRun({ ...base, km: 11.6, myDistance: "10K" }, RACES), null, "15% 밖(위)");
  assert.equal(raceForRun({ ...base, km: 5.2, myDistance: "10K" }, RACES), null, "고른 종목과 거리가 다르면 다른 종목으로 바꾸지 않음");
  // 종목을 안 골랐으면 km 에 가장 가까운 종목 기준
  assert.equal(raceForRun({ ...base, km: 5.4 }, RACES)?.distance, "5K");
  assert.equal(raceForRun({ ...base, km: 7.5 }, RACES), null, "가장 가까운 5K 의 15% 밖");
  assert.equal(raceForRun({ ...base, km: null }, RACES), null, "거리 모름");
  // 내 대회 없음 → auto 도 없음
  assert.equal(raceForRun({ ...base, myRaceId: null, km: 10 }, RACES), null);
  assert.equal(raceForRun({ ...base, myRaceId: "", km: 10, auto: true }, RACES), null);
  // 날짜 다름(한국 자정 경계 포함)
  assert.equal(raceForRun({ ...base, start: "2026-12-13", km: 10 }, RACES), null);
  assert.equal(raceForRun({ ...base, start: "2026-12-11T23:50:00+09:00", km: 10 }, RACES), null);
  // 날짜 없는 내 대회 · 예정 날짜 내 대회
  assert.equal(raceForRun({ start: "2027-04-04", regions: null, km: 10, myRaceId: "cheonan-yugwansun-peace-marathon" }, RACES), null);
  assert.equal(raceForRun({ start: "2027-02-28", regions: null, km: 21, myRaceId: "busan-hoedongho-trail-run" }, RACES)?.distance, "트레일 20K");
});

test("기본값 auto = true(내 대회 없이도 확정 대회 하나면 붙음) · false 면 꺼짐", () => {
  const q = { start: "2026-12-12", regions: "경기 성남시", km: 10 };
  assert.equal(raceForRun(q, RACES)?.raceId, "seongnam-heritage-run");
  assert.equal(raceForRun({ ...q, auto: undefined }, RACES)?.raceId, "seongnam-heritage-run");
  assert.equal(raceForRun({ ...q, auto: false }, RACES), null);
});

test("길 있는 기록도 ±15% 끝값: 10K = 8.5 · 11.5 맞음 · 8.4 · 11.6 안 맞음", () => {
  const q = { start: "2026-12-12", regions: "경기 성남시" };
  assert.equal(raceForRun({ ...q, km: 8.5 }, RACES)?.distance, "10K");
  assert.equal(raceForRun({ ...q, km: 11.5 }, RACES)?.distance, "10K");
  assert.equal(raceForRun({ ...q, km: 8.4 }, RACES), null);
  assert.equal(raceForRun({ ...q, km: 11.6 }, RACES), null);
  // 내 대회여도 거리가 15% 밖이면 종목은 비움(이름은 붙음)
  assert.equal(raceForRun({ ...q, km: 11.6, myRaceId: "seongnam-heritage-run" }, RACES)?.distance, null);
});
