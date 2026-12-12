// ⑳ 게시판 인증 글 보기(20-B1 · REVISION_v24 §63-4 라 · 시안 Cert ④)를 브라우저에서 본다(폰 390 · 아이패드 820 · PC 1440, 가로 넘침 0 · 접근성(axe) 0 · 콘솔 오류 0 · 글자 맞춤 0).
// 1) 인증 스위치 꺼짐(board.cert.enabled false · 게시판은 켜짐): 칩 · 글쓰기 말머리 어디에도 "인증" 0 · 인증 목록 함수 0번. 게시판 꺼짐 = 준비 중만(카드 0).
// 2) 켜짐 · 회원: 칩 줄 끝 "인증"(서버 말머리 목록) · 전체 목록 줄 왼쪽 작은 카드(44px · SVG 자료 그림) · "인증" 칩 = 모아 보기(폰 2열 · PC 5열) ↔ 목록 ·
//    글 화면 = 카드 2장 넘김(길 카드 → 기록 카드) → 본문 → ▲. 카드 그림에 지도 타일 · 그림 파일(카드) 0 · 심박 · 칼로리 글 0.
// 3) 켜짐 · 손님: 길 자리 = 회원만 [가입하고 보기](로그인 시트) · 기록 카드는 보임 · 받은 자료에 길 0.
// 먼저 build + prerender(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { openBrowser, SHEET } from "./e2e-cert-fake.mjs";

const port = Number(process.env.E2E_BOARD_CERT_PORT ?? 4223);
const { withPage, open, axe, fit, noOverflow, calls, noCoords, close } = await openBrowser(port);

try {
  for (const [width, height] of [[1440, 1000], [820, 1180], [390, 844]]) {
    const phone = width < 600;

    // ── 1) 인증 스위치 꺼짐 · 게시판 꺼짐 ──
    await withPage(width, height, { signedIn: true, cert: false }, async (page) => {
      await open(page, "/board/", ".bd-row");
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.rpc === "board_categories"));
      assert.equal(await page.locator('.bd-chip[data-cat="러닝인증"]').count(), 0, `${width}: 인증 꺼짐 = 칩 0`);
      assert.equal(await page.locator(".bd-row .bd-cat--teal, .rc-thumb").count(), 0, `${width}: 인증 꺼짐 = 인증 줄 · 작은 카드 0`);
      await open(page, "/board/write/?tag=cert", "#bd-title");
      assert.equal(await page.locator('.bd-catbtn[data-cat="러닝인증"]').count(), 0, `${width}: 글쓰기 말머리에 인증 0`);
      assert.equal(await page.locator(".bd-cards, .bd-autotitle").count(), 0, `${width}: 카드 · 자동 제목 0`);
      assert.equal((await calls(page, "list_board")).filter((call) => call.args.p_cat === "러닝인증").length, 0, `${width}: 인증 목록 함수 0번`);
    });
    await withPage(width, height, { signedIn: true, enabled: false }, async (page) => {
      for (const path of ["/board/", "/board/post/?id=cert-1", "/board/write/?tag=cert&from=app"]) {
        await open(page, path, "[data-board-off]");
        assert.equal(await page.locator(".rc, .rc-thumb, [data-cert-gallery], [data-board-write]").count(), 0, `${width} ${path}: 게시판 꺼짐 = 카드 0`);
      }
      assert.equal(await page.evaluate(() => window.__liveCalls.filter((call) => /board/.test(call.rpc ?? "")).length), 0, `${width}: 게시판 꺼짐 = 게시판 함수 0번`);
    });

    // ── 2) 켜짐 · 회원 ──
    await withPage(width, height, { signedIn: true }, async (page, { requests }) => {
      await open(page, "/board/", ".bd-row");
      await page.locator('.bd-chip[data-cat="러닝인증"]').waitFor();
      assert.equal(await page.locator('.bd-chip[data-cat="러닝인증"]').innerText(), "인증", `${width}: 칩 글 = 인증`);
      const chips = await page.locator(".bd-chips .bd-chip").allInnerTexts();
      assert.deepEqual(chips, ["전체", "질문", "잡담", "훈련", "장비", "대회", "인증"], `${width}: 칩 = 서버 말머리 차례`);
      // 전체 목록: 인증 줄 왼쪽 작은 카드 44px · 아닌 줄은 없음
      const certRow = page.locator(".bd-row", { has: page.locator(".bd-cat--teal") }).first();
      const thumb = await certRow.locator(".rc-thumb").boundingBox();
      assert.ok(thumb && Math.round(thumb.width) === 44 && Math.round(thumb.height) === 44, `${width}: 작은 카드 44px`);
      assert.equal(await page.locator(".bd-row", { has: page.locator(".bd-cat--blue") }).locator(".rc-thumb").count(), 0, `${width}: 카드 없는 글은 지금 모양`);
      assert.equal(await certRow.locator(".bd-cat").innerText(), "인증");
      await fit(page, `회원 목록 ${width}`);

      // "인증" 칩 → 모아 보기(폰 2열 · 태블릿 3열 · PC 5열) ↔ 목록
      await page.locator('.bd-chip[data-cat="러닝인증"]').click();
      await page.locator("[data-cert-gallery] .bd-tile").first().waitFor();
      assert.ok((await calls(page, "list_board")).some((call) => call.args.p_cat === "러닝인증"), `${width}: 칩 = p_cat 러닝인증`);
      const cols = await page.evaluate(() => getComputedStyle(document.querySelector("[data-cert-gallery]")).gridTemplateColumns.split(" ").length);
      assert.equal(cols, phone ? 2 : width >= 1024 ? 5 : 3, `${width}: 모아 보기 열 수`);
      assert.equal(await page.locator("[data-cert-gallery] .bd-tile").count(), 6, `${width}: 인증 글 6`);
      assert.equal(await page.locator('[data-cert-gallery] .bd-tile .rc[aria-label^="길 카드"]').count() >= 1, true, `${width}: 회원 모아 보기에 길 카드`);
      await fit(page, `모아 보기 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 모아 보기 가로 넘침`);
      if (width !== 820) await axe(page, `모아 보기 ${width}`);
      await page.getByRole("button", { name: "목록", exact: true }).click();
      await page.locator(".bd-list .bd-row .rc-thumb").first().waitFor();
      await page.getByRole("button", { name: "모아 보기" }).click();
      await page.locator("[data-cert-gallery]").waitFor();

      // 글 화면: 카드 2장(길 → 기록) → 본문 → ▲
      await page.locator("[data-cert-gallery] .bd-tile a").first().click();
      await page.waitForURL(/\/board\/post\/\?id=cert-1$/);
      await page.locator("[data-cert-cards]").waitFor();
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["route", "record"], `${width}: 길 카드 → 기록 카드`);
      const order = await page.evaluate(() => {
        const at = (sel) => document.querySelector(sel)?.getBoundingClientRect().top ?? -1;
        return [at("[data-cert-cards]"), at(".bd-body"), at(".bd-upbtn")];
      });
      assert.ok(order[0] < order[1] && order[1] < order[2], `${width}: 카드 → 본문 → 추천 차례 ${order}`);
      if (phone) {
        const strip = page.locator(".rc-strip");
        assert.equal(await page.locator('.rc-dots i[data-on]').count(), 1, `${width}: 점 표시`);
        await strip.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
        await page.waitForFunction(() => document.querySelectorAll(".rc-dots i")[1]?.hasAttribute("data-on"));
      } else {
        const [a, b] = await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
        assert.equal(Math.round(a), Math.round(b), `${width}: 카드 2장 나란히`);
      }
      const svgText = await page.locator("[data-cert-cards]").innerHTML();
      assert.doesNotMatch(svgText, /심박|칼로리|kcal|몸무게|tile|map\.naver|<img/i, `${width}: 카드에 몸 자료 · 지도 타일 · 그림 파일 0`);
      assert.match(svgText, /robom-logo-96\.png/, `${width}: 귀퉁이 = 로봄 러너`);
      await fit(page, `인증 글 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 인증 글 가로 넘침`);
      if (width !== 820) await axe(page, `인증 글 ${width}`);
      // 본문 0자 인증 글: 본문 칸 없이 카드 → 추천
      await open(page, "/board/post/?id=cert-2", "[data-cert-cards]");
      assert.equal(await page.locator(".bd-body").count(), 0, `${width}: 빈 본문은 칸 없음`);
      // 묶음(러닝 + 근력) · 길 안 고름(faces = stats) = 묶음 카드만
      await open(page, "/board/post/?id=cert-3", "[data-cert-cards]");
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["combo"], `${width}: 묶음 = 묶음 카드만`);
      // 실내(faces 에 route · 길 자료 0) = 길 없이 기록 면만
      await open(page, "/board/post/?id=cert-5", "[data-cert-cards]");
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["record"], `${width}: 실내 = 기록 면만`);
      assert.ok(requests.every(noCoords), `${width}: 네트워크에 위도 · 경도 0`);
    });

    // ── 3) 켜짐 · 손님 ──
    await withPage(width, height, { signedIn: false }, async (page) => {
      await open(page, "/board/post/?id=cert-1", "[data-cert-cards]");
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["locked", "record"], `${width}: 손님 + routeLocked = 길 자리 잠김 + 기록 카드`);
      assert.equal(await page.locator(".rc-route").count(), 0, `${width}: 손님 화면에 길 선 0`);
      // 실내 글: routeLocked 없음 = 잠김 · 빈 길 자리 0
      await open(page, "/board/post/?id=cert-5", "[data-cert-cards]");
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["record"], `${width}: 손님 실내 = 기록 면만`);
      await open(page, "/board/post/?id=cert-1", "[data-cert-cards]");
      await page.getByRole("button", { name: "가입하고 보기" }).click();
      await page.locator(SHEET).waitFor();
      await page.keyboard.press("Escape");
      await page.locator(SHEET).waitFor({ state: "hidden" });
      await fit(page, `손님 인증 글 ${width}`);
      if (width !== 820) await axe(page, `손님 인증 글 ${width}`);
      await open(page, "/board/", ".bd-row");
      await page.locator('.bd-chip[data-cat="러닝인증"]').click();
      await page.locator("[data-cert-gallery] .bd-tile").first().waitFor();
      assert.equal(await page.locator("[data-cert-gallery] .rc-route").count(), 0, `${width}: 손님 모아 보기에 길 선 0`);
      assert.equal(await noOverflow(page), true, `${width}: 손님 모아 보기 가로 넘침`);
    });

    // ── 4) 길 스위치 꺼짐 · 손님 = 잠김 자리도 없음(서버가 faces 에서 route 를 뺌 · routeLocked 없음) ──
    await withPage(width, height, { signedIn: false, routeOn: false }, async (page) => {
      await open(page, "/board/post/?id=cert-1", "[data-cert-cards]");
      assert.deepEqual(await page.locator(".rc-slide").evaluateAll((els) => els.map((el) => el.dataset.face)), ["record"], `${width}: 길 스위치 꺼짐 = 기록 카드만`);
      assert.equal(await page.getByRole("button", { name: "가입하고 보기" }).count(), 0, `${width}: 잠김 자리 0`);
    });
  }
  console.log("e2e-page-board-cert: 인증 꺼짐 = 칩 0 · 게시판 꺼짐 = 카드 0 · 인증 칩(서버 목록) · 작은 카드 44px · 모아 보기 2/3/5열 · 카드 2장 넘김 · 손님 길 자리 잠김 · 좌표 0 — 390/820/1440 통과");
} finally {
  await close();
}
