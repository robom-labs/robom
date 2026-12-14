// ⑳ 인증 글쓰기 + 앱 넘기기(20-B1 · REVISION_v24 §63-4 나 · 20-A3 약속)를 브라우저에서 본다(폰 390 · 아이패드 820 · PC 1440).
// 앱(UA RobomApp/)이 /board/write/?tag=cert&from=app 을 열고 → 화면이 준비 신호({ type: 'robom:cert-draft', action: 'ready' })를 보내면 →
// 앱이 CustomEvent('robom:cert-draft', { detail: { v: 1, cards, title, day, kinds } }) 하나를 보냄.
// 1) 회원: 말머리 인증 · 제목 자동 · 카드 2장 · 커서 = 본문(누름 0번) · 주소 그대로(자료 0) · 제목 ✕ → [자동 제목] 되돌림 · 카드 ✕ ·
//    본문 0자로 [올리기] → 내 글(카드) · 서버로 간 카드에 좌표 0 · 초안 지움.
// 2) 틀린 메시지 → 카드 없이 인증으로 열림 · 좌표 · GPX 가 든 카드 → 그 카드만 빠짐.
// 3) 손님: 초안은 이 기기(localStorage)에만 · 로그인 시트 → 로그인 뒤 같은 주소에서 카드가 다시 붙어 열림.
import assert from "node:assert/strict";
import { APP_UA, openBrowser, recordCard, routeCard, SHEET } from "./e2e-cert-fake.mjs";

const port = Number(process.env.E2E_BOARD_CERT_WRITE_PORT ?? 4224);
const { withPage, open, axe, fit, noOverflow, calls, sentEver, noCoords, close } = await openBrowser(port);
const PATH = "/board/write/?tag=cert&from=app";
const TITLE = "12/12 토 · 템포런 5.2km";

/** 앱 흉내: 웹 화면의 준비 신호를 기다렸다가 메시지 하나를 보냄. */
async function appSends(page, detail) {
  await page.waitForFunction(() => (window.__rnPosted ?? []).some((m) => JSON.parse(m).type === "robom:cert-draft" && JSON.parse(m).action === "ready"));
  await page.evaluate((d) => window.dispatchEvent(new CustomEvent("robom:cert-draft", { detail: d })), detail);
}
const message = (cards) => ({ v: 1, cards, title: TITLE, day: cards[0]?.date ?? "2026-12-12", kinds: ["run"] });
const bridge = (page) => page.addInitScript(() => { window.__rnPosted = []; window.ReactNativeWebView = { postMessage: (m) => window.__rnPosted.push(m) }; });

try {
  for (const [width, height] of [[1440, 1000], [820, 1180], [390, 844]]) {
    // ── 1) 회원 ──
    await withPage(width, height, { signedIn: true, ua: APP_UA }, async (page, { requests }) => {
      await bridge(page);
      await open(page, PATH, "#bd-title");
      await appSends(page, message([routeCard(), recordCard()]));
      await page.locator('.bd-cards[data-cert-attached="2"]').waitFor();
      assert.equal(await page.locator('.bd-catbtn[data-cat="러닝인증"]').getAttribute("aria-checked"), "true", `${width}: 말머리 = 인증`);
      assert.equal(await page.locator("#bd-title").inputValue(), TITLE, `${width}: 제목 = 자동`);
      await page.waitForFunction(() => document.activeElement?.id === "bd-body");
      assert.equal(await page.locator("#bd-body").getAttribute("placeholder"), "한마디", `${width}: 자리 글 = 한마디`);
      assert.equal(new URL(page.url()).search, "?tag=cert&from=app", `${width}: 주소 그대로(자료 0)`);
      await fit(page, `인증 글쓰기 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 인증 글쓰기 가로 넘침`);
      if (width !== 820) await axe(page, `인증 글쓰기 ${width}`);

      // 제목 ✕ → 비움 · [자동 제목] → 되돌림
      await page.getByRole("button", { name: "제목 지우기" }).click();
      assert.equal(await page.locator("#bd-title").inputValue(), "", `${width}: 제목 ✕`);
      await page.locator("#bd-title").fill("오늘 템포 성공");
      await page.getByRole("button", { name: "자동 제목" }).click();
      assert.equal(await page.locator("#bd-title").inputValue(), TITLE, `${width}: [자동 제목] 되돌림`);
      // 카드 ✕(기록 카드 빼기) → 1장
      await page.getByRole("button", { name: "카드 2 빼기" }).click();
      await page.locator('.bd-cards[data-cert-attached="1"]').waitFor();
      // 본문 0자로 올리기
      await page.getByRole("button", { name: "올리기" }).click();
      await page.waitForURL(/\/board\/post\/\?id=mine-/);
      await page.locator("[data-cert-cards]").waitFor();
      const sent = await sentEver(page, "create_board_cert_post");
      assert.equal(sent.length, 1, `${width}: 인증 글 올리기 1번`);
      assert.equal(sent[0].args.p_body, "", `${width}: 본문 0자`);
      assert.equal(sent[0].args.p_title, TITLE);
      assert.equal(sent[0].args.p_card.route.trim, 200, `${width}: 길 카드(앞뒤 200m 가림)`);
      assert.deepEqual(sent[0].args.p_card.faces, ["route"], `${width}: 기록 카드 ✕ = faces 길만`);
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["route"], `${width}: 글 화면 = 길 면만`);
      assert.ok(noCoords(JSON.stringify(sent[0].args)), `${width}: 올린 카드에 좌표 0`);
      assert.equal(await page.evaluate(() => localStorage.getItem("robom:cert-draft")), null, `${width}: 올리면 초안 지움`);
      assert.ok(requests.every(noCoords), `${width}: 네트워크에 위도 · 경도 0`);
      assert.ok(requests.every((r) => !/템포런|%ED%85%9C|pts=|5\.21/.test(r.split(" ")[0])), `${width}: 주소에 카드 · 제목 0`);
    });

    // ── 2) 틀린 메시지 · 좌표 든 카드 ──
    await withPage(width, height, { signedIn: true, ua: APP_UA }, async (page) => {
      await bridge(page);
      await open(page, PATH, "#bd-title");
      await appSends(page, "깨진 메시지");
      await page.waitForFunction(() => document.querySelector('.bd-catbtn[data-cat="러닝인증"]')?.getAttribute("aria-checked") === "true");
      assert.equal(await page.locator(".bd-cards").count(), 0, `${width}: 틀린 메시지 = 카드 없이`);
      await page.waitForFunction(() => document.activeElement?.id === "bd-body");
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForSelector("#bd-title");
      await appSends(page, message([{ ...routeCard(), lat: 37.5665, lon: 126.978 }, { ...recordCard(), gpx: "<gpx/>" }, recordCard("peach")]));
      await page.locator('.bd-cards[data-cert-attached="1"]').waitFor();
      const kept = await page.evaluate(() => localStorage.getItem("robom:cert-draft") ?? "");
      assert.ok(noCoords(kept) && !/gpx/i.test(kept), `${width}: 남긴 초안에 좌표 · GPX 0`);
    });

    // ── 3) 손님 → 로그인 뒤 다시 ──
    let saved = null;
    await withPage(width, height, { signedIn: false, ua: APP_UA }, async (page) => {
      await bridge(page);
      await open(page, PATH, "[data-board-write-guest]");
      await appSends(page, message([routeCard(), recordCard()]));
      await page.waitForFunction(() => Boolean(localStorage.getItem("robom:cert-draft")));
      saved = await page.evaluate(() => localStorage.getItem("robom:cert-draft"));
      assert.ok(noCoords(saved), `${width}: 기기 초안에 좌표 0`);
      assert.equal((await calls(page, "create_board_cert_post")).length, 0, `${width}: 손님은 서버로 안 보냄`);
      await page.locator("[data-board-write-guest]").getByRole("button", { name: "로그인", exact: true }).click();
      await page.locator(SHEET).waitFor();
      assert.equal(await noOverflow(page), true, `${width}: 손님 글쓰기 가로 넘침`);
    });
    await withPage(width, height, { signedIn: true, ua: APP_UA, storage: { "robom:cert-draft": saved } }, async (page) => {
      await open(page, PATH, "#bd-title");
      await page.locator('.bd-cards[data-cert-attached="2"]').waitFor();
      assert.equal(await page.locator("#bd-title").inputValue(), TITLE, `${width}: 로그인 뒤 초안 그대로`);
      await page.waitForFunction(() => document.activeElement?.id === "bd-body");
      // 길 카드 ✕ → 보내는 값에 route 자료 0 · faces 기록만 · 글 화면 = 기록 면만
      await page.getByRole("button", { name: "카드 1 빼기" }).click();
      await page.locator('.bd-cards[data-cert-attached="1"]').waitFor();
      await page.getByRole("button", { name: "올리기" }).click();
      await page.waitForURL(/\/board\/post\/\?id=mine-/);
      await page.locator("[data-cert-cards]").waitFor();
      const sent = await sentEver(page, "create_board_cert_post");
      assert.equal(sent.length, 1, `${width}: 길 카드 ✕ 뒤 올리기 1번`);
      assert.deepEqual(sent[0].args.p_card.faces, ["stats"], `${width}: 길 카드 ✕ = faces 기록만`);
      assert.doesNotMatch(JSON.stringify(sent[0].args), /"route"|"pts"|"ar"|"trim"/, `${width}: 길 카드 ✕ = route 자료 0`);
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["record"], `${width}: 글 화면 = 기록 면만`);
    });

    // ── 4) 길 없는 기록(기록 카드 한 장 · 순서 상관없음) ──
    await withPage(width, height, { signedIn: true, ua: APP_UA }, async (page) => {
      await bridge(page);
      await open(page, PATH, "#bd-title");
      await appSends(page, message([recordCard()]));
      await page.locator('.bd-cards[data-cert-attached="1"]').waitFor();
      await page.getByRole("button", { name: "올리기" }).click();
      await page.waitForURL(/\/board\/post\/\?id=mine-/);
      await page.locator("[data-cert-cards]").waitFor();
      const sent = await sentEver(page, "create_board_cert_post");
      assert.equal(sent.length, 1, `${width}: 기록 카드 한 장 올리기 1번`);
      assert.deepEqual(sent[0].args.p_card.faces, ["stats"], `${width}: 기록 카드 한 장 = 길 카드 아님`);
      assert.equal(sent[0].args.p_card.route, undefined);
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["record"], `${width}: 길 면 0`);
    });
  }
  console.log("e2e-page-board-cert-write: 앱 메시지 하나 → 인증 · 자동 제목 · 카드 2장 · 커서 본문 · 주소 자료 0 · 제목 ✕/[자동 제목] · 카드 ✕ · 본문 0자 올리기 · 틀린 메시지 · 좌표 카드 버림 · 손님 초안 → 로그인 뒤 — 390/820/1440 통과");
} finally {
  await close();
}
