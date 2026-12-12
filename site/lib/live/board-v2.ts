// 대개편 v2 ⑲ 게시판 서버 창구(supabase/migrations/20261212130000_v2s_board.sql). 화면 틀 없이 쓰는 자료 층.
// 약속(이름 · 인자 · 모양 · 오류): 서버 방 work/v2-server/BOARD_API.md. 서버가 다시 검사하므로 여기 검사는 "보내기 전에 미리 막기"용.
// 스위치 board.enabled 가 꺼져 있으면(기본) 서버 함수가 BOARD_OFF → 화면은 메뉴 · 주소에서 게시판을 숨김(boardEnabled 로 먼저 봄).
// 지우기 · 신고 · 차단은 새 함수가 아니라 지금 함수(delete_feed_post · delete_feed_comment · submit_report · blocks)를 그대로 부른다.
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { LIVE_RPC, LIVE_TABLE } from "./api";
import type { LiveResult } from "./types";

type Row = Record<string, unknown>;

/** 말머리 5(쓰기 칩 순서) + 공지(운영만 · 목록 맨 위 2개까지). */
export const BOARD_CATS = ["질문", "잡담", "훈련", "장비", "대회"] as const;
export type BoardCat = (typeof BOARD_CATS)[number] | "공지";
export type BoardTab = "latest" | "best";

/** 서버와 같은 한도(runningbom_private.board_limit · 62-6). 베스트 문턱 N 은 스위치 board.best_min_up(기본 5) — 화면은 쓰지 않음. */
export const BOARD_LIMITS = {
  titleMin: 2, titleMax: 60, bodyMax: 2000, commentMax: 500, searchMin: 2, searchMax: 40, page: 20, pageMax: 50, commentsPage: 50,
  postPerMin: 1, postPerDay: 10, newPostPerDay: 2, newCommentPerDay: 20, commentPerMin: 10, recommendPerMin: 20, newDays: 7,
} as const;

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
};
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

function toRow(row: Row): BoardRow {
  return {
    id: String(row.id), cat: String(row.cat) as BoardCat, title: String(row.title ?? ""),
    authorId: str(row.author_id), authorNickname: str(row.author_nickname), authorColor: str(row.author_color), authorLevel: num(row.author_level, 1),
    createdAt: String(row.created_at), editedAt: str(row.edited_at), upCount: num(row.up_count), commentCount: num(row.comment_count), bestAt: str(row.best_at),
    pinned: row.pinned === true, recommended: row.recommended === true, mine: row.mine === true, linkOk: row.link_ok === true,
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
  if (options.cat && !isCat(options.cat, true)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row[]>(LIVE_RPC.listBoard, {
    p_cat: options.cat ?? null, p_tab: options.tab ?? "latest", p_before: options.cursor?.before ?? null, p_before_id: options.cursor?.beforeId ?? null,
    p_limit: options.limit ?? BOARD_LIMITS.page,
  }), (rows) => (rows ?? []).map(toRow));
}
export async function searchBoard(db: LiveDb, query: string, options: { cat?: BoardCat | null; cursor?: BoardCursor | null; limit?: number } = {}): Promise<LiveResult<BoardRow[]>> {
  const q = query.trim().replace(/\s+/g, " ");
  if (chars(q) < BOARD_LIMITS.searchMin) return fail("SEARCH_TOO_SHORT");
  if (chars(q) > BOARD_LIMITS.searchMax) return fail("INVALID_INPUT");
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
  return done(await db.rpc<Row>(LIVE_RPC.createBoardPost, { p_cat: input.cat, p_title: input.title.trim(), p_body: input.body.trim() }), toSaved);
}
/** 빈 칸(undefined)은 그대로 둠. */
export async function updateBoardPost(db: LiveDb, postId: string, patch: { cat?: BoardCat; title?: string; body?: string }): Promise<LiveResult<BoardSaved>> {
  if (patch.cat !== undefined && !isCat(patch.cat, true)) return fail("INVALID_INPUT");
  if (patch.title !== undefined && (chars(patch.title.trim()) < BOARD_LIMITS.titleMin || chars(patch.title.trim()) > BOARD_LIMITS.titleMax)) return fail("INVALID_INPUT");
  if (patch.body !== undefined && (chars(patch.body.trim()) < 1 || chars(patch.body.trim()) > BOARD_LIMITS.bodyMax)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.updateBoardPost, {
    p_post_id: postId, p_cat: patch.cat ?? null, p_title: patch.title?.trim() ?? null, p_body: patch.body?.trim() ?? null,
  }), toSaved);
}
/** 답글: parentId = 댓글이든 답글이든 → 서버가 같은 맨 위 댓글에 붙임(1단). "@닉네임" 은 화면이 본문 앞에 넣음. */
export async function addBoardComment(db: LiveDb, postId: string, body: string, parentId: string | null = null): Promise<LiveResult<BoardSaved & { parentId: string | null }>> {
  const text = body.trim();
  if (chars(text) < 1 || chars(text) > BOARD_LIMITS.commentMax) return fail("INVALID_INPUT");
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
