// ⑲ 게시판 화면이 부르는 한 곳(19-B1). 서버 이름 · 인자 · 모양은 board-v2.ts(서버 방 19-S1, BOARD_API.md)가 정하고, 화면은 이 파일만 부른다.
// 여기에 더한 것: 스위치 두 겹(사이트 설정 + 서버 board.enabled) · 소통 규칙 동의 한 번 · 말머리 색 · 시간 글 · 링크 조각 · 오류 한 줄.
import { COMMUNITY_RULES, LIVE_RPC } from "./api";
import type { LiveDb } from "./db";
import type { LiveError } from "./errors";
import { boardCategories, boardEnabled, BOARD_CATS, BOARD_CERT_CAT, BOARD_CERT_CHIP, BOARD_TEXT, type BoardCat, type BoardCategory } from "./board-v2";
import { BOARD_SITE_OFF } from "./board-site";

export * from "./board-v2";
export { BOARD_MENU, BOARD_SITE_OFF } from "./board-site";
/** 차단 · 사람 신고는 지금 함수 그대로(blocks · submit_report). */
export { blockUser, reportUser } from "./api";

/** 게시판을 열어도 되나: 사이트 설정이 꺼지지 않았고 · 서버 창구가 있고 · 서버 스위치가 켜짐. 하나라도 아니면 false(가짜 동작 없음). */
export async function boardOn(db: LiveDb | null | undefined, siteOff = BOARD_SITE_OFF): Promise<boolean> {
  if (siteOff || !db) return false;
  try {
    const result = await boardEnabled(db);
    return result.ok && result.data === true;
  } catch {
    return false;
  }
}

/** 처음 글 · 댓글을 쓸 때 소통 규칙 동의(서버 RULES_REQUIRED 뒤 한 번). 지금 COMMUNITY_RULES 동의 그대로. */
export async function agreeBoardRules(db: LiveDb): Promise<boolean> {
  const result = await db.rpc(LIVE_RPC.recordConsent, { next_consent_type: COMMUNITY_RULES.type, next_consent_version: COMMUNITY_RULES.version, next_action: "ACCEPTED" });
  return !result.error;
}

/** 말머리 색(62-14): 질문 파랑 · 잡담 초록 · 훈련 코랄 · 장비 보라 · 대회 주황 · 공지 남색. 금색은 베스트 딱지에만. */
export const BOARD_CAT_TONE: Record<Exclude<BoardCat, typeof BOARD_CERT_CAT>, "blue" | "green" | "coral" | "purple" | "orange" | "navy"> = {
  질문: "blue", 잡담: "green", 훈련: "coral", 장비: "purple", 대회: "orange", 공지: "navy",
};
/** 목록 칩(전체 + 말머리 5). */
export const BOARD_FILTERS = ["전체", ...BOARD_CATS] as const;
export type BoardFilter = (typeof BOARD_FILTERS)[number] | typeof BOARD_CERT_CAT;

// ── ⑳ 인증 말머리(20-B1) — 칩은 서버 말머리 목록(board_categories)이 정함. 러닝인증은 board.cert.enabled 켜짐일 때만 와요. ──
/** 말머리 색 · 칩 글: 러닝인증 = 청록 "인증"(두 글자 줄 맞춤), 나머지는 BOARD_CAT_TONE. */
export function boardCatTone(cat: BoardCat): string {
  return cat === BOARD_CERT_CAT ? "teal" : BOARD_CAT_TONE[cat];
}
export function boardCatLabel(cat: BoardCat): string {
  return cat === BOARD_CERT_CAT ? BOARD_CERT_CHIP : cat;
}
/** 서버 말머리 목록을 읽어요. 함수가 없으면(인증 서버 전) · 오류면 null → 화면은 말머리 5 그대로. */
export async function boardCats(db: LiveDb | null | undefined): Promise<BoardCategory[] | null> {
  if (!db) return null;
  try {
    const result = await boardCategories(db);
    return result.ok && result.data.length > 0 ? result.data : null;
  } catch {
    return null;
  }
}
/** 목록 칩: 전체 + 서버 말머리(공지 빼고 · 서버 차례). 서버 목록이 없으면 말머리 5. */
export function boardFilterList(cats: readonly BoardCategory[] | null): BoardFilter[] {
  if (!cats) return [...BOARD_FILTERS];
  const known = cats.map((row) => row.cat).filter((cat): cat is Exclude<BoardCat, "공지"> => cat === BOARD_CERT_CAT || (BOARD_CATS as readonly string[]).includes(cat));
  return ["전체", ...known];
}
/** 글쓰기 칩: 서버가 쓰기 됨(can_write)이라 한 말머리(공지 빼고). 서버 목록이 없으면 말머리 5. */
export function boardWriteCats(cats: readonly BoardCategory[] | null): BoardCat[] {
  if (!cats) return [...BOARD_CATS];
  return cats.filter((row) => row.canWrite && row.cat !== "공지" && (row.cat === BOARD_CERT_CAT || (BOARD_CATS as readonly string[]).includes(row.cat))).map((row) => row.cat);
}
/** 인증이 켜졌나 = 서버 말머리 목록에 러닝인증이 있음(board.cert.enabled). */
export const certOn = (cats: readonly BoardCategory[] | null) => Boolean(cats?.some((row) => row.cat === BOARD_CERT_CAT));

/** 목록 시간: 방금 · 12분 전 · 3시간 전(오늘) · 12.12(그 전, 한국 날짜). */
export function boardAgo(iso: string, now = Date.now()): string {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return "";
  const ms = now - at;
  if (ms < 60_000) return "방금";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}분 전`;
  const KST = 9 * 3_600_000;
  const day = (value: number) => Math.floor((value + KST) / 86_400_000);
  if (day(at) === day(now)) return `${Math.floor(ms / 3_600_000)}시간 전`;
  const d = new Date(at + KST);
  return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`;
}

export type TextPart = { text: string; href?: string };
/** 본문 → 글 · 링크 조각. linkOk = false(가입 7일 안 글쓴이)면 링크도 글자로만. http(s) 만 링크. */
export function linkParts(text: string, linkOk: boolean): TextPart[] {
  if (!linkOk) return [{ text }];
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    const url = match[0].replace(/[.,!?)\]]+$/, "");
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: url, href: url });
    last = start + url.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.length ? parts : [{ text }];
}

/** 화면에 쓰는 오류 한 줄. 새 계정 한도는 62-6 표 그대로(하루 글 2 · 댓글 20). */
export function boardErrorText(error: LiveError, what: "post" | "comment" | "recommend" | "read" = "read"): string {
  if (error.code === "NEW_ACCOUNT_LIMIT") return what === "comment" ? "가입 7일 안 · 하루 댓글 20개" : "가입 7일 안 · 하루 글 2개";
  if (error.code === "POST_RATE_LIMIT" && error.hint) return error.hint;
  if (error.code === "NOT_FOUND") return what === "comment" ? "댓글 없음" : BOARD_TEXT.NOT_FOUND;
  return (BOARD_TEXT as Record<string, string>)[error.code] ?? error.text;
}

/** 쓰던 글(기기에 저절로 남김). */
export const BOARD_DRAFT_KEY = "robom:board-draft";
export type BoardDraft = { cat: BoardCat | null; title: string; body: string; at: number };
/* 인증 글 초안(카드)은 lib/board/cert.ts 의 robom:cert-draft — 이 쓰던 글과 따로 둬요. */
export function readDraft(raw: string | null): BoardDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<BoardDraft>;
    const cat = (BOARD_CATS as readonly string[]).includes(String(value.cat)) ? (value.cat as BoardCat) : null;
    const title = typeof value.title === "string" ? value.title : "";
    const body = typeof value.body === "string" ? value.body : "";
    return title || body || cat ? { cat, title, body, at: Number(value.at) || 0 } : null;
  } catch {
    return null;
  }
}

/** 글 주소(정적 사이트 — 글 id 는 ?id= 로, 톡방 ?room= 과 같은 방식). */
export const boardPostHref = (id: string) => `/board/post/?id=${encodeURIComponent(id)}`;
export const boardEditHref = (id: string) => `/board/write/?id=${encodeURIComponent(id)}`;
