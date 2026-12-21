// ⑳ 기록 → 카드 · [저장] · [인증] · 오늘 칩(20-P2 · REVISION_v24 §63-3 라 · §63-4 다)을 브라우저에서 본다(폰 390 · PC 1440).
// 1) 기록 상세(/log/<id>/): 기록 카드(SVG) · [저장] PC = 그림 내려받기(PNG 1080×1350 · 사진 정보 덩어리 0) · 폰 = 공유 창(그림 파일 하나)
//    · 이 화면 기록은 미리 보기(예시 러너)라 [인증] 0 — 남의 기록을 내 글로 올리지 않게.
//    · 예시 기록 화면은 로그인이 없는 빌드에서만 보여요. 로그인이 켜진 빌드는 손님 = 로그인 안내 · 회원 = 내 기록(빈 상태)이라 카드 칸이 없어요(0번 단계).
// 2) 인증 스위치 꺼짐: [인증] 0 · [저장]은 그대로.
// 3) 오늘 칩(/today/): 이 기기 오늘 기록 2개(러닝 + 근력) → "오늘 운동 인증" + 칩 2개 → 묶음 카드 · 제목 "러닝 5.2km + 근력 30분" · ✕ 하면 사라짐 · 스위치 꺼짐 = 칩 0.
//    PC 는 글쓰기(말머리 인증 · 카드 붙음 · 제목 자동) → 올리기까지: 카드 faces = stats · 길 · 좌표 · 몸 자료 0.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openBrowser, todayKst } from "./e2e-cert-fake.mjs";
import { logRoutes } from "./site-routes.mjs";

const port = Number(process.env.E2E_CERT_RECORDS_PORT ?? 4226);
const { withPage, open, axe, noOverflow, sentEver, noCoords, close } = await openBrowser(port);
const DETAIL = logRoutes[0];
const BODY = /"(hr|hrAvg|hrMax|kcal|weight|age|start|place|route|pts|lat|lon|lng)"/;

/** PNG 바이트 → 크기 · 덩어리 이름 */
function pngInfo(buf) {
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "PNG 머리");
  const chunks = [];
  for (let at = 8; at < buf.length;) {
    const len = buf.readUInt32BE(at);
    chunks.push(buf.subarray(at + 4, at + 8).toString("latin1"));
    at += 12 + len;
  }
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), chunks };
}
/** 폰 흉내: 손가락 화면 + 그림 파일 공유가 됨(공유한 파일을 적어 둠) */
const phoneShare = (page) => page.addInitScript(() => {
  const real = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/pointer:\s*coarse/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false } : real(q));
  window.__shared = [];
  navigator.canShare = (data) => Array.isArray(data?.files) && data.files.length > 0;
  navigator.share = async (data) => { window.__shared.push((data.files ?? []).map((f) => ({ name: f.name, type: f.type, size: f.size }))); };
});

const today = todayKst();
const deviceLog = JSON.stringify({ v: 1, runs: [
  { id: "t-run", date: today, km: 5.21, sec: 1720, from: "timer", at: Date.now(), kind: "run", hrAvg: 151, workout: { id: "w", title: "러닝", blocks: [] } },
  { id: "t-gym", date: today, km: 0, sec: 1800, from: "timer", at: Date.now() + 1, kind: "strength", strength: { moves: 5, sets: 3 } },
] });

/**
 * 기록 상세의 예시 기록 화면은 로그인이 없는 빌드(미리 보기)에서만 보여요(components/auth/page-rules.ts log: guest "login" · member "mine").
 * 로그인이 켜지면 손님은 로그인 안내, 회원은 내 자료(빈 상태)를 봐요. 그래서 카드 · [저장]을 보는 단계는 가짜 로그인 창구를 빼고 연다.
 * (심는 순서와 상관없이 빠지게 값 대신 "늘 없음" 칸으로 바꿔 둔다.)
 */
const previewBuild = (page) => page.addInitScript(() => { Object.defineProperty(window, "__robomAuthMock", { configurable: true, get: () => undefined, set() {} }); });
/** 하이드레이션 · 로그인 확인이 끝난 뒤에도 기록 카드가 그대로 있는지(정적 HTML 에만 있다가 사라지는 것을 통과시키지 않게). */
const cardStays = async (page, name) => {
  await page.waitForFunction(() => { const link = document.querySelector("#lgd-cert button, a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
  await page.waitForTimeout(800);
  assert.equal(await page.locator('[data-cert-box="record"] svg.rc').count(), 1, `${name}: 기록 카드 그대로`);
  assert.equal(await page.locator('[data-cert-box="record"] [data-cert-save]').count(), 1, `${name}: [저장] 하나`);
};

try {
  // ── 0) 로그인이 켜진 빌드: 예시 기록 화면을 아무도 못 봄 → 카드 · [저장] · [인증] 0(남의 기록을 내 글로 올릴 길이 없음) ──
  for (const signedIn of [true, false]) {
    await withPage(1440, 1000, { signedIn }, async (page) => {
      // 확인이 끝난 화면까지 기다린다: 회원 = 내 기록 빈 상태 · 손님 = 로그인 안내(확인 중 뼈대에서 멈추지 않게).
      await open(page, DETAIL, signedIn ? '.mb-view[data-page="log"] >> text=아직 기록이 없어요' : '.mb-login-first[data-page="log"]');
      await page.waitForTimeout(800);
      const who = signedIn ? "회원" : "손님";
      assert.equal(await page.locator("[data-cert-box]").count(), 0, `${who}: 예시 기록의 카드 칸 없음`);
      assert.equal(await page.locator("[data-cert-save], [data-cert-go]").count(), 0, `${who}: [저장] · [인증] 없음`);
      assert.equal(await page.locator("svg.rc").count(), 0, `${who}: 예시 기록 카드 그림 없음`);
    });
  }

  // ── 1) 기록 상세(미리 보기 빌드) · PC: [저장] = 내려받기 · 미리 보기 기록이라 [인증] 0(스위치 켜져 있어도) ──
  await withPage(1440, 1000, { signedIn: false }, async (page) => {
    await previewBuild(page);
    await open(page, DETAIL, '[data-cert-box="record"] svg.rc');
    await cardStays(page, "PC");
    assert.equal(await noOverflow(page), true, "기록 상세 가로 넘침");
    await axe(page, "기록 상세 · 기록 카드");
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator("[data-cert-save]").click()]);
    assert.match(download.suggestedFilename(), /^robom-\d{4}-\d{2}-\d{2}\.png$/, "파일 이름 = 날짜만");
    const png = pngInfo(await readFile(await download.path()));
    assert.deepEqual([png.w, png.h], [1080, 1350], "그림 1080×1350");
    assert.ok(!png.chunks.some((c) => ["eXIf", "tEXt", "iTXt", "zTXt"].includes(c)), `사진 정보 덩어리 0: ${png.chunks}`);

    await page.waitForTimeout(800);
    assert.equal(await page.locator("[data-cert-go]").count(), 0, "미리 보기 기록 = [인증] 없음");
  });

  // ── 1-2) 기록 상세 · 폰: [저장] = 공유 창(그림 파일 하나) ──
  await withPage(390, 844, { signedIn: false }, async (page) => {
    await previewBuild(page);
    await phoneShare(page);
    await open(page, DETAIL, '[data-cert-box="record"] svg.rc');
    await cardStays(page, "폰");
    await page.locator("[data-cert-save]").click();
    await page.waitForFunction(() => window.__shared.length === 1);
    const shared = await page.evaluate(() => window.__shared[0]);
    assert.equal(shared.length, 1, "공유 창에 그림 하나");
    assert.equal(shared[0].type, "image/png");
    assert.match(shared[0].name, /^robom-\d{4}-\d{2}-\d{2}\.png$/);
    assert.ok(shared[0].size > 5_000, "빈 그림 아님");
    assert.equal(await noOverflow(page), true, "폰 기록 상세 가로 넘침");
  });

  // ── 2) 인증 스위치 꺼짐: [인증] 0 · [저장] 있음 ──
  await withPage(1440, 1000, { signedIn: false, cert: false }, async (page) => {
    await previewBuild(page);
    await open(page, DETAIL, '[data-cert-box="record"] [data-cert-save]');
    await cardStays(page, "인증 꺼짐");
    assert.equal(await page.locator("[data-cert-go]").count(), 0, "인증 꺼짐 = [인증] 없음");
  });

  // ── 3) 오늘 칩 ──
  for (const [width, height] of [[390, 844], [1440, 1000]]) {
    await withPage(width, height, { signedIn: true, storage: { "robom:log:v1": deviceLog } }, async (page, { requests }) => {
      await open(page, "/today/", '[data-cert-box="today"]');
      assert.equal(await page.locator('[data-cert-box="today"] .cb-chip').count(), 2, `${width}: 오늘 기록 칩 2개`);
      assert.equal(await page.locator('[data-cert-box="today"] .cb-chip[aria-pressed="true"]').count(), 2, `${width}: 처음엔 다 켜짐`);
      assert.equal(await noOverflow(page), true, `${width}: 오늘 가로 넘침`);
      await page.getByRole("button", { name: "오늘 운동 인증 닫기" }).click();
      assert.equal(await page.locator('[data-cert-box="today"]').count(), 0, `${width}: ✕ = 칩 사라짐`);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator('[data-cert-box="today"]').waitFor();
      await page.locator('[data-cert-box="today"] [data-cert-go]').click();
      await page.waitForURL(/\/board\/write\/\?tag=cert$/);
      await page.locator('.bd-cards[data-cert-attached="1"]').waitFor();
      assert.match(await page.locator("#bd-title").inputValue(), / · 러닝 5\.2km \+ 근력 30분$/, `${width}: 묶음 제목`);
      const draft = await page.evaluate(() => localStorage.getItem("robom:cert-draft") ?? "");
      assert.ok(!BODY.test(draft) && !/151/.test(draft), `${width}: 기기 기록의 심박은 카드에 0`);
      assert.ok(noCoords(draft), `${width}: 기기 초안에 좌표 · 길 0`);
      if (width < 1000) return;
      assert.equal(await page.locator('.bd-catbtn[data-cat="러닝인증"]').getAttribute("aria-checked"), "true", "말머리 = 인증");
      await page.getByRole("button", { name: "올리기" }).click();
      await page.waitForURL(/\/board\/post\/\?id=mine-/);
      const sent = await sentEver(page, "create_board_cert_post");
      assert.equal(sent.length, 1);
      assert.deepEqual(sent[0].args.p_card.faces, ["stats"], "사이트 기록 = 기록 카드만");
      assert.ok(noCoords(JSON.stringify(sent[0].args)) && !BODY.test(JSON.stringify(sent[0].args.p_card)), "올린 카드에 좌표 · 몸 자료 · 길 0");
      assert.ok(requests.every(noCoords), "네트워크에 위도 · 경도 0");
    });
  }
  await withPage(390, 844, { signedIn: true, cert: false, storage: { "robom:log:v1": deviceLog } }, async (page) => {
    await open(page, "/today/", ".t3-head");
    await page.waitForTimeout(800);
    assert.equal(await page.locator('[data-cert-box="today"]').count(), 0, "인증 꺼짐 = 오늘 칩 없음");
  });
  console.log("e2e-page-cert-records: 기록 상세 카드 · [저장] PC 내려받기(PNG 1080×1350 · 정보 0) · 폰 공유 창 · 미리 보기 [인증] 0 · 스위치 꺼짐 · 오늘 칩(묶음 · ✕ · 글쓰기 → 올리기 stats · 좌표 0) — 390/1440 통과");
} finally {
  await close();
}
