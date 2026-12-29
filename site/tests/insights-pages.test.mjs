// 워치·건강 분석 화면(MASTER_PLAN §17) 렌더 계약. `npm test` 가 빌드한 워커로 쪽을 그려 본다.
import assert from "node:assert/strict";
import test from "node:test";
import { connectRoutes, premiumVisible, prerenderRoutes, sitemapRoutes } from "../scripts/site-routes.mjs";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `insights-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);
async function html(path) {
  const { default: worker } = await workerModule;
  const res = await worker.fetch(new Request(`https://robom.kr${path.replace(/\/$/, "") || "/"}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(res.status, 200, path);
  return (await res.text()).replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, "");
}
const text = (h) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("기록 상세: 달리기 자세(로봄 타이머 케이던스) · 자세 점수(프리미엄, 사전 체험) · 심폐(갤럭시 기준) · 그래프 더 보기", async () => {
  const h = await html("/log/2026-12-03-tempo/");
  const t = text(h);
  // 22-P1(§65-1): 열림이면 자세 점수가 흐림 · 버튼 없이 바로 보이고, 옛 길(paid)이면 "사전 체험하기 (남은 3/3)".
  if (premiumVisible) assert.ok(t.includes("사전 체험하기 (남은 3/3)"), "사전 체험 버튼");
  else for (const gone of ["사전 체험", "프리미엄 전용", "ins-blur", "ins-locked"]) assert.ok(!h.includes(gone), `열림: ${gone} 없음`);
  for (const word of ["달리기 자세", "로봄 타이머", "자세 점수 · 고칠 점 1개", "심폐", "VO2max", "잠잘 때 최저 심박", "갤럭시 기준", "그래프 더 보기", "이 기기는 안 줌"]) assert.ok(t.includes(word), word);
  assert.doesNotMatch(t, /부상|위험|진단/);
  // 워치만 쓴 기록: 케이던스도 "이 기기는 안 줌"
  const watch = text(await html("/log/2026-12-01-easy/"));
  assert.match(watch, /케이던스 이 기기는 안 줌/);
});

test("내 정보·설정·대회 상세에 실력 카드·가져오는 항목(대회 상세에 예시 러너의 예상 기록 없음, 말씀 309)", async () => {
  // 시안 2판 오늘은 날씨 · 옷 · 시간 칸뿐(준비도 카드 없음) — 준비도는 내 정보 쪽에서 본다.
  const me = text(await html("/me/"));
  assert.match(me, /실력 카드/);
  assert.match(me, /52:10/);
  const settings = text(await html("/settings/"));
  // ㉒ 22-W1: 가민 줄은 open 에서 "앱에서 연결" · paid 는 옛 "준비 중 · 열리면 알림".
  for (const word of ["가져오는 항목", premiumVisible ? "준비 중 · 열리면 알림" : "앱에서 연결", "VO2max", "심박 변이(HRV)"]) assert.ok(settings.includes(word), word);
  const race = text(await html("/races/ahn-jung-geun-peace-marathon/"));
  assert.doesNotMatch(race, /내 예상 기록|미리 보기/);
  const other = text(await html("/races/" + prerenderRoutes.find((p) => /^\/races\/[^/]+\/$/.test(p) && !p.includes("ahn-jung-geun")).split("/")[2] + "/"));
  assert.doesNotMatch(other, /내 예상 기록/);
});

test("가민 연결 돌아오는 곳은 프리렌더되고, 검색·사이트맵에서 빠진다", async () => {
  assert.deepEqual(connectRoutes, ["/connect/garmin/callback/"]);
  assert.ok(prerenderRoutes.includes("/connect/garmin/callback/"));
  assert.ok(!sitemapRoutes.includes("/connect/garmin/callback/"));
  const h = await html("/connect/garmin/callback/");
  assert.match(h, /<meta name="robots" content="noindex, nofollow"/);
  assert.match(text(h), /가민 연결/);
});
