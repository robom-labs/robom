// 대개편 0-B ⑤⑥: 모든 쪽에 실리던 큰 파일 떼기 · 끊김 띠·오류 틀을 틀이 한 번만 · 홈 화면(끊겨도 보기)은 준비만(꺼짐).
import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import test from "node:test";

const src = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("장소 목록(data/places.ts)은 사진 출처 목록(place-photos.json)을 싣지 않는다 — 사진은 data/place-photos.ts", async () => {
  assert.doesNotMatch(await src("data/places.ts"), /place-photos\.json/);
  assert.match(await src("data/place-photos.ts"), /import photosRaw from "\.\/place-photos\.json"/);
});

test("끊김 띠는 틀(AppShell)이 한 번만 — 쪽마다 따로 두지 않는다", async () => {
  assert.match(await src("components/shell/AppShell.tsx"), /<OfflineBand \/>/);
  for (const path of ["app/places/PlacesBrowser.tsx", "app/premium/page.tsx", "app/help/page.tsx"]) assert.doesNotMatch(await src(path), /OfflineBand/, path);
});

test("오류 쪽도 앱 틀 안(메뉴·아래 탭 그대로)", async () => {
  const error = await src("app/error.tsx");
  assert.match(error, /<AppShell><ErrorScreen framed/);
});

test("끊겨도 보기 서비스워커는 준비만: 꺼져 있고, 켜도 로그인·내 자료 쪽과 다른 주소는 건드리지 않는다", async () => {
  assert.match(await src("lib/pwa.ts"), /export const PWA_OFFLINE_ON = false;/);
  const sw = await src("public/sw-offline.js");
  assert.match(sw, /url\.origin !== self\.location\.origin\) return;/);
  assert.match(sw, /\(auth\|login\|welcome\|account\|settings\|me\|log\)/);
  assert.match(sw, /request\.method !== "GET"\) return;/);
  assert.match(await src("app/PwaRegistration.tsx"), /if \(PWA_OFFLINE_ON\)/);
});

test("빌드 결과: 사진 출처 조각이 오늘·설정·대회·모임 쪽 첫 받기 목록에 없다", async (t) => {
  const assets = new URL("../dist/static/assets/", import.meta.url);
  if (!(await stat(assets).catch(() => null))) return t.skip("빌드 결과 없음");
  const names = (await readdir(assets)).filter((name) => name.endsWith(".js"));
  const photoChunks = [];
  for (const name of names) {
    const text = await readFile(new URL(name, assets), "utf8");
    if (text.includes("licenseUrl") && text.includes("kto-gallery") && text.length > 100_000) photoChunks.push(name);
  }
  assert.ok(photoChunks.length >= 1, "사진 출처 조각을 찾음");
  for (const route of ["today", "settings", "races", "meet"]) {
    const html = await readFile(new URL(`../dist/static/${route}/index.html`, import.meta.url), "utf8");
    for (const chunk of photoChunks) assert.ok(!html.includes(chunk), `/${route}/ 이 ${chunk} 를 받음`);
  }
});

test("모든 쪽에 실리는 회원 문·알림 종은 모임 화면 코드를 바로 부르지 않는다(작은 live-db 만)", async () => {
  const gate = await src("components/auth/MemberGate.tsx");
  assert.doesNotMatch(gate, /from "@\/components\/meet\/live"/);
  assert.match(gate, /lazy\(\(\) => import\("@\/components\/meet\/live"\)/);
  assert.doesNotMatch(gate, /^import \{ MemberTemp \}/m);
  // v2 틀 1차: 화면 조각을 Gate*·gate-* 로 나눴다 — 나눈 파일도 모임 코드·온도 카드를 바로 부르지 않는다.
  for (const name of ["GateLoginFirst.tsx", "GateMemberEmpty.tsx", "GateMemberPlan.tsx", "gate-member-today.tsx", "gate-member-sessions.ts"]) {
    const part = await src(`components/auth/${name}`);
    assert.doesNotMatch(part, /from "@\/components\/meet\/live"/, `gate/${name}`);
    assert.doesNotMatch(part, /^import \{ MemberTemp \}/m, `gate/${name}`);
  }
  assert.match(await src("components/shell/NotifyBell.tsx"), /from "@\/components\/meet\/live-db"/);
});
