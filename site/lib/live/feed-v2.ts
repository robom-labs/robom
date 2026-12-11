// 대개편 v2 — 피드 2차 서버 창구(20261211100000_v2s_feed2.sql). 화면 틀 없이 쓰는 자료 층.
// 1차 피드 창구(meet-v2.ts 의 listFeed · createFeedPost …)는 그대로 두고, 2차에 더해진 것만 여기:
//   목록 2판(사진 · 기록 id · 저절로 표시 · 내가 신고한 글 빠짐) · 사진 1장 붙이기/떼기 · "달린 기록 저절로 올리기" 설정 · 글 신고.
// 서버 이름은 api.ts 의 LIVE_RPC 한곳. 범위 · 오류 코드 · 한 줄은 서버와 같게(tests/feed-v2.test.mjs 가 migration 과 맞춰 봄).
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { LIVE_RPC } from "./api";
import { FEED_PAGE_MAX, FEED_REGIONS, toFeedPost, type FeedCursor, type FeedPost, type FeedScope } from "./meet-v2";
import type { LiveResult } from "./types";

type Row = Record<string, unknown>;
const fail = (code: string, text: string): { ok: false; error: LiveError } => ({ ok: false, error: { code, text } });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return { ok: false, error: toLiveError(result.error)! };
  return { ok: true, data: map(result.data as T) };
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── 목록 2판 ──────────────────────────────────────────────────────────────────────────────────────

export type FeedPhoto = { objectPath: string; width: number; height: number; alt: string };
export type FeedPostV2 = FeedPost & {
  /** 내 글에서만(남의 글은 null). */
  activityId: string | null;
  /** 달린 기록이 저절로 올라온 글. */
  autoPosted: boolean;
  photo: FeedPhoto | null;
};

export function toFeedPhoto(raw: unknown): FeedPhoto | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Row;
  if (typeof p.object_path !== "string" || !p.object_path) return null;
  return { objectPath: p.object_path, width: Number(p.width) || 0, height: Number(p.height) || 0, alt: typeof p.alt === "string" ? p.alt : "" };
}
export function toFeedPostV2(row: Row): FeedPostV2 {
  return { ...toFeedPost(row), activityId: typeof row.activity_id === "string" ? row.activity_id : null, autoPosted: row.auto_posted === true, photo: toFeedPhoto(row.photo) };
}

/** 피드 한 쪽(2판). 인자 · 쪽 나누기는 1차 listFeed 와 같음. */
export async function listFeedV2(db: LiveDb, options: { scope?: FeedScope; region?: string | null; cursor?: FeedCursor | null; limit?: number } = {}): Promise<LiveResult<{ posts: FeedPostV2[]; next: FeedCursor | null }>> {
  const scope = options.scope ?? "all";
  if (scope === "region" && !options.region) return fail("INVALID_INPUT", "보기 확인");
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 20), 1), FEED_PAGE_MAX);
  return done(await db.rpc<Row[]>(LIVE_RPC.listFeed2, {
    p_scope: scope, p_region: scope === "region" ? options.region : null,
    p_before: options.cursor?.before ?? null, p_before_id: options.cursor?.beforeId ?? null, p_limit: limit,
  }), (rows) => {
    const posts = (rows ?? []).map(toFeedPostV2);
    const last = posts.at(-1);
    return { posts, next: posts.length === limit && last ? { before: last.createdAt, beforeId: last.id } : null };
  });
}

// ── 사진 1장 ──────────────────────────────────────────────────────────────────────────────────────

/** 서버 attach_feed_photo · 버킷 runningbom-posts(20261020120444) 와 같은 값. */
export const FEED_PHOTO_LIMITS = { bucket: "runningbom-posts", mime: "image/jpeg", maxBytes: 3_145_728, maxSide: 2048, altMax: 200, attachWithinMin: 60 } as const;
export const FEED_PHOTO_TEXT = {
  FEED_PHOTO_INVALID: "사진 JPEG · 3MB · 2048px 까지",
  FEED_PHOTO_ONE: "사진은 글마다 1장",
  FEED_PHOTO_LATE: "사진은 글을 올린 뒤 1시간 안에",
  FEED_PHOTO_NOT_UPLOADED: "사진 올리기를 다시",
} as const;

/** 올릴 경로 '<내 id>/<글 id>/<새 uuid>.jpg'(Storage 정책 · 서버 검사와 같은 꼴). 틀리면 null. */
export function feedPhotoPath(userId: string, postId: string, fileId: string): string | null {
  const [u, p, f] = [userId, postId, fileId].map((v) => String(v ?? "").toLowerCase());
  if (![u, p, f].every((v) => UUID.test(v))) return null;
  return `${u}/${p}/${f}.jpg`;
}

export type FeedPhotoFile = { type: string; size: number; width: number; height: number };
/** 올리기 전에 같은 한 줄로 막기(화면이 JPEG 로 줄인 뒤 부름). */
export function feedPhotoProblem(file: FeedPhotoFile, alt = ""): LiveError | null {
  const okSide = (n: number) => Number.isInteger(n) && n >= 1 && n <= FEED_PHOTO_LIMITS.maxSide;
  if (file.type !== FEED_PHOTO_LIMITS.mime || !Number.isInteger(file.size) || file.size < 1 || file.size > FEED_PHOTO_LIMITS.maxBytes
      || !okSide(file.width) || !okSide(file.height) || [...String(alt).trim()].length > FEED_PHOTO_LIMITS.altMax) {
    return { code: "FEED_PHOTO_INVALID", text: FEED_PHOTO_TEXT.FEED_PHOTO_INVALID };
  }
  return null;
}
/** 긴 변을 2048px 안으로 줄인 크기(화면이 캔버스로 다시 그릴 때). */
export function fitFeedPhoto(width: number, height: number): { width: number; height: number } {
  const side = Math.max(width, height);
  if (!(side > 0)) return { width: 0, height: 0 };
  if (side <= FEED_PHOTO_LIMITS.maxSide) return { width: Math.round(width), height: Math.round(height) };
  const k = FEED_PHOTO_LIMITS.maxSide / side;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

export type AttachFeedPhotoInput = { postId: string; objectPath: string; width: number; height: number; byteSize: number; alt?: string };
/** ③ 올린 파일을 글에 붙임(글마다 1장 · 글 올린 뒤 1시간 안). */
export async function attachFeedPhoto(db: LiveDb, input: AttachFeedPhotoInput): Promise<LiveResult<{ id: string; objectPath: string }>> {
  const problem = feedPhotoProblem({ type: FEED_PHOTO_LIMITS.mime, size: input.byteSize, width: input.width, height: input.height }, input.alt ?? "");
  if (problem) return { ok: false, error: problem };
  if (!UUID.test(input.postId) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/.test(input.objectPath) || input.objectPath.split("/")[1] !== input.postId.toLowerCase()) {
    return fail("FEED_PHOTO_INVALID", FEED_PHOTO_TEXT.FEED_PHOTO_INVALID);
  }
  return done(await db.rpc<Row>(LIVE_RPC.attachFeedPhoto, {
    p_post_id: input.postId, p_object_path: input.objectPath, p_width: input.width, p_height: input.height, p_byte_size: input.byteSize, p_alt: (input.alt ?? "").trim(),
  }), (raw) => ({ id: String(raw?.id), objectPath: String(raw?.object_path ?? input.objectPath) }));
}
/** 사진 떼기 → 지운 경로(화면이 Storage 파일도 지움). */
export async function removeFeedPhoto(db: LiveDb, postId: string): Promise<LiveResult<string[]>> {
  return done(await db.rpc<Row>(LIVE_RPC.removeFeedPhoto, { p_post_id: postId }),
    (raw) => (Array.isArray(raw?.removed) ? (raw.removed as unknown[]).map(String) : []));
}

// ── 달린 기록 저절로 올리기(설정 · 기본 꺼짐) ─────────────────────────────────────────────────────

export type FeedPrefs = { autoPostRuns: boolean; autoRegion: string | null; switchOn: boolean };
const toFeedPrefs = (raw: Row | null): FeedPrefs => ({
  autoPostRuns: raw?.auto_post_runs === true, autoRegion: typeof raw?.auto_region === "string" ? raw.auto_region : null, switchOn: raw?.switch_on === true,
});
export async function getFeedPrefs(db: LiveDb): Promise<LiveResult<FeedPrefs>> {
  return done(await db.rpc<Row>(LIVE_RPC.feedPrefs), toFeedPrefs);
}
/** undefined = 그대로. autoRegion null = 지역 비움. */
export async function setFeedPrefs(db: LiveDb, change: { autoPostRuns?: boolean; autoRegion?: string | null }): Promise<LiveResult<FeedPrefs>> {
  if (change.autoRegion && !(FEED_REGIONS as readonly string[]).includes(change.autoRegion)) return fail("INVALID_INPUT", "지역 확인");
  return done(await db.rpc<Row>(LIVE_RPC.setFeedPrefs, {
    p_auto_post_runs: change.autoPostRuns ?? null,
    p_auto_region: change.autoRegion === undefined ? null : change.autoRegion ?? "",
  }), toFeedPrefs);
}

// ── 글 · 댓글 신고(옛 submit_report 그대로 · 서로 다른 3명이면 서버가 가림) ─────────────────────────

export const FEED_REPORT_REASONS = ["광고", "욕설·괴롭힘", "연락처·개인정보", "거짓 정보", "그 밖의 문제"] as const;
export async function reportFeed(db: LiveDb, target: { type: "POST" | "COMMENT"; id: string }, reason: string, details = ""): Promise<LiveResult<string>> {
  const why = String(reason ?? "").trim();
  if ([...why].length < 2 || [...why].length > 100 || [...details].length > 1000 || !UUID.test(target.id)) return fail("INVALID_INPUT", "신고 이유 2~100자");
  return done(await db.rpc<string>(LIVE_RPC.reportContent, { next_target_type: target.type, next_target_id: target.id, next_reason: why, next_details: details.trim() }), (id) => String(id));
}
