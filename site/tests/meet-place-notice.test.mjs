// 정모 장소 알림 두 개: 지도에서 고르기(12/28 알림, 1/5 시행), 네이버로 이름 찾기(12/28 알림, 1/27 시행).
// 글이 있어야 할 화면에 있고, 시행일 전에는 스위치를 켤 수 없음.
//   node --experimental-strip-types --test tests/meet-place-notice.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const legal = await import("../data/legal.ts");
const site = await import("../lib/site.ts");
const { MEET_PLACE_NOTICE: A, MEET_NAME_NOTICE: B, koreanDateOf: ko } = legal;
const kstToday = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const days = (n) => (Date.parse(n.effective) - Date.parse(n.posted)) / 86_400_000;
const all = (doc) => JSON.stringify(doc.sections);

test("지도에서 고르기는 7일 전, 네이버로 이름 찾기는 30일 전에 알림", () => {
  assert.ok(days(A) >= 7);
  assert.equal(Date.parse(A.effective) - Date.parse(A.prevUntil), 86_400_000);
  assert.ok(days(B) >= 30);
});

test("약관 제14조와 금지 줄: 그 전날까지는 목록에서만, 집과 숙소는 늘 금지, 건물 안은 시행일부터 됨, 접힌 옛 약관은 그대로", () => {
  const t4 = JSON.stringify(legal.TERMS.sections.find((s) => s.id === "t4"));
  for (const part of ["**공공장소만**", `${ko(A.prevUntil)}까지는`, `${ko(A.effective)}부터는 지도에서`, "**집과 숙소는 금지**", "가까운 바깥으로 옮겨질 수 있음", "역이나 가게처럼 건물 안이어도 됨"]) assert.ok(t4.includes(part), part);
  assert.ok(!t4.includes("건물 안·숙소 금지"));
  const t5 = JSON.stringify(legal.TERMS.sections.find((s) => s.id === "t5"));
  assert.ok(t5.includes(`집이나 숙소에서 모이자고 하기(${ko(A.prevUntil)}까지는 건물 안도)`) && !t5.includes("건물 안·숙소에서"));
  const old5 = JSON.stringify(legal.TERMS_PREV.sections.find((s) => s.id === "t5"));
  assert.equal(t5.replace(/집이나 숙소에서 모이자고 하기\([^)]*\)/, "집 주소·건물 안·숙소에서 모이자고 하기"), old5, "제5장은 이 한 줄만 다름");
  assert.ok(!all(legal.TERMS_PREV).includes(ko(A.effective)));
});

test("알림이 있어야 할 화면에 있음", () => {
  for (const doc of [legal.TERMS, legal.PRIVACY, legal.LOCATION_TERMS]) assert.ok(all(doc).includes(`[공지 ${ko(A.posted)}] ${A.title}** — 시행 ${ko(A.effective)}`));
  for (const doc of [legal.PRIVACY, legal.LOCATION_TERMS]) assert.ok(all(doc).includes(`[공지 ${ko(B.posted)}] ${B.title}** — 시행 ${ko(B.effective)}`));
  for (const doc of [legal.PRIVACY, legal.LOCATION_TERMS]) assert.ok(all(doc).includes("지도에서 고른 자리의"));
  assert.ok(all(legal.PRIVACY).includes("내가 연 정모(장소와 글까지)"), "탈퇴할 때 지우는 표");
  for (const doc of [legal.TERMS, legal.PRIVACY, legal.LOCATION_TERMS]) assert.ok(all(doc).includes("**핀이 가까운 바깥으로 옮겨질 수 있음.**"));
});

test("네이버로 가는 것: 시행일이 붙어 있고, 틀리게 될 옛 문장이 남지 않음", () => {
  for (const doc of [legal.PRIVACY, legal.LOCATION_TERMS]) assert.ok(all(doc).includes(`${ko(B.effective)}부터 정모 장소를 고를 때`));
  assert.ok(all(legal.PRIVACY).includes(`${ko(B.effective)}부터 정모 장소의 이름 찾기`));
  assert.ok(!all(legal.PRIVACY).includes("회원 좌표를 네이버에 보내지 않음") && !all(legal.LOCATION_TERMS).includes("로봄이 좌표를 보내지 않음"));
});

test("방침이 7일인 까닭을 글에 적음: 받는 항목은 그대로", () => {
  for (const doc of [legal.TERMS, legal.PRIVACY, legal.LOCATION_TERMS]) assert.ok(all(doc).includes("받는 항목은 지금과 같고(장소 이름, 좌표, 자세한 자리) 고르는 방법만 늘어남"));
});

test("시행일 전에는 두 스위치가 꺼져 있고, 날짜를 보고 저절로 켜지지 않음", () => {
  const source = readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");
  for (const [name, notice] of [["MEET_PIN_ANYWHERE_ON", A], ["MEET_NAVER_NAME_ON", B]]) {
    assert.match(source, new RegExp(`export const ${name}: boolean = (true|false);`), `${name} 스위치가 있어야 함`);
    assert.equal(source.split(`export const ${name}:`).length, 2, `${name}: 한 번만 적힘`);
    if (kstToday < notice.effective) assert.equal(site[name], false, `${name}: ${notice.effective} 전`);
  }
});
