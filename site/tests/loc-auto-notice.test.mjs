// 공지 "위치 사용 방식이 바뀌어요"(웹 loc.auto): 방침 15번 · 위치 약관 제3조 자리에 있고, 시행일은 게시일 + 30일 이상(위치 약관 제3조② · 방침 15번의 30일 전 알림, 총괄 12/12).
// 빌드 없이 data/legal.ts 를 바로 읽는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LOC_AUTO_NOTICE, LOC_AUTO_NOTICE_POSTED, LOCATION_TERMS, PRIVACY } from "../data/legal.ts";

const DAY = 86_400_000;
const korean = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };
const textOf = (doc, id) => JSON.stringify(doc.sections.find((section) => section.id === id)?.blocks ?? []);

test("공지: 위치 사용 방식이 바뀌어요 — 시행일은 게시일 + 30일 이상", () => {
  assert.equal(LOC_AUTO_NOTICE.title, "위치 사용 방식이 바뀌어요");
  assert.equal(LOC_AUTO_NOTICE.posted, LOC_AUTO_NOTICE_POSTED);
  for (const iso of [LOC_AUTO_NOTICE_POSTED, LOC_AUTO_NOTICE.effective]) assert.match(iso, /^\d{4}-\d{2}-\d{2}$/);
  const days = (Date.parse(LOC_AUTO_NOTICE.effective) - Date.parse(LOC_AUTO_NOTICE_POSTED)) / DAY;
  assert.ok(days >= 30, `시행일은 게시일 + 30일 이상: ${days}일`);
  // 게시일은 한 곳(TODO(merge-day) 바로 아래)에서만 정한다.
  const source = readFileSync(new URL("../data/legal.ts", import.meta.url), "utf8");
  assert.match(source, /TODO\(merge-day\)[^\n]*\n\s*export const LOC_AUTO_NOTICE_POSTED = "\d{4}-\d{2}-\d{2}";/);
});

test("공지: 방침 15번과 위치 약관 제3조 자리에 같은 글", () => {
  for (const [name, doc, id] of [["privacy", PRIVACY, "changes"], ["location", LOCATION_TERMS, "l1"]]) {
    const text = textOf(doc, id);
    assert.ok(text.includes(LOC_AUTO_NOTICE.title), `${name}: 제목`);
    assert.ok(text.includes(`공지 ${korean(LOC_AUTO_NOTICE_POSTED)}`), `${name}: 게시일`);
    assert.ok(text.includes(`시행 ${korean(LOC_AUTO_NOTICE.effective)}`), `${name}: 시행일`);
    for (const fact of ["위치기반서비스 이용약관에 동의하고", "위치를 허락했다면", "쪽을 열 때 위치를 한 번 찾음", "동 이름을 이 기기에", "좌표는 지금처럼 서버로 보내지 않음"]) {
      assert.ok(text.includes(fact), `${name}: ${fact}`);
    }
  }
});
