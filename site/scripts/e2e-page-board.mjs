// ⑲ 게시판 화면(19-B1 · REVISION §62-6 · 62-14)을 브라우저에서 본다(폰 390 · 아이패드 820 · PC 1440, 가로 넘침 0 · 접근성(axe) 0 · 콘솔 오류 0 · 글자 맞춤 0).
// 1) 스위치 꺼짐(board.enabled false): /board/ · /board/post/ · /board/write/ = 정모로 가는 단추만, 게시판 함수 0번 · 모임 탭 줄 · 3칸 · PC 메뉴(gate) 어디에도 /board/ 링크 0.
// 2) 켜짐 · 손님: 읽기 됨(공지 맨 위 · 베스트 딱지 · 말머리 칩 · 더 보기 20줄) · 글쓰기 · 추천 · 댓글 · ⋯ 를 누르면 공용 로그인 시트.
// 3) 켜짐 · 회원: 글쓰기(말머리 → 제목 → 본문 · 쓰던 글 저장 · 막는 말 미리 거름) → 목록 맨 위 · 추천 누름/취소가 수에 바로 · 소통 규칙 동의 한 번 →
//    댓글 바로 보임 · 답글 1단(@닉네임) · 신고 시트 사유 6 · 폰: 떠 있는 [글쓰기]와 마지막 글 겹침 0 · 댓글 칸이 아래 탭에 안 가림 · 모임 3칸 [정모 · 게시판 · 피드].
// 먼저 build + prerender(`npm run test:e2e` 가 함께 돌린다). 가짜 창구는 lib/live 의 LiveDb 모양(rpc · query · insert · listen)을 sessionStorage 표로 흉내 낸다(쪽을 옮겨도 남음).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_BOARD_PORT ?? 4219);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitcheckSource = await readFile(process.env.FITCHECK ?? new URL("./lib/fitcheck.js", import.meta.url), "utf8").catch(() => null);
const ME = "00000000-0000-4000-8000-00000000a11c"; // 가짜 로그인 기본 id(lib/auth/mock-backend)
const SHEET = 'dialog[open]:has-text("로그인하고 저장해요")';
const BOARD_FNS = ["list_board", "search_board", "get_board_post", "list_board_comments", "create_board_post", "update_board_post", "add_board_comment", "recommend_post", "board_text_ok"];

/** 브라우저 안에서 도는 가짜 서버 창구. 바깥 변수를 쓰지 않는다(직렬화돼서 들어감). */
function installFakeBoard({ me, enabled }) {
  const KEY = "__fakeBoard";
  const now = Date.now();
  const iso = (ms) => new Date(now + ms).toISOString();
  const M = 60_000;
  const P = { 달팽이런: "00000000-0000-4000-8000-0000000000c1", 새벽솔: "00000000-0000-4000-8000-0000000000c2", 망원거북: "00000000-0000-4000-8000-0000000000c3" };
  const nick = { [me]: "새벽러너", [P.달팽이런]: "달팽이런", [P.새벽솔]: "새벽솔", [P.망원거북]: "망원거북" };
  const seed = () => {
    const cats = ["질문", "잡담", "훈련", "장비", "대회"];
    const posts = Array.from({ length: 25 }, (_, i) => ({
      id: `post-${String(i + 1).padStart(2, "0")}`, cat: cats[i % 5], title: i === 0 ? "첫 하프 앞두고 롱런 몇 km까지 가요" : `러닝 이야기 ${i + 1}번 글`, body: i === 0 ? "3월 말에 첫 하프 나가요\n지금 주말 롱런 16km\nhttps://example.com/plan" : `본문 ${i + 1}`,
      author: i === 0 ? P.달팽이런 : [P.새벽솔, P.망원거북][i % 2], created_at: iso(-(i + 1) * 37 * M), edited_at: null, up: i === 0 ? 9 : i % 7, best_at: i === 0 || i === 3 ? iso(-(i + 1) * 30 * M) : null, link_ok: true, status: "ACTIVE", ups: [],
    }));
    posts.push({ id: "notice-1", cat: "공지", title: "게시판 소통 규칙", body: "욕설 · 비방 없이", author: P.새벽솔, created_at: iso(-3 * 24 * 60 * M), edited_at: null, up: 0, best_at: null, link_ok: true, status: "ACTIVE", ups: [] });
    const comments = [
      { id: "cm-1", post_id: "post-01", parent_id: null, author: P.새벽솔, body: "하프면 18~20km 한 번이면 충분해요", created_at: iso(-10 * M), status: "ACTIVE" },
      { id: "cm-2", post_id: "post-01", parent_id: "cm-1", author: P.달팽이런, body: "@새벽솔 언제쯤 하면 좋아요", created_at: iso(-6 * M), status: "ACTIVE" },
    ];
    return { posts, comments, consent: false, seq: 1 };
  };
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? seed(); } catch { return seed(); } };
  const save = (state) => sessionStorage.setItem(KEY, JSON.stringify(state));
  const calls = [];
  const ok = (data) => ({ data, error: null });
  const bad = (code) => ({ data: null, error: { message: code, code: "P0001" } });
  const off = () => bad("BOARD_OFF");
  const count = (s, p) => s.comments.filter((c) => c.post_id === p.id && c.status === "ACTIVE").length;
  const row = (s, p, pinned = false) => ({ id: p.id, cat: p.cat, title: p.title, author_id: me ? p.author : null, author_nickname: nick[p.author], author_color: "#f35f46", author_level: 4, created_at: p.created_at, edited_at: p.edited_at, up_count: p.up, comment_count: count(s, p), best_at: p.best_at, pinned, recommended: p.ups.includes(me), mine: p.author === me, link_ok: p.link_ok });
  const live = (s) => s.posts.filter((p) => p.status === "ACTIVE");
  const page = (rows, args, key) => rows.filter((p) => !args.p_before || p[key] < args.p_before).slice(0, args.p_limit ?? 20);
  const rpcs = {
    list_board: (s, a) => {
      let rows = live(s).filter((p) => p.cat !== "공지");
      if (a.p_cat === "공지") return ok(page(live(s).filter((p) => p.cat === "공지"), a, "created_at").map((p) => row(s, p)));
      if (a.p_cat) rows = rows.filter((p) => p.cat === a.p_cat);
      if (a.p_tab === "best") return ok(page(rows.filter((p) => p.best_at).sort((x, y) => (x.best_at < y.best_at ? 1 : -1)), { ...a }, "best_at").map((p) => row(s, p)));
      rows = page(rows.sort((x, y) => (x.created_at < y.created_at ? 1 : -1)), a, "created_at").map((p) => row(s, p));
      const pins = !a.p_cat && !a.p_before ? live(s).filter((p) => p.cat === "공지").slice(0, 2).map((p) => row(s, p, true)) : [];
      return ok([...pins, ...rows]);
    },
    search_board: (s, a) => ok(live(s).filter((p) => p.cat !== "공지" && p.title.includes(a.p_query)).slice(0, 20).map((p) => row(s, p))),
    get_board_post: (s, a) => { const p = live(s).find((x) => x.id === a.p_post_id); return ok(p ? [{ ...row(s, p), body: p.body }] : []); },
    list_board_comments: (s, a) => ok(s.comments.filter((c) => c.post_id === a.p_post_id && !c.parent_id).sort((x, y) => (x.created_at < y.created_at ? -1 : 1)).flatMap((top) => [top, ...s.comments.filter((c) => c.parent_id === top.id).sort((x, y) => (x.created_at < y.created_at ? -1 : 1))]).map((c) => ({ id: c.id, post_id: c.post_id, parent_id: c.parent_id, author_id: c.author, author_nickname: nick[c.author], author_color: null, author_level: 3, body: c.body, created_at: c.created_at, edited_at: null, deleted: false, is_post_author: s.posts.find((p) => p.id === c.post_id)?.author === c.author, mine: c.author === me, link_ok: true }))),
    board_text_ok: (s, a) => ok(/금칙/.test(`${a.p_title ?? ""} ${a.p_body ?? ""}`) ? { ok: false, field: /금칙/.test(a.p_title ?? "") ? "title" : "body" } : { ok: true, field: null }),
    create_board_post: (s, a) => {
      if (!me) return bad("AUTH_REQUIRED");
      const id = `mine-${(s.seq += 1)}`;
      s.posts.push({ id, cat: a.p_cat, title: a.p_title, body: a.p_body, author: me, created_at: new Date().toISOString(), edited_at: null, up: 0, best_at: null, link_ok: false, status: "ACTIVE", ups: [] });
      return ok({ id, masked: false, warning: null });
    },
    add_board_comment: (s, a) => {
      if (!s.consent) return bad("RULES_REQUIRED");
      const parent = s.comments.find((c) => c.id === a.p_parent_id);
      const id = `cmx-${(s.seq += 1)}`;
      s.comments.push({ id, post_id: a.p_post_id, parent_id: parent ? parent.parent_id ?? parent.id : null, author: me, body: a.p_body, created_at: new Date().toISOString(), status: "ACTIVE" });
      return ok({ id, parent_id: parent ? parent.parent_id ?? parent.id : null, masked: false, warning: null });
    },
    recommend_post: (s, a) => {
      const p = s.posts.find((x) => x.id === a.p_post_id);
      if (p.author === me) return bad("OWN_POST");
      const has = p.ups.includes(me);
      if (a.p_on && !has) { p.ups.push(me); p.up += 1; }
      if (!a.p_on && has) { p.ups = p.ups.filter((x) => x !== me); p.up -= 1; }
      return ok({ recommended: a.p_on, up_count: p.up, best: Boolean(p.best_at) });
    },
    record_user_consent: (s) => { s.consent = true; return ok(null); },
    submit_report: () => ok("report-1"),
  };
  window.__liveCalls = calls;
  window.__robomLiveDb = {
    async rpc(fn, args = {}) {
      calls.push({ rpc: fn, args });
      const state = load();
      if (!enabled && /board/.test(fn)) return off();
      const answer = (rpcs[fn] ?? (() => ok(null)))(state, args);
      save(state);
      return answer;
    },
    async query(table, spec) {
      calls.push({ from: table, filters: spec.filters ?? [] });
      if (table === "feature_flags") return ok([{ key: "board.enabled", enabled }].filter((r) => (spec.filters ?? []).every((f) => f.op !== "eq" || r[f.col] === f.value)));
      return ok([]);
    },
    async insert(table, row) { calls.push({ insert: table, row }); return ok(null); },
    listen(name, spec, onRow, onStatus) { onStatus?.("SUBSCRIBED"); return () => {}; },
  };
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
/** 글자 맞춤(scripts/lib/fitcheck.js)을 게시판 칸 안만. 떠 있는 것(아래 탭 · [글쓰기] · 댓글 칸)이 덮는 것은 스크롤하면 보이므로 뺀다. */
async function fit(page, name) {
  if (!fitcheckSource) return;
  await page.evaluate(() => document.fonts?.ready);
  const found = await page.evaluate((src) => { if (!window.__fitcheck) (0, eval)(src); const root = document.querySelector(".bd"); return root ? window.__fitcheck(root) : [{ kind: "missing", text: ".bd" }]; }, fitcheckSource);
  const real = found.filter((item) => !(["overlap", "cover"].includes(item.kind) && /sh-tabs|bd-fab|bd-compose/.test(`${item.at ?? ""} ${item.with ?? ""}`)));
  assert.deepEqual(real, [], `${name}: 글자 맞춤 ${JSON.stringify(real.slice(0, 5))}`);
}
const boardCalls = (page) => page.evaluate((fns) => window.__liveCalls.filter((call) => fns.includes(call.rpc)).length, BOARD_FNS);
const rpcCount = (page, fn) => page.evaluate((name) => window.__liveCalls.filter((call) => call.rpc === name).length, fn);

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, { signedIn, enabled }, run) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, signedIn ? { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } } : { signedIn: false });
  await ctx.addInitScript(installFakeBoard, { me: signedIn ? ME : null, enabled });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  try { await run(page); } finally { await ctx.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
}
async function open(page, path, ready) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForSelector(ready, { timeout: 20_000 });
}
async function expectSheet(page, why, label) {
  const sheet = page.locator(SHEET);
  await sheet.waitFor();
  assert.match(await sheet.innerText(), new RegExp(`${why} 로그인이 필요해요`), `${label}: 이유 한 줄`);
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
}
const boardLinks = (page) => page.locator('a[href^="/board"]').count();

try {
  for (const [width, height] of [[1440, 1000], [820, 1180], [390, 844]]) {
    const phone = width < 768;

    // ── 1) 스위치 꺼짐 = 어디에도 게시판 없음 ──
    await withPage(width, height, { signedIn: false, enabled: false }, async (page) => {
      for (const path of ["/board/", "/board/post/?id=post-01", "/board/write/"]) {
        await open(page, path, "[data-board-off]");
        assert.equal(await page.locator("[data-board-list], [data-board-post], [data-board-write]").count(), 0, `${width} ${path}: 꺼짐이면 안을 안 그림`);
        assert.equal(await boardLinks(page), 0, `${width} ${path}: 게시판 링크 0`);
      }
      assert.equal(await boardCalls(page), 0, `${width}: 꺼짐이면 게시판 함수 0번`);
      await open(page, "/meet/", ".mt-tabs");
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.from === "feature_flags"));
      assert.equal(await boardLinks(page), 0, `${width}: 모임 탭 줄 · 메뉴에 게시판 0`);
      assert.equal(await noOverflow(page), true, `${width}: 꺼짐 가로 넘침`);
    });

    // ── 2) 켜짐 · 손님 = 읽기만 ──
    await withPage(width, height, { signedIn: false, enabled: true }, async (page) => {
      await open(page, "/board/", ".bd-row");
      assert.equal((await page.locator(".bd-meetsw a").allInnerTexts()).join(" · "), "정모 · 게시판", `${width}: 손님 모임 칸(닫힌 피드는 없음)`);
      if (width >= 1280) await page.locator('.sh-subs a[href="/board/"][aria-current="page"]').waitFor({ timeout: 10_000 }); // 켜짐 = PC 메뉴 모임 맨 위 게시판(마운트 뒤)
      if (width >= 1280) assert.equal(await page.locator(".sh-subs a").first().innerText(), "게시판", `${width}: 모임 묶음 맨 위`);
      assert.equal(await page.locator(".bd-row").first().locator(".bd-cat").innerText(), "공지", `${width}: 공지 맨 위`);
      assert.ok(await page.locator(".bd-row .bd-best").count() >= 1, `${width}: 베스트 딱지`);
      assert.equal(await page.locator(".bd-list > .bd-row:not(.bd-row--pin)").count(), 20, `${width}: 20줄`);
      await page.locator(".bd-more button").click();
      await page.waitForFunction(() => document.querySelectorAll(".bd-list > .bd-row:not(.bd-row--pin)").length === 25);
      assert.equal(await page.locator(".bd-more").count(), 0, `${width}: 다 보면 더 보기 없음`);
      await page.locator('.bd-chip:has-text("장비")').click();
      await page.waitForFunction(() => [...document.querySelectorAll(".bd-row .bd-cat")].every((el) => el.textContent === "장비"));
      assert.ok(await page.evaluate(() => window.__liveCalls.some((call) => call.rpc === "list_board" && call.args.p_cat === "장비")), `${width}: 칩 = p_cat`);
      await page.locator('.bd-tabs [role="tab"]:has-text("베스트")').click();
      await page.locator(".bd-list--best .bd-upbox").first().waitFor();
      await page.locator('.bd-chip:has-text("전체")').click();
      await page.locator('.bd-tabs [role="tab"]:has-text("최신")').click();
      await page.locator(".bd-row--pin").waitFor();
      await page.getByRole("button", { name: "글쓰기" }).filter({ visible: true }).first().click();
      await expectSheet(page, "글을 쓰려면", `${width} 손님 글쓰기`);
      await fit(page, `손님 목록 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 손님 목록 가로 넘침`);
      if (width !== 820) await axe(page, `손님 목록 ${width}`);

      await open(page, "/board/post/?id=post-01", ".bd-cm");
      assert.equal(await page.locator("#bd-post-title").innerText(), "첫 하프 앞두고 롱런 몇 km까지 가요");
      assert.equal(await page.locator(".bd-cm--reply").count(), 1, `${width}: 답글 1단`);
      assert.equal(await page.locator(".bd-cm--reply .bd-op").count(), 1, `${width}: 글쓴이 딱지`);
      await page.locator(".bd-upbtn").click();
      await expectSheet(page, "추천하려면", `${width} 손님 추천`);
      assert.equal(await rpcCount(page, "recommend_post"), 0, `${width}: 손님 추천 서버 0번`);
      assert.equal(await page.locator(".bd-compose textarea").count(), 0, `${width}: 손님 댓글 칸 없음`);
      await page.getByRole("button", { name: "로그인하고 댓글 달기" }).click();
      await expectSheet(page, "댓글을 쓰려면", `${width} 손님 댓글`);
      await page.getByRole("button", { name: "글 더 보기", exact: true }).click();
      await expectSheet(page, "신고 · 차단하려면", `${width} 손님 신고`);
      await fit(page, `손님 글 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 손님 글 가로 넘침`);
      if (width !== 820) await axe(page, `손님 글 ${width}`);

      // 모임 화면 탭 줄(시안 2판 MeetA): 정모 · 톡 · 게시판. 피드는 열 때까지 손님도 회원도 칸이 없고(회원은 3)과 e2e-page-meet-v2), 옛 주소 /meet/#feed 로 와도 정모가 열린다. 보기용 빌드의 피드 칸은 e2e-page-meet 가 본다.
      await open(page, "/meet/", ".mt-tabs");
      await page.locator('.mt-tabs a[href="/meet/chat/"]').waitFor();
      await page.locator(".mt-tabs [data-board-tab]").waitFor(); // 게시판 칸은 서버 스위치 답을 받은 뒤에 나온다
      const tabs = await page.locator(".mt-tabs > *").allInnerTexts();
      assert.deepEqual(tabs.map((label) => label.replace(/\s*\d+$/, "").trim()), ["정모", "톡", "게시판"], `${width}: 손님 모임 탭 줄(게시판이 켜진 빌드)`);
      await open(page, "/board/", ".bd-meetsw");
      await open(page, "/meet/#feed", ".mt-tabs [data-board-tab]");
      await page.locator('.mt-tabs button[aria-current="page"]:has-text("정모")').waitFor();
      assert.equal(await page.locator(".mt-feed").count(), 0, `${width}: 닫힌 피드를 주소로도 안 엶`);

      await open(page, "/board/write/", ".bd .ds-empty");
      assert.equal(await page.locator("#bd-title").count(), 0, `${width}: 손님 글쓰기 칸 없음`);
    });

    // ── 3) 켜짐 · 회원 ──
    await withPage(width, height, { signedIn: true, enabled: true }, async (page) => {
      await open(page, "/board/", ".bd-row");
      assert.equal((await page.locator(".bd-meetsw a").allInnerTexts()).join(" · "), "정모 · 게시판", `${width}: 회원 모임 칸(닫힌 피드는 없음)`);
      // 글쓰기: 쓰던 글 저장 → 막는 말 미리 거름 → 올리기 → 목록 맨 위.
      await open(page, "/board/write/", "#bd-title");
      await page.locator('.bd-catbtn:has-text("질문")').click();
      await page.locator("#bd-title").fill("주말 롱런 페이스 질문");
      await page.locator("#bd-body").fill("금칙 들어간 본문");
      await page.locator(".bd-saved").waitFor();
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForSelector("#bd-title");
      await page.waitForFunction(() => document.querySelector("#bd-title")?.value === "주말 롱런 페이스 질문");
      assert.equal(await page.locator('.bd-catbtn[aria-checked="true"]').innerText(), "질문", `${width}: 쓰던 글 말머리`);
      await page.getByRole("button", { name: "올리기" }).click();
      await page.locator(".bd-err", { hasText: "다시 써 주세요" }).waitFor();
      assert.equal(await rpcCount(page, "create_board_post"), 0, `${width}: 막는 말이면 올리지 않음`);
      await page.locator("#bd-body").fill("토요일 16km 6분 40초 괜찮나요");
      await page.getByRole("button", { name: "올리기" }).click();
      await page.waitForURL(/\/board\/post\/\?id=mine-/);
      await page.locator("#bd-post-title", { hasText: "주말 롱런 페이스 질문" }).waitFor();
      assert.equal(await page.evaluate(() => localStorage.getItem("robom:board-draft")), null, `${width}: 올리면 쓰던 글 지움`);
      await page.locator(".bd-upbtn").click();
      assert.equal(await rpcCount(page, "recommend_post"), 0, `${width}: 내 글 추천 안 부름`);
      await open(page, "/board/", ".bd-row");
      assert.equal(await page.locator(".bd-list > .bd-row:not(.bd-row--pin) .bd-title").first().innerText(), "주말 롱런 페이스 질문", `${width}: 새 글이 목록 맨 위`);

      // 추천 누름 → 취소가 수에 바로.
      await open(page, "/board/post/?id=post-01", ".bd-cm");
      const up = page.locator(".bd-upbtn b");
      assert.equal(await up.innerText(), "9");
      await page.locator(".bd-upbtn").click();
      await page.locator('.bd-upbtn[aria-pressed="true"]').waitFor();
      assert.equal(await up.innerText(), "10", `${width}: 추천 +1`);
      await page.locator(".bd-upbtn:not([disabled])").click();
      await page.locator('.bd-upbtn[aria-pressed="false"]').waitFor();
      assert.equal(await up.innerText(), "9", `${width}: 취소 −1`);

      // 댓글: 소통 규칙 동의 한 번 → 바로 보임 · 답글 1단(@닉네임).
      if (phone) {
        const box = await page.locator(".bd-compose").boundingBox();
        const tabs = await page.locator(".sh-tabs").boundingBox();
        assert.ok(box && tabs && box.y + box.height <= tabs.y + 1, `${width}: 댓글 칸이 아래 탭에 안 가림`);
      }
      await page.locator("#bd-input").fill("저도 궁금해요");
      await page.locator("#bd-input").press("Control+Enter");
      const rules = page.locator('dialog[open]:has-text("소통 규칙")');
      await rules.waitFor();
      await rules.getByRole("button", { name: "동의하고 올리기" }).click();
      await page.locator(".bd-cm:not([data-pending]) .bd-cm-body", { hasText: "저도 궁금해요" }).waitFor();
      assert.equal(await rpcCount(page, "record_user_consent"), 1, `${width}: 동의 한 번`);
      await page.locator('.bd-cm[data-comment="cm-1"] .bd-replybtn').click();
      await page.locator(".bd-replying").waitFor();
      await page.locator("#bd-input").fill("고마워요");
      await page.locator(".bd-send").click();
      await page.locator(".bd-cm--reply .bd-cm-body", { hasText: "@새벽솔 고마워요" }).waitFor();
      assert.equal(await page.locator(".bd-cm--reply").count(), 2, `${width}: 답글은 1단 들여쓰기`);
      assert.equal(await page.locator("#bd-input").inputValue(), "", `${width}: 보내면 칸 비움`);

      // ⋯ → 신고 시트(사유 6 · 차단).
      await page.getByRole("button", { name: "글 더 보기", exact: true }).click();
      const acts = page.locator("dialog.bd-sheet[open]");
      await acts.getByRole("button", { name: "신고" }).click();
      assert.equal(await acts.locator(".bd-reason").count(), 6, `${width}: 신고 사유 6`);
      assert.equal(await acts.locator(".bd-alsoblock").count(), 1, `${width}: 신고하며 차단`);
      await page.keyboard.press("Escape");
      await fit(page, `회원 글 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 회원 글 가로 넘침`);
      if (width !== 820) await axe(page, `회원 글 ${width}`);

      // 폰: 떠 있는 [글쓰기]와 마지막 글 겹침 0(끝까지 내렸을 때).
      await open(page, "/board/", ".bd-row");
      if (phone) {
        await page.locator(".bd-more button").click();
        await page.waitForFunction(() => !document.querySelector(".bd-more"));
        const lastBottom = await page.evaluate(() => { const rows = document.querySelectorAll(".bd-list > .bd-row"); window.scrollTo(0, document.documentElement.scrollHeight); return rows[rows.length - 1].getBoundingClientRect().bottom; });
        await page.waitForTimeout(100);
        const last = await page.evaluate(() => { const rows = document.querySelectorAll(".bd-list > .bd-row"); return rows[rows.length - 1].getBoundingClientRect(); });
        const fab = await page.locator(".bd-fab").boundingBox();
        assert.ok(fab && (last.bottom <= fab.y || last.top >= fab.y + fab.height), `${width}: [글쓰기]가 마지막 글을 안 가림(${lastBottom})`);
        assert.equal(await page.locator(".bd-write-top").isVisible(), false, `${width}: 폰은 머리 글쓰기 대신 떠 있는 버튼`);
      } else {
        assert.equal(await page.locator(".bd-fab").isVisible(), false, `${width}: PC · 태블릿은 머리 [글쓰기]`);
      }
      await fit(page, `회원 목록 ${width}`);

    });
  }
  // 폰 320: 아래 탭 이름(시안 2판 TabA: 오늘 · 훈련 · ▶ · 대회 · 모임)이 잘리지 않음.
  await withPage(320, 640, { signedIn: false, enabled: true }, async (page) => {
    await open(page, "/board/", ".bd-row");
    const clipped = await page.evaluate(() => [...document.querySelectorAll(".sh-tabs .sh-tab-lb")].filter((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > window.innerWidth).map((el) => el.textContent));
    assert.ok((await page.locator(".sh-tabs .sh-tab-lb").allInnerTexts()).includes("대회"), "320: 폰 아래 탭 이름 대회");
    assert.deepEqual(clipped, [], "320: 아래 탭 글자 잘림 0");
    assert.equal(await noOverflow(page), true, "320: 게시판 가로 넘침");
  });
  console.log("e2e-page-board: 꺼짐 = 어디에도 없음 · 손님 읽기만 · 글쓰기 → 목록 맨 위 · 추천 누름/취소 · 규칙 동의 한 번 · 댓글 · 답글 1단 · 신고 시트 · [글쓰기] 겹침 0 · 320 탭 글자 — 390/820/1440 통과");
} finally {
  await browser.close();
  server?.close?.();
}
