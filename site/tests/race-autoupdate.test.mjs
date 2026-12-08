// 대회 자료가 사람 손 없이 새로 고쳐지는 흐름의 시험(네트워크 없음):
//  - 정적 HTML 의 '오늘'(lib/dates.ts pickRenderDay)
//  - 공식 페이지 지킴이(race-factory/factory/watch.mjs): 글 다듬기·날짜 후보·표시 이어 가기·robots.txt·이슈 글
//  - 자동 합치기 조건(ops/scripts/data-auto-merge.mjs): 허용 파일·필수 검사·PR 조건
//  - 코스 칸(race-factory/factory/courses.mjs): GPX → 선, 종목 이름
//  - 워크플로가 대회 자료를 스스로 고치지 않는지, PR 코드를 받지 않는지
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { pickRenderDay } from "../lib/dates.ts";
import { extractDates, nameTokens, nearName, normalizeHtml, raceSignals, renderIssue, robotsAllows, updatePending, updateUrlState } from "../../race-factory/factory/watch.mjs";
import { policyProblems, prProblems, requiredChecksState, REQUIRED_CHECKS } from "../../ops/scripts/data-auto-merge.mjs";
import { gpxEntries, gpxToCourse, lineKm, parseGpx, siteDistance } from "../../race-factory/factory/courses.mjs";

const repoFile = (path) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");

test("정적 HTML 의 오늘: 빌드 날과 자료 기준일 중 늦은 날", () => {
  assert.equal(pickRenderDay("2026-12-20", "2026-12-05"), "2026-12-20", "자료를 안 고쳐도 빌드 날로 굽는다");
  assert.equal(pickRenderDay("2026-12-01", "2026-12-05"), "2026-12-05", "자료 기준일보다 이르지 않다");
  assert.equal(pickRenderDay(undefined, "2026-12-05", "2026-12-09"), "2026-12-09", "빌드 날이 없으면 지금");
  assert.equal(pickRenderDay("nope", "2026-12-05", "2026-12-03"), "2026-12-05");
});

test("지킴이: 글 다듬기는 스크립트·태그·시계·방문자 수를 뺀다", () => {
  const a = normalizeHtml("<html><script>var t=1</script><p>대회일시 : 2027년 3월 21일&nbsp;</p><span>오늘 123</span> 10:31:22</html>");
  const b = normalizeHtml("<html><script>var t=2</script><p>대회일시 : 2027년 3월 21일 </p><span>오늘 456</span> 11:02:01</html>");
  assert.equal(a, b);
  assert.match(a, /대회일시 : 2027년 3월 21일/);
  assert.doesNotMatch(a, /var t/);
});

test("지킴이: 날짜 후보 뽑기(여러 모양 · 해 범위 · 대회일 근처)", () => {
  const text = "■ 대회요강 - 대회일시 : 2027년2월28일 08:00 - 신청기간 : ~2월27일 / 일정표 20270418 · 27.03.28 · 2027. 4. 2(금) · 2026.10.10 · 21.0975km · 2027년 접수 5월 18일 시작";
  const found = extractDates(text, { years: [2027, 2028] });
  const days = found.map((item) => item.date);
  for (const day of ["2027-02-28", "2027-04-18", "2027-03-28", "2027-04-02", "2027-05-18"]) assert.ok(days.includes(day), day);
  assert.ok(!days.includes("2026-10-10"), "지난 해는 후보 아님");
  assert.ok(found.find((item) => item.date === "2027-02-28").strong, "대회일시 근처는 strong");
  assert.deepEqual(nameTokens("제3회 한양도성길 트레일런대회"), ["한양도성길"]);
  const schedule = "서울 한양도성길 20270418 부산 영도태종대트레일 20270321 부산 회동호트레일 20270227";
  const near = nearName(schedule, extractDates(schedule, { years: [2027] }), ["회동호"]);
  assert.ok(near.some((item) => item.date === "2027-02-27"));
});

const pageOf = (text, extra = {}) => ({ ok: true, status: 200, text, hash: "h1", ...extra });

test("지킴이: 미정 대회에 새 날짜 후보 · 지난 대회 · 날짜 다름 · 죽은 페이지", () => {
  const today = "2026-12-08";
  const tba = { id: "a", name: "서울하프마라톤", year: 2027, date: null, status: "미정", official_url: "https://a.example/", registration_url: null, sources: [{ url: "https://a.example/", checked: "2026-12-05" }] };
  const pages = new Map([["https://a.example/", pageOf("2027 서울하프마라톤 대회일 : 2027년 4월 25일(일) 08:00 · 인증 유효기간 2025.09.21 ~ 2028.09.20")]]);
  const signals = raceSignals(tba, pages, { today, shared: new Set() });
  const newDate = signals.find((item) => item.kind === "new_date");
  assert.ok(newDate, "새 날짜 후보");
  assert.deepEqual(newDate.detail.candidates.map((item) => item.date), ["2027-04-25"], "먼 날짜(450일 밖)는 후보 아님");

  const ended = { ...tba, id: "b", date: "2026-12-06", status: "확정" };
  assert.ok(raceSignals(ended, new Map(), { today, shared: new Set() }).some((item) => item.kind === "ended"));

  const dated = { ...tba, id: "c", date: "2027-04-18", status: "확정" };
  const moved = new Map([["https://a.example/", pageOf("대회일시 : 2027년 4월 4일")]]);
  assert.ok(raceSignals(dated, moved, { today, shared: new Set() }).some((item) => item.kind === "date_mismatch"));
  const same = new Map([["https://a.example/", pageOf("대회일시 : 2027년 4월 18일")]]);
  assert.ok(!raceSignals(dated, same, { today, shared: new Set() }).some((item) => item.kind === "date_mismatch"));

  const dead = new Map([["https://a.example/", { ok: false, status: 404, dead: true }]]);
  assert.ok(raceSignals(dated, dead, { today, shared: new Set() }).some((item) => item.kind === "dead"));
});

test("지킴이: 페이지 상태 — 바뀜·자주 바뀜·막힘·처음부터 못 연 곳은 죽음 아님", () => {
  let { entry, page } = updateUrlState(undefined, { ok: true, status: 200, text: "a" }, "2026-12-08");
  assert.equal(page.changed, false, "처음 본 날은 바뀜 아님");
  ({ entry, page } = updateUrlState(entry, { ok: true, status: 200, text: "b" }, "2026-12-09"));
  assert.equal(page.changed, true);
  for (const [index, text] of ["c", "d", "e"].entries()) ({ entry, page } = updateUrlState(entry, { ok: true, status: 200, text }, `2026-12-1${index}`));
  assert.equal(page.changed, false, "거의 매번 바뀌는 페이지는 바뀜으로 올리지 않음");
  const blocked = updateUrlState(entry, { ok: false, status: 403 }, "2026-12-20");
  assert.equal(blocked.entry.blockedUntil, "2027-01-19", "403 은 30일 동안 다시 두드리지 않음");
  const never = updateUrlState(undefined, { ok: false, status: 404 }, "2026-12-08");
  assert.equal(never.page.dead, false, "한 번도 못 연 곳은 죽음 아님(못 염)");
  const gone = updateUrlState(entry, { ok: false, status: 404 }, "2026-12-20");
  assert.equal(gone.page.dead, true, "열렸던 페이지의 404 는 죽음");
});

test("지킴이: 표시는 다시 확인할 때까지 남고, 확인하면 내려가 같은 신호로 다시 오르지 않는다", () => {
  const state = {};
  const race = { id: "r", sources: [{ url: "u", checked: "2026-12-05" }] };
  const signal = { kind: "changed", signature: "changed:u:h2", detail: { url: "u" } };
  assert.ok(updatePending(state, race, [signal], "2026-12-08").changed);
  assert.equal(updatePending(state, race, [], "2026-12-09").changed.since, "2026-12-08", "글 바뀜은 확인 전까지 남는다");
  race.sources[0].checked = "2026-12-09";
  assert.deepEqual(updatePending(state, race, [signal], "2026-12-10"), {}, "확인했으면 같은 신호는 다시 안 올림");
  assert.ok(updatePending(state, race, [{ ...signal, signature: "changed:u:h3" }], "2026-12-11").changed, "또 바뀌면 다시 올림");
  const tba = { id: "t", sources: [{ url: "u", checked: "2026-12-05" }] };
  updatePending(state, tba, [{ kind: "new_date", signature: "new_date:2027-04-25", detail: { candidates: [] } }], "2026-12-08");
  assert.deepEqual(updatePending(state, tba, [], "2026-12-09"), {}, "날짜 후보가 사라지면 내린다");
});

test("지킴이: robots.txt 를 지킨다", () => {
  assert.equal(robotsAllows("User-agent: *\nDisallow: /", "/run/1000.asp"), false);
  assert.equal(robotsAllows("User-agent:*\nDisallow:/\nAllow:/$", "/"), true);
  assert.equal(robotsAllows("User-agent:*\nDisallow:/\nAllow:/$", "/run/9000.asp?T=1"), false);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /admin", "/notice"), true);
  assert.equal(robotsAllows("", "/x"), true);
});

test("지킴이: 이슈 글은 쉬운 한국어, 후보는 사실이 아니라고 밝힌다", () => {
  const body = renderIssue({
    today: "2026-12-08",
    counts: { urls: 3, ok: 2, failed: 1, skipped: 0 },
    flagged: [{ id: "a", name: "서울하프마라톤", status: "미정", date: null, kinds: { new_date: { since: "2026-12-08", detail: { candidates: [{ date: "2027-04-25", snippet: "대회일 2027년 4월 25일", url: "https://a.example/", strong: true }] } } } }],
  });
  assert.match(body, /후보일 뿐 사실이 아니에요/);
  assert.match(body, /새 날짜가 보이는 대회/);
  assert.match(body, /https:\/\/robom\.kr\/races\/a\//);
  assert.match(renderIssue({ today: "2026-12-08", counts: { urls: 0, ok: 0, failed: 0, skipped: 0 }, flagged: [] }), /확인할 것이 없어요/);
});

test("자동 합치기: 대회 자료 파일만, 지우기·이름 바꾸기·코드·워크플로·ROUTINE 은 사람이", () => {
  const ok = ["race-factory/batches/seoul.json", "race-factory/races-2027.json", "site/data/races.json", "site/data/races-meta.json", "site/data/race-venues.json", "site/data/corrections/races.json", "race-factory/courses/gpx-lines.json", "site/public/sitemap.xml"];
  assert.deepEqual(policyProblems(ok.map((filename) => ({ filename, status: "modified" }))), []);
  for (const filename of [".github/workflows/deploy-site-pages.yml", "race-factory/ROUTINE.md", "race-factory/factory/watch.mjs", "site/data/races.ts", "site/data/places.json", "site/data/place-photos.json", "site/tests/race-course.test.mjs", "site/scripts/build-races.mjs", "race-factory/README.md"]) {
    assert.equal(policyProblems([{ filename, status: "modified" }]).length, 1, filename);
  }
  assert.equal(policyProblems([{ filename: "site/data/races.json", status: "removed" }]).length, 1);
  assert.equal(policyProblems([{ filename: "site/data/races.json", previous_filename: "site/data/x.json", status: "renamed" }]).length, 1);
  assert.equal(policyProblems([]).length, 1, "빈 PR 은 안 합침");
});

test("자동 합치기: 필수 검사 4개가 GitHub Actions 로 모두 success 여야 한다", () => {
  const run = (name, conclusion, id = 1, extra = {}) => ({ id, name, status: "completed", conclusion, app: { slug: "github-actions" }, ...extra });
  const green = REQUIRED_CHECKS.map((name, index) => run(name, "success", index + 1));
  assert.equal(requiredChecksState(green), "success");
  assert.equal(requiredChecksState(green.slice(1)), "pending", "하나라도 안 돌았으면 기다림");
  assert.equal(requiredChecksState([...green, run("site", "failure", 99)]), "failure", "다시 돈 나중 결과를 본다");
  assert.equal(requiredChecksState([...green.filter((item) => item.name !== "site"), run("site", "success", 5, { app: { slug: "someone-else" } })]), "pending", "다른 앱이 만든 같은 이름은 세지 않음");
  assert.equal(requiredChecksState([...green.filter((item) => item.name !== "site"), { ...run("site", null, 7), status: "in_progress" }]), "pending");
  const pr = { state: "open", draft: false, base: { ref: "main" }, head: { repo: { full_name: "robom-labs/robom" } }, labels: [{ name: "data-auto" }] };
  assert.deepEqual(prProblems(pr, "robom-labs/robom"), []);
  assert.equal(prProblems({ ...pr, head: { repo: { full_name: "someone/robom" } } }, "robom-labs/robom").length, 1, "포크는 안 합침");
  assert.equal(prProblems({ ...pr, labels: [] }, "robom-labs/robom").length, 1, "라벨 없으면 안 합침");
});

test("워크플로: 지킴이는 main·대회 자료를 고치지 않고, 자동 합치기는 PR 코드를 받지 않는다", async () => {
  const watch = await repoFile(".github/workflows/race-watch.yml");
  assert.match(watch, /schedule:/);
  assert.match(watch, /refs\/heads\/\$\{STATE_BRANCH\}/, "상태는 race-watch-state 가지에만");
  assert.doesNotMatch(watch, /git push[^\n]*main|git add|git commit -m|build-races|merge\.py/, "자료를 만들거나 main 에 올리지 않음");
  assert.match(watch, /대회 공식 페이지 변화/);
  const merge = await repoFile(".github/workflows/data-auto-merge.yml");
  assert.doesNotMatch(merge, /pull_request_target:/, "공개 저장소 기본 정책이 막는 트리거는 쓰지 않는다");
  assert.match(merge, /workflow_run:/);
  assert.match(merge, /ref: \$\{\{ github\.event\.repository\.default_branch \}\}/, "main 만 받는다");
  assert.doesNotMatch(merge, /pull_request\.head\.(sha|ref)/, "PR 머리 코드를 받지 않는다");
  assert.match(merge, /workflows: \[Guardrails\]/);
  const guard = await repoFile(".github/workflows/guardrails.yml");
  for (const name of REQUIRED_CHECKS) assert.match(guard, new RegExp(`^  ${name}:`, "m"), `필수 검사 ${name} 가 Guardrails 에 있음`);
});

test("코스 칸: 주최 측 GPX 를 선으로(공식 거리 ±3%), 종목 이름은 사이트와 같게", () => {
  assert.deepEqual(siteDistance("트레일20K"), { label: "트레일 20K", km: 20 });
  assert.deepEqual(siteDistance("하프"), { label: "하프", km: 21.0975 });
  assert.equal(siteDistance("챌린지").label, "챌린지");
  // 위도 0.01도 ≈ 1.11km 씩 북쪽으로 10칸 ≈ 11.1km
  const pts = Array.from({ length: 11 }, (_, index) => `<trkpt lat="${37.5 + index * 0.01}" lon="127.0"><ele>${10 + index}</ele></trkpt>`).join("");
  const points = parseGpx(`<gpx><trk><trkseg>${pts}</trkseg></trk></gpx>`);
  assert.equal(points.length, 11);
  const km = lineKm(points);
  assert.ok(Math.abs(km - 11.12) < 0.05, `${km}`);
  const good = gpxToCourse(points, 11.1);
  assert.ok(good.course && good.course.line.length >= 2 && good.course.elevation.length > 1);
  assert.equal(gpxToCourse(points, 10).course, null, "3% 넘게 다르면 넣지 않음");
  assert.deepEqual(gpxEntries({ gpx_url: { "트레일20K": { url: "https://x.example/a.gpx", km: 18.5 }, "10K": "https://x.example/b.gpx", "5K": "nope" } }), [
    { label: "트레일 20K", url: "https://x.example/a.gpx", km: 18.5 },
    { label: "10K", url: "https://x.example/b.gpx", km: 10 },
  ]);
});

test("저장소 안 자료 공장: 사이트 대회는 모두 race-factory 에 있고, 보류 사이트(mara1080)를 출처로 쓰지 않는다", async () => {
  const factory = JSON.parse(await repoFile("race-factory/races-2027.json"));
  const site = JSON.parse(await repoFile("site/data/races.json"));
  const ids = new Set(factory.map((race) => race.id));
  for (const race of site.races) assert.ok(ids.has(race.id), `${race.id}: race-factory 에 있음`);
  for (const race of factory) assert.ok(!(race.sources ?? []).some((source) => source.url.includes("mara1080")), `${race.id}: mara1080 출처 없음`);
  const build = await readFile(new URL("../scripts/build-races.mjs", import.meta.url), "utf8");
  assert.match(build, /race-factory\/races-2027\.json/, "build-races 기본 원본은 저장소 안 race-factory");
});
