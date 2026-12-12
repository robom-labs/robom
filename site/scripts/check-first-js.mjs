// 첫 화면("/")이 열릴 때 내려받는 JS 합(gzip)을 잰다 — 바닥선(scripts/check-first-js-baseline.json)을 넘으면 실패.
// - 빌드 + 정적 프리렌더(dist/static) 뒤에 돈다. chromium 으로 폰 폭(390×844)에서 "/" 를 열고 load + 조용해질 때까지 기다린 뒤
//   같은 출처(우리 사이트)의 스크립트 응답을 모두 모아 파일마다 gzip 크기를 더한다(네이버 지도 같은 바깥 스크립트는 뺌).
// - 상한은 700KB. 처음 잴 때 이미 넘었으면 그 값을 바닥선으로 두고(12/12 총괄), 바닥선은 내려가기만 한다(--update 는 낮추기만).
// 사용: node scripts/check-first-js.mjs [--update]
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

export const CAP_KB = 700;
const BASELINE = fileURLToPath(new URL("./check-first-js-baseline.json", import.meta.url));

export const gzipBytes = (body) => gzipSync(body, { level: 9 }).length;
export const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;

/** 이번 상한(KB): 바닥선 파일 값과 700 중 작은 것 — 바닥선이 700 위면 바닥선. */
export function limitKb(baseline) {
  const base = Number(baseline?.limitKb);
  return Number.isFinite(base) && base > 0 ? base : CAP_KB;
}

/** 판정: { ok, totalKb, limit, lower } — lower 는 --update 때 새 바닥선(낮아질 때만). */
export function judge(totalBytes, baseline) {
  const totalKb = kb(totalBytes);
  const limit = limitKb(baseline);
  const next = Math.min(limit, Math.max(CAP_KB, Math.ceil(totalKb)));
  return { ok: totalKb <= limit, totalKb, limit, lower: next < limit ? next : null };
}

/** 같은 출처 · 스크립트인 응답만(중복 주소는 한 번). */
export function pickScripts(responses, origin) {
  const seen = new Map();
  for (const r of responses) {
    let url;
    try { url = new URL(r.url); } catch { continue; }
    if (url.origin !== origin) continue;
    if (r.type !== "script" && !/\.m?js$/.test(url.pathname)) continue;
    if (!seen.has(url.pathname)) seen.set(url.pathname, r);
  }
  return [...seen.values()];
}

async function main(args) {
  const { chromium } = await import("playwright");
  const { startStaticServer } = await import("./serve-static.mjs");
  const port = Number(process.env.FIRST_JS_PORT ?? 4198);
  const origin = `http://127.0.0.1:${port}`;
  const server = await startStaticServer({ port });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const responses = [];
  page.on("response", (response) => responses.push({ url: response.url(), type: response.request().resourceType(), response }));
  await page.goto(`${origin}/`, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  const files = [];
  for (const item of pickScripts(responses, origin)) {
    const body = await item.response.body().catch(() => null);
    if (body) files.push({ path: new URL(item.url).pathname, raw: body.length, gz: gzipBytes(body) });
  }
  await browser.close();
  server.close();
  if (!files.length) { console.log("check-first-js: 스크립트를 하나도 못 잡았어요 — 빌드(dist/static)를 확인해 주세요"); return 1; }
  const total = files.reduce((sum, f) => sum + f.gz, 0);
  const baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
  const result = judge(total, baseline);
  console.log(`check-first-js: "/" 첫 화면 JS ${files.length}개 · gzip ${result.totalKb}KB (원본 ${kb(files.reduce((s, f) => s + f.raw, 0))}KB) · 상한 ${result.limit}KB`);
  for (const f of files.sort((a, b) => b.gz - a.gz).slice(0, 8)) console.log(`  ${kb(f.gz)}KB  ${f.path}`);
  if (args.includes("--update")) {
    if (result.lower) { writeFileSync(BASELINE, `${JSON.stringify({ ...baseline, limitKb: result.lower }, null, 2)}\n`); console.log(`바닥선을 ${result.limit} → ${result.lower}KB 로 낮췄어요`); }
    else console.log("바닥선 그대로(낮출 것 없음 — 700KB 아래로는 내리지 않아요)");
    return 0;
  }
  if (!result.ok) { console.log(`첫 화면 JS 가 ${result.totalKb - result.limit}KB 늘었어요(상한 ${result.limit}KB). 첫 화면에 안 쓰는 것은 나눠 싣기(동적 import)로 빼 주세요.`); return 1; }
  if (result.lower) console.log(`줄었어요 — 바닥선을 낮춰 주세요: node scripts/check-first-js.mjs --update (${result.limit} → ${result.lower}KB)`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2));
