// ⑳ 인증 화면 e2e(e2e-page-board-cert · e2e-page-board-cert-write) 공용: 가짜 게시판 서버 창구 · 카드 자료 · 브라우저 열기.
// 가짜 창구는 lib/live 의 LiveDb 모양(rpc · query · insert · listen)을 sessionStorage 표로 흉내 낸다(쪽을 옮겨도 남음). 그림 파일 · 지도 0.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

export const ME = "00000000-0000-4000-8000-00000000a11c"; // 가짜 로그인 기본 id(lib/auth/mock-backend)
export const SHEET = 'dialog[open]:has-text("로그인하고 저장해요")';
export const APP_UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 RobomApp/20";

const pts = (n, w = 0) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI * 1.7 + w; return [Math.round(500 + 380 * Math.cos(a)), Math.round(500 + 460 * Math.sin(a) * 0.9)]; });
/** 오늘(한국) — 시험 날짜를 고정하지 않는 쪽(카드 날짜는 오늘 · 서버 #240 검사 범위 안). */
export const todayKst = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
export function routeCard(theme = "robom", date = todayKst(), w = 0) {
  return {
    v: 1, theme, side: "left", date,
    items: [{ kind: "run", label: "템포런", km: 5.21, sec: 1720, pace: 330 }],
    total: { km: 5.21, sec: 1720 },
    fields: { cadence: 176, laps: [341, 333, 327, 312, 326], bestKm: 312, monthKm: 62.4 },
    route: { pts: pts(60, w), ar: 0.8, trim: 200 },
  };
}
export function recordCard(theme = "robom", date = todayKst()) {
  const card = routeCard(theme, date);
  delete card.route;
  return card;
}
export function comboCard(theme = "peach", date = todayKst()) {
  return { v: 1, theme, side: "right", date, items: [{ kind: "run", label: "러닝", km: 5.21, sec: 1720 }, { kind: "strength", label: "근력", sec: 1800 }], total: { km: 5.21, sec: 3520 }, fields: {} };
}

/** 브라우저 안에서 도는 가짜 서버 창구. 바깥 변수를 쓰지 않는다(직렬화돼서 들어감). */
export function installFakeCert({ me, enabled, cert, routeOn = true, cards }) {
  const KEY = "__fakeCert";
  const now = Date.now();
  const iso = (ms) => new Date(now + ms).toISOString();
  const M = 60_000;
  const nick = { [me]: "새벽러너", a: "봄길러너", b: "새벽여섯시", c: "망원거북", d: "느린발", e: "한강바람" };
  const seed = () => {
    const posts = [];
    const certs = [["a", cards.route, "템포런 5.2km"], ["b", cards.mid, "러닝 10.0km"], ["c", cards.combo, "러닝 5.2km + 근력 30분"], ["d", cards.route2, "첫 5K"], ["e", cards.record, "이지런 6.0km"], ["a", cards.peach, "러닝 5.2km"]];
    certs.forEach(([author, card, tail], i) => posts.push({ id: `cert-${i + 1}`, cat: "러닝인증", title: `12/12 토 · ${tail}`, body: i === 0 ? "처음으로 템포 구간 페이스 지켰어요" : "", author, card, created_at: iso(-(i + 1) * 23 * M), up: 8 + i, comments: i % 3, status: "ACTIVE" }));
    ["첫 하프 앞두고 LSD 몇 km까지 가요", "오늘 새벽 영하 5도 다들 나가셨어요", "인터벌 400m 8개 페이스 이게 맞나요"].forEach((title, i) => posts.push({ id: `post-${i + 1}`, cat: ["질문", "잡담", "훈련"][i], title, body: "본문", author: ["b", "c", "d"][i], card: null, created_at: iso(-(i * 2 + 1) * 31 * M), up: 3, comments: 1, status: "ACTIVE" }));
    return { posts, seq: 1, consent: true };
  };
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? seed(); } catch { return seed(); } };
  const save = (state) => sessionStorage.setItem(KEY, JSON.stringify(state));
  const calls = [];
  // 서버 함수 부름은 탭이 사는 동안 따로도 남겨요(쪽이 통째로 바뀌면 window.__liveCalls 는 새로 시작해요 —
  // 글쓰기는 올린 뒤 window.location.href 로 글 화면에 가서, 올리기 부름을 글 화면에서 세면 늘 0이었어요).
  const SENT_KEY = `${KEY}:sent`;
  const noteRpc = (fn, args) => {
    calls.push({ rpc: fn, args });
    try { sessionStorage.setItem(SENT_KEY, JSON.stringify([...JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "[]"), { rpc: fn, args }])); } catch { /* 저장소가 막힌 쪽은 이 쪽 부름만 */ }
  };
  const ok = (data) => ({ data, error: null });
  const bad = (code, hint) => ({ data: null, error: { message: code, code: "P0001", hint } });
  // 서버(#240)처럼: faces 는 늘 route → stats · 길 스위치 꺼짐 = 길 빼고 faces 에서도 route 뺌 · 손님 = 길 자료 0 + routeLocked(길 저장됨 · 스위치 켜짐 · 동의).
  const view = (card) => {
    if (!card) return null;
    const out = JSON.parse(JSON.stringify(card));
    const saved = Boolean(out.route);
    out.faces = ["route", "stats"].filter((f) => (out.faces ?? (saved ? ["route", "stats"] : ["stats"])).includes(f));
    if (saved && !routeOn) { delete out.route; out.faces = out.faces.filter((f) => f !== "route"); }
    else if (saved && !me) { delete out.route; out.routeLocked = true; }
    return out;
  };
  const visible = (s) => s.posts.filter((p) => p.status === "ACTIVE" && (cert || p.cat !== "러닝인증"));
  const row = (p) => ({ id: p.id, cat: p.cat, title: p.title, author_id: me ? p.author : null, author_nickname: nick[p.author] ?? "새벽러너", author_color: null, author_level: 7, created_at: p.created_at, edited_at: null, up_count: p.up, comment_count: p.comments, best_at: null, pinned: false, recommended: false, mine: p.author === me, link_ok: true, card: view(p.card) });
  const cats = () => [["질문", "질문"], ["잡담", "잡담"], ["훈련", "훈련"], ["장비", "장비"], ["대회", "대회"], ...(cert ? [["러닝인증", "인증"]] : []), ["공지", "공지"]].map(([cat, chip]) => ({ cat, chip, can_write: Boolean(me) && cat !== "공지" }));
  const rpcs = {
    board_categories: () => ok(cats()),
    list_board: (s, a) => {
      if (a.p_cat === "러닝인증" && !cert) return bad("BOARD_OFF", "인증 준비 중");
      const rows = visible(s).filter((p) => !a.p_cat || p.cat === a.p_cat).sort((x, y) => (x.created_at < y.created_at ? 1 : -1));
      return ok(a.p_tab === "best" ? [] : rows.slice(0, a.p_limit ?? 20).map(row));
    },
    search_board: (s, a) => ok(visible(s).filter((p) => p.title.includes(a.p_query)).map(row)),
    get_board_post: (s, a) => { const p = visible(s).find((x) => x.id === a.p_post_id); return ok(p ? [{ ...row(p), body: p.body }] : []); },
    list_board_comments: () => ok([]),
    board_text_ok: () => ok({ ok: true, field: null }),
    create_board_cert_post: (s, a) => {
      if (!me) return bad("AUTH_REQUIRED");
      if (!cert) return bad("BOARD_OFF", "인증 준비 중");
      const faces = a.p_card?.faces;
      if (a.p_card && (!Array.isArray(faces) || faces.length < 1 || faces.some((f) => f !== "route" && f !== "stats") || new Set(faces).size !== faces.length)) return bad("CARD_INVALID");
      if (a.p_card && a.p_card.route && !faces.includes("route")) return bad("ROUTE_NOT_CHOSEN", "route.face");
      const id = `mine-${(s.seq += 1)}`;
      s.posts.push({ id, cat: "러닝인증", title: a.p_title, body: a.p_body, author: me, card: a.p_card, created_at: new Date().toISOString(), up: 0, comments: 0, status: "ACTIVE" });
      return ok({ id, masked: false, warning: null, route: a.p_card?.route ? "kept" : null });
    },
    create_board_post: (s, a) => {
      const id = `mine-${(s.seq += 1)}`;
      s.posts.push({ id, cat: a.p_cat, title: a.p_title, body: a.p_body, author: me, card: null, created_at: new Date().toISOString(), up: 0, comments: 0, status: "ACTIVE" });
      return ok({ id, masked: false, warning: null });
    },
    recommend_post: () => ok({ recommended: true, up_count: 9, best: false }),
  };
  window.__liveCalls = calls;
  window.__robomLiveDb = {
    async rpc(fn, args = {}) {
      noteRpc(fn, args);
      const state = load();
      if (!enabled && /board/.test(fn)) return bad("BOARD_OFF");
      const answer = (rpcs[fn] ?? (() => ok(null)))(state, args);
      save(state);
      return answer;
    },
    async query(table, spec) {
      calls.push({ from: table, filters: spec.filters ?? [] });
      if (table === "feature_flags") return ok([{ key: "board.enabled", enabled }, { key: "board.cert.enabled", enabled: cert }, { key: "board.cert.route", enabled: routeOn }].filter((r) => (spec.filters ?? []).every((f) => (f.op === "eq" ? r[f.col] === f.value : f.op === "in" ? f.value.includes(r[f.col]) : true))));
      return ok([]);
    },
    async insert(table, row) { calls.push({ insert: table, row }); return ok(null); },
    listen(name, spec, onRow, onStatus) { onStatus?.("SUBSCRIBED"); return () => {}; },
  };
}

/** 글에 저장된 카드 = 카드 + faces(고른 면). 길 카드는 route 자료가 있는 카드. */
const posted = (card, faces) => ({ ...card, faces });
export const fakeCards = () => ({
  route: posted(routeCard("robom"), ["route", "stats"]), mid: posted(routeCard("midnight", todayKst(), 1.2), ["route", "stats"]), combo: posted(comboCard("peach"), ["stats"]),
  route2: posted(routeCard("robom", todayKst(), 2.4), ["route", "stats"]), record: posted(recordCard("midnight"), ["route", "stats"]) /* 실내: route 면 · 길 자료 0 */, peach: posted(routeCard("peach", todayKst(), 0.6), ["route", "stats"]),
});

export async function openBrowser(port) {
  const externalBase = process.env.BASE_URL;
  const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
  const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  const fitcheckSource = await readFile(process.env.FITCHECK ?? new URL("./lib/fitcheck.js", import.meta.url), "utf8").catch(() => null);
  const server = externalBase ? null : await startStaticServer({ port });
  const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
  pinPreviewDay(browser);

  async function withPage(width, height, { signedIn, enabled = true, cert = true, routeOn = true, ua, storage }, run) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", ...(ua ? { userAgent: ua } : {}) });
    await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
    await stubKmaWeather(ctx);
    await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, signedIn ? { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } } : { signedIn: false });
    await ctx.addInitScript(installFakeCert, { me: signedIn ? ME : null, enabled, cert, routeOn, cards: fakeCards() });
    if (storage) await ctx.addInitScript((items) => { if (!sessionStorage.getItem("__seeded")) { sessionStorage.setItem("__seeded", "1"); for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v); } }, storage);
    const page = await ctx.newPage();
    const errors = [];
    const requests = [];
    page.on("request", (request) => requests.push(`${request.url()} ${request.postData() ?? ""}`));
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
    try { await run(page, { requests }); } finally { await ctx.close(); }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
  }
  async function open(page, path, ready) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
    await page.waitForSelector(ready, { timeout: 20_000 });
  }
  async function axe(page, name) {
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
    assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
  }
  async function fit(page, name) {
    if (!fitcheckSource) return;
    await page.evaluate(() => document.fonts?.ready);
    const found = await page.evaluate((src) => { if (!window.__fitcheck) (0, eval)(src); const root = document.querySelector(".bd"); return root ? window.__fitcheck(root) : [{ kind: "missing", text: ".bd" }]; }, fitcheckSource);
    const real = found.filter((item) => !(["overlap", "cover"].includes(item.kind) && /sh-tabs|bd-fab|bd-compose/.test(`${item.at ?? ""} ${item.with ?? ""}`)));
    assert.deepEqual(real, [], `${name}: 글자 맞춤 ${JSON.stringify(real.slice(0, 5))}`);
  }
  const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  const calls = (page, fn) => page.evaluate((name) => window.__liveCalls.filter((call) => call.rpc === name), fn);
  /** 이 탭에서 부른 서버 함수 전부(쪽이 통째로 바뀌어도 남음 — 올린 뒤 글 화면에서 "올리기 1번"을 셀 때). calls 는 지금 쪽 것만. */
  const sentEver = (page, fn) => page.evaluate((name) => JSON.parse(sessionStorage.getItem("__fakeCert:sent") ?? "[]").filter((call) => call.rpc === name), fn);
  /** 네트워크 · 서버 부름에 위도 · 경도 · GPX 0(63-4 합격선). */
  const noCoords = (text) => !/"(lat|lon|lng|latitude|longitude|gpx)"|\b3\d\.\d{4,}|\b12\d\.\d{4,}/i.test(text);
  async function close() {
    await browser.close();
    server?.close?.();
  }
  return { baseUrl, withPage, open, axe, fit, noOverflow, calls, sentEver, noCoords, close };
}
