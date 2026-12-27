// 대개편 v2 ⑲ 게시판 서버 창구(supabase/migrations/20261212130000_v2s_board.sql). 화면 틀 없이 쓰는 자료 층.
// 약속(이름 · 인자 · 모양 · 오류): 서버 방 work/v2-server/BOARD_API.md. 서버가 다시 검사하므로 여기 검사는 "보내기 전에 미리 막기"용.
// 스위치 board.enabled 가 꺼져 있으면(기본) 서버 함수가 BOARD_OFF → 화면은 메뉴 · 주소에서 게시판을 숨김(boardEnabled 로 먼저 봄).
// 지우기 · 신고 · 차단은 새 함수가 아니라 지금 함수(delete_feed_post · delete_feed_comment · submit_report · blocks)를 그대로 부른다.
// ⑳ 러닝인증(20261212190000_v2s_board_cert.sql): 말머리 "러닝인증"(칩 "인증") · 글에 카드 자료(card) · 스위치 board.cert.enabled · board.cert.route(둘 다 기본 꺼짐).
//   카드 검사는 lib/runcard/check.ts(checkCard · board: true · today: koreaDay(Date.now()))와 서버가 같은 규칙 · 같은 까닭(서버 오류 hint = check.ts reason). 여기서는 크기만 미리 봄.
//   board.cert.enabled 꺼짐 = 인증 글은 어디서나 BOARD_OFF(hint "인증 준비 중" · 게시판 꺼짐과 같음): 쓰기 · 글 · 댓글 목록 · 댓글 · 추천 · 말머리 목록에서 빠짐. 운영은 읽기 미리 보기.
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { LIVE_RPC, LIVE_TABLE } from "./api";
import { hasBadWord } from "./bad-words";
import type { LiveResult } from "./types";

type Row = Record<string, unknown>;

/** 말머리 5(쓰기 칩 순서) + 공지(운영만 · 목록 맨 위 2개까지). */
export const BOARD_CATS = ["질문", "잡담", "훈련", "장비", "대회"] as const;
export type BoardCat = (typeof BOARD_CATS)[number] | "공지" | typeof BOARD_CERT_CAT;
/** ⑳ 러닝인증 말머리(칩 "인증") — 글은 createBoardCertPost 로만(카드 · 본문 0자 됨). 목록 · 찾기 거르기에는 씀. */
export const BOARD_CERT_CAT = "러닝인증" as const;
export const BOARD_CERT_CHIP = "인증" as const;
export type BoardTab = "latest" | "best";

/** 서버와 같은 한도(runningbom_private.board_limit · 62-6). 베스트 문턱 N 은 스위치 board.best_min_up(기본 5) — 화면은 쓰지 않음. */
export const BOARD_LIMITS = {
  titleMin: 2, titleMax: 60, bodyMax: 2000, commentMax: 500, searchMin: 2, searchMax: 40, page: 20, pageMax: 50, commentsPage: 50,
  postPerMin: 1, postPerDay: 10, newPostPerDay: 2, newCommentPerDay: 20, commentPerMin: 10, recommendPerMin: 20, newDays: 7,
} as const;

/** ⑳ 서버와 같은 한도(runningbom_private.board_cert_limit · lib/runcard/check.ts). 카드 크기 = JSON UTF-8 바이트(모르는 이름을 버리기 전). */
export const BOARD_CERT_LIMITS = { perDay: 5, cardBytes: 4096, routePoints: 120, grid: 1000, boardMinTrim: 200, items: 6, label: 20, fields: 6 } as const;

/** 신고 사유 칩(submit_report reason 에 글 그대로). */
export const BOARD_REPORT_REASONS = ["광고 · 도배", "욕설 · 비방", "음란", "개인정보", "위험한 조언", "기타"] as const;

/** 서버 오류 코드 → 화면 한 줄(서버 hint 와 같은 글). */
export const BOARD_TEXT = {
  BOARD_OFF: "게시판 준비 중",
  INVALID_INPUT: "입력 확인",
  NOTICE_ADMIN_ONLY: "공지는 운영만",
  BANNED_WORD: "다시 써 주세요",
  POST_RATE_LIMIT: "1분에 글 1개",
  POST_DUPLICATE: "같은 글이 이미 있어요",
  NEW_ACCOUNT_LIMIT: "가입 7일 안 한도",
  COMMENT_RATE_LIMIT: "잠시 쉬었다 남겨 주세요",
  RECOMMEND_RATE_LIMIT: "잠시 쉬었다 추천",
  OWN_POST: "내 글은 추천 못 함",
  SEARCH_TOO_SHORT: "두 글자부터",
  NOT_FOUND: "글 없음",
  // ⑳ 러닝인증 — 카드 오류의 hint 는 check.ts 까닭(items[0].pace · route.trim · forbidden:hr …)이라 화면 글은 여기 것을 씀
  CERT_RATE_LIMIT: "인증 글은 하루 5개까지",
  CARD_INVALID: "카드 내용 확인",
  CARD_TOO_BIG: "카드가 너무 커요",
  CARD_BANNED_KEY: "심박 · 칼로리 · 몸무게 · 위치 자료는 못 올려요",
  ROUTE_INVALID: "길 모양 확인",
  ROUTE_TRIM: "앞뒤 가림 200m 이상",
  ROUTE_CONSENT_REQUIRED: "위치 약관 동의가 있어야 길 모양을 올려요",
  ROUTE_NOT_CHOSEN: "길 면을 고르지 않았어요",
} as const;
export type BoardCode = keyof typeof BOARD_TEXT;

export type BoardRow = {
  id: string; cat: BoardCat; title: string;
  /** 손님에게는 null(사용자 id 를 안 줌). 회원은 차단 · 신고에 씀. */
  authorId: string | null; authorNickname: string | null; authorColor: string | null; authorLevel: number;
  createdAt: string; editedAt: string | null; upCount: number; commentCount: number; bestAt: string | null;
  /** 첫 쪽 맨 위 공지. */
  pinned: boolean; recommended: boolean; mine: boolean;
  /** false = 글을 쓸 때 가입 7일 안 → 링크는 글자로만(눌러지지 않게). */
  linkOk: boolean;
  /** ⑳ 인증 글의 카드(아니면 null). route 는 회원 · 길 스위치 켜짐 · 차단 사이 아님 · 글쓴이 위치 동의일 때만 있음(손님은 늘 없음 · 대신 routeLocked). */
  card: BoardCard | null;
};
/** ⑳ 카드 자료 판 1(서버가 손질해 돌려준 모양 · 전체 자료형은 lib/runcard/types.ts RunCard). 몸 자료 · 좌표 칸은 없음. */
export type BoardCard = {
  v: 1; theme: string; date: string; side: "left" | "right";
  items: { kind: "run" | "walk" | "walkrun" | "strength"; label: string; km?: number; sec: number; pace?: number }[];
  total: { km?: number; sec: number };
  fields: { cadence?: number; laps?: number[]; bestKm?: number; feel?: "easy" | "good" | "hard"; monthKm?: number; streak?: number; region?: string; stamp?: string; nick?: string };
  /** 0~1000 정수 칸 점(2~120개) · 가로 ÷ 세로 · 쓴 가림(200 · 500 · 1000) */
  route?: { pts: [number, number][]; ar: number; trim: 200 | 500 | 1000 };
  /** 보일 면(겹침 없이 1개 이상 · 순서 뜻 없음). 보낼 때 "route" 가 없으면 route 도 보내지 않음(ROUTE_NOT_CHOSEN).
   *  서버 답에는 늘 있음(route → stats 순) · 서버가 길을 빼면(스위치 · 나이 · 지움 · 읽는 사람) "route" 도 빠지고, 남는 게 없으면 [](기록 면 하나로). */
  faces?: ("route" | "stats")[];
  /** 답에만: 손님 · 길 스위치 켜짐 · 글쓴이 위치 동의 있음 · 저장된 길 있음 → 길 자료 없이 true(잠긴 길 칸 · [가입하고 보기]). 보내면 서버가 버림. */
  routeLocked?: boolean;
};
/** 인증 글 올리기 답: route = kept(저장) · off(길 스위치 꺼짐 → 뺌) · age(만 19세 미만 → 뺌) · null(길 안 보냄) */
export type BoardCertSaved = BoardSaved & { route: "kept" | "off" | "age" | null };
export type BoardCategory = { cat: BoardCat; chip: string; canWrite: boolean };
export type BoardPost = Omit<BoardRow, "pinned"> & { body: string };
export type BoardComment = {
  id: string; postId: string; parentId: string | null; authorId: string | null; authorNickname: string | null; authorColor: string | null; authorLevel: number | null;
  /** deleted = true 면 null("지운 댓글" 자리). */
  body: string | null; createdAt: string; editedAt: string | null; deleted: boolean; isPostAuthor: boolean; mine: boolean; linkOk: boolean;
};
export type BoardSaved = { id: string; masked: boolean; warning: string | null };
export type BoardCursor = { before: string; beforeId: string };

const fail = (code: BoardCode): { ok: false; error: LiveError } => ({ ok: false, error: { code, text: BOARD_TEXT[code] } });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return { ok: false, error: toLiveError(result.error)! };
  return { ok: true, data: map(result.data as T) };
}
const str = (value: unknown) => (value === null || value === undefined ? null : String(value));
const num = (value: unknown, fallback = 0) => (value === null || value === undefined || Number.isNaN(Number(value)) ? fallback : Number(value));
const obj = (value: unknown): Row => (value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {});
const chars = (text: string) => [...text].length;
const isCat = (cat: unknown, notice = false): cat is BoardCat => (BOARD_CATS as readonly unknown[]).includes(cat) || (notice && cat === "공지");
/** 목록 · 찾기 거르기: 말머리 5 + 공지 + 러닝인증 */
const isListCat = (cat: unknown): cat is BoardCat => isCat(cat, true) || cat === BOARD_CERT_CAT;
/** UTF-8 바이트(JSON.stringify 기준 · check.ts utf8Bytes 와 같음) */
const utf8Bytes = (text: string) => { let n = 0; for (const ch of text) { const c = ch.codePointAt(0) ?? 0; n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; } return n; };
const toCard = (value: unknown): BoardCard | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as BoardCard) : null);

function toRow(row: Row): BoardRow {
  return {
    id: String(row.id), cat: String(row.cat) as BoardCat, title: String(row.title ?? ""),
    authorId: str(row.author_id), authorNickname: str(row.author_nickname), authorColor: str(row.author_color), authorLevel: num(row.author_level, 1),
    createdAt: String(row.created_at), editedAt: str(row.edited_at), upCount: num(row.up_count), commentCount: num(row.comment_count), bestAt: str(row.best_at),
    pinned: row.pinned === true, recommended: row.recommended === true, mine: row.mine === true, linkOk: row.link_ok === true,
    card: toCard(row.card),
  };
}
function toComment(row: Row): BoardComment {
  return {
    id: String(row.id), postId: String(row.post_id), parentId: str(row.parent_id), authorId: str(row.author_id), authorNickname: str(row.author_nickname),
    authorColor: str(row.author_color), authorLevel: row.author_level === null || row.author_level === undefined ? null : num(row.author_level, 1),
    body: str(row.body), createdAt: String(row.created_at), editedAt: str(row.edited_at), deleted: row.deleted === true,
    isPostAuthor: row.is_post_author === true, mine: row.mine === true, linkOk: row.link_ok === true,
  };
}
const toSaved = (raw: unknown): BoardSaved => { const r = obj(raw); return { id: String(r.id), masked: r.masked === true, warning: str(r.warning) }; };

/** 보내기 전 검사(서버와 같은 길이 · 말머리). 문제 없으면 null. */
export function postProblem(input: { cat: unknown; title: string; body: string }, isAdmin = false): BoardCode | null {
  const title = input.title.trim().replace(/\s+/g, " ");
  const body = input.body.trim();
  if (!isCat(input.cat, isAdmin)) return input.cat === "공지" ? "NOTICE_ADMIN_ONLY" : "INVALID_INPUT";
  if (chars(title) < BOARD_LIMITS.titleMin || chars(title) > BOARD_LIMITS.titleMax || chars(body) < 1 || chars(body) > BOARD_LIMITS.bodyMax) return "INVALID_INPUT";
  return null;
}

/** 다음 쪽 커서: 최신 = 마지막 줄 createdAt · 베스트 = bestAt(공지 고정 줄은 뺌). */
export function nextCursor(rows: BoardRow[], tab: BoardTab = "latest"): BoardCursor | null {
  const last = [...rows].reverse().find((row) => !row.pinned);
  if (!last) return null;
  const before = tab === "best" ? last.bestAt : last.createdAt;
  return before ? { before, beforeId: last.id } : null;
}
/** 댓글 다음 쪽 커서 = 마지막 맨 위 댓글. */
export function nextCommentCursor(rows: BoardComment[]): { after: string; afterId: string } | null {
  const last = [...rows].reverse().find((row) => row.parentId === null);
  return last ? { after: last.createdAt, afterId: last.id } : null;
}

// ── 스위치 ──
/** board.enabled(feature_flags 는 손님도 읽음). 꺼져 있으면 메뉴 · 주소에서 게시판을 숨김. */
export async function boardEnabled(db: LiveDb): Promise<LiveResult<boolean>> {
  return done(await db.query<Row>(LIVE_TABLE.featureFlags, { select: "key,enabled", filters: [{ col: "key", op: "eq", value: "board.enabled" }], limit: 1 }),
    (rows) => (rows ?? []).some((row) => row.enabled === true));
}

// ── 읽기(손님도) ──
export async function listBoard(db: LiveDb, options: { cat?: BoardCat | null; tab?: BoardTab; cursor?: BoardCursor | null; limit?: number } = {}): Promise<LiveResult<BoardRow[]>> {
  if (options.cat && !isListCat(options.cat)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row[]>(LIVE_RPC.listBoard, {
    p_cat: options.cat ?? null, p_tab: options.tab ?? "latest", p_before: options.cursor?.before ?? null, p_before_id: options.cursor?.beforeId ?? null,
    p_limit: options.limit ?? BOARD_LIMITS.page,
  }), (rows) => (rows ?? []).map(toRow));
}
export async function searchBoard(db: LiveDb, query: string, options: { cat?: BoardCat | null; cursor?: BoardCursor | null; limit?: number } = {}): Promise<LiveResult<BoardRow[]>> {
  const q = query.trim().replace(/\s+/g, " ");
  if (chars(q) < BOARD_LIMITS.searchMin) return fail("SEARCH_TOO_SHORT");
  if (chars(q) > BOARD_LIMITS.searchMax || (options.cat && !isListCat(options.cat))) return fail("INVALID_INPUT");
  return done(await db.rpc<Row[]>(LIVE_RPC.searchBoard, {
    p_query: q, p_cat: options.cat ?? null, p_before: options.cursor?.before ?? null, p_before_id: options.cursor?.beforeId ?? null, p_limit: options.limit ?? BOARD_LIMITS.page,
  }), (rows) => (rows ?? []).map(toRow));
}
export async function getBoardPost(db: LiveDb, postId: string): Promise<LiveResult<BoardPost>> {
  const result = await db.rpc<Row[]>(LIVE_RPC.getBoardPost, { p_post_id: postId });
  if (result.error) return { ok: false, error: toLiveError(result.error)! };
  const row = (result.data ?? [])[0];
  if (!row) return fail("NOT_FOUND");
  const { pinned: _pinned, ...rest } = toRow(row);
  return { ok: true, data: { ...rest, body: String(row.body ?? "") } };
}
export async function listBoardComments(db: LiveDb, postId: string, options: { after?: string | null; afterId?: string | null; limit?: number } = {}): Promise<LiveResult<BoardComment[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.listBoardComments, {
    p_post_id: postId, p_after: options.after ?? null, p_after_id: options.afterId ?? null, p_limit: options.limit ?? BOARD_LIMITS.commentsPage,
  }), (rows) => (rows ?? []).map(toComment));
}

// ── 쓰기(회원) ──
export async function createBoardPost(db: LiveDb, input: { cat: BoardCat; title: string; body: string }, isAdmin = false): Promise<LiveResult<BoardSaved>> {
  const problem = postProblem(input, isAdmin);
  if (problem) return fail(problem);
  if (hasBadWord(input.title, input.body)) return fail("BANNED_WORD");
  return done(await db.rpc<Row>(LIVE_RPC.createBoardPost, { p_cat: input.cat, p_title: input.title.trim(), p_body: input.body.trim() }), toSaved);
}
/** 빈 칸(undefined)은 그대로 둠. */
export async function updateBoardPost(db: LiveDb, postId: string, patch: { cat?: BoardCat; title?: string; body?: string }): Promise<LiveResult<BoardSaved>> {
  if (patch.cat !== undefined && !isCat(patch.cat, true)) return fail("INVALID_INPUT");
  if (patch.title !== undefined && (chars(patch.title.trim()) < BOARD_LIMITS.titleMin || chars(patch.title.trim()) > BOARD_LIMITS.titleMax)) return fail("INVALID_INPUT");
  if (patch.body !== undefined && (chars(patch.body.trim()) < 1 || chars(patch.body.trim()) > BOARD_LIMITS.bodyMax)) return fail("INVALID_INPUT");
  if (hasBadWord(patch.title, patch.body)) return fail("BANNED_WORD");
  return done(await db.rpc<Row>(LIVE_RPC.updateBoardPost, {
    p_post_id: postId, p_cat: patch.cat ?? null, p_title: patch.title?.trim() ?? null, p_body: patch.body?.trim() ?? null,
  }), toSaved);
}
/** 답글: parentId = 댓글이든 답글이든 → 서버가 같은 맨 위 댓글에 붙임(1단). "@닉네임" 은 화면이 본문 앞에 넣음. */
export async function addBoardComment(db: LiveDb, postId: string, body: string, parentId: string | null = null): Promise<LiveResult<BoardSaved & { parentId: string | null }>> {
  const text = body.trim();
  if (chars(text) < 1 || chars(text) > BOARD_LIMITS.commentMax) return fail("INVALID_INPUT");
  if (hasBadWord(text)) return fail("BANNED_WORD");
  return done(await db.rpc<Row>(LIVE_RPC.addBoardComment, { p_post_id: postId, p_body: text, p_parent_id: parentId }), (raw) => ({ ...toSaved(raw), parentId: str(obj(raw).parent_id) }));
}
/** 추천(on=false 취소). 비추천 없음. */
export async function recommendPost(db: LiveDb, postId: string, on = true): Promise<LiveResult<{ recommended: boolean; upCount: number; best: boolean }>> {
  return done(await db.rpc<Row>(LIVE_RPC.recommendPost, { p_post_id: postId, p_on: on }), (raw) => {
    const r = obj(raw);
    return { recommended: r.recommended === true, upCount: num(r.up_count), best: r.best === true };
  });
}
/** 막는 말 미리 보기(목록은 서버에만). field = 걸린 칸. */
export async function boardTextOk(db: LiveDb, title: string | null, body: string | null): Promise<LiveResult<{ ok: boolean; field: "title" | "body" | null }>> {
  return done(await db.rpc<Row>(LIVE_RPC.boardTextOk, { p_title: title, p_body: body }), (raw) => {
    const r = obj(raw);
    return { ok: r.ok === true, field: r.field === "title" || r.field === "body" ? r.field : null };
  });
}

// ── 지금 함수 그대로(지우기 · 신고) — 차단은 api.ts blockUser ──
export async function deleteBoardPost(db: LiveDb, postId: string): Promise<LiveResult<true>> {
  return done(await db.rpc<boolean>(LIVE_RPC.deleteFeedPost, { p_post_id: postId }), () => true as const);
}
export async function deleteBoardComment(db: LiveDb, commentId: string): Promise<LiveResult<true>> {
  return done(await db.rpc<boolean>(LIVE_RPC.deleteFeedComment, { p_comment_id: commentId }), () => true as const);
}
/** 글 · 댓글 신고(서로 다른 3명 → 서버가 저절로 가림 · 신고한 사람에게는 바로 안 보임). */
export async function reportBoard(db: LiveDb, target: "POST" | "COMMENT", id: string, reason: string, details = ""): Promise<LiveResult<{ reportId: string }>> {
  if (reason.trim().length < 2) return { ok: false, error: { code: "INVALID_INPUT", text: "신고 사유 선택" } };
  return done(await db.rpc<string>(LIVE_RPC.reportContent, { next_target_type: target, next_target_id: id, next_reason: reason.trim().slice(0, 100), next_details: details.trim().slice(0, 1000) }),
    (reportId) => ({ reportId: String(reportId) }));
}

// ── ⑳ 러닝인증(20261212190000_v2s_board_cert) ──
/** 카드 오류(CARD_* · ROUTE_* · CERT_RATE_LIMIT)는 화면 글을 BOARD_TEXT 로 · 서버 hint(check.ts 까닭)는 hint 에 그대로. */
function doneCert<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (!result.error) return { ok: true, data: map(result.data as T) };
  const error = toLiveError(result.error)!;
  const code = (Object.keys(BOARD_TEXT) as BoardCode[]).find((key) => key === error.code || error.raw === key);
  if (!code) return { ok: false, error };
  // 인증 스위치 꺼짐 = 게시판 꺼짐과 같은 BOARD_OFF · hint "인증 준비 중"
  return { ok: false, error: { ...error, code, text: code === "BOARD_OFF" && error.hint ? error.hint : BOARD_TEXT[code] } };
}
/** 스위치 board.cert.enabled(말머리 · 쓰기) · board.cert.route(길 모양) — feature_flags 는 손님도 읽음. */
export async function boardCertEnabled(db: LiveDb): Promise<LiveResult<{ cert: boolean; route: boolean }>> {
  return done(await db.query<Row>(LIVE_TABLE.featureFlags, { select: "key,enabled", filters: [{ col: "key", op: "in", value: ["board.cert.enabled", "board.cert.route"] }], limit: 2 }),
    (rows) => ({ cert: (rows ?? []).some((row) => row.key === "board.cert.enabled" && row.enabled === true), route: (rows ?? []).some((row) => row.key === "board.cert.route" && row.enabled === true) }));
}
/** 말머리 목록(서버가 줌 · 러닝인증은 스위치 켜짐일 때만 · 공지 쓰기는 운영만 · 손님은 쓰기 false). */
export async function boardCategories(db: LiveDb): Promise<LiveResult<BoardCategory[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.boardCategories, {}), (rows) => (rows ?? []).map((row) => ({ cat: String(row.cat) as BoardCat, chip: String(row.chip), canWrite: row.can_write === true })));
}
/** 보내기 전 검사(제목 2~60 · 본문 0~2,000 · 본문이 비면 카드 필요 · 카드 4KB). 카드 내용 검사는 lib/runcard checkCard(board: true). */
export function certProblem(input: { title: string; body?: string; card?: unknown }): BoardCode | null {
  const title = input.title.trim().replace(/\s+/g, " ");
  const body = (input.body ?? "").trim();
  const hasCard = input.card !== undefined && input.card !== null;
  if (chars(title) < BOARD_LIMITS.titleMin || chars(title) > BOARD_LIMITS.titleMax || chars(body) > BOARD_LIMITS.bodyMax || (!body && !hasCard)) return "INVALID_INPUT";
  if (hasCard && (typeof input.card !== "object" || Array.isArray(input.card))) return "CARD_INVALID";
  if (hasCard && utf8Bytes(JSON.stringify(input.card)) > BOARD_CERT_LIMITS.cardBytes) return "CARD_TOO_BIG";
  return null;
}
/** 인증 글 올리기. 길 모양은 서버가 스위치 · 나이로 빼고 저장할 수 있음(답 route). 위치 동의가 없으면 ROUTE_CONSENT_REQUIRED(길을 빼고 다시) · faces 에 "route" 없이 길을 보내면 ROUTE_NOT_CHOSEN. */
export async function createBoardCertPost(db: LiveDb, input: { title: string; body?: string; card?: unknown }): Promise<LiveResult<BoardCertSaved>> {
  const problem = certProblem(input);
  if (problem) return fail(problem);
  if (hasBadWord(input.title, input.body)) return fail("BANNED_WORD");
  return doneCert(await db.rpc<Row>(LIVE_RPC.createBoardCertPost, { p_title: input.title.trim(), p_body: (input.body ?? "").trim(), p_card: input.card ?? null }), (raw) => {
    const route = obj(raw).route;
    return { ...toSaved(raw), route: route === "kept" || route === "off" || route === "age" ? route : null };
  });
}
/** 내 인증 글 고치기(제목 · 본문 · 길 모양 빼기). 카드 숫자는 못 고침. 빈 칸(undefined)은 그대로. */
export async function updateBoardCertPost(db: LiveDb, postId: string, patch: { title?: string; body?: string; dropRoute?: boolean }): Promise<LiveResult<BoardSaved>> {
  if (patch.title !== undefined && (chars(patch.title.trim()) < BOARD_LIMITS.titleMin || chars(patch.title.trim()) > BOARD_LIMITS.titleMax)) return fail("INVALID_INPUT");
  if (patch.body !== undefined && chars(patch.body.trim()) > BOARD_LIMITS.bodyMax) return fail("INVALID_INPUT");
  if (hasBadWord(patch.title, patch.body)) return fail("BANNED_WORD");
  return doneCert(await db.rpc<Row>(LIVE_RPC.updateBoardCertPost, {
    p_post_id: postId, p_title: patch.title?.trim() ?? null, p_body: patch.body?.trim() ?? null, p_drop_route: patch.dropRoute === true,
  }), toSaved);
}
/** 내가 올린 길 모양 전부 지우기(스위치 · 제재와 상관없이 됨). */
export async function dropMyBoardRoutes(db: LiveDb): Promise<LiveResult<{ dropped: number }>> {
  return done(await db.rpc<Row>(LIVE_RPC.dropMyBoardRoutes, {}), (raw) => ({ dropped: num(obj(raw).dropped) }));
}
/** 길 모양을 올릴 수 있나: reason = off(스위치) · age(만 19세 미만) · consent(위치 약관 지금 판 동의 없음). */
export async function boardCertRouteOk(db: LiveDb): Promise<LiveResult<{ ok: boolean; reason: "off" | "age" | "consent" | null }>> {
  return done(await db.rpc<Row>(LIVE_RPC.boardCertRouteOk, {}), (raw) => {
    const r = obj(raw);
    return { ok: r.ok === true, reason: r.reason === "off" || r.reason === "age" || r.reason === "consent" ? r.reason : null };
  });
}
