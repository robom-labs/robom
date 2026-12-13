// 글자 맞춤 검사기(scripts/lib/fitcheck.js) 자신을 작은 HTML 꼴로 시험한다(⑱-15 center · bump). 빌드한 쪽은 안 본다.
// 진짜 브라우저 배치가 필요해 단위 시험(tests/) 대신 화면 시험으로 돈다(CI 는 크로미움·웹킷 둘 다). BROWSER=webkit 로 웹킷.
//   node scripts/e2e-page-fitcheck.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const source = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });

const BASE = `<style>
  * { box-sizing: border-box; } body { margin: 0; font: 16px/1.4 sans-serif; }
  .chip { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; padding: 0 16px; background: #eee; border: 0; font: inherit; }
  .ic { width: 16px; height: 16px; flex: none; }
  table { border-collapse: collapse; } td, th { border: 1px solid #ccc; padding: 0 8px; height: 40px; width: 160px; }
</style>`;

/** HTML 을 열고 검사기를 돌려 { center, bump, all } 을 돌려준다. full 이면 창 높이를 쪽 높이로(e2e-fitcheck 와 같게). */
async function check(body, { layout = true, full = false } = {}) {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">${BASE}</head><body>${body}</body></html>`);
  if (full) { const h = await page.evaluate(() => document.documentElement.scrollHeight); await page.setViewportSize({ width: 800, height: h }); }
  await page.evaluate(source);
  const all = await page.evaluate((on) => window.__fitcheck(undefined, { layout: on }), layout);
  return { all, center: all.filter((i) => i.kind === "center"), bump: all.filter((i) => i.kind === "bump") };
}
const svg = '<svg class="ic" viewBox="0 0 16 16"><rect width="16" height="16"/></svg>';
let passed = 0;
async function t(name, fn) { await fn(); passed += 1; console.log(`  ✓ ${name}`); }

try {
  console.log(`fitcheck 검사기 시험 (${browserName})`);
  await t("가운데 칩(아이콘+글 묶음째)은 통과", async () => {
    const r = await check(`<button class="chip">${svg}<span>오늘 30분</span></button> <span class="x-pill chip">알약</span>`);
    assert.deepEqual(r.center, []);
  });
  await t("가로 1px 까지는 통과, 1.5px 어긋나면 center", async () => {
    let r = await check(`<button class="chip" style="padding:0 16px 0 18px">한 칸</button>`);
    assert.deepEqual(r.center, [], "1px");
    r = await check(`<button class="chip" style="padding:0 16px 0 19px">한 칸</button>`);
    assert.equal(r.center.length, 1);
    assert.equal(r.center[0].dx, 1.5);
  });
  await t("세로 어긋남(위로 붙음)은 center", async () => {
    const r = await check(`<button class="chip" style="align-items:flex-start;padding-top:4px">위에 붙음</button>`);
    assert.equal(r.center.length, 1);
    assert.ok(r.center[0].dy < -1);
  });
  await t("떠 있는 숫자 딱지(absolute)는 덩어리에 안 넣음", async () => {
    const r = await check(`<button role="tab" class="chip" style="position:relative">탭<span style="position:absolute;top:0;right:0">3</span></button>`);
    assert.deepEqual(r.center, []);
  });
  await t("상자 없는 글자 버튼·글 링크는 칸으로 안 봄", async () => {
    const r = await check(`<button style="all:unset;display:block;width:300px;height:40px">왼쪽 글</button><a href="#">링크</a>`);
    assert.deepEqual(r.center, []);
  });
  await t("표 칸: 왼쪽에 붙은 td 는 center, th·가운데 td 는 통과, data-fit-left 는 가로만 뺌", async () => {
    const r = await check(`<table><tr><th>이름</th><th>거리</th></tr>
      <tr><td id="l">왼쪽</td><td style="text-align:center">5km</td></tr>
      <tr><td data-fit-left>뜻이 왼쪽</td><td data-fit-left style="vertical-align:top;height:60px">위에 붙음</td></tr></table>`);
    assert.equal(r.center.length, 2, JSON.stringify(r.center));
    assert.ok(r.center.some((i) => i.at.includes("td#l") && i.dx < -1), "왼쪽 td");
    assert.ok(r.center.some((i) => i.dy < -1 && /위에 붙음/.test(i.text)), "data-fit-left 라도 세로는 봄 " + JSON.stringify(r.center));
  });
  await t("한 칸만 새로 어긋나도 잡힌다(칸 10개 중 1개)", async () => {
    const chips = Array.from({ length: 10 }, (_, i) => `<span class="x-chip chip" ${i === 6 ? 'style="padding:0 14px 0 18px"' : ""}>칩 ${i}</span>`).join(" ");
    const r = await check(chips);
    assert.equal(r.center.length, 1);
    assert.match(r.center[0].text, /칩 6/);
  });
  await t("글자와 버튼이 겹치면 bump(btn), 버튼끼리 겹치면 bump(btn2)", async () => {
    const r = await check(`<div style="position:relative;width:400px"><p style="margin:0">긴 제목이 버튼 밑으로 들어가요</p>
      <button class="chip" style="position:absolute;top:0;left:60px">닫기</button>
      <button class="chip" style="position:absolute;top:10px;left:100px">또</button></div>`);
    assert.ok(r.bump.some((i) => i.sub === "btn"), JSON.stringify(r.bump));
    assert.ok(r.bump.some((i) => i.sub === "btn2"));
  });
  await t("글자 위에 작은 그림이 얹히면 bump(icon), 칩 안 아이콘 옆 글은 통과", async () => {
    let r = await check(`<div style="position:relative"><p style="margin:0">그림에 가린 글자</p><svg class="ic" style="position:absolute;top:2px;left:20px" viewBox="0 0 16 16"><rect width="16" height="16"/></svg></div>`);
    assert.ok(r.bump.some((i) => i.sub === "icon"));
    r = await check(`<button class="chip">${svg}<span>옆에 글</span></button>`);
    assert.deepEqual(r.bump, []);
  });
  await t("하단바(fixed)에 가려 끝까지 내려도 안 보이는 글·버튼은 bump(bar), 아래 여백이 있으면 통과", async () => {
    const bar = `<nav style="position:fixed;left:0;right:0;bottom:0;height:64px;background:#fff;display:flex;justify-content:center"><button class="chip" style="margin-top:-20px">+</button></nav>`;
    let r = await check(`<main><div style="height:700px"></div><p style="margin:0">맨 아래 글</p><button class="chip">맨 아래 버튼</button></main>${bar}`, { full: true });
    assert.ok(r.bump.filter((i) => i.sub === "bar").length >= 2, JSON.stringify(r.bump));
    r = await check(`<main style="padding-bottom:96px"><div style="height:700px"></div><p style="margin:0">맨 아래 글</p><button class="chip">맨 아래 버튼</button></main>${bar}`, { full: true });
    assert.deepEqual(r.bump.filter((i) => i.sub === "bar"), []);
  });
  await t("더 내릴 수 있으면(창이 쪽보다 작음) 하단바 아래 글은 세지 않음", async () => {
    const r = await check(`<div style="height:560px"></div><p style="margin:0">아직 내릴 수 있음</p><div style="height:400px"></div><nav style="position:fixed;left:0;right:0;bottom:0;height:64px;background:#fff"></nav>`);
    assert.deepEqual(r.bump, []);
  });
  await t("layout 을 안 켜면(화면 시험 기본) center·bump 없음", async () => {
    const r = await check(`<button class="chip" style="padding:0 10px 0 30px">어긋남</button>`, { layout: false });
    assert.deepEqual(r.center, []);
    assert.deepEqual(r.bump, []);
  });
  console.log(`fitcheck 검사기 시험 통과 ${passed}개 (${browserName})`);
} finally {
  await browser.close();
}
