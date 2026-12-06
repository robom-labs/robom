// 프리미엄 한도(MASTER_PLAN §15-20, 12/6 밤 최종): 무료 = 조금 모자람, 프리미엄 = 넉넉하게, 사전 체험 = 무료 숫자.
// 사이트 숫자가 한 곳(lib/site PREMIUM_LIMITS)에서 나오고, 미리 보기 상수·한도표·서버 plan_limits 값과 같은지 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PREMIUM_LIMITS, PREMIUM_PERK_LINE, TASTE_ROWS, premiumHas } from "../lib/site.ts";

test("프리미엄 한도 숫자 = §15-20 (톡방 30 · 운영 5 · 정모 7 · 플랜 5 · 알림 30 · 훈련 100 · 장소 요청 5)", () => {
  assert.deepEqual({ ...PREMIUM_LIMITS }, { chatRooms: 30, crewRoomsOwned: 5, meetupsHosting: 7, activePlans: 5, raceAlerts: 30, savedWorkouts: 100, placeRequests: 5 });
  assert.equal(PREMIUM_PERK_LINE, "톡방 30개 · 크루방 운영 5개");
  assert.equal(premiumHas(30), "프리미엄은 30개");
});

test("한도표: 사전 체험 칸 = 무료 칸, 프리미엄 칸은 숫자(무제한 아님)", () => {
  const row = (label) => TASTE_ROWS.find((item) => item.label === label);
  const want = { "톡방 참여": ["3개", "30개"], "동시에 여는 정모": ["2개", "7개"], "진행 중 플랜": ["1개", "5개"], "장소 추가 요청": ["2개", "5개"], "대회 접수 알림": ["3개", "30개"], "내가 만든 훈련·루틴 저장": ["3개씩", "100개씩"] };
  for (const [label, [free, premium]] of Object.entries(want)) {
    const item = row(label);
    assert.ok(item, label);
    assert.equal(item.free, free, `${label} 무료`);
    assert.equal(item.taste, free, `${label} 사전 체험 = 무료`);
    assert.equal(item.premium, premium, `${label} 프리미엄`);
  }
  assert.ok(!TASTE_ROWS.some((item) => item.premium === "무제한"), "무제한 칸 없음");
  for (const label of ["코치 목소리", "프리미엄 훈련법", "러너 헬스 프로그램", "공유 카드 디자인"]) assert.equal(row(label).premium, "전부", label);
});

test("미리 보기 상수와 서버 plan_limits 가 같은 숫자", async () => {
  const preview = await readFile(new URL("../data/meet-preview.ts", import.meta.url), "utf8");
  const constant = (name) => Number(preview.match(new RegExp(`export const ${name} = (\\d+);`))?.[1]);
  assert.equal(constant("ROOM_LIMIT"), 3);
  assert.equal(constant("RUN_LIMIT"), 1);
  assert.equal(constant("ROOM_LIMIT_PREMIUM"), PREMIUM_LIMITS.chatRooms);
  assert.equal(constant("RUN_LIMIT_PREMIUM"), PREMIUM_LIMITS.crewRoomsOwned);
});
