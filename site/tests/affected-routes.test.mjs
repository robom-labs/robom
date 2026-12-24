// 바뀐 화면 고르기(scripts/affected-routes.mjs)가 시험을 덜 보게 만들지 않는지: 공용 파일은 전체, 화면 파일은 그 화면, 문서는 없음.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { affected, buildMatrix, keyedChanges, SCRIPT_ROUTES } from "../scripts/affected-routes.mjs";

const run = (...changed) => affected({ changed, base: "HEAD" });

test("공용 틀·설정·시험 도구·운영 파일이 바뀌면 전체", async () => {
  for (const path of ["site/app/layout.tsx", "site/package.json", "site/scripts/e2e.mjs", "site/scripts/e2e-fitcheck.mjs", "site/scripts/lib/fitcheck.js", "site/vite.config.ts", "ops/registry/apps.yml", ".github/workflows/guardrails.yml", "site/styles/tokens.css"]) {
    const result = await run(path);
    assert.equal(result.mode, "full", `${path} → ${result.mode}`);
    assert.ok(result.scripts.length >= Object.keys(SCRIPT_ROUTES).length, `${path} 전체인데 스크립트가 모자람`);
  }
});

test("지운 파일은 전체(어디서 쓰였는지 모르므로)", async () => {
  assert.equal((await run("site/components/no-such-file-anymore.tsx")).mode, "full");
});

test("한 화면 파일 → 그 화면 주소와 그 화면 시험만", async () => {
  const result = await run("site/app/plan/page.tsx");
  assert.equal(result.mode, "affected");
  assert.ok(result.routes.includes("/plan/"));
  assert.ok(result.scripts.includes("e2e-page-plan.mjs"));
  assert.ok(!result.scripts.includes("e2e-page-meet.mjs"));
});

test("묶음 4 서버 저장 스위치 · 앱 기록 올리기 · 쉬는 날 · 플랜 · 훈련 · 오늘 파일 → 꺼짐 e2e(e2e-page-save-off)", async () => {
  for (const path of ["site/lib/live/server-save.ts", "site/lib/records/rest.ts", "site/components/records/AppRecordsInbox.tsx", "site/components/log/rest-store.ts", "site/app/log/LogSync.tsx", "site/app/plan/page.tsx", "site/components/train-week/TrainWeek.tsx", "site/lib/train-week/week.ts", "site/app/train/page.tsx", "site/app/today/TodayScreen.tsx"]) {
    const result = await run(path);
    assert.ok(result.scripts.includes("e2e-page-save-off.mjs"), `${path} → ${result.mode} ${result.scripts.join(",")}`);
  }
});

test("훈련 화면 파일(components/train-week · lib/train-week) 하나하나 → 내 플랜 · 훈련 · 훈련 화면 · 꺼짐 e2e 넷 모두", async () => {
  const files = ["components/train-week", "lib/train-week"].flatMap((dir) => readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true }).filter((name) => /\.(tsx?|css)$/.test(name)).map((name) => `site/${dir}/${name}`));
  assert.ok(files.length >= 40 && files.includes("site/components/train-week/pc/PcPlanV3.tsx") && files.includes("site/lib/train-week/types.ts"), `파일 ${files.length}개`);
  for (const path of files) {
    const result = await run(path);
    for (const script of ["e2e-page-plan.mjs", "e2e-page-train.mjs", "e2e-page-train-week.mjs", "e2e-page-save-off.mjs"]) assert.ok(result.scripts.includes(script), `${path} → ${result.mode}: ${script} 빠짐`);
  }
});

test("대회 상세 틀이 바뀌면 대회 상세 모든 쪽", async () => {
  const result = await run("site/app/races/[slug]/page.tsx");
  const races = (await import("../scripts/site-routes.mjs")).raceRoutes;
  assert.equal(result.mode, "affected");
  for (const route of races) assert.ok(result.routes.includes(route), `${route} 빠짐`);
});

test("대회 자료가 바뀌면 모아 보기·목록·첫 화면은 꼭 본다", async () => {
  const result = await run("site/data/races.json");
  for (const route of ["/", "/races/", "/races/weekend/"]) assert.ok(result.routes.includes(route), `${route} 빠짐`);
});

test("대회 장소 · 코스 선 자료: 바뀐 대회 id 만 고른다(값 바뀜 · 새로 생김 · 빠짐)", () => {
  const before = JSON.stringify({ a: { lat: 1 }, b: { lat: 2 }, c: { lat: 3 } });
  const after = JSON.stringify({ a: { lat: 1 }, b: { lat: 9 }, d: { lat: 4 } });
  assert.deepEqual(keyedChanges(before, after).sort(), ["b", "c", "d"]);
  assert.deepEqual(keyedChanges(before, before), []);
});

test("대회 장소 자료가 그대로면 대회 상세 쪽을 고르지 않는다(대표 쪽과 next 뒤 전체가 봄)", async () => {
  const races = new Set((await import("../scripts/site-routes.mjs")).raceRoutes);
  for (const path of ["site/data/race-venues.json", "site/data/race-courses.json"]) {
    const result = await run(path);
    assert.notEqual(result.mode, "full", path);
    assert.equal(result.routes.filter((route) => races.has(route)).length, 0, `${path} → 대회 상세 ${result.routes.length}쪽`);
  }
});

test("코스 사진 → 그 코스 쪽", async () => {
  const places = (await import("../scripts/site-routes.mjs")).placeDetailRoutes;
  const route = places[0];
  const id = route.split("/").at(-2);
  const result = await run(`site/public/places/photos/${id}-1.webp`);
  assert.ok(result.routes.includes(route));
});

test("문서·단위 시험만 바뀌면 e2e 없음", async () => {
  const result = await run("README.md", "site/tests/plan.test.mjs", "site/README.md");
  assert.equal(result.mode, "none");
  assert.deepEqual((await buildMatrix(result)).include, []);
});

test("e2e-page 스크립트 자신이 바뀌면 그 스크립트만 돈다(이름 앞부분이 같은 다른 스크립트는 안 고름)", async () => {
  for (const script of ["e2e-page-train.mjs", "e2e-page-train-week.mjs", "e2e-page-log.mjs", "e2e-page-meet.mjs"]) assert.deepEqual((await run(`site/scripts/${script}`)).scripts, [script]);
});

test("새 화면 파일이 바뀌면 새 화면 시험만 돈다", async () => {
  for (const file of ["site/ui/js/sky.js", "site/ui-src/real-a.js"]) assert.deepEqual((await run(file)).scripts, ["e2e-page-new-ui.mjs"]);
});

test("일 나누기: 두 브라우저 모두, 전체면 모든 스크립트가 어느 일엔가 들어간다", async () => {
  const result = await run("site/app/layout.tsx");
  const { include } = await buildMatrix(result);
  for (const browser of ["chromium", "webkit"]) {
    const jobs = include.filter((job) => job.browser === browser);
    assert.ok(jobs.some((job) => job.part === "core"));
    assert.ok(jobs.some((job) => job.part === "fit"));
    const scripts = jobs.flatMap((job) => job.scripts.split(" ").filter(Boolean)).sort();
    assert.deepEqual(scripts, [...result.scripts].sort());
    const shards = jobs.filter((job) => job.part === "fit").map((job) => job.shard);
    const count = Number(shards[0].split("/")[1]);
    assert.deepEqual(shards, Array.from({ length: count }, (_, i) => `${i + 1}/${count}`));
  }
});

test("전체로 볼 때도 은퇴한 시험(scripts/retired)은 안 돌림", async () => {
  const { pageScripts } = await import("../scripts/affected-routes.mjs");
  const list = pageScripts();
  assert.ok(list.includes("e2e-page-meet-v2.mjs") && list.length > 30, `${list.length}`);
  assert.deepEqual(list.filter((name) => name.includes("/")), []);
});
