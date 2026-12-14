// 대회 화면 묶음 8(⑲ REVISION §62-4 합격선): 모든 대회가 정확히 한 묶음에(합 = 전체 · 겹침 0), 묶음 순서 = 표, 묶음 안 차례.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { register } from "node:module";

register("./support/ts-resolve.mjs", import.meta.url);
const { RACE_GROUPS, SIDE_GROUPS, groupOf, groupRaces, monthScope } = await import("../app/races/race-groups.ts");
const { raceBadge, CLOSING_DAYS } = await import("../app/races/race-status.ts");
const { daysUntil, monthKey } = await import("../lib/dates.ts");

const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
const rows = (today) => races.map((race, index) => ({ ...race, badge: raceBadge(race, today), km: (index * 37) % 300 }));
/** 자료 안 여러 날을 오늘로(대회 날 · 마감 날 · 접수 시작 날 · 자료 밖 날) — 묶음마다 대회가 들게. */
const TODAYS = [
  "2026-12-12",
  ...new Set(races.flatMap((race) => [race.date, race.regClose?.slice(0, 10), race.regOpen?.slice(0, 10)]).filter(Boolean).sort().filter((_, index, list) => index % Math.ceil(list.length / 12) === 0)),
  "2030-01-01",
];

test("묶음 8: 순서 = §62-4 표 · 처음 보이는 줄 · PC 오른쪽 칸 = 오늘 · 마감 임박", () => {
  assert.deepEqual(RACE_GROUPS.map((group) => group.label), ["오늘 대회", "마감 임박", "접수 중", "접수 예정", "접수 확인 필요", "접수 마감", "날짜 미정", "끝난 대회"]);
  assert.deepEqual(RACE_GROUPS.map((group) => group.first), ["all", 5, 5, 5, 3, 0, 0, 0]);
  assert.deepEqual([...SIDE_GROUPS], ["today", "closing"]);
});

for (const today of TODAYS) {
  test(`${today}: 대회 ${races.length}개가 정확히 한 묶음에(합 = 전체 · 겹침 0)`, () => {
    const all = rows(today);
    const groups = groupRaces(all, today);
    const seen = new Map();
    for (const group of RACE_GROUPS) for (const race of groups[group.key]) {
      assert.equal(seen.has(race.id), false, `${race.id}: ${seen.get(race.id)} · ${group.key} 두 곳`);
      seen.set(race.id, group.key);
    }
    assert.equal(seen.size, all.length, "합 = 전체");
    assert.equal(RACE_GROUPS.reduce((sum, group) => sum + groups[group.key].length, 0), races.length, "묶음 개수 합 = 전체");
  });

  test(`${today}: 묶음마다 드는 대회 · 묶음 안 차례`, () => {
    const groups = groupRaces(rows(today), today);
    for (const race of groups.today) assert.equal(race.date, today);
    for (const race of groups.tba) assert.equal(race.date, null);
    for (const race of groups.closing) {
      assert.equal(race.badge.key, "closing");
      const left = daysUntil(race.regClose.slice(0, 10), today);
      assert.ok(left >= 0 && left <= CLOSING_DAYS, `${race.id}: 마감 ${left}일`);
    }
    for (const [key, badge] of [["open", "open"], ["soon", "soon"], ["check", "unknown"], ["closed", "closed"], ["ended", "ended"]]) {
      for (const race of groups[key]) {
        assert.equal(race.badge.key, badge, `${race.id} → ${key}`);
        assert.ok(race.date && race.date !== today, `${race.id}: 날짜가 있고 오늘이 아님`);
      }
    }
    const sorted = (list, key, dir = 1) => list.every((race, index) => index === 0 || dir * key(list[index - 1]).localeCompare(key(race)) <= 0);
    assert.ok(groups.today.every((race, index) => index === 0 || groups.today[index - 1].km <= race.km), "오늘 대회 = 가까운 순");
    assert.ok(sorted(groups.closing, (race) => race.regClose.slice(0, 10)), "마감 임박 = 마감 빠른 순");
    assert.ok(sorted(groups.open, (race) => race.date), "접수 중 = 대회 날 빠른 순");
    assert.ok(sorted(groups.soon, (race) => race.regOpen?.slice(0, 10) ?? "9999"), "접수 예정 = 접수 시작 빠른 순");
    assert.ok(sorted(groups.check, (race) => race.date), "접수 확인 필요 = 대회 날 빠른 순");
    assert.ok(sorted(groups.closed, (race) => race.date), "접수 마감 = 대회 날 빠른 순");
    assert.ok(groups.tba.every((race, index) => index === 0 || groups.tba[index - 1].name.localeCompare(race.name, "ko") <= 0), "날짜 미정 = 가나다");
    assert.ok(sorted(groups.ended, (race) => race.date, -1), "끝난 대회 = 최근 순");
  });
}

test("달을 넘기면 묶음도 그 달 기준: 그 달 대회만 · 오늘 대회 · 날짜 미정 0 · 합 = 그 달 대회 수", () => {
  const today = "2026-12-12";
  const all = rows(today);
  assert.equal(monthScope(all, "2026-12", "2026-12").length, races.length, "이번 달 = 전부");
  for (const month of [...new Set(races.filter((race) => race.date).map((race) => monthKey(race.date)))]) {
    if (month === "2026-12") continue;
    const scope = monthScope(all, month, "2026-12");
    const groups = groupRaces(scope, today);
    assert.equal(scope.length, races.filter((race) => race.date && monthKey(race.date) === month).length, month);
    assert.equal(RACE_GROUPS.reduce((sum, group) => sum + groups[group.key].length, 0), scope.length, `${month}: 합 = 그 달`);
    assert.equal(groups.today.length + groups.tba.length, 0, `${month}: 오늘 대회 · 날짜 미정 없음`);
  }
});

test("groupOf: 날짜 미정은 접수 상태와 상관없이 ⑦ · 오늘 열리는 대회는 접수 상태보다 ①", () => {
  const today = "2026-12-12";
  const base = { id: "x", name: "x" };
  assert.equal(groupOf({ ...base, date: null, regOpen: null, regClose: "2026-12-14T23:59:00+09:00", badge: { key: "closing", label: "" } }, today), "tba");
  assert.equal(groupOf({ ...base, date: today, regOpen: null, regClose: "2026-11-01", badge: { key: "closed", label: "" } }, today), "today");
  assert.equal(groupOf({ ...base, date: "2027-03-01", regOpen: null, regClose: null, badge: { key: "unknown", label: "" } }, today), "check");
});
