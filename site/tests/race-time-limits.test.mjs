import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => JSON.parse(readFileSync(new URL(`../../race-factory/${path}`, import.meta.url), "utf8"));
const races = new Map(read("races-2027.json").map((race) => [race.id, race]));
const { limits, looked } = read("time-limits.json");
// 근거로 쓰지 않기로 한 곳. 여기 주소가 값의 근거로 들어오면 막는다.
const NOT_A_SOURCE = /(^|\.)(mara1080\.com|tjrace\.net|runable\.me|naver\.com|kakao\.com|daum\.net|google\.com)$/;

test("제한 시간은 우리 목록의 대회에만, 공식 주소와 본 날짜와 함께 있다", () => {
  for (const [id, row] of Object.entries(limits)) {
    assert.ok(races.has(id), `${id}: 목록에 없는 대회`);
    assert.ok(!looked[id], `${id}: 값이 있는데 없음에도 적힘`);
    assert.match(row.source, /^https?:\/\//, id);
    assert.doesNotMatch(new URL(row.source).hostname, NOT_A_SOURCE, id);
    assert.match(row.checked, /^\d{4}-\d{2}-\d{2}$/, id);
    if (row.edition !== undefined) assert.ok(row.edition >= 2020 && row.edition <= 2027, id);
    assert.ok(row.items.length > 0, id);
  }
});

test("종목마다 끝나는 때가 하나씩 있고 종목 이름이 겹치지 않는다", () => {
  for (const [id, { items }] of Object.entries(limits)) {
    assert.equal(new Set(items.map((item) => item.label)).size, items.length, id);
    for (const item of items) {
      const hasSeconds = Number.isInteger(item.sec) && item.sec > 0;
      assert.ok(hasSeconds || /^\d{2}:\d{2}$/.test(item.closeAt ?? ""), `${id} ${item.label}`);
      for (const gate of item.gates ?? []) assert.ok(gate.at || gate.sec < item.sec, `${id} ${gate.name}`);
    }
  }
});

test("없음과 막힘에는 연 주소와 날짜가 있다", () => {
  for (const [id, row] of Object.entries(looked)) {
    assert.ok(["none", "blocked"].includes(row.result), id);
    assert.match(row.source, /^https?:\/\//, id);
    assert.match(row.checked, /^\d{4}-\d{2}-\d{2}$/, id);
  }
});

test("재는 기준은 공식 글의 말이 함께 남은 것만 적는다", () => {
  for (const [id, row] of Object.entries(limits)) {
    const based = row.items.filter((item) => item.basis !== undefined);
    for (const item of based) assert.ok(["gun", "own"].includes(item.basis), `${id} ${item.label}`);
    assert.equal(based.length > 0, Boolean(row.basisNote), id);
  }
});
