#!/usr/bin/env node
// 글자 맞춤 기준선(scripts/fitcheck-baseline.json) 보기·낮추기. 기준선 규칙은 scripts/lib/fitcheck-baseline.mjs.
// CI 의 글자 맞춤 일마다 보고서(fitcheck-report-<브라우저>-<번호>)를 올린다. 받아서 견주고, 줄었으면 낮춘다.
//
//   gh run download <run id> -p 'fitcheck-report-*' -D <폴더>
//   node scripts/fitcheck-baseline.mjs --from <폴더>            견주기(늘어난 곳 · 줄어든 곳)
//   node scripts/fitcheck-baseline.mjs --from <폴더> --update   기준선을 낮춘다(칸마다 작은 쪽만 — 늘리는 데 못 씀)
//
// --update 는 전체 검사(mode all) 보고서가 그 브라우저의 모든 조각(1/n … n/n)을 다 갖췄을 때만 그 브라우저를 고친다
// (대표 쪽만 본 PR 검사로 낮추면 안 본 쪽 상한이 잘못 내려가므로). 기준선에 그 브라우저가 아직 없으면 지금 값으로 처음 만든다.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { FIT_WIDTHS } from "./lib/fitcheck-widths.mjs";
import { BASELINE_PATH, compare, countFitLeft, lowered, readBaseline, routeGrouper, tally, totals, writeBaseline } from "./lib/fitcheck-baseline.mjs";

const argv = process.argv.slice(2);
const from = argv[argv.indexOf("--from") + 1];
if (!argv.includes("--from") || !from) { console.error("쓰기: node scripts/fitcheck-baseline.mjs --from <보고서 폴더> [--update]"); process.exit(2); }

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full); else if (/\.json$/.test(name)) files.push(full);
  }
})(from);

const byBrowser = {};
for (const file of files) {
  let report;
  try { report = JSON.parse(readFileSync(file, "utf8")); } catch { continue; }
  if (!Array.isArray(report?.results) || !report.browser) continue;
  (byBrowser[report.browser] ??= []).push({ file, ...report });
}
if (!Object.keys(byBrowser).length) { console.error(`${from} 에 fitcheck 보고서(report.json, browser 칸 있는 것)가 없어요`); process.exit(2); }

const groupOfRoute = routeGrouper();
const old = readBaseline();
const next = { ...(old ?? {}), browsers: { ...(old?.browsers ?? {}) } };
let changed = false;
let worseAll = 0;
for (const [browser, reports] of Object.entries(byBrowser).sort()) {
  const results = reports.flatMap((report) => report.results);
  const full = reports.every((report) => report.mode === "all");
  const counts = [...new Set(reports.map((report) => (report.shard ? Number(report.shard.split("/")[1]) : 1)))];
  const seen = new Set(reports.map((report) => (report.shard ? Number(report.shard.split("/")[0]) : 1)));
  const complete = full && counts.length === 1 && seen.size === counts[0];
  const base = old?.browsers?.[browser];
  const { worse, better } = compare(results, base, groupOfRoute);
  worseAll += worse.length;
  console.log(`\n${browser}: 보고서 ${reports.length}개 · 쪽×폭 ${results.length}개 · ${full ? "전체" : "대표"} 검사${complete ? "(조각 다 있음)" : ""}`);
  console.log(`  지금 묶은 수 ${JSON.stringify(totals(tally(results, groupOfRoute)))} · 기준선 ${base ? JSON.stringify(totals(base)) : "없음"}`);
  if (worse.length) {
    console.log(`  늘어남 ${worse.length}곳:`);
    for (const w of worse.slice(0, 40)) console.log(`    ${w.route} @${w.width} ${w.kind} ${w.count} (상한 ${w.limit})`);
  }
  if (better.length && complete) {
    console.log(`  줄어듦 ${better.length}곳(--update 로 낮추기):`);
    for (const b of better.slice(0, 40)) console.log(`    ${b.group} @${b.width} ${b.kind} ${b.limit} → ${b.count}`);
  }
  if (argv.includes("--update")) {
    if (!complete) { console.log(`  --update 건너뜀: ${browser} 는 전체 검사 모든 조각이 아니에요`); continue; }
    next.browsers[browser] = lowered(tally(results, groupOfRoute), base);
    changed = true;
  }
}

if (argv.includes("--update") && changed) {
  const left = countFitLeft();
  const data = {
    note: "글자 맞춤 기준선(⑱-15) — 브라우저 › 쪽 묶음 › 폭 › 종류 = 그 묶음 한 쪽에서 나온 가장 많은 수. 늘면 실패, --update 는 낮추기만. 없는 칸은 0.",
    widths: FIT_WIDTHS.map(([width]) => width),
    leftMax: old?.leftMax ?? left, // 손으로 정한 상한(작게) — --update 는 건드리지 않음
    totals: Object.fromEntries(Object.entries(next.browsers).map(([browser, tree]) => [browser, totals(tree)])),
    browsers: Object.fromEntries(Object.entries(next.browsers).sort()),
  };
  writeBaseline(data);
  console.log(`\n기준선을 썼어요: ${relative(process.cwd(), BASELINE_PATH)} — ${JSON.stringify(data.totals)} · data-fit-left 상한 ${data.leftMax}`);
}
process.exitCode = worseAll && !argv.includes("--update") ? 1 : 0;
