// 글자 맞춤 검사(fitcheck, MASTER_PLAN §3-2 · §9-2). 정적 결과(dist/static)의 모든 쪽을 여러 폭에서 열어
// 글자 잘림(clip) · 짧은 말 두 줄 꺾임(wrap) · 글자가 상자 밖(spill) · 글자끼리 겹침(overlap) · 깨진 그림(img) ·
// 12px 미만(small) · 다른 요소가 글자를 덮음(cover) · 쓸데없는 세 줄(lines) · 마지막 줄 한 낱말(orphan)을 찾는다.
// ⑱-15 배치 검사도 함께: 칸 안 글자 가운데(center) · 글자와 버튼·하단바 겹침(bump) — scripts/lib/fitcheck.js 의 layout.
// 폭: scripts/lib/fitcheck-widths.mjs(⑱-15 — 폰 320·360·390·430 / 태블릿 세로 768·800·820 / 가로 1024·1180·1280 / PC 1440·1920).
// 합격: 쪽·폭·종류마다 기준선(scripts/fitcheck-baseline.json, 쪽 묶음 한 쪽당 상한) 이하. 기준선에 없는 칸은 0(아래 허용 목록만 뺀다).
//       기준선은 줄기만 — 낮추기: CI 보고서를 받아 node scripts/fitcheck-baseline.mjs --from <폴더> --update.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 프리렌더를 함께 돌린다).
//
// 쪽 목록은 dist/static 에서 하이드레이션 스크립트가 든 index.html(= 프리렌더된 쪽)과 404.html 을 찾아 만든다.
// 바깥 주소(네이버 지도·날씨 제공처 등)는 막는다 → 지도는 그린 지도, 날씨는 못 불러옴 상태로 본다(결과가 늘 같게).
//
// 환경 값(빠른 확인용, 기본은 전부 검사):
//   FITCHECK_WIDTHS=1440,360   폭만 고르기     FITCHECK_ROUTES=^/races/   쪽 주소 정규식
//   FITCHECK_CONCURRENCY=3     동시에 여는 탭 수   FITCHECK_REPORT=<path>  JSON 보고서 위치
//   FITCHECK_FOLD=1            창 높이를 늘리지 않고 첫 화면만(기본은 쪽 전체 높이)
//   FITCHECK_PORT=4211, FITCHECK_STATIC_DIR(다른 정적 결과 폴더), BASE_URL, PW_EXECUTABLE_PATH, BROWSER=webkit
//   FITCHECK_MODE=sample      쪽 종류별 대표만(아래 "쪽 고르기")   FITCHECK_ADD=<쉼표 목록>·FITCHECK_ADD_FILE=<파일>  꼭 볼 쪽 더하기(sample 일 때)
//   FITCHECK_SHARD=1/6         고른 쪽을 6조각 중 1번째만(CI 동시 실행)
//   FITCHECK_PATHS=/today/,/plan/  빌드 없이 이 주소만(BASE_URL 과 함께 — npm run dev 로 띄운 내 화면 검사)
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { FIT_WIDTHS } from "./lib/fitcheck-widths.mjs";
import { compare, readBaseline, routeGrouper } from "./lib/fitcheck-baseline.mjs";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(process.env.FITCHECK_STATIC_DIR ?? resolve(siteRoot, "dist", "static"));
const port = Number(process.env.FITCHECK_PORT ?? 4211);
const baseUrl = (process.env.BASE_URL || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const reportPath = resolve(process.env.FITCHECK_REPORT ?? resolve(siteRoot, "screenshots", "fitcheck", "report.json"));
const concurrency = Math.max(1, Number(process.env.FITCHECK_CONCURRENCY ?? 3));
const ALL_WIDTHS = FIT_WIDTHS;
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const pickWidths = process.env.FITCHECK_WIDTHS?.split(",").map(Number);
const widths = pickWidths ? ALL_WIDTHS.filter(([width]) => pickWidths.includes(width)) : ALL_WIDTHS;
const fold = process.env.FITCHECK_FOLD === "1";
const routeFilter = process.env.FITCHECK_ROUTES ? new RegExp(process.env.FITCHECK_ROUTES) : null;

// ── 허용 목록: 스크린샷으로 꾸밈용임을 확인한 것만 둔다(진짜 문제는 넣지 않는다). ──
// 각 항목: kinds(문제 종류 목록), at(요소 경로 정규식 — overlap 은 두 요소 중 하나), text(글자 정규식, 없으면 아무 글자),
// routes(쪽 정규식, 없으면 모든 쪽), why(이유).
const ALLOW = [
  {
    kinds: ["overlap", "cover"], at: /nav\.sh-tabs/,
    why: "휴대폰 아래 탭(position: fixed)은 본문 위에 떠 있다. 검사는 맨 위에서 재므로 탭 밑을 지나는 본문 글자와 겹쳐 보이지만,"
      + " 본문은 .sh-main 의 padding-bottom(탭 높이)만큼 더 내려가 스크롤하면 다 보인다(styles/shell.css). 360 스크린샷으로 확인.",
  },
];
const allowed = (issue, route) => ALLOW.some((rule) => rule.kinds.includes(issue.kind)
  && (!rule.routes || rule.routes.test(route))
  && (rule.at.test(issue.at) || (issue.with !== undefined && rule.at.test(issue.with)))
  && (!rule.text || rule.text.test(issue.text ?? "")));

// ── 브라우저 안 검사기: scripts/lib/fitcheck.js(저장소 한 곳, e2e-page-admin·auth 도 같은 파일). window.__fitcheck(root?) → 문제 목록 ──
const fitcheckSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");

// ── 쪽 목록: 프리렌더된 index.html(하이드레이션 스크립트 있음) + 404 ──
async function builtRoutes() {
  if (process.env.FITCHECK_PATHS) return process.env.FITCHECK_PATHS.split(",").map((route) => route.trim()).filter(Boolean);
  const found = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) { if (entry.name !== "assets") await walk(full); continue; }
      if (entry.name !== "index.html") continue;
      const html = await readFile(full, "utf8");
      if (!html.includes('<script id="_R_">')) continue; // public/ 안의 손으로 만든 HTML(가족 안내 등)은 사이트 쪽이 아니다
      const rel = relative(staticDir, dirname(full)).split("\\").join("/");
      found.push(rel ? `/${rel}/` : "/");
    }
  }
  await walk(staticDir);
  found.sort((a, b) => a.localeCompare(b));
  return [...found, "/404.html"].filter((route) => !routeFilter || routeFilter.test(route));
}

// ── 쪽 고르기(12/10 0-C): 전체(기본) · 대표(sample) · 바뀐 쪽 더하기 · 여러 일로 나누기 ──
// sample: 같은 틀로 찍어 내는 쪽 묶음(대회 상세·러닝 코스·시·도·달·지역·거리별 모아 보기·기록 상세·앱 방침)은
//   묶음마다 제목(h1)이 가장 긴 쪽·가장 짧은 쪽·글이 가장 많은 쪽·가장 적은 쪽(겹치면 하나)만, 나머지 하나뿐인 쪽은 전부 본다.
//   전체 764쪽은 밤마다(nightly-full-check.yml)·main 으로 가는 PR·next 에 들어온 뒤 전부 본다.
// FITCHECK_ADD(쉼표 목록)·FITCHECK_ADD_FILE(줄마다 한 주소): 꼭 볼 쪽(바뀐 화면·바뀐 자료의 쪽, affected-routes.mjs 가 만듦).
// FITCHECK_SHARD=2/6: 고른 쪽을 6조각으로 나눈 것 중 2번째만(여러 CI 일이 동시에 나눠 봄). 나눔은 정렬 순서의 나머지로 늘 같다.
const mode = process.env.FITCHECK_MODE === "sample" ? "sample" : "all";
const shard = process.env.FITCHECK_SHARD?.match(/^(\d+)\/(\d+)$/)?.slice(1).map(Number) ?? null;
if (shard && !(shard[0] >= 1 && shard[0] <= shard[1])) throw new Error(`FITCHECK_SHARD 모양이 틀림: ${process.env.FITCHECK_SHARD}`);
let pickNote = "";

async function templateGroups() {
  const r = await import("./site-routes.mjs");
  return [
    ["races/[id]", r.raceRoutes], ["places/[sido]/[place]", r.placeDetailRoutes], ["places/[sido]", [...r.placeRoutes, ...r.movedPlaceRoutes]],
    ["races/month", r.raceMonthRoutes], ["races/region", r.raceRegionRoutes], ["races/distance", r.raceDistanceRoutes],
    ["log/[id]", r.logRoutes], ["privacy/[app]", [`/privacy/${r.ROBOM_APP_ID}/`, ...r.oldAppRoutes]],
  ];
}

/** 쪽 HTML 에서 제목(h1) 길이와 본문 글 길이를 잰다(대표 고르기용). */
async function measure(route) {
  const file = route === "/404.html" ? join(staticDir, "404.html") : join(staticDir, route, "index.html");
  const html = await readFile(file, "utf8").catch(() => "");
  const text = (value) => value.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, "x").replace(/\s+/g, " ").trim();
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] ?? html;
  return { title: text(h1).length, body: text(body).length };
}

async function readAdd() {
  const list = (process.env.FITCHECK_ADD ?? "").split(",");
  if (process.env.FITCHECK_ADD_FILE) list.push(...(await readFile(process.env.FITCHECK_ADD_FILE, "utf8")).split("\n"));
  return list.map((route) => route.trim()).filter(Boolean);
}

async function pickRoutes(all) {
  let picked = all;
  if (mode === "sample") {
    const built = new Set(all);
    const inGroup = new Set();
    const chosen = new Set();
    for (const [, members] of await templateGroups()) {
      const present = members.filter((route) => built.has(route));
      present.forEach((route) => inGroup.add(route));
      if (present.length <= 4) { present.forEach((route) => chosen.add(route)); continue; }
      const sizes = await Promise.all(present.map(async (route) => ({ route, ...(await measure(route)) })));
      const by = (key, dir) => [...sizes].sort((a, b) => dir * (a[key] - b[key]) || a.route.localeCompare(b.route))[0].route;
      [by("title", -1), by("title", 1), by("body", -1), by("body", 1)].forEach((route) => chosen.add(route));
    }
    for (const route of all) if (!inGroup.has(route)) chosen.add(route);
    const add = (await readAdd()).filter((route) => built.has(route));
    const extra = add.filter((route) => !chosen.has(route));
    extra.forEach((route) => chosen.add(route));
    picked = all.filter((route) => chosen.has(route));
    pickNote = ` · 대표 ${picked.length - extra.length}쪽 + 바뀐 쪽 ${extra.length}쪽 (전체 ${all.length}쪽 중)`;
  }
  if (shard) {
    const [index, count] = shard;
    picked = picked.filter((_, i) => i % count === index - 1);
    pickNote += ` · 조각 ${index}/${count}`;
  }
  return picked;
}

async function settle(page, route, width, height) {
  await page.setViewportSize({ width, height }); // 앞 쪽에서 늘린 높이를 되돌린 뒤 연다(100vh 칸이 커지지 않게)
  const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet), null, { timeout: 30_000 });
  // React 가 붙은 뒤(하이드레이션) — 링크가 없는 쪽도 있어 시간 제한 안에서만 기다린다.
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return !link || Object.keys(link).some((key) => key.startsWith("__react")); }, null, { timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(400);
  // 쪽 전체를 보도록 창 높이를 쪽 높이만큼 늘린다(도구의 fitcheck-run.mjs 와 같게, 최대 16000px). FITCHECK_FOLD=1 이면 첫 화면만.
  if (!fold) {
    const full = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16_000));
    if (full > height) { await page.setViewportSize({ width, height: full }); await page.waitForTimeout(400); }
  }
  return response;
}

const server = process.env.BASE_URL || process.env.FITCHECK_PATHS ? null : await startStaticServer({ port, root: staticDir });
const browserType = browserName === "webkit" ? webkit : chromium;
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
const every = await builtRoutes();
const routes = await pickRoutes(every);
const report = { browser: browserName, widths: widths.map(([w]) => w), routes: routes.length, mode: process.env.FITCHECK_PATHS ? "paths" : mode, shard: shard ? `${shard[0]}/${shard[1]}` : null, results: [] };
let failures = 0;
const started = Date.now();
console.log(`fitcheck: ${routes.length}개 쪽 × ${widths.length}개 폭 (${widths.map(([w]) => w).join("·")})${pickNote}`);

try {
  for (const [width, height] of widths) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await context.route((url) => !url.href.startsWith(baseUrl) && /^https?:/.test(url.href), (route) => route.abort());
    await context.addInitScript({ content: fitcheckSource });
    // ㉒: open 단계의 /premium/ · /refund/ 는 그리자마자 넘긴다(lib/launch.ts). 넘기기 전 화면 자체를 재려고 넘김만 멈춘다(글자 맞춤 검사는 그대로).
    await context.addInitScript({ content: "window.__robomStay = true;" });
    let next = 0;
    let widthIssues = 0;
    const worker = async () => {
      const page = await context.newPage();
      try {
        while (next < routes.length) {
          const route = routes[next++];
          let issues;
          try {
            await settle(page, route, width, height);
            issues = await page.evaluate(() => window.__fitcheck(undefined, { layout: true }));
          } catch (error) {
            issues = [{ kind: "error", at: route, text: String(error.message).split("\n")[0].slice(0, 120) }];
          }
          const kept = issues.filter((issue) => !allowed(issue, route));
          const counts = {};
          for (const issue of kept) counts[issue.kind] = (counts[issue.kind] ?? 0) + 1;
          report.results.push({ route, width, total: kept.length, counts, allowed: issues.length - kept.length, issues: kept });
          widthIssues += kept.length;
        }
      } finally { await page.close(); }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, routes.length) }, worker));
    await context.close();
    failures += widthIssues;
    console.log(`  ${width}px: 문제 ${widthIssues}개 (${Math.round((Date.now() - started) / 1000)}초)`);
  }
} finally {
  await browser.close();
  server?.close();
}

// ── 보고: 쪽 × 폭 개수 표, 쪽마다 대표 문제 몇 개 ──
await mkdir(dirname(reportPath), { recursive: true });
await writeFile(reportPath, JSON.stringify(report, null, 1));
const byRoute = new Map();
for (const result of report.results) {
  if (!byRoute.has(result.route)) byRoute.set(result.route, {});
  byRoute.get(result.route)[result.width] = result;
}
const widthList = widths.map(([w]) => w);
// 대회 상세처럼 같은 틀의 쪽이 많으면 묶어서 합계도 보여 준다.
const group = (route) => route.replace(/^\/races\/[^/]+\/$/, "/races/[id]/").replace(/^\/log\/[^/]+\/$/, "/log/[id]/").replace(/^\/places\/[^/]+\/$/, "/places/[sido]/");
const grouped = new Map();
for (const [route, perWidth] of byRoute) {
  const key = group(route);
  if (!grouped.has(key)) grouped.set(key, { pages: 0, failingPages: new Set(), perWidth: Object.fromEntries(widthList.map((w) => [w, 0])), kinds: {} });
  const row = grouped.get(key);
  row.pages += 1;
  for (const w of widthList) {
    const result = perWidth[w];
    if (!result) continue;
    row.perWidth[w] += result.total;
    if (result.total) row.failingPages.add(route);
    for (const [kind, count] of Object.entries(result.counts)) row.kinds[kind] = (row.kinds[kind] ?? 0) + count;
  }
}
console.log(`\n쪽(묶음)${" ".repeat(22)}${widthList.map((w) => String(w).padStart(6)).join("")}   종류`);
for (const [key, row] of [...grouped].sort((a, b) => a[0].localeCompare(b[0]))) {
  const label = row.pages > 1 ? `${key} (${row.failingPages.size}/${row.pages}쪽)` : key;
  console.log(`${label.padEnd(30)}${widthList.map((w) => String(row.perWidth[w]).padStart(6)).join("")}   ${Object.entries(row.kinds).map(([k, v]) => `${k} ${v}`).join(", ")}`);
}
if (failures && routes.length <= 30) { // 쪽이 적을 때(내 화면 검사)만 다 보여 준다 — 많으면 아래 "기준선을 넘은 곳"만
  console.log("\n대표 문제(쪽·폭마다 앞 3개, 기준선 안 포함):");
  for (const result of report.results.filter((r) => r.total).sort((a, b) => a.route.localeCompare(b.route) || a.width - b.width)) {
    if (/^\/races\/[^/]+\/$/.test(result.route) && result.route !== [...byRoute.keys()].find((r) => /^\/races\/[^/]+\/$/.test(r) && byRoute.get(r)[result.width]?.total)) continue;
    for (const issue of result.issues.slice(0, 3)) console.log(`  ${result.route} @${result.width} ${issue.kind.padEnd(7)} ${issue.text ?? ""}  @ ${issue.at}${issue.with ? " / " + issue.with : ""}${issue.need ? ` w=${issue.w} need=${issue.need}` : ""}${issue.dx !== undefined ? ` dx=${issue.dx} dy=${issue.dy}` : ""}${issue.sub ? ` (${issue.sub})` : ""}`);
  }
}
// ── 기준선과 견줌(쪽마다): 넘은 곳만 실패 ──
const baseline = readBaseline();
const groupOfRoute = routeGrouper();
const { worse, better } = compare(report.results, baseline?.browsers?.[browserName], groupOfRoute);
const over = worse.reduce((sum, w) => sum + w.count - w.limit, 0);
console.log(`\nfitcheck: 문제 ${failures}개 · 기준선 넘음 ${over}개(${worse.length}곳) · 보고서 ${relative(process.cwd(), reportPath)} · ${Math.round((Date.now() - started) / 1000)}초`);
if (better.length && mode === "all" && !shard && !process.env.FITCHECK_PATHS) {
  console.log(`\n줄었어요(${better.length}곳) — 기준선을 낮춰 주세요: node scripts/fitcheck-baseline.mjs --from <보고서 폴더> --update`);
  for (const b of better.slice(0, 30)) console.log(`  ${b.group} @${b.width} ${b.kind} ${b.limit} → ${b.count}`);
}
if (worse.length) {
  console.log(`\n기준선을 넘은 곳(${worse.length}곳, 쪽 묶음 한 쪽당 상한 — 없는 칸은 0):`);
  for (const w of worse.slice(0, 60)) {
    const result = report.results.find((r) => r.route === w.route && r.width === w.width);
    const sample = result.issues.filter((issue) => issue.kind === w.kind).slice(0, 3);
    console.log(`  ${w.route} @${w.width} ${w.kind} ${w.count} (상한 ${w.limit} · ${w.group})`);
    for (const issue of sample) console.log(`      ${issue.text ?? ""}  @ ${issue.at}${issue.with ? " / " + issue.with : ""}${issue.dx !== undefined ? ` dx=${issue.dx} dy=${issue.dy}` : ""}${issue.sub ? ` (${issue.sub})` : ""}`);
  }
  console.error("fitcheck 실패: 글자 잘림·꺾임·넘침·겹침·깨진 그림·칸 안 가운데·버튼/하단바 겹침이 기준선보다 늘었다(MASTER_PLAN §3-2 · ⑱-15).");
  process.exit(1);
}
