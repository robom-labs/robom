// 운영 화면(/admin/) 서버 함수. 모두 서버가 is_admin() 을 다시 확인한다(v24_meet_admin · v24_meet_safety 의 admin_* RPC).
// 화면은 관리자 확인(is_admin)이 참일 때만 그린다. 비밀 열쇠는 쓰지 않는다(로그인한 관리자 세션 그대로).
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import type { LiveResult } from "./types";

export const ADMIN_RPC = {
  isAdmin: "is_admin",
  placeRequests: "admin_list_place_requests",
  approvePlace: "admin_approve_place_request",
  rejectPlace: "admin_reject_place_request",
  reports: "admin_report_queue",
  decideReport: "admin_decide_report",
  sanctions: "admin_list_sanctions",
  liftSanction: "admin_lift_sanction",
  decideAppeal: "admin_decide_appeal",
  setLimit: "admin_set_plan_limit",
  setFlag: "admin_set_flag",
  uiErrors: "admin_list_ui_errors",
  space: "admin_space",
} as const;

type Row = Record<string, unknown>;
const fail = (error: LiveError): { ok: false; error: LiveError } => ({ ok: false, error });
const invalid = (text: string) => fail({ code: "INVALID_INPUT", text });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return fail(toLiveError(result.error)!);
  return { ok: true, data: map(result.data as T) };
}
const str = (value: unknown) => (value === null || value === undefined ? null : String(value));
const num = (value: unknown, fallback = 0) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? fallback : Number(value));
const nullableNum = (value: unknown) => (value === null || value === undefined || value === "" ? null : Number(value));

/** 지금 로그인한 사람이 운영자인가(서버 is_admin()). 오류면 아니오. */
export async function checkAdmin(db: LiveDb): Promise<boolean> {
  const result = await db.rpc<boolean>(ADMIN_RPC.isAdmin);
  return !result.error && result.data === true;
}

// ── 장소 요청 ──
export type PlaceRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
export type AdminPlaceRequest = {
  id: string; name: string; category: string; lat: number; lon: number; regionCode: string | null; note: string; sourceUrl: string | null;
  status: PlaceRequestStatus; userId: string; nickname: string; userPending: number; createdAt: string; decidedAt: string | null; decisionNote: string | null;
};
export async function listPlaceRequests(db: LiveDb, status: PlaceRequestStatus = "PENDING"): Promise<LiveResult<AdminPlaceRequest[]>> {
  return done(await db.rpc<Row[]>(ADMIN_RPC.placeRequests, { p_status: status, p_limit: 100 }), (rows) =>
    (rows ?? []).map((row) => ({
      id: String(row.id), name: String(row.name), category: String(row.category), lat: num(row.lat), lon: num(row.lon), regionCode: str(row.region_code),
      note: String(row.note ?? ""), sourceUrl: str(row.source_url), status: (row.status as PlaceRequestStatus) ?? "PENDING", userId: String(row.user_id),
      nickname: String(row.nickname ?? "러너"), userPending: num(row.user_pending), createdAt: String(row.created_at), decidedAt: str(row.decided_at), decisionNote: str(row.decision_note),
    })));
}
/** 서버 meet_place_categories 와 같은 종류(사이트 이름). 역 출구·광장은 운영자만 고름. */
export const ADMIN_PLACE_CATEGORIES: { key: string; label: string }[] = [
  { key: "park", label: "공원" }, { key: "riverside", label: "강변" }, { key: "lake", label: "호수" }, { key: "track", label: "운동장" },
  { key: "trail", label: "둘레길" }, { key: "hill", label: "언덕" }, { key: "beach", label: "해변" }, { key: "indoor", label: "실내" },
  { key: "station_exit", label: "역 출구" }, { key: "plaza", label: "광장" },
];
export const categoryLabel = (key: string) => ADMIN_PLACE_CATEGORIES.find((item) => item.key === key)?.label ?? key;
/** 좌표 검사(서버와 같음: 위도 33~39 · 경도 124~132). */
export const coordProblem = (lat: number, lon: number) => (!(lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132) ? "좌표 확인 · 위도 33~39 · 경도 124~132" : null);

export async function approvePlaceRequest(db: LiveDb, id: string, input: { name: string; category: string; lat: number; lon: number; note?: string }): Promise<LiveResult<{ placeId: string }>> {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 60) return invalid("장소 이름 2~60자");
  const coord = coordProblem(input.lat, input.lon);
  if (coord) return invalid(coord);
  return done(await db.rpc<string>(ADMIN_RPC.approvePlace, { p_request_id: id, p_name: name, p_category: input.category, p_lat: input.lat, p_lon: input.lon, p_note: input.note?.trim() || null }), (placeId) => ({ placeId: String(placeId) }));
}
export const REJECT_REASONS = ["공공장소 아님", "위치 확인 불가", "이미 있음", "연락처·주소 포함"] as const;
export async function rejectPlaceRequest(db: LiveDb, id: string, reason: string): Promise<LiveResult<true>> {
  const text = reason.trim();
  if (text.length < 2 || text.length > 200) return fail({ code: "REASON_REQUIRED", text: "거절 사유 필요" });
  return done(await db.rpc(ADMIN_RPC.rejectPlace, { p_request_id: id, p_reason: text }), () => true as const);
}

// ── 신고함 ──
export type ReportTargetType = "CHAT" | "CHAT_ROOM" | "MEETUP" | "ROOM_ACTION" | "PROFILE" | "POST" | "COMMENT" | "CREW";
export type AdminReport = {
  targetType: ReportTargetType; targetId: string; reason: string; priority: number; reportCount: number; createdAt: string;
  roomId: string | null; roomTitle: string | null; targetUserId: string | null; targetNickname: string | null; preview: string; status: string;
};
export async function listReports(db: LiveDb): Promise<LiveResult<AdminReport[]>> {
  return done(await db.rpc<Row[]>(ADMIN_RPC.reports, { p_limit: 200 }), (rows) =>
    (rows ?? []).map((row) => ({
      targetType: String(row.target_type) as ReportTargetType, targetId: String(row.target_id), reason: String(row.reason ?? ""), priority: num(row.priority), reportCount: num(row.report_count),
      createdAt: String(row.created_at), roomId: str(row.room_id), roomTitle: str(row.room_title), targetUserId: str(row.target_user_id), targetNickname: str(row.target_nickname),
      preview: String(row.preview ?? ""), status: String(row.status ?? "OPEN"),
    })));
}
export const REPORT_TYPE_LABEL: Record<string, string> = { CHAT: "톡", CHAT_ROOM: "방 소개", MEETUP: "정모 글", ROOM_ACTION: "방장 행동", PROFILE: "사람", POST: "글", COMMENT: "댓글", CREW: "크루" };
export type Severity = "light" | "heavy" | "severe";
export const SEVERITIES: { key: Severity; label: string; delta: string }[] = [
  { key: "light", label: "가벼움", delta: "−1.0°" },
  { key: "heavy", label: "무거움", delta: "−2.0°" },
  { key: "severe", label: "아주 무거움", delta: "−5.0° · 제재" },
];
/** 제재 단계: null = 안 함(아주 무거움은 서버가 최소 7일). */
export const SANCTION_STAGES: { stage: number | null; label: string }[] = [
  { stage: null, label: "안 함" }, { stage: 0, label: "경고" }, { stage: 1, label: "1일" }, { stage: 2, label: "3일" }, { stage: 3, label: "7일" }, { stage: 4, label: "30일" }, { stage: 5, label: "영구" },
];
export async function decideReport(db: LiveDb, input: { targetType: ReportTargetType; targetId: string; confirm: boolean; severity?: Severity | null; stage?: number | null; note?: string; revokeLeader?: boolean }): Promise<LiveResult<{ decision: string; sanctionId: string | null; newLeader: string | null }>> {
  if (input.confirm && !input.severity) return fail({ code: "SEVERITY_REQUIRED", text: "확정 세기 선택" });
  return done(
    await db.rpc<Row>(ADMIN_RPC.decideReport, {
      p_target_type: input.targetType, p_target_id: input.targetId, p_confirm: input.confirm, p_severity: input.confirm ? input.severity : null,
      p_stage: input.confirm ? input.stage ?? null : null, p_note: input.note?.trim() || null, p_revoke_leader: Boolean(input.revokeLeader),
    }),
    (raw) => ({ decision: String(raw?.decision ?? (input.confirm ? "ACTIONED" : "DISMISSED")), sanctionId: str(raw?.sanction_id), newLeader: str(raw?.new_leader) }),
  );
}

// ── 제재 ──
export type AdminSanction = {
  id: string; userId: string; nickname: string; stage: number; reason: string; startsAt: string; endsAt: string | null; liftedAt: string | null; liftReason: string | null;
  appealId: string | null; appealStatus: string | null; appealBody: string | null;
};
export async function listSanctions(db: LiveDb, activeOnly = true): Promise<LiveResult<AdminSanction[]>> {
  return done(await db.rpc<Row[]>(ADMIN_RPC.sanctions, { p_active_only: activeOnly, p_limit: 200 }), (rows) =>
    (rows ?? []).map((row) => ({
      id: String(row.id), userId: String(row.user_id), nickname: String(row.nickname ?? "러너"), stage: num(row.stage), reason: String(row.reason ?? ""), startsAt: String(row.starts_at),
      endsAt: str(row.ends_at), liftedAt: str(row.lifted_at), liftReason: str(row.lift_reason), appealId: str(row.appeal_id), appealStatus: str(row.appeal_status), appealBody: str(row.appeal_body),
    })));
}
export const STAGE_LABEL = ["경고", "1일", "3일", "7일", "30일", "영구"];
export async function liftSanction(db: LiveDb, id: string, reason: string): Promise<LiveResult<true>> {
  return done(await db.rpc(ADMIN_RPC.liftSanction, { p_sanction_id: id, p_reason: reason.trim() || "admin" }), () => true as const);
}
export async function decideAppeal(db: LiveDb, appealId: string, accept: boolean, note?: string): Promise<LiveResult<true>> {
  return done(await db.rpc(ADMIN_RPC.decideAppeal, { p_appeal_id: appealId, p_accept: accept, p_note: note?.trim() || null }), () => true as const);
}

// ── 한도 · 스위치 ──
export type PlanLimit = { key: string; label: string; free: number | null; pass: number | null };
export async function listPlanLimits(db: LiveDb): Promise<LiveResult<PlanLimit[]>> {
  return done(await db.query<Row>("plan_limits", { select: "key,label,free_limit,pass_limit", order: { col: "key", ascending: true }, limit: 50 }), (rows) =>
    (rows ?? []).map((row) => ({ key: String(row.key), label: String(row.label ?? row.key), free: nullableNum(row.free_limit), pass: nullableNum(row.pass_limit) })));
}
export async function setPlanLimit(db: LiveDb, key: string, free: number | null, pass: number | null): Promise<LiveResult<true>> {
  for (const value of [free, pass]) if (value !== null && (!Number.isInteger(value) || value < 0 || value > 10_000)) return invalid("0~10000 또는 무제한");
  return done(await db.rpc(ADMIN_RPC.setLimit, { p_key: key, p_free: free, p_pass: pass }), () => true as const);
}
export const MEET_FLAGS: { key: string; title: string; detail: string }[] = [
  { key: "crew.create_conditions", title: "크루방 만들기 조건", detail: "가입 14일 · Lv.5 또는 기록 10번 · 37.0° · 90일 제재 없음" },
  { key: "meet.create_min_temp", title: "정모 열기 온도", detail: "러닝 온도 38.0°부터" },
  { key: "talk.reply", title: "톡 답장", detail: "방침 시행일부터" },
  { key: "talk.photo", title: "톡 사진", detail: "방침 시행일부터 · 지우는 일꾼을 먼저" },
  { key: "talk.poll", title: "톡 투표", detail: "방침 시행일부터" },
  { key: "talk.place", title: "톡 장소", detail: "방침 시행일부터" },
  { key: "meet.edit", title: "정모 고치기", detail: "방침 시행일부터" },
  { key: "meet.seat_alert", title: "정모 자리 알림", detail: "방침 시행일부터" },
  { key: "friend.on", title: "친구", detail: "방침 시행일부터" },
  { key: "ops.ui_errors", title: "화면 오류 받기", detail: "방침 시행일부터" },
  { key: "notify.app_push_enqueue", title: "폰 알림 쌓기", detail: "방침 시행일부터 · 보내는 일꾼을 먼저" },
  { key: "talk.kick_hide", title: "광고로 내보낼 때 쓴 말도 가리기", detail: "방침 시행일부터" },
  { key: "meet.legacy_rooms_enforce", title: "옛 앱 방 규칙", detail: "daily · races · shoes 에도 19세 · 멤버 · 3명" },
];
export async function listMeetFlags(db: LiveDb): Promise<LiveResult<Record<string, boolean>>> {
  return done(await db.query<Row>("feature_flags", { select: "key,enabled", filters: [{ col: "key", op: "in", value: MEET_FLAGS.map((flag) => flag.key) }] }), (rows) =>
    Object.fromEntries((rows ?? []).map((row) => [String(row.key), row.enabled === true])));
}
export async function setMeetFlag(db: LiveDb, key: string, enabled: boolean): Promise<LiveResult<true>> {
  if (!MEET_FLAGS.some((flag) => flag.key === key)) return invalid("모르는 스위치");
  return done(await db.rpc(ADMIN_RPC.setFlag, { p_key: key, p_enabled: enabled }), () => true as const);
}

// ── 화면 오류(20261227093000). 서버에 아직 없으면 오류로 돌아오고 화면은 칸을 숨긴다. ──
export type AdminUiError = { kind: string; place: string; screen: string; build: string; device: string; n: number; days: number; lastAt: string };
export async function listUiErrors(db: LiveDb, days = 7): Promise<LiveResult<AdminUiError[]>> {
  return done(await db.rpc<Row[]>(ADMIN_RPC.uiErrors, { p_days: days }), (rows) => (rows ?? []).map((row) => ({
    kind: String(row.kind), place: String(row.place), screen: String(row.screen), build: String(row.build), device: String(row.device), n: num(row.n), days: num(row.days), lastAt: String(row.last_at),
  })));
}

/** 사진 저장과 DB 가 찬 만큼(바이트). 무료 한도는 사진 1GB, DB 500MB: https://supabase.com/pricing (2026-12-27 확인). */
export type AdminSpace = { files: number; photo: number; db: number };
export const SPACE_LIMIT = { photo: 1024 ** 3, db: 500 * 1024 ** 2 } as const;
export async function adminSpace(db: LiveDb): Promise<LiveResult<AdminSpace>> {
  return done(await db.rpc<Row>(ADMIN_RPC.space, {}), (row) => ({ files: num(row?.files), photo: num(row?.photo), db: num(row?.db) }));
}
