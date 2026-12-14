// ⑳ 게시판 인증 글 화면 계산(20-B1 · REVISION_v24 §63-4 나 · 라). React · DOM 없이 — 단위 시험이 바로 부른다.
//
// 앱 → 사이트 넘기기(20-A3 약속):
//   - 주소: /board/write/?tag=cert&from=app — 주소에는 자료를 싣지 않아요(카드 · 제목 · 날짜 0).
//   - 메시지 하나: 이름 'robom:cert-draft'. 웹 화면이 듣기 시작하면 앱에 { type: 'robom:cert-draft', action: 'ready' } 를 보내고(ReactNativeWebView.postMessage),
//     앱은 window 에 CustomEvent('robom:cert-draft', { detail }) 를 한 번 보내요(헬스 커넥트 다리 robom:health 와 같은 꼴). 첫 메시지 하나만 받아요.
//   - 모양: { v: 1, cards: RunCard[](lib/runcard · 2장까지), title, day: 'YYYY-MM-DD', kinds: ['run' | 'walk' | 'walkrun' | 'strength'] }.
//   - 카드마다 서버(#240)와 같은 검사: checkCard(board: true) + 날짜 2000-01-01 ~ 한국 오늘 + 1일. 틀린 카드 · 좌표 · GPX 가 든 카드는 버려요.
//     메시지 모양이 틀리면(v ≠ 1 · cards 가 배열 아님 · 객체 아님) 카드 없이 열어요.
//   - 로그인 전이면 초안을 이 기기(localStorage)에만 두고, 로그인 뒤 다시 열어요. 서버로 보내는 것은 [올리기] 때 카드 한 장(서버 posts.card 는 한 칸) + faces.
//   - 길 카드 = route 자료가 있는 카드(순서로 고르지 않음). 길 없는 기록은 cards = [기록 카드] 한 장.
import { autoTitle, checkCard, cleanText, clipTitle, forbiddenKey, parseDay, type ItemKind, type RunCard } from "../runcard";
// 면 이름은 lib/runcard 한 곳(#238 types · check.ts 가 규칙 출처). index 의 CardFace 는 layout 면("route" | "record")이라 types 에서 바로 가져와요.
import { CARD_FACES, type CardFace } from "../runcard/types";

export const CERT_DRAFT_EVENT = "robom:cert-draft";
export const CERT_DRAFT_KEY = "robom:cert-draft";
/** 앱이 여는 주소(자료 없음). */
export const CERT_WRITE_HREF = "/board/write/?tag=cert&from=app";
/** 글쓰기 주소의 말머리 값(tag=cert → 러닝인증). */
export const CERT_TAG = "cert";
/** 한 글에 붙는 카드(길 카드 · 기록 카드) */
export const CERT_CARDS_MAX = 2;
/** 기기에 남긴 초안을 버리는 때(3일) */
export const CERT_DRAFT_TTL_MS = 3 * 86_400_000;
const FIRST_DAY = "2000-01-01";
const KINDS: readonly ItemKind[] = ["run", "walk", "walkrun", "strength"];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export type CertDraft = { cards: RunCard[]; title: string; autoTitle: string; day: string | null; kinds: ItemKind[] };
export type CertParse = { ok: true; draft: CertDraft; dropped: number } | { ok: false; reason: "not_object" | "version" | "cards" };

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** "YYYY-MM-DD" + n 일(UTC 계산 · 시간대 상관없음) */
function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86_400_000).toISOString().slice(0, 10);
}

/** 어디에든 좌표 · GPX · 몸 자료 이름이 있나(깊이 8까지 · check.ts forbiddenKey 와 같은 이름 규칙). */
export function hasForbidden(value: unknown, depth = 0): boolean {
  if (depth > 8) return true;
  if (Array.isArray(value)) return value.some((item) => hasForbidden(item, depth + 1));
  if (isObj(value)) return Object.entries(value).some(([key, item]) => forbiddenKey(key) || hasForbidden(item, depth + 1));
  return false;
}

/** 카드 한 장 검사(서버 #240 과 같은 규칙): checkCard(board: true) + 날짜 2000-01-01 ~ 오늘 + 1일. 통과하면 손질한 카드, 아니면 null. */
export function certCard(input: unknown, today: string): RunCard | null {
  if (hasForbidden(input)) return null;
  // 날짜 범위(2000-01-01 ~ 오늘 + 1일)는 check.ts(#238) 가 서버와 같게 봐요. 오늘을 모르면(틀린 글) 아래 줄이 막아요.
  const checked = checkCard(input, parseDay(today) ? { board: true, today } : { board: true });
  if (!checked.ok) return null;
  const { date } = checked.card;
  if (date < FIRST_DAY || (parseDay(today) && date > addDays(today, 1))) return null;
  return checked.card;
}

/** 카드들 → 자동 제목(§63-4 표: 도장 > 기록 줄 이어 붙이기). 대회 이름은 앱이 넘긴 제목에만 있어요. */
export function cardsAutoTitle(cards: readonly RunCard[], day: string | null = null): string {
  const card = cards[0];
  if (!card) return day ? autoTitle({ date: day, items: [] }).replace(/ · 운동$/, "") : "";
  return autoTitle({ date: card.date, items: card.items.map((item) => ({ kind: item.kind, label: item.label, km: item.km, sec: item.sec })), stamp: card.fields.stamp ?? null });
}

/** 앱 메시지 하나 → 초안. detail 은 객체 또는 JSON 글. */
export function parseCertDraft(input: unknown, today: string): CertParse {
  let raw = input;
  if (typeof raw === "string") {
    if (raw.length > 32_768) return { ok: false, reason: "not_object" };
    try { raw = JSON.parse(raw); } catch { return { ok: false, reason: "not_object" }; }
  }
  if (!isObj(raw)) return { ok: false, reason: "not_object" };
  if (raw.v !== 1) return { ok: false, reason: "version" };
  if (!Array.isArray(raw.cards)) return { ok: false, reason: "cards" };
  const cards: RunCard[] = [];
  let dropped = 0;
  // 길 카드(route 자료 있음) 한 장 + 기록 카드(route 없음) 한 장까지. 순서가 바뀌어 와도 같게: 늘 [길, 기록].
  for (const item of raw.cards.slice(0, 8)) {
    const card = certCard(item, today);
    if (card && cards.length < CERT_CARDS_MAX && !cards.some((kept) => Boolean(kept.route) === Boolean(card.route))) cards.push(card);
    else dropped += 1;
  }
  cards.sort((a, b) => Number(Boolean(b.route)) - Number(Boolean(a.route)));
  dropped += Math.max(0, raw.cards.length - 8);
  const day = typeof raw.day === "string" && DAY_RE.test(raw.day) && parseDay(raw.day) ? raw.day : cards[0]?.date ?? null;
  const kinds = Array.isArray(raw.kinds) ? [...new Set(raw.kinds.filter((kind): kind is ItemKind => (KINDS as readonly unknown[]).includes(kind)))] : [];
  const auto = cardsAutoTitle(cards, day);
  const given = typeof raw.title === "string" ? clipTitle(cleanText(raw.title)) : "";
  const title = given && !/\d\.\d{4,}/.test(given) ? given : auto;
  return { ok: true, draft: { cards, title, autoTitle: title || auto, day, kinds }, dropped };
}

// ── 카드 면 고르기(faces · §63 "올릴 때마다 스스로 고름") ──
// 글 카드(posts.card jsonb) = RunCard + faces. faces 이름은 둘뿐: "route"(길 카드) · "stats"(기록 카드).
//   - 빈 배열 안 됨 · 겹침 안 됨 · 모르는 이름 안 됨(= 틀린 카드). 순서는 뜻 없음(보낼 때 늘 route → stats 로 맞춤).
//   - faces 가 없는 옛 카드 = route 칸이 있으면 ["route", "stats"], 없으면 ["stats"].
//   - faces 에 route 가 없으면 route 칸은 아예 없음(있으면 ROUTE_NOT_CHOSEN). 길 모양 비율 ar 은 route 안에만 있어 같이 빠짐.
// 길 카드 알아보기 = route 자료가 있는 카드(자리 0번 · 1번이 아님). 앱이 순서를 바꿔 보내도, 길 없는 기록(실내 · 근력 · GPS 꺼짐)이 한 장만 와도 맞게.
export { CARD_FACES, type CardFace };
/** 글 카드 = RunCard(#238 부터 faces 가 늘 있음) */
export type CertPostCard = RunCard & { faces: CardFace[] };

/** faces 읽기: 없으면 route 유무로 · 틀리면(배열 아님 · 빔 · 겹침 · 모르는 이름) null. 맞으면 route → stats 순서. */
export function readFaces(raw: unknown, hasRoute: boolean): CardFace[] | null {
  if (raw === undefined || raw === null) return hasRoute ? ["route", "stats"] : ["stats"];
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > CARD_FACES.length) return null;
  if (raw.some((name) => !(CARD_FACES as readonly unknown[]).includes(name)) || new Set(raw).size !== raw.length) return null;
  return CARD_FACES.filter((name) => raw.includes(name));
}

/** 보내기 전 검사(서버와 같은 규칙): faces 틀림 = CARD_INVALID · faces 에 route 가 없는데 route 자료 있음 = ROUTE_NOT_CHOSEN. */
export function facesProblem(card: unknown): "CARD_INVALID" | "ROUTE_NOT_CHOSEN" | null {
  if (!isObj(card)) return "CARD_INVALID";
  const faces = readFaces(card.faces, card.route !== undefined);
  if (!faces) return "CARD_INVALID";
  if (!faces.includes("route") && card.route !== undefined) return "ROUTE_NOT_CHOSEN";
  return null;
}

/**
 * 올릴 카드 한 장(서버 posts.card 는 한 칸) — 글쓰기에 남은 카드(✕로 뺀 것은 빠진 목록)로 만들어요.
 *   길 카드(route 자료가 있는 카드) 남음 → faces 에 route, 기록 카드(route 없는 카드) 남음 → faces 에 stats.
 *   숫자 · 칸은 기록 카드 것을 먼저(없으면 길 카드 것). 길 카드를 뺐으면 route 칸 자체가 없어요(자료 0).
 */
export function postCard(cards: readonly RunCard[]): CertPostCard | null {
  const routeCard = cards.find((card) => card.route);
  const statsCard = cards.find((card) => !card.route);
  const base = statsCard ?? routeCard;
  if (!base) return null;
  const faces: CardFace[] = [];
  if (routeCard) faces.push("route");
  if (statsCard) faces.push("stats");
  const out: CertPostCard = { v: 1, theme: base.theme, items: base.items, total: base.total, date: base.date, fields: base.fields, side: base.side, faces };
  if (routeCard?.route) out.route = routeCard.route;
  return out;
}

// ── 이 기기에 남기는 초안(로그인 전 · 쪽을 다시 열 때) ──
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function saveCertDraft(store: Store | null, draft: CertDraft, now: number): boolean {
  if (!store) return false;
  try {
    store.setItem(CERT_DRAFT_KEY, JSON.stringify({ v: 1, at: now, cards: draft.cards, title: draft.title, auto: draft.autoTitle, day: draft.day, kinds: draft.kinds }));
    return true;
  } catch {
    return false;
  }
}

/** 남긴 초안 읽기(3일 지남 · 틀림 = 지우고 null). 카드는 다시 검사해요. */
export function readCertDraft(store: Store | null, now: number, today: string): CertDraft | null {
  if (!store) return null;
  let raw: unknown;
  try { raw = JSON.parse(store.getItem(CERT_DRAFT_KEY) ?? "null"); } catch { raw = null; }
  if (!isObj(raw)) return null;
  const at = Number(raw.at);
  if (!Number.isFinite(at) || now - at > CERT_DRAFT_TTL_MS || at - now > 86_400_000) { clearCertDraft(store); return null; }
  const parsed = parseCertDraft({ v: raw.v, cards: raw.cards, title: raw.title, day: raw.day, kinds: raw.kinds }, today);
  if (!parsed.ok) { clearCertDraft(store); return null; }
  const auto = typeof raw.auto === "string" ? clipTitle(cleanText(raw.auto)) : "";
  return { ...parsed.draft, autoTitle: auto || parsed.draft.autoTitle };
}

export function clearCertDraft(store: Store | null): void {
  try { store?.removeItem(CERT_DRAFT_KEY); } catch { /* 지우지 못해도 3일 뒤 버림 */ }
}

// ── 주소 ──
/** 글쓰기 주소 읽기: tag=cert(말머리 인증) · from=app(앱 메시지 기다림). 주소에 다른 자료는 받지 않아요. */
export function certWriteQuery(search: string): { cert: boolean; fromApp: boolean } {
  const params = new URLSearchParams(search);
  const cert = params.get("tag") === CERT_TAG;
  return { cert, fromApp: cert && params.get("from") === "app" };
}

// ── 앱 다리(메시지 하나) ──
export type CertBridgeWindow = {
  navigator?: { userAgent?: string };
  document?: { documentElement?: { dataset?: Record<string, string | undefined> } };
  top?: unknown;
  ReactNativeWebView?: { postMessage: (message: string) => void };
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
};

/** 로봄 앱 웹 화면인가: UA RobomApp/<숫자> 또는 <html data-robom-app="1">(앱 다리 약속) · 맨 위 창. */
export function inRobomApp(win: CertBridgeWindow | undefined): boolean {
  if (!win || (win.top !== undefined && win.top !== win)) return false;
  return /\bRobomApp\/\d/.test(String(win.navigator?.userAgent ?? "")) || win.document?.documentElement?.dataset?.robomApp === "1";
}

/**
 * 앱 메시지를 기다려요(앱 화면에서만). 첫 메시지 하나만 받고 듣기를 그쳐요. 돌려주는 함수 = 그만 듣기.
 * onDraft 에는 검사한 결과(틀린 모양이면 ok: false → 카드 없이 열기).
 */
export function listenCertDraft(win: CertBridgeWindow | undefined, today: () => string, onDraft: (result: CertParse) => void): () => void {
  if (!win || !inRobomApp(win)) return () => {};
  let done = false;
  const onMessage = (event: Event) => {
    if (done) return;
    done = true;
    win.removeEventListener(CERT_DRAFT_EVENT, onMessage);
    onDraft(parseCertDraft((event as CustomEvent<unknown>).detail, today()));
  };
  win.addEventListener(CERT_DRAFT_EVENT, onMessage);
  try { win.ReactNativeWebView?.postMessage(JSON.stringify({ type: CERT_DRAFT_EVENT, action: "ready" })); } catch { /* 앱이 못 들어도 앱이 먼저 보낼 수 있음 */ }
  return () => { done = true; win.removeEventListener(CERT_DRAFT_EVENT, onMessage); };
}

// ── 카드 보이기 ──
export type CardFaceKind = "route" | "track" | "record" | "combo" | "locked";
type ShownCard = Pick<RunCard, "items" | "total"> & { route?: unknown; faces?: unknown; routeLocked?: unknown };

const statsFace = (card: ShownCard): "record" | "combo" => (card.items.length > 1 ? "combo" : "record");
/** 글 카드의 faces: 서버가 늘 채워 줌(옛 카드도) · [] = 기록 면 하나 · 없거나 틀리면 route 유무로. */
export const cardFaceNames = (card: ShownCard): CardFace[] => {
  if (Array.isArray(card.faces) && card.faces.length === 0) return ["stats"];
  return readFaces(card.faces, card.route !== undefined) ?? (card.route !== undefined ? ["route", "stats"] : ["stats"]);
};

/**
 * 글 화면에서 넘겨 볼 면 — faces 대로만:
 *   route → 길 자료가 있으면 길 카드 · routeLocked(서버가 정함: 손님 + 길 저장됨 + 길 스위치 켜짐 + 글쓴이 동의)이면 잠김 + [가입하고 보기]
 *           · 둘 다 아니면(실내 등) 길 자리 없음.
 *   stats → 기록 카드(묶음이면 묶음 카드). 남는 면이 없으면 기록 카드 하나.
 */
export function cardFaces(card: ShownCard): CardFaceKind[] {
  const names = cardFaceNames(card);
  const out: CardFaceKind[] = [];
  if (names.includes("route")) {
    if (card.route !== undefined) out.push("route");
    else if (card.routeLocked === true) out.push("locked");
  }
  if (names.includes("stats") || out.length === 0) out.push(statsFace(card));
  return out;
}

/** 모아 보기 한 칸의 그림: 길이 보이면 길 · 잠긴 길(routeLocked)이면 트랙 장식 · 아니면 기록. */
export function tileFace(card: ShownCard): Exclude<CardFaceKind, "locked"> {
  const faces = cardFaces(card);
  if (faces.includes("route")) return "route";
  if (faces.includes("locked")) return "track";
  return statsFace(card);
}

/** 목록 작은 카드(44px)의 그림: 길 · 트랙 · 숫자. */
export function thumbKind(card: RunCard | null): "route" | "track" | "number" | null {
  if (!card) return null;
  if (card.route) return "route";
  return card.total.km !== undefined && card.total.km > 0 ? "track" : "number";
}

/** 카드 테마: 결제 전에는 로봄 · 미드나잇 · 피치 셋(자물쇠 없음). 모르는 이름 = 로봄. */
export const CARD_THEMES = ["robom", "midnight", "peach"] as const;
export type CardTheme = (typeof CARD_THEMES)[number];
export function cardTheme(theme: string): CardTheme {
  return (CARD_THEMES as readonly string[]).includes(theme) ? (theme as CardTheme) : "robom";
}
