// 로그인 알림(12/28 알림, 1/5 시행)과 위치 글. 글이 세 화면에 있고, 시행일 전에는 문과 웹 러닝 위치를 켤 수 없음.
//   node --experimental-strip-types --test tests/login-notice.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const legal = await import("../data/legal.ts");
const site = await import("../lib/site.ts");
const { LOGIN_NOTICE: N, LOC_USE_NOTICE: L, koreanDateOf } = legal;
const kstToday = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

test("알린 날과 시행일: 약관 제4조②의 7일을 지키고, 그 전날까지는 지금 약관", () => {
  assert.ok((Date.parse(N.effective) - Date.parse(N.posted)) / 86_400_000 >= 7);
  assert.equal(Date.parse(N.effective) - Date.parse(N.prevUntil), 86_400_000);
  assert.deepEqual([L.posted, L.effective], ["2026-12-28", "2027-01-27"], "위치는 30일 전 알림");
});

test("이용약관, 개인정보처리방침: 무엇이, 언제부터, 누구에게가 모두 있음", () => {
  for (const [name, doc] of [["약관", legal.TERMS], ["방침", legal.PRIVACY]]) {
    const text = JSON.stringify(doc.sections);
    for (const part of [`[공지 ${koreanDateOf(N.posted)}] ${N.title}`, `시행 ${koreanDateOf(N.effective)}`, "**이미 가입한 사람**: 달라지는 것 없음", "**둘러보던 사람**: 카카오나 Google로 로그인(무료)", "같은 브라우저에서 로그인하면 그대로 이어짐"]) assert.ok(text.includes(part), `${name}: ${part}`);
  }
  const guest = legal.TERMS.sections[0].blocks.flatMap((block) => (block.kind === "list" ? block.items : [])).find((text) => text.includes("**손님**: "));
  assert.ok(guest.includes(koreanDateOf(N.prevUntil)) && guest.includes(`${koreanDateOf(N.effective)}부터는 로그인 화면과`));
  assert.ok(JSON.stringify(legal.TERMS_PREV.sections).includes("가입 없이 대회·장소·날씨·소개 화면을 보는 사람."), "접힌 옛 약관은 그대로");
});

test("위치 글: 웹 러닝의 거리 재기와 앱의 [현재 위치]가 방침, 위치 약관, 앱 방침에 있음", () => {
  for (const doc of [legal.PRIVACY, legal.LOCATION_TERMS]) {
    const text = JSON.stringify(doc.sections);
    assert.ok(text.includes(`위치를 쓰는 곳** — 시행 ${koreanDateOf(L.effective)}`) && text.includes("좌표는 서버로 보내지 않음"));
  }
  const app = readFileSync(new URL("../app/privacy/runningbom/page.tsx", import.meta.url), "utf8");
  assert.match(app, /\[현재 위치\]를 눌러 가까운 동네를 찾을 때/);
  assert.doesNotMatch(app, /웹 화면은 기기 위치를 받지 않습니다/);
});

test("시행일 전에는 로그인 문과 웹 러닝 위치가 꺼져 있고, 날짜를 보고 저절로 켜지는 코드가 없음", () => {
  if (kstToday < N.effective) assert.equal(site.LOGIN_GATE_ON, false);
  if (kstToday < L.effective) assert.equal(site.WEB_RUN_TRACK_ON, false);
  const source = readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");
  for (const name of ["LOGIN_GATE_ON", "WEB_RUN_TRACK_ON"]) assert.match(source, new RegExp(`export const ${name}: boolean = (true|false);`));
});
