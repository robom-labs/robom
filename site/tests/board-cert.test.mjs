// ⑳ 게시판 인증 화면(20-B1 · REVISION_v24 §63-4 나 · 라) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 앱 → 사이트 넘기기(메시지 하나 robom:cert-draft): 좋은 메시지 · 틀린 메시지 · 좌표 · GPX 든 카드는 버림 · 주소에 자료 0
// ② 로그인 전 초안은 이 기기에만(localStorage) · 로그인 뒤 다시 읽음 · 3일 지나면 버림
// ③ 자동 제목 · 올릴 카드 한 장 · 카드 면(손님은 길 자리 = 회원만) · 테마 3(자물쇠 없음)
// ④ 말머리 목록(서버) → 칩 · 스위치 꺼짐이면 인증 칩 없음 ⑤ 화면 글 · 토큰
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
delete process.env.NEXT_PUBLIC_BOARD;
const cert = await import("../lib/board/cert.ts");
const board = await import("../lib/live/board.ts");
const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const TODAY = "2026-12-12";
const pts = (n) => Array.from({ length: n }, (_, i) => [Math.round((i * 1000) / Math.max(1, n - 1)), (i * 37) % 1001]);
const ROUTE_CARD = {
  v: 1, theme: "robom", side: "left", date: "2026-12-12",
  items: [{ kind: "run", label: "템포런", km: 5.21, sec: 1720, pace: 330 }],
  total: { km: 5.21, sec: 1720 },
  fields: { cadence: 176, laps: [341, 333, 327, 312, 326], bestKm: 312, monthKm: 62.4 },
  route: { pts: pts(40), ar: 0.6, trim: 200 },
};
const RECORD_CARD = (() => { const c = JSON.parse(JSON.stringify(ROUTE_CARD)); delete c.route; return c; })();
const clone = (v) => JSON.parse(JSON.stringify(v));
const message = (over = {}) => ({ v: 1, cards: [clone(ROUTE_CARD), clone(RECORD_CARD)], title: "12/12 토 · 템포런 5.2km", day: "2026-12-12", kinds: ["run"], ...over });

function fakeStore() {
  const map = new Map();
  return { map, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}
function fakeWin({ ua = "Mozilla/5.0 RobomApp/20", app = false } = {}) {
  const listeners = new Map();
  const posted = [];
  const win = {
    navigator: { userAgent: ua },
    document: { documentElement: { dataset: app ? { robomApp: "1" } : {} } },
    ReactNativeWebView: { postMessage: (m) => posted.push(JSON.parse(m)) },
    addEventListener: (type, fn) => listeners.set(type, [...(listeners.get(type) ?? []), fn]),
    removeEventListener: (type, fn) => listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn)),
    send: (detail) => (listeners.get(cert.CERT_DRAFT_EVENT) ?? []).forEach((fn) => fn({ type: cert.CERT_DRAFT_EVENT, detail })),
    listeners, posted,
  };
  win.top = win;
  return win;
}

test("넘기기: 좋은 메시지 → 말머리 인증 · 제목 · 카드 2장(서버와 같은 검사로 손질)", () => {
  const out = cert.parseCertDraft(message(), TODAY);
  assert.equal(out.ok, true);
  assert.equal(out.dropped, 0);
  assert.equal(out.draft.cards.length, 2);
  // #238 checkCard 가 faces 를 늘 채워요(옛 카드 = 길 있으면 route · stats).
  assert.deepEqual(out.draft.cards[0], { ...ROUTE_CARD, faces: ["route", "stats"] });
  assert.deepEqual(out.draft.cards[1].faces, ["stats"]);
  assert.equal(out.draft.title, "12/12 토 · 템포런 5.2km");
  assert.equal(out.draft.autoTitle, "12/12 토 · 템포런 5.2km", "[자동 제목]은 앱이 준 제목(내 대회 이름이 들어 있을 수 있음)");
  assert.equal(out.draft.day, "2026-12-12");
  assert.deepEqual(out.draft.kinds, ["run"]);
  // JSON 글로 와도 같음
  assert.deepEqual(cert.parseCertDraft(JSON.stringify(message()), TODAY), out);
  // 제목이 없으면 자동 제목(§63-4 표)
  const auto = cert.parseCertDraft(message({ title: undefined }), TODAY);
  assert.equal(auto.draft.title, "12/12 토 · 템포런 5.2km");
  // 60자 넘는 제목은 자르기
  assert.ok([...cert.parseCertDraft(message({ title: "가".repeat(80) }), TODAY).draft.title].length <= 60);
});

test("넘기기: 틀린 메시지 → 카드 없이 열기(ok: false)", () => {
  for (const [input, reason] of [[null, "not_object"], ["{깨짐", "not_object"], [[1, 2], "not_object"], [{ v: 2, cards: [] }, "version"], [{ v: 1, cards: "x" }, "cards"], [{ v: 1 }, "cards"]]) {
    const out = cert.parseCertDraft(input, TODAY);
    assert.equal(out.ok, false, JSON.stringify(input));
    assert.equal(out.reason, reason);
  }
  // 카드가 다 틀리면 카드 0장으로 열림
  const none = cert.parseCertDraft(message({ cards: [{ v: 1, theme: "robom" }, 5, null] }), TODAY);
  assert.equal(none.ok, true);
  assert.equal(none.draft.cards.length, 0);
  assert.equal(none.dropped, 3);
});

test("넘기기: 좌표 · GPX · 몸 자료가 든 카드는 버림(다른 카드는 그대로)", () => {
  const variants = [
    { ...clone(ROUTE_CARD), lat: 37.5 },
    { ...clone(ROUTE_CARD), gpx: "<gpx>…</gpx>" },
    { ...clone(ROUTE_CARD), route: { ...ROUTE_CARD.route, pts: [[37.5665, 126.978], [37.567, 126.979]] } },
    { ...clone(ROUTE_CARD), items: [{ ...ROUTE_CARD.items[0], startLng: 126.9 }] },
    { ...clone(ROUTE_CARD), fields: { ...ROUTE_CARD.fields, heartRate: 150 } },
    { ...clone(ROUTE_CARD), track: { polyline: "abc" } },
    { ...clone(ROUTE_CARD), route: { ...ROUTE_CARD.route, trim: 0 } },
    { ...clone(ROUTE_CARD), route: { ...ROUTE_CARD.route, pts: pts(121) } },
    { ...clone(ROUTE_CARD), date: "2026-12-14" },
    { ...clone(ROUTE_CARD), date: "1999-12-31" },
  ];
  for (const bad of variants) {
    const out = cert.parseCertDraft(message({ cards: [bad, clone(RECORD_CARD)] }), TODAY);
    assert.equal(out.ok, true);
    assert.equal(out.dropped, 1, JSON.stringify(bad).slice(0, 80));
    assert.equal(out.draft.cards.length, 1);
    assert.equal(out.draft.cards[0].route, undefined, "남은 것 = 기록 카드");
    assert.doesNotMatch(JSON.stringify(out.draft), /lat|lng|gpx|heart|polyline|126\.9/);
  }
  assert.equal(cert.hasForbidden({ a: [{ b: { Latitude: 1 } }] }), true);
  assert.equal(cert.hasForbidden({ a: [{ b: { label: "x" } }] }), false);
  // 내일까지는 받음(앱 · 웹 시계 차이)
  assert.equal(cert.parseCertDraft(message({ cards: [{ ...clone(RECORD_CARD), date: "2026-12-13" }] }), TODAY).draft.cards.length, 1);
  // 2장까지
  assert.equal(cert.parseCertDraft(message({ cards: [clone(ROUTE_CARD), clone(RECORD_CARD), clone(RECORD_CARD)] }), TODAY).draft.cards.length, 2);
});

test("넘기기: 메시지 하나만 · 앱 화면에서만 · 준비 신호는 자료 없이", () => {
  const win = fakeWin();
  const got = [];
  const stop = cert.listenCertDraft(win, () => TODAY, (result) => got.push(result));
  assert.deepEqual(win.posted, [{ type: "robom:cert-draft", action: "ready" }], "앱에 준비 신호(자료 0)");
  win.send(message());
  win.send(message({ title: "두 번째" }));
  assert.equal(got.length, 1, "첫 메시지 하나만");
  assert.equal(got[0].draft.title, "12/12 토 · 템포런 5.2km");
  assert.equal((win.listeners.get("robom:cert-draft") ?? []).length, 0, "받은 뒤 그만 들음");
  stop();
  // 보통 브라우저(앱 아님) = 듣지 않음
  const web = fakeWin({ ua: "Mozilla/5.0 Chrome/130" });
  cert.listenCertDraft(web, () => TODAY, () => assert.fail("앱 아님"));
  assert.equal((web.listeners.get("robom:cert-draft") ?? []).length, 0);
  assert.equal(web.posted.length, 0);
  // html data-robom-app="1"(앱 다리 약속)이면 앱
  assert.equal(cert.inRobomApp(fakeWin({ ua: "x", app: true })), true);
  // iframe(맨 위 창 아님) = 아님
  const framed = fakeWin();
  framed.top = {};
  assert.equal(cert.inRobomApp(framed), false);
  // 틀린 메시지도 하나로 셈 → ok: false(카드 없이 열기)
  const w2 = fakeWin();
  const got2 = [];
  cert.listenCertDraft(w2, () => TODAY, (r) => got2.push(r));
  w2.send("깨진 글");
  assert.equal(got2[0].ok, false);
});

test("주소에는 자료 0: 앱이 여는 주소 = /board/write/?tag=cert&from=app", () => {
  assert.equal(cert.CERT_WRITE_HREF, "/board/write/?tag=cert&from=app");
  const url = new URL(cert.CERT_WRITE_HREF, "https://robom.kr");
  assert.deepEqual([...url.searchParams.keys()].sort(), ["from", "tag"]);
  assert.deepEqual(cert.certWriteQuery("?tag=cert&from=app"), { cert: true, fromApp: true });
  assert.deepEqual(cert.certWriteQuery("?tag=cert"), { cert: true, fromApp: false });
  assert.deepEqual(cert.certWriteQuery("?from=app"), { cert: false, fromApp: false });
  // 글쓰기 화면은 주소에서 tag · from · id 만 읽음(제목 · 카드 · 날짜를 주소에서 받지 않음)
  const write = src("components/board/BoardWrite.tsx");
  const params = [...write.matchAll(/useQueryParam\("([a-z]+)"\)/g)].map((m) => m[1]).sort();
  assert.deepEqual(params, ["from", "id", "tag"]);
  assert.doesNotMatch(write, /location\.search|searchParams|history\.(push|replace)State/, "주소를 직접 읽거나 고치지 않음");
  assert.doesNotMatch(src("lib/board/cert.ts"), /encodeURIComponent|location\.(href|search)\s*=/, "주소에 자료를 싣지 않음");
});

test("로그인 전 초안: 이 기기에만 · 로그인 뒤 다시 읽음 · 3일 지나면 버림 · 다시 검사", () => {
  const store = fakeStore();
  const now = Date.parse("2026-12-12T09:00:00Z");
  const { draft } = cert.parseCertDraft(message(), TODAY);
  assert.equal(cert.saveCertDraft(store, draft, now), true);
  assert.deepEqual([...store.map.keys()], ["robom:cert-draft"]);
  const back = cert.readCertDraft(store, now + 60_000, TODAY);
  assert.deepEqual(back, draft);
  assert.equal(cert.readCertDraft(store, now + 3 * 86_400_000 + 1, TODAY), null, "3일 지남");
  assert.equal(store.map.size, 0, "지난 초안은 지움");
  // 손으로 바꾼 초안(좌표 끼움)도 다시 검사
  store.setItem("robom:cert-draft", JSON.stringify({ v: 1, at: now, cards: [{ ...clone(ROUTE_CARD), lon: 127 }], title: "t" }));
  assert.equal(cert.readCertDraft(store, now, TODAY).cards.length, 0);
  store.setItem("robom:cert-draft", "{깨짐");
  assert.equal(cert.readCertDraft(store, now, TODAY), null);
  cert.clearCertDraft(store);
  assert.equal(store.map.size, 0);
  assert.equal(cert.saveCertDraft(null, draft, now), false);
});

test("자동 제목 · 올릴 카드 한 장(길 카드 먼저) · 카드 면", () => {
  assert.equal(cert.cardsAutoTitle([ROUTE_CARD]), "12/12 토 · 템포런 5.2km");
  const combo = { ...clone(RECORD_CARD), items: [{ kind: "run", label: "러닝", km: 5.21, sec: 1720 }, { kind: "strength", label: "근력", sec: 1800 }], total: { km: 5.21, sec: 3520 } };
  assert.equal(cert.cardsAutoTitle([combo]), "12/12 토 · 러닝 5.2km + 근력 30분");
  assert.equal(cert.cardsAutoTitle([{ ...clone(RECORD_CARD), fields: { stamp: "첫 5K" } }]), "12/12 토 · 첫 5K");
  const strength = { ...clone(RECORD_CARD), items: [{ kind: "strength", label: "근력", sec: 1800 }], total: { sec: 1800 }, fields: {} };
  // 옛 카드(faces 없음) = route 칸 유무로
  assert.deepEqual(cert.cardFaces(ROUTE_CARD), ["route", "record"]);
  assert.deepEqual(cert.cardFaces(RECORD_CARD), ["record"], "길 없음 = 기록 면만");
  assert.deepEqual(cert.cardFaces(RECORD_CARD), ["record"], "옛 카드 · 손님 = 길이 있었는지 모름 → 잠김 없음");
  assert.deepEqual(cert.cardFaces(combo), ["combo"]);
  assert.deepEqual(cert.cardFaces(strength), ["record"]);
  assert.equal(cert.thumbKind(ROUTE_CARD), "route");
  assert.equal(cert.thumbKind(RECORD_CARD), "track");
  assert.equal(cert.thumbKind(strength), "number");
  assert.deepEqual([...cert.CARD_THEMES], ["robom", "midnight", "peach"], "결제 전 테마 3");
  assert.equal(cert.cardTheme("neon"), "robom");
});

test("faces: ✕로 뺀 면은 안 보내고 안 그림 · 길 카드 = route 자료가 있는 카드", () => {
  // 둘 다 남김 → 길 + 기록
  const both = cert.postCard([RECORD_CARD, ROUTE_CARD]);
  assert.deepEqual(both.faces, ["route", "stats"]);
  assert.deepEqual(both.route, ROUTE_CARD.route);
  assert.equal(cert.facesProblem(both), null);
  assert.deepEqual(cert.cardFaces(both), ["route", "record"]);
  // 길 카드 ✕ → 보내는 값에 route 자료 0(ar 도 route 안에 있어 같이 빠짐)
  const statsOnly = cert.postCard([RECORD_CARD]);
  assert.deepEqual(statsOnly.faces, ["stats"]);
  assert.equal("route" in statsOnly, false);
  assert.doesNotMatch(JSON.stringify(statsOnly), /"route"|"pts"|"ar"|"trim"/);
  assert.equal(cert.facesProblem(statsOnly), null);
  assert.deepEqual(cert.cardFaces(statsOnly), ["record"], "stats 만 = 글 화면에 기록 면만");
  assert.deepEqual(cert.cardFaces(statsOnly), ["record"], "길을 안 골랐으면 손님에게도 잠김 없음");
  // 기록 카드 ✕ → 길 면만
  const routeOnly = cert.postCard([ROUTE_CARD]);
  assert.deepEqual(routeOnly.faces, ["route"]);
  assert.deepEqual(cert.cardFaces(routeOnly), ["route"]);
  assert.equal(cert.postCard([]), null);
  // 서버와 같은 검사: faces 에 route 가 없는데 route 자료 있음 = ROUTE_NOT_CHOSEN
  assert.equal(cert.facesProblem({ ...clone(ROUTE_CARD), faces: ["stats"] }), "ROUTE_NOT_CHOSEN");
  for (const faces of [[], ["stats", "stats"], ["map"], "route", ["route", "stats", "x"]]) assert.equal(cert.facesProblem({ ...clone(RECORD_CARD), faces }), "CARD_INVALID", JSON.stringify(faces));
  assert.deepEqual(cert.readFaces(["stats", "route"], true), ["route", "stats"], "순서는 뜻 없음");
  assert.deepEqual(cert.readFaces(undefined, true), ["route", "stats"]);
  assert.deepEqual(cert.readFaces(undefined, false), ["stats"]);
});

test("앱이 기록 카드 한 장만(실내 · 근력 · GPS 꺼짐) · 순서가 바뀌어도 → 길 면 0, 기록 면만", () => {
  const one = cert.parseCertDraft(message({ cards: [clone(RECORD_CARD)] }), TODAY);
  assert.equal(one.draft.cards.length, 1);
  const card = cert.postCard(one.draft.cards);
  assert.deepEqual(card.faces, ["stats"], "0번 자리여도 route 자료가 없으면 길 카드 아님");
  assert.equal("route" in card, false);
  assert.deepEqual(cert.cardFaces(card), ["record"]);
  const swapped = cert.parseCertDraft(message({ cards: [clone(RECORD_CARD), clone(ROUTE_CARD)] }), TODAY);
  assert.ok(swapped.draft.cards[0].route, "늘 [길, 기록]");
  assert.equal(swapped.draft.cards[1].route, undefined);
  assert.deepEqual(cert.postCard(swapped.draft.cards).faces, ["route", "stats"]);
  // 길 카드가 두 장 와도 길 카드 한 장만
  const twoRoutes = cert.parseCertDraft(message({ cards: [clone(ROUTE_CARD), clone(ROUTE_CARD)] }), TODAY);
  assert.equal(twoRoutes.draft.cards.length, 1);
});

test("잠김(가입하고 보기)은 서버 routeLocked 일 때만 · 실내(route 면 · 자료 0) = 길 없이 · faces [] = 기록 면 · 오류 글", () => {
  // 서버가 손님에게 주는 모양: route 자료 0 · faces 에 route 남김 · routeLocked true(손님 + 길 저장됨 + 길 스위치 켜짐 + 글쓴이 동의)
  const locked = { ...clone(RECORD_CARD), faces: ["route", "stats"], routeLocked: true };
  assert.deepEqual(cert.cardFaces(locked), ["locked", "record"], "routeLocked = 길 자리에 잠김");
  assert.equal(cert.tileFace(locked), "track", "모아 보기 = 트랙 장식(길 모양 아님)");
  // 실내: faces 에 route 는 있지만 길 자료 0 · routeLocked 없음 → 길 없이(잠김 · 빈 길 자리 0)
  const indoor = { ...clone(RECORD_CARD), faces: ["route", "stats"] };
  assert.deepEqual(cert.cardFaces(indoor), ["record"], "실내 = 기록 면만");
  assert.deepEqual(cert.cardFaces({ ...clone(RECORD_CARD), faces: ["route"] }), ["record"], "남는 면이 없으면 기록 면 하나");
  assert.equal(cert.tileFace(indoor), "record");
  assert.deepEqual(cert.cardFaces({ ...clone(RECORD_CARD), faces: ["route", "stats"], routeLocked: false }), ["record"]);
  // 서버가 길을 뺀 글(차단 · 스위치 꺼짐 · 동의 없음) = faces 에 route 없음
  assert.deepEqual(cert.cardFaces({ ...clone(RECORD_CARD), faces: ["stats"] }), ["record"]);
  // faces [] = 기록 면 하나
  assert.deepEqual(cert.cardFaces({ ...clone(RECORD_CARD), faces: [] }), ["record"]);
  assert.equal(cert.tileFace(cert.postCard([ROUTE_CARD, RECORD_CARD])), "route");
  // 오류 글
  assert.equal(board.boardErrorText({ code: "ROUTE_NOT_CHOSEN", text: "", hint: "route.face" }, "post"), "길 면을 고르지 않았어요");
  const write = src("components/board/BoardWrite.tsx");
  assert.match(write, /boardErrorText\(\{ code: facesBad/, "보내기 전 검사도 같은 글");
  assert.doesNotMatch(src("components/board/BoardPost.tsx"), /routeOn|viewer=/, "사이트가 잠김 조건을 따로 계산하지 않음");
});

test("트랙 카드: 한 바퀴 전체를 장식으로(부분 채움 없음)", () => {
  const view = src("components/board/RunCardView.tsx");
  const track = view.slice(view.indexOf("function TrackFace"), view.indexOf("function RecordFace"));
  assert.doesNotMatch(track, /strokeDasharray|pathLength/);
  assert.match(track, /rc-track-done/);
});


test("말머리: 서버 목록 → 칩(인증 = 청록 '인증') · 스위치 꺼짐 = 인증 칩 없음 · 목록 없음 = 말머리 5", async () => {
  const on = [
    { cat: "질문", chip: "질문", canWrite: true }, { cat: "잡담", chip: "잡담", canWrite: true }, { cat: "훈련", chip: "훈련", canWrite: true },
    { cat: "장비", chip: "장비", canWrite: true }, { cat: "대회", chip: "대회", canWrite: true }, { cat: "러닝인증", chip: "인증", canWrite: true }, { cat: "공지", chip: "공지", canWrite: false },
  ];
  assert.deepEqual(board.boardFilterList(on), ["전체", "질문", "잡담", "훈련", "장비", "대회", "러닝인증"]);
  assert.deepEqual(board.boardWriteCats(on), ["질문", "잡담", "훈련", "장비", "대회", "러닝인증"]);
  assert.equal(board.certOn(on), true);
  const off = on.filter((row) => row.cat !== "러닝인증");
  assert.deepEqual(board.boardFilterList(off), ["전체", "질문", "잡담", "훈련", "장비", "대회"]);
  assert.equal(board.certOn(off), false);
  assert.deepEqual(board.boardFilterList(null), ["전체", "질문", "잡담", "훈련", "장비", "대회"]);
  assert.deepEqual(board.boardWriteCats(null), ["질문", "잡담", "훈련", "장비", "대회"]);
  assert.equal(board.certOn(null), false);
  assert.equal(board.boardCatLabel("러닝인증"), "인증");
  assert.equal(board.boardCatTone("러닝인증"), "teal");
  assert.equal(board.boardCatTone("질문"), "blue");
  // 서버 목록 함수가 없으면(인증 서버 전) null
  const db = { async rpc() { return { data: null, error: { message: "function board_categories() does not exist", code: "42883" } }; } };
  assert.equal(await board.boardCats(db), null);
  assert.equal(await board.boardCats(null), null);
  const ok = { async rpc(fn) { assert.equal(fn, "board_categories"); return { data: on.map((r) => ({ cat: r.cat, chip: r.chip, can_write: r.canWrite })), error: null }; } };
  assert.deepEqual(await board.boardCats(ok), on);
});

test("화면: 게시판 스위치 문 안 · 인증 칩은 서버 목록 · 글 화면 카드 넘김 · 심박 · 칼로리 글 0 · 색은 토큰", () => {
  const list = src("components/board/BoardList.tsx");
  assert.match(list, /<BoardGate><BoardListOn \/><\/BoardGate>/);
  assert.match(list, /boardFilterList\(cats\)/, "칩 = 서버 말머리 목록");
  assert.match(list, /data-cert-gallery/);
  assert.match(list, /<CardThumb card=\{row\.card\} \/>/, "목록 줄 작은 카드");
  const post = src("components/board/BoardPost.tsx");
  assert.match(post, /<CardSwipe card=\{post\.card\} onJoin=/);
  const write = src("components/board/BoardWrite.tsx");
  assert.match(write, /<BoardGate skeleton=\{8\}><WriteOn \/><\/BoardGate>/);
  assert.match(write, /placeholder=\{isCert \? "한마디"/);
  assert.match(write, /bodyBox\.current\?\.focus\(\)/, "커서 = 본문");
  assert.match(write, /aria-label="제목 지우기"/);
  assert.match(write, /자동 제목/);
  assert.match(write, /aria-label=\{`카드 \$\{index \+ 1\} 빼기`\}/);
  for (const file of ["components/board/RunCardView.tsx", "components/board/BoardWrite.tsx", "components/board/BoardList.tsx", "lib/board/cert.ts"]) {
    const text = src(file).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(text, /심박|칼로리|kcal|몸무게|자물쇠|잠금/, `${file}: 몸 자료 · 자물쇠 글 0`);
    assert.doesNotMatch(text, /#[0-9a-fA-F]{3,8}\b(?![^"]*\])/, `${file}: 색 값은 토큰으로`);
  }
  const css = src("components/board/runcard.css");
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-f]{3,8}\b|rgba?\(/i, "카드 CSS 에 날 색 0");
  const tokens = src("styles/tokens.css");
  for (const theme of ["robom", "midnight", "peach"]) assert.match(tokens, new RegExp(`--rc-${theme}-line:`));
  assert.doesNotMatch(tokens, /--rc-(neon|dawn)-/, "결제 전 테마 3만");
  assert.match(src("components/board/RunCardView.tsx"), /robom-logo-96\.png/, "마스코트 = 로봄 러너 그림 그대로");
});
