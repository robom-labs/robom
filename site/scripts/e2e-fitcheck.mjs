// 글자 맞춤 검사(fitcheck, MASTER_PLAN §3-2 · §9-2). 정적 결과(dist/static)의 모든 쪽을 여러 폭에서 열어
// 글자 잘림(clip) · 짧은 말 두 줄 꺾임(wrap) · 글자가 상자 밖(spill) · 글자끼리 겹침(overlap) · 깨진 그림(img)을 찾는다.
// 폭 순서: PC 1024 · 1280 · 1440 · 1920 먼저, 그다음 768 · 360. 하나라도 있으면 실패한다(아래 허용 목록만 뺀다).
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 프리렌더를 함께 돌린다).
//
// 쪽 목록은 dist/static 에서 하이드레이션 스크립트가 든 index.html(= 프리렌더된 쪽)과 404.html 을 찾아 만든다.
// 바깥 주소(네이버 지도·날씨 제공처 등)는 막는다 → 지도는 그린 지도, 날씨는 못 불러옴 상태로 본다(결과가 늘 같게).
//
// 환경 값(빠른 확인용, 기본은 전부 검사):
//   FITCHECK_WIDTHS=1440,360   폭만 고르기     FITCHECK_ROUTES=^/races/   쪽 주소 정규식
//   FITCHECK_CONCURRENCY=3     동시에 여는 탭 수   FITCHECK_REPORT=<path>  JSON 보고서 위치
//   FITCHECK_PORT=4211, FITCHECK_STATIC_DIR(다른 정적 결과 폴더), BASE_URL, PW_EXECUTABLE_PATH, BROWSER=webkit
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(process.env.FITCHECK_STATIC_DIR ?? resolve(siteRoot, "dist", "static"));
const port = Number(process.env.FITCHECK_PORT ?? 4211);
const baseUrl = (process.env.BASE_URL || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const reportPath = resolve(process.env.FITCHECK_REPORT ?? resolve(siteRoot, "screenshots", "fitcheck", "report.json"));
const concurrency = Math.max(1, Number(process.env.FITCHECK_CONCURRENCY ?? 3));
const ALL_WIDTHS = [[1024, 768], [1280, 800], [1440, 900], [1920, 1080], [768, 1024], [360, 800]];
const pickWidths = process.env.FITCHECK_WIDTHS?.split(",").map(Number);
const widths = pickWidths ? ALL_WIDTHS.filter(([width]) => pickWidths.includes(width)) : ALL_WIDTHS;
const routeFilter = process.env.FITCHECK_ROUTES ? new RegExp(process.env.FITCHECK_ROUTES) : null;

// ── 허용 목록: 스크린샷으로 꾸밈용임을 확인한 것만 둔다(진짜 문제는 넣지 않는다). ──
// 각 항목: kind(문제 종류), at(요소 경로 정규식 — overlap 은 두 요소 중 하나), text(글자 정규식, 없으면 아무 글자),
// routes(쪽 정규식, 없으면 모든 쪽), why(이유).
const ALLOW = [
  {
    kind: "overlap", at: /nav\.sh-tabs/,
    why: "휴대폰 아래 탭(position: fixed)은 본문 위에 떠 있다. 검사는 맨 위에서 재므로 탭 밑을 지나는 본문 글자와 겹쳐 보이지만,"
      + " 본문은 .sh-main 의 padding-bottom(탭 높이)만큼 더 내려가 스크롤하면 다 보인다(styles/shell.css). 360 스크린샷으로 확인.",
  },
];
const allowed = (issue, route) => ALLOW.some((rule) => rule.kind === issue.kind
  && (!rule.routes || rule.routes.test(route))
  && (rule.at.test(issue.at) || (issue.with !== undefined && rule.at.test(issue.with)))
  && (!rule.text || rule.text.test(issue.text ?? "")));

// ── 브라우저 안 검사기(robom-site-work/tools/fitcheck.js 를 그대로 옮김). window.__fitcheck(root?) → 문제 목록 ──
function installFitcheck() {
  function vis(el) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function path(el) {
    const p = [];
    for (let e = el; e && e.nodeType === 1 && p.length < 4; e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { s += "#" + e.id; p.unshift(s); break; }
      if (e.classList.length) s += "." + [...e.classList].slice(0, 2).join(".");
      p.unshift(s);
    }
    return p.join(">");
  }
  function ownText(el) {
    let t = "";
    for (const n of el.childNodes) if (n.nodeType === 3) t += n.textContent;
    return t.replace(/\s+/g, " ").trim();
  }
  function lines(el) {
    const rg = document.createRange(); rg.selectNodeContents(el);
    const tops = [];
    for (const r of rg.getClientRects()) {
      if (r.width < 1) continue;
      if (!tops.some((t) => Math.abs(t - r.top) < r.height * 0.5)) tops.push(r.top);
    }
    return tops.length;
  }
  function boxOf(el) { // 배경·테두리가 있는 가장 가까운 조상 = 눈에 보이는 상자
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const bg = cs.backgroundColor, hasBg = bg && bg !== "transparent" && !/rgba\(.*,\s*0\)$/.test(bg);
      const hasBd = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none";
      if (hasBg || hasBd || cs.backgroundImage !== "none") return e;
    }
    return null;
  }
  window.__fitcheck = function (root, opts) {
    root = root || document.body; opts = opts || {};
    const SHORT = opts.short || 14, out = [];
    const all = [...root.querySelectorAll("*")].filter((el) => !["SCRIPT", "STYLE", "svg", "path", "TEMPLATE"].includes(el.tagName) && !el.closest("svg") && vis(el));
    const texts = [];
    for (const el of all) {
      const cs = getComputedStyle(el);
      // clip: 잘림
      const clipX = el.scrollWidth > el.clientWidth + 1 && (cs.overflowX !== "visible" || cs.textOverflow === "ellipsis");
      const clipY = el.scrollHeight > el.clientHeight + 2 && cs.overflowY === "hidden" && el.clientHeight > 0;
      const srOnly = el.clientWidth <= 2 && el.clientHeight <= 2; // 화면 읽기 전용(sr-only) 글자: 일부러 숨긴 것
      if ((clipX || clipY) && !srOnly && el.textContent.trim() && !/auto|scroll/.test(cs.overflowX + cs.overflowY))
        out.push({ kind: "clip", at: path(el), text: el.textContent.trim().slice(0, 40), w: el.clientWidth, need: el.scrollWidth });
      if (el.tagName === "IMG" && el.complete && el.naturalWidth === 0) out.push({ kind: "img", at: path(el), text: el.getAttribute("src") || "" });
      const t = ownText(el);
      if (!t) continue;
      const r = el.getBoundingClientRect();
      texts.push({ el, r, t });
      // wrap: 짧은 말이 두 줄
      const n = lines(el);
      if (n > 1 && t.length <= SHORT && el.children.length === 0) out.push({ kind: "wrap", at: path(el), text: t, lines: n, w: Math.round(r.width) });
      // spill: 글자가 상자 밖
      const b = boxOf(el);
      if (b) {
        const br = b.getBoundingClientRect();
        if (r.right > br.right + 1 || r.left < br.left - 1 || r.bottom > br.bottom + 1) {
          const rg = document.createRange(); rg.selectNodeContents(el); const tr = rg.getBoundingClientRect();
          if (tr.right > br.right + 1 || tr.left < br.left - 1 || tr.bottom > br.bottom + 1)
            out.push({ kind: "spill", at: path(el), text: t.slice(0, 40), box: path(b) });
        }
      }
    }
    // overlap: 서로 다른 글자 덩어리가 겹침 (조상·자손 관계 제외)
    texts.sort((a, b) => a.r.top - b.r.top);
    for (let i = 0; i < texts.length; i++) {
      const A = texts[i];
      for (let j = i + 1; j < texts.length; j++) {
        const B = texts[j];
        if (B.r.top >= A.r.bottom) break;
        if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
        const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
        const iy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
        if (ix > 3 && iy > 3) {
          const pa = getComputedStyle(A.el).position, pb = getComputedStyle(B.el).position;
          out.push({ kind: "overlap", at: path(A.el), text: A.t.slice(0, 24) + " ⨯ " + B.t.slice(0, 24), with: path(B.el), pos: pa + "/" + pb });
        }
      }
    }
    return out;
  };
}

// ── 쪽 목록: 프리렌더된 index.html(하이드레이션 스크립트 있음) + 404 ──
async function builtRoutes() {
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

async function settle(page, route) {
  const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet), null, { timeout: 30_000 });
  // React 가 붙은 뒤(하이드레이션) — 링크가 없는 쪽도 있어 시간 제한 안에서만 기다린다.
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return !link || Object.keys(link).some((key) => key.startsWith("__react")); }, null, { timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(400);
  return response;
}

const server = process.env.BASE_URL ? null : await startStaticServer({ port, root: staticDir });
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
const routes = await builtRoutes();
const report = { widths: widths.map(([w]) => w), routes: routes.length, results: [] };
let failures = 0;
const started = Date.now();
console.log(`fitcheck: ${routes.length}개 쪽 × ${widths.length}개 폭 (${widths.map(([w]) => w).join("·")})`);

try {
  for (const [width, height] of widths) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await context.route((url) => !url.href.startsWith(baseUrl) && /^https?:/.test(url.href), (route) => route.abort());
    await context.addInitScript(installFitcheck);
    let next = 0;
    let widthIssues = 0;
    const worker = async () => {
      const page = await context.newPage();
      try {
        while (next < routes.length) {
          const route = routes[next++];
          let issues;
          try {
            await settle(page, route);
            issues = await page.evaluate(() => window.__fitcheck());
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
if (failures) {
  console.log("\n대표 문제(쪽·폭마다 앞 3개):");
  for (const result of report.results.filter((r) => r.total).sort((a, b) => a.route.localeCompare(b.route) || a.width - b.width)) {
    if (/^\/races\/[^/]+\/$/.test(result.route) && result.route !== [...byRoute.keys()].find((r) => /^\/races\/[^/]+\/$/.test(r) && byRoute.get(r)[result.width]?.total)) continue;
    for (const issue of result.issues.slice(0, 3)) console.log(`  ${result.route} @${result.width} ${issue.kind.padEnd(7)} ${issue.text ?? ""}  @ ${issue.at}${issue.with ? " / " + issue.with : ""}${issue.need ? ` w=${issue.w} need=${issue.need}` : ""}`);
  }
}
console.log(`\nfitcheck: 문제 ${failures}개 · 보고서 ${relative(process.cwd(), reportPath)} · ${Math.round((Date.now() - started) / 1000)}초`);
if (failures) {
  console.error("fitcheck 실패: 글자 잘림·꺾임·넘침·겹침·깨진 그림을 고쳐야 한다(MASTER_PLAN §3-2).");
  process.exit(1);
}
