// 로봄 서버 자료 함수(모임·톡방·정모·온도·방장·신고·이의 신청·가입 상태·내 목표).
// 서버 함수는 저장소 supabase/migrations 가 만든다(v24_* · 대개편 13의 ov13_*).
// 쓰기는 모두 RPC(서버가 19세·3명·한도·가림·제재를 다시 확인). 직접 쓰는 표는 신고(chat_reports)·차단(blocks)뿐.
// 함수마다 { ok, data } 또는 { ok:false, error:{ code, text } } — text 는 화면에 그대로 쓰는 명사형 한 줄.
import { raceIdNow } from "../race-moved";
import { BAD_WORD_TEXT, hasBadWord } from "./bad-words";
import type { DbResult, Filter, LiveDb } from "./db";
import { ERROR_TEXT, toLiveError, type LiveError } from "./errors";
import { cleanNickname, nicknameRuleProblem, type NicknameVerdict } from "./nickname";
import type {
  CreateMeetupInput, KickReason, LiveMeetPlace, LiveMeetup, LiveMember, LiveMessage, LiveResult, LiveRoom, LiveSticker, MeetEligibility,
  MeetupMember, MeetupStatus, MuteDuration, MyMeetupStatus, MyRoom, MySanction, PraiseCategory, QuizAnswers, RoomActionReportReason, RoomEvent,
  RoomKind, RoomRole, RoomStatus, SentMessage, TempLine, LiveNotification, RoomActionLine, RoomBan, RoomSettingsInput,
} from "./types";

/** 서버 이름 한곳. */
/**
 * 아직 서버에 없는(곧 생길) 읽기 함수. LIVE_RPC 와 따로 둬요 — live-sql 시험이 LIVE_RPC 이름이 모두 SQL 에 있는지 보기 때문.
 * 서버에 들어오면 LIVE_RPC 로 옮겨요. 부르는 쪽은 없을 때(PGRST202) 다른 길로 넘어가야 해요.
 */
export const LIVE_RPC_LATER = {
  // 내 settings.fit_level 만(읽기만 · 인자 없음 · 본인 값 · 없으면 null). 1차 배포 뒤 서버 방이 만듦(lib/fit/member-level).
  myFitLevel: "my_fit_level",
} as const;

export const LIVE_RPC = {
  signupState: "get_signup_state",
  saveQuiz: "save_welcome_quiz",
  recordConsent: "record_user_consent",
  eligibility: "get_meet_eligibility",
  confirmBirthday: "confirm_meet_birthday",
  setBirthYear: "set_birth_year_once",
  joinRoom: "join_room",
  leaveRoom: "leave_room",
  createCrewRoom: "create_crew_room",
  touchRoom: "touch_room",
  sendChat: "send_chat",
  // 톡과 정모 더하기(20261227090000, 스위치 꺼짐) — 쓰는 곳은 talk-more.ts
  messageExtras: "message_extras",
  sendReply: "send_reply",
  sendPoll: "send_poll",
  votePoll: "vote_poll",
  sendPlace: "send_place",
  sendPhoto: "send_photo",
  editMeetup: "edit_meetup",
  setSeatAlert: "set_seat_alert",
  mySeatAlerts: "my_seat_alerts",
  setFriend: "set_friend",
  myFriends: "my_friends",
  sendSticker: "send_sticker",
  createMeetup: "create_meetup",
  joinMeetup: "join_meetup",
  leaveMeetup: "leave_meetup",
  cancelMeetup: "cancel_meetup",
  confirmAttendance: "confirm_meetup_attendance",
  praise: "praise_runner",
  temps: "get_running_temps",
  tempHistory: "get_my_temp_history",
  pin: "pin_room_notice",
  kick: "kick_room_member",
  liftBan: "lift_room_ban",
  mute: "mute_room_member",
  closeRoom: "schedule_room_close",
  transfer: "transfer_room_leader",
  coLeader: "set_room_co_leader",
  roomInfo: "update_room_info",
  roomEvents: "get_room_events",
  reportRoomAction: "report_room_action",
  reportContent: "submit_report",
  appealSanction: "appeal_sanction",
  appealTemp: "appeal_temp_change",
  /** 정모 장소 추가 요청(로봄 장소 목록에 없을 때). */
  requestPlace: "request_meet_place",
  // v24_meet_admin
  notifications: "list_my_notifications",
  unreadNotifications: "count_my_unread_notifications",
  readNotifications: "mark_meet_notifications_read",
  readAllNotifications: "mark_all_meet_notifications_read",
  roomSettings: "update_room_settings",
  roomBans: "list_room_bans",
  roomActionLog: "get_room_action_log",
  // v24_nickname_unique(§15-24)
  nicknameCheck: "nickname_check",
  changeNickname: "change_nickname",
  nicknameStatus: "get_nickname_status",
  // ── 대개편 13(서버) — 함수는 서버에 있음, 화면 함수는 각 화면 묶음이 만든다. 쓰는 법: work/13/API.md ──
  // ov13_profiles_privacy
  setProfilePrivacy: "set_profile_privacy",
  // ov13_plan_guard · ov13_plan_sessions (플랜·일정은 직접 쓰기 막힘, 이 함수로만)
  savePlan: "save_plan",
  setPlanStatus: "set_plan_status",
  putPlanSessions: "put_plan_sessions",
  markSession: "mark_session",
  // ov13_activities_log (원본 파일·좌표는 서버에 안 보냄, 요약 숫자만)
  logRun: "log_run",
  updateRun: "update_run",
  deleteRun: "delete_run",
  // ov13_my_races
  saveMyRace: "save_my_race",
  removeMyRace: "remove_my_race",
  // ov13_feed
  createFeedPost: "create_feed_post",
  listFeed: "list_feed",
  cheerPost: "cheer_post",
  addFeedComment: "add_feed_comment",
  listFeedComments: "list_feed_comments",
  deleteFeedPost: "delete_feed_post",
  deleteFeedComment: "delete_feed_comment",
  // ov13_week_streak
  setWeeklyGoal: "set_weekly_goal",
  weekStreak: "get_week_streak",
  // ov13_safety_realtime (방 채널 이름: "room:<방 id>", private 채널로 구독)
  unreadByRoom: "count_my_unread_by_room",
  // ── 대개편 v2 서버 2차(v2s) — 쓰는 법: work/13/API.md ⑨~⑪. 스위치를 안 켜면 옛 화면은 그대로 ──
  createMeetupAt: "create_meetup_at",
  listMeetupsIn: "list_meetups_in",
  meetupCountsIn: "meetup_counts_in",
  roomGroups: "list_room_groups",
  joinDongRoom: "join_dong_room",
  joinRaceRoom: "join_race_room",
  // v2s 알림·피드 — 피드 2차(feed-v2.ts) · 알림 바탕 웹 + 앱(notify-v2.ts). 스위치를 안 켜면 옛 동작 그대로
  listFeed2: "list_feed2",
  attachFeedPhoto: "attach_feed_photo",
  removeFeedPhoto: "remove_feed_photo",
  feedPrefs: "get_feed_prefs",
  setFeedPrefs: "set_feed_prefs",
  pushSubscribe: "push_subscribe",
  pushUnsubscribe: "push_unsubscribe",
  notifyPrefs: "get_notify_prefs",
  setNotifyPrefs: "set_notify_prefs",
  appPushRegister: "app_push_register",
  appPushUnregister: "app_push_unregister",
  // v2s ⑱ 톡 — 방장 · 권한 · 왕관 · 여러 창(20261212100000_v2s_talk_roles). 쓰는 법: work/v2-server/TALK_API.md · 창구 lib/live/talk-v2.ts
  talkUnreadCounts: "talk_unread_counts",
  talkBadges: "talk_badges",
  talkRoomInfo: "talk_room_info",
  talkModLog: "talk_mod_log",
  talkFindRooms: "talk_find_rooms",
  talkJoinRequests: "talk_list_join_requests",
  talkMeetupBoard: "talk_meetup_board",
  talkHideMessage: "talk_hide_message",
  talkMute: "talk_mute",
  talkKick: "talk_kick",
  talkBan: "talk_ban",
  talkSetCoLeader: "talk_set_co_leader",
  talkPinNotice: "talk_pin_notice",
  talkSetJoinMode: "talk_set_join_mode",
  talkJoin: "talk_request_join",
  talkDecideJoin: "talk_decide_join",
  talkSetSlowMode: "talk_set_slow_mode",
  talkSetRoomTags: "talk_set_room_tags",
  talkSetNotify: "talk_set_room_notify",
  talkSetMeetupLeader: "talk_set_meetup_leader",
  talkMeetupCheckin: "talk_meetup_checkin",
  talkSetMeetupNotice: "talk_set_meetup_notice",
  talkAskReview: "talk_ask_review",
  talkAnswerLeaderOffer: "talk_answer_leader_offer",
  // v2s ⑱ 맞추기 (20261212090000_v2s_sync · 창구 lib/live/sync-v2.ts)
  syncPull: "sync_pull",
  syncPutLines: "sync_put_lines",
  syncRevertLine: "sync_revert_line",
  syncPutItem: "sync_put_item",
  syncRevertItem: "sync_revert_item",
  syncSetFavorite: "sync_set_favorite",
  syncPutSettings: "sync_put_settings",
  syncPutResume: "sync_put_resume",
  syncClearResume: "sync_clear_resume",
  mergeRuns: "merge_runs",
  splitRuns: "split_runs",
  syncSetRestDay: "sync_set_rest_day",
  syncRevertRestDay: "sync_revert_rest_day",
  // v2s ⑲ 게시판 (20261212130000_v2s_board · 창구 lib/live/board-v2.ts · 스위치 board.enabled 꺼짐 = BOARD_OFF)
  listBoard: "list_board",
  searchBoard: "search_board",
  getBoardPost: "get_board_post",
  listBoardComments: "list_board_comments",
  createBoardPost: "create_board_post",
  updateBoardPost: "update_board_post",
  addBoardComment: "add_board_comment",
  recommendPost: "recommend_post",
  boardTextOk: "board_text_ok",
  // v2s ⑳ 러닝인증 (20261212190000_v2s_board_cert · 스위치 board.cert.enabled · board.cert.route 꺼짐 = 인증 글 BOARD_OFF · 길 뺌)
  boardCategories: "board_categories",
  createBoardCertPost: "create_board_cert_post",
  updateBoardCertPost: "update_board_cert_post",
  dropMyBoardRoutes: "drop_my_board_routes",
  boardCertRouteOk: "board_cert_route_ok",
} as const;

export const LIVE_TABLE = {
  rooms: "chat_rooms",
  members: "chat_members",
  messages: "chat_messages",
  chatReports: "chat_reports",
  stickers: "stickers",
  meetups: "meetups",
  meetupMembers: "meetup_members",
  meetPlaces: "meet_places",
  profiles: "profiles",
  sanctions: "sanctions",
  appeals: "appeals",
  blocks: "blocks",
  praises: "meetup_praises",
  // 대개편 13 — 읽기만(본인 줄만 보임). 쓰기는 위 LIVE_RPC 로.
  plans: "plans",
  planSessions: "plan_sessions",
  activities: "activities",
  myRaces: "my_races",
  // 대개편 v2 8 — 누구나 읽기(스위치 meet.room_min_members 등). 쓰기는 운영 화면(admin RPC)만.
  featureFlags: "feature_flags",
} as const;

/** 앱 0.23.8 부터 있던 "소통 이용 규칙" 동의(톡 보내기 트리거가 본다). 웹은 방 규칙 3줄 동의 때 같이 남긴다. */
export const COMMUNITY_RULES = { type: "COMMUNITY_RULES", version: "2026-10-18" } as const;

// ── 작은 도우미 ──
const fail = (error: LiveError): { ok: false; error: LiveError } => ({ ok: false, error });
const invalid = (text = "입력 확인") => fail({ code: "INVALID_INPUT", text });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return fail(toLiveError(result.error)!);
  return { ok: true, data: map(result.data as T) };
}
const num = (value: unknown, fallback = 0) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? fallback : Number(value));
const str = (value: unknown) => (value === null || value === undefined ? null : String(value));
const arr = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);
type Row = Record<string, unknown>;

// ── 닉네임 중복 확인 · 바꾸기(§15-24) ──
// 가입 전(손님)도 부르므로 RPC 하나만 있으면 되는 창구(LiveDb 또는 lib/auth 의 AuthBackend)를 받는다.
/** 앱 0.23.8 부터 있던 겹침 확인(빈칸 허용 2~16자 규칙). 새 함수가 없을 때만 쓴다. */
const LEGACY_NICKNAME_CHECK = "check_nickname_available";
export type NicknameRpc = { rpc<T>(fn: string, args?: Record<string, unknown>): Promise<DbResult<T>> };

/** 중복 확인 한 번. 서버는 {status} 하나만 준다(다른 회원 정보 없음). 화면 규칙에 걸리면 서버에 묻지 않는다. */
export async function nicknameCheck(db: NicknameRpc, nickname: string): Promise<NicknameVerdict> {
  const problem = nicknameRuleProblem(nickname);
  if (problem) return problem;
  const { data, error } = await db.rpc<Row>(LIVE_RPC.nicknameCheck, { p: cleanNickname(nickname) });
  if (error?.code === "PGRST202") {
    // 서버에 아직 v24_nickname_unique 가 없을 때(배포 순서가 어긋난 동안): 옛 겹침 확인으로(규칙·금지어는 위에서 이미 봄)
    const old = await db.rpc<Row>(LEGACY_NICKNAME_CHECK, { next_nickname: cleanNickname(nickname) });
    if (old.error || !old.data) return "error";
    return old.data.valid === false ? "invalid" : old.data.available === true ? "ok" : "taken";
  }
  if (error) return toLiveError(error)?.code === "RATE_LIMITED" || /RATE_LIMITED/.test(error.message ?? "") ? "limited" : "error";
  const status = str(data?.status);
  return status === "ok" || status === "taken" || status === "invalid" || status === "banned" ? status : "error";
}

export type NicknameState = { nickname: string | null; canChange: boolean; nextChangeAt: string | null; lastChangedAt: string | null };
export async function getNicknameStatus(db: NicknameRpc): Promise<LiveResult<NicknameState>> {
  return done(await db.rpc<Row>(LIVE_RPC.nicknameStatus), (raw) => ({
    nickname: str(raw?.nickname),
    canChange: raw?.can_change === true,
    nextChangeAt: str(raw?.next_change_at),
    lastChangedAt: str(raw?.last_changed_at),
  }));
}

/** 설정에서 바꾸기. 실패 코드: NICKNAME_TAKEN(남이 먼저) · NICKNAME_INVALID · NICKNAME_BANNED · NICKNAME_CHANGE_TOO_SOON(hint = 다음 날짜). */
export async function changeNickname(db: NicknameRpc, nickname: string): Promise<LiveResult<{ nickname: string; counted: boolean; nextChangeAt: string | null }>> {
  const problem = nicknameRuleProblem(nickname);
  if (problem) return fail({ code: problem === "banned" ? "NICKNAME_BANNED" : "NICKNAME_INVALID", text: ERROR_TEXT[problem === "banned" ? "NICKNAME_BANNED" : "NICKNAME_INVALID"] });
  return done(await db.rpc<Row>(LIVE_RPC.changeNickname, { p_nickname: cleanNickname(nickname) }), (raw) => ({
    nickname: String(raw?.nickname ?? cleanNickname(nickname)),
    counted: raw?.counted !== false,
    nextChangeAt: str(raw?.next_change_at),
  }));
}

// ── 가입 상태 · 내 목표(질문 3개) ──
export const GOAL_KEYS = ["finish", "record", "health", "diet", "race"] as const;
export const LEVEL_KEYS = ["none", "10min", "30min", "recent"] as const;

/** 서버 save_welcome_quiz 와 같은 검사(목표 1~3개 · 실력 하나 · 요일 2~7개, 0=월 … 6=일). */
export function quizProblem(answers: QuizAnswers): string | null {
  const goals = answers.goals ?? [];
  if (goals.length < 1 || goals.length > 3 || new Set(goals).size !== goals.length || goals.some((goal) => !(GOAL_KEYS as readonly string[]).includes(goal))) return "목표 1~3개";
  if (!answers.level || !(LEVEL_KEYS as readonly string[]).includes(answers.level)) return "지금 실력 선택";
  const days = answers.days ?? [];
  if (days.length < 2 || days.length > 7 || new Set(days).size !== days.length || days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) return "요일 2일 이상";
  return null;
}

export function normalizeQuiz(raw: unknown): QuizAnswers | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Row;
  const raceId = str(value.race_id ?? value.raceId);
  const goals = Array.isArray(value.goals) ? value.goals.map(String) : typeof value.goal === "string" ? [value.goal] : [];
  const days = Array.isArray(value.days) ? value.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6) : [];
  return { goals, level: typeof value.level === "string" ? value.level : null, days, raceId: raceId && raceIdNow(raceId) };
}

export type LiveSignupState = { termsOk: boolean; profileOk: boolean; quizOk: boolean; planOk: boolean; appSeen: boolean; deletionPending: boolean; nickname: string | null; regionLabel: string | null; quiz: QuizAnswers | null };

export async function getSignupState(db: LiveDb): Promise<LiveResult<LiveSignupState>> {
  return done(await db.rpc<Row>(LIVE_RPC.signupState), (raw) => ({
    termsOk: raw?.terms_ok === true,
    profileOk: raw?.profile_ok === true,
    quizOk: raw?.quiz_ok === true,
    planOk: raw?.plan_ok === true,
    appSeen: raw?.app_seen === true,
    deletionPending: raw?.deletion_pending === true,
    nickname: str(raw?.nickname),
    regionLabel: str(raw?.region_label),
    quiz: normalizeQuiz(raw?.quiz),
  }));
}

export async function getQuiz(db: LiveDb): Promise<LiveResult<QuizAnswers | null>> {
  const state = await getSignupState(db);
  return state.ok ? { ok: true, data: state.data.quiz } : state;
}

export async function saveQuiz(db: LiveDb, answers: QuizAnswers): Promise<LiveResult<true>> {
  const problem = quizProblem(answers);
  if (problem) return invalid(problem);
  const payload = { goals: answers.goals, level: answers.level, days: [...answers.days].sort((a, b) => a - b), race_id: answers.goals.includes("race") ? answers.raceId ?? null : null };
  return done(await db.rpc<boolean>(LIVE_RPC.saveQuiz, { p_answers: payload }), () => true as const);
}

// ── 모임 자격(19세·제재·한도·스위치) ──
/**
 * 서버 한도 값(get_meet_eligibility · plan_limits, §15-20): 숫자는 서버가 준 것만 쓴다. null = 무제한(운영이 비웠을 때).
 * 칸이 아예 없으면(그 칸을 모르는 옛 서버) 화면이 막지 않도록 무제한으로 보고, 막는 것은 서버 RPC 가 한다.
 */
const limitOf = (value: unknown): number | null => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? null : Number(value));
const usageOf = (raw: unknown) => { const row = (raw ?? {}) as Row; return { used: num(row.used), limit: limitOf(row.limit) }; };
/** 한도에 닿았나(무제한이면 늘 아니오). */
export const atLimit = (used: number, limit: number | null) => limit !== null && used >= limit;
/** "2/3" · 무제한이면 "2 · 무제한". */
export const limitText = (used: number, limit: number | null) => (limit === null ? `${used} · 무제한` : `${used}/${limit}`);

export function parseEligibility(raw: Row | null): MeetEligibility {
  const limits = (raw?.limits ?? {}) as Row;
  const owned = limits.crew_rooms_owned;
  const rooms = limits.chat_rooms;
  return {
    meetAgeOk: raw?.meet_age_ok === true,
    birthYearSet: raw?.birth_year_set === true,
    needsBirthdayCheck: raw?.needs_birthday_check === true,
    sanctioned: raw?.sanctioned === true,
    sanctionUntil: str(raw?.sanction_until),
    meetupJoinBannedUntil: str(raw?.meetup_join_banned_until),
    temp: num(raw?.temp, 36.5),
    level: num(raw?.level, 1),
    runs: num(raw?.runs),
    accountDays: raw?.account_days === null || raw?.account_days === undefined ? null : num(raw.account_days),
    isPremium: raw?.is_premium === true,
    crewConditionsOn: raw?.crew_conditions_on === true,
    meetMinTempOn: raw?.meet_min_temp_on === true,
    limits: { crewRoomsOwned: usageOf(owned), chatRooms: usageOf(rooms), meetupsHosting: usageOf(limits.meetups_hosting), placeRequestsPending: usageOf(limits.place_requests_pending) },
    canCreateRoom: raw?.can_create_room === true,
    roomBlockers: arr(raw?.room_blockers),
    canOpenMeetup: raw?.can_open_meetup === true,
    meetupBlockers: arr(raw?.meetup_blockers),
  };
}

export async function getMeetEligibility(db: LiveDb): Promise<LiveResult<MeetEligibility>> {
  return done(await db.rpc<Row>(LIVE_RPC.eligibility), parseEligibility);
}

/** 만 19세 경계 해 "생일 지났나요?" */
export async function confirmMeetBirthday(db: LiveDb, passed: boolean): Promise<LiveResult<{ meetAgeOk: boolean }>> {
  return done(await db.rpc<Row>(LIVE_RPC.confirmBirthday, { p_birthday_passed: passed }), (raw) => ({ meetAgeOk: raw?.meet_age_ok === true }));
}

/** 출생연도가 빈 옛 계정만 한 번. 이미 있으면 BIRTH_YEAR_LOCKED. */
export async function setBirthYearOnce(db: LiveDb, birthYear: number, birthdayPassed: boolean | null = null): Promise<LiveResult<{ meetAgeOk: boolean }>> {
  if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > 2100) return invalid("출생연도 확인");
  return done(await db.rpc<Row>(LIVE_RPC.setBirthYear, { p_birth_year: birthYear, p_birthday_passed: birthdayPassed }), (raw) => ({ meetAgeOk: raw?.meet_age_ok === true }));
}

// ── 방 ──
const ROOM_COLUMNS = "id,title,kind,is_official,status,owner_id,sido,region_code,description,rules,member_count,recruit_deadline,close_at,pinned_message_id,created_at,pace_label";

export function toRoom(row: Row): LiveRoom {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    kind: (row.kind as RoomKind) ?? "legacy",
    isOfficial: row.is_official === true,
    status: (row.status as RoomStatus) ?? "open",
    ownerId: str(row.owner_id),
    sido: str(row.sido),
    regionCode: str(row.region_code),
    description: String(row.description ?? ""),
    rules: String(row.rules ?? ""),
    memberCount: num(row.member_count),
    recruitDeadline: str(row.recruit_deadline),
    closeAt: str(row.close_at),
    pinnedMessageId: str(row.pinned_message_id),
    createdAt: str(row.created_at),
    paceLabel: str(row.pace_label),
  };
}

/** 공식 동네방·크루방(닫힌 방 빼고). 옛 앱 방(daily·races·shoes)은 웹에서 쓰지 않는다(MEET_SAFETY_NOTES §2-1). */
export async function listRooms(db: LiveDb, options: { sido?: string | null; limit?: number } = {}): Promise<LiveResult<LiveRoom[]>> {
  const filters: Filter[] = [{ col: "kind", op: "in", value: ["official", "crew"] }, { col: "status", op: "neq", value: "closed" }];
  if (options.sido) filters.push({ col: "sido", op: "eq", value: options.sido });
  // v2s 새 방(동네 d- · 대회 r- · 주제 t- · 정모 m-)은 옛 목록에 안 섞음 — 새 목록은 list_room_groups
  return done(await db.query<Row>(LIVE_TABLE.rooms, { select: ROOM_COLUMNS, filters, order: { col: "member_count", ascending: false }, limit: options.limit ?? 200 }),
    (rows) => (rows ?? []).filter((row) => !V2S_ROOM_ID.test(String(row.id))).map(toRoom));
}

/** v2s 가 만드는 방 id(동네 · 대회 · 주제 · 정모). 옛 방(o-* · c-* · daily 등)과 안 겹침. */
export const V2S_ROOM_ID = /^[drtm]-[a-z]{20}$/;

/** 내가 들어간 방(역할·말 막기 포함). 옛 앱 방은 뺀다. */
export async function listMyRooms(db: LiveDb, userId: string): Promise<LiveResult<MyRoom[]>> {
  const mine = await db.query<Row>(LIVE_TABLE.members, { select: "room_id,role,muted_until,last_read_at", filters: [{ col: "user_id", op: "eq", value: userId }] });
  if (mine.error) return fail(toLiveError(mine.error)!);
  const rows = mine.data ?? [];
  if (rows.length === 0) return { ok: true, data: [] };
  const rooms = await db.query<Row>(LIVE_TABLE.rooms, { select: ROOM_COLUMNS, filters: [{ col: "id", op: "in", value: rows.map((row) => row.room_id) }] });
  if (rooms.error) return fail(toLiveError(rooms.error)!);
  const byId = new Map((rooms.data ?? []).map((row) => [String(row.id), toRoom(row)]));
  return {
    ok: true,
    data: rows
      .map((row) => {
        const room = byId.get(String(row.room_id));
        return room && room.kind !== "legacy" ? { ...room, role: (row.role as RoomRole) ?? "member", mutedUntil: str(row.muted_until), lastReadAt: str(row.last_read_at) } : null;
      })
      .filter((room): room is MyRoom => room !== null),
  };
}

/**
 * 규칙 3줄 동의 → 앱과 같은 "소통 이용 규칙" 동의도 남긴다. 서버 join_room 도 같은 동의를 남기게 바뀌는 중(migration 고침)이라
 * 여기서는 "한 번 더 남겨도 해 없음"으로만 쓴다: 이미 있으면 서버가 그대로 두고(on conflict), 실패해도 방 들어가기는 계속한다.
 */
async function agreeCommunityRules(db: LiveDb): Promise<void> {
  await db.rpc(LIVE_RPC.recordConsent, { next_consent_type: COMMUNITY_RULES.type, next_consent_version: COMMUNITY_RULES.version, next_action: "ACCEPTED" });
}

export async function joinRoom(db: LiveDb, roomId: string, rulesAgreed: boolean): Promise<LiveResult<{ roomId: string; status: RoomStatus; memberCount: number | null; already: boolean }>> {
  if (!rulesAgreed) return fail({ code: "RULES_REQUIRED", text: "규칙 3줄 동의 필요" });
  await agreeCommunityRules(db);
  return done(await db.rpc<Row>(LIVE_RPC.joinRoom, { p_room_id: roomId, p_rules_agreed: true }), (raw) => ({
    roomId: String(raw?.room_id ?? roomId),
    status: (raw?.status as RoomStatus) ?? "open",
    memberCount: raw?.member_count === undefined ? null : num(raw.member_count),
    already: raw?.already === true,
  }));
}

export async function leaveRoom(db: LiveDb, roomId: string): Promise<LiveResult<{ left: boolean; status: RoomStatus | null }>> {
  return done(await db.rpc<Row>(LIVE_RPC.leaveRoom, { p_room_id: roomId }), (raw) => ({ left: raw?.left === true, status: (raw?.status as RoomStatus) ?? null }));
}

export type CreateCrewInput = { title: string; description?: string; rules?: string; regionCode?: string | null; rulesAgreed: boolean };
export async function createCrewRoom(db: LiveDb, input: CreateCrewInput): Promise<LiveResult<{ roomId: string; status: RoomStatus; recruitDeadline: string | null; title: string; masked: boolean }>> {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 30) return invalid("방 이름 2~30자");
  if ((input.description ?? "").length > 300 || (input.rules ?? "").length > 300) return invalid("소개·규칙 300자까지");
  if (hasBadWord(title, input.description, input.rules)) return fail({ code: "BANNED_WORD", text: BAD_WORD_TEXT });
  if (!input.rulesAgreed) return fail({ code: "RULES_REQUIRED", text: "규칙 3줄 동의 필요" });
  await agreeCommunityRules(db);
  return done(
    await db.rpc<Row>(LIVE_RPC.createCrewRoom, { p_title: title, p_description: input.description ?? "", p_rules: input.rules ?? "", p_region_code: input.regionCode ?? null, p_rules_agreed: true }),
    (raw) => ({ roomId: String(raw?.room_id), status: (raw?.status as RoomStatus) ?? "recruiting", recruitDeadline: str(raw?.recruit_deadline), title: String(raw?.title ?? title), masked: raw?.masked === true }),
  );
}

/** 읽음 표시(방을 열 때). */
export async function touchRoom(db: LiveDb, roomId: string): Promise<LiveResult<true>> {
  return done(await db.rpc(LIVE_RPC.touchRoom, { p_room_id: roomId }), () => true as const);
}

async function nicknames(db: LiveDb, ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const { data } = await db.query<Row>(LIVE_TABLE.profiles, { select: "user_id,nickname", filters: [{ col: "user_id", op: "in", value: unique }] });
  return new Map((data ?? []).map((row) => [String(row.user_id), String(row.nickname ?? "러너")]));
}

export async function listRoomMembers(db: LiveDb, roomId: string): Promise<LiveResult<LiveMember[]>> {
  const rows = await db.query<Row>(LIVE_TABLE.members, { select: "user_id,role,muted_until,joined_at", filters: [{ col: "room_id", op: "eq", value: roomId }], order: { col: "joined_at", ascending: true }, limit: 200 });
  if (rows.error) return fail(toLiveError(rows.error)!);
  const list = rows.data ?? [];
  const ids = list.map((row) => String(row.user_id));
  const [names, temps] = await Promise.all([nicknames(db, ids), getRunningTemps(db, ids)]);
  const order: Record<string, number> = { leader: 0, co_leader: 1, member: 2 };
  return {
    ok: true,
    data: list
      .map((row) => ({ userId: String(row.user_id), role: (row.role as RoomRole) ?? "member", mutedUntil: str(row.muted_until), nickname: names.get(String(row.user_id)) ?? "러너", temp: temps.ok ? temps.data.get(String(row.user_id)) ?? null : null }))
      .sort((a, b) => order[a.role] - order[b.role]),
  };
}

// ── 대화 ──
const MESSAGE_COLUMNS = "id,room_id,sender_id,body,sticker_id,masked,mask_kinds,created_at";
export function toMessage(row: Row): LiveMessage {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    senderId: String(row.sender_id),
    body: String(row.body ?? ""),
    stickerId: str(row.sticker_id),
    masked: row.masked === true,
    maskKinds: arr(row.mask_kinds),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

/** 방 대화(오래된 것 → 새 것). 멤버만 읽힘(RLS). before 는 그 시각보다 앞의 말(더 보기). */
export async function listMessages(db: LiveDb, roomId: string, options: { before?: string; limit?: number } = {}): Promise<LiveResult<LiveMessage[]>> {
  const filters: Filter[] = [{ col: "room_id", op: "eq", value: roomId }, { col: "status", op: "eq", value: "ACTIVE" }];
  if (options.before) filters.push({ col: "created_at", op: "lt", value: options.before });
  return done(await db.query<Row>(LIVE_TABLE.messages, { select: MESSAGE_COLUMNS, filters, order: { col: "created_at", ascending: false }, limit: Math.min(options.limit ?? 50, 100) }), (rows) => (rows ?? []).map(toMessage).reverse());
}

export const MESSAGE_MAX = 500;
export async function sendChat(db: LiveDb, roomId: string, body: string): Promise<LiveResult<SentMessage>> {
  const text = body.trim();
  if (!text) return invalid("빈 말");
  if (text.length > MESSAGE_MAX) return invalid(`${MESSAGE_MAX}자까지`);
  if (hasBadWord(text)) return fail({ code: "BANNED_WORD", text: BAD_WORD_TEXT });
  return done(await db.rpc<Row>(LIVE_RPC.sendChat, { p_room_id: roomId, p_body: text }), (raw) => ({
    id: String(raw?.id),
    body: String(raw?.body ?? text),
    masked: raw?.masked === true,
    maskKinds: arr(raw?.mask_kinds),
    warning: str(raw?.warning),
  }));
}

export async function sendSticker(db: LiveDb, roomId: string, stickerId: string): Promise<LiveResult<{ id: string; stickerId: string }>> {
  if (!/^[a-z0-9-]{2,60}$/.test(stickerId)) return invalid("쓸 수 없는 이모티콘");
  return done(await db.rpc<Row>(LIVE_RPC.sendSticker, { p_room_id: roomId, p_sticker_id: stickerId }), (raw) => ({ id: String(raw?.id), stickerId: String(raw?.sticker_id ?? stickerId) }));
}

/** 새 말 알림(Supabase Realtime, chat_messages INSERT, 그 방만). 서버 RLS 가 멤버에게만 보낸다. 끊는 함수를 돌려준다. */
export function subscribeRoomMessages(db: LiveDb, roomId: string, onMessage: (message: LiveMessage) => void, onStatus?: (status: string) => void): () => void {
  return db.listen(`room:${roomId}`, { table: LIVE_TABLE.messages, event: "INSERT", filter: `room_id=eq.${roomId}` }, (row) => {
    if (row && row.room_id === roomId && (row.status === undefined || row.status === "ACTIVE")) onMessage(toMessage(row));
  }, onStatus);
}

export async function listStickers(db: LiveDb): Promise<LiveResult<LiveSticker[]>> {
  return done(await db.query<Row>(LIVE_TABLE.stickers, { select: "id,set_id,label,asset_path,sort_order", filters: [{ col: "status", op: "eq", value: "ACTIVE" }], order: { col: "sort_order", ascending: true }, limit: 300 }), (rows) =>
    (rows ?? []).map((row) => ({ id: String(row.id), setId: String(row.set_id), label: str(row.label), assetPath: String(row.asset_path), sortOrder: num(row.sort_order) })));
}

// ── 정모 ──
const MEETUP_COLUMNS = "id,host_id,room_id,meet_place_id,region_code,title,description,starts_at,distance_m,pace_label,beginner_welcome,capacity,going_count,status,masked,attendance_checked_at";
const toPlace = (row: Row): LiveMeetPlace => ({ id: String(row.id), name: String(row.name), category: String(row.category), lat: num(row.lat), lon: num(row.lon), regionCode: str(row.region_code) });

export async function listMeetPlaces(db: LiveDb, options: { regionCode?: string | null; limit?: number } = {}): Promise<LiveResult<LiveMeetPlace[]>> {
  const filters: Filter[] = [{ col: "status", op: "eq", value: "ACTIVE" }];
  if (options.regionCode) filters.push({ col: "region_code", op: "eq", value: options.regionCode });
  return done(await db.query<Row>(LIVE_TABLE.meetPlaces, { select: "id,name,category,lat,lon,region_code", filters, order: { col: "name", ascending: true }, limit: options.limit ?? 100 }), (rows) => (rows ?? []).map(toPlace));
}

/**
 * 정모 목록(앞으로 열릴 것, 날짜순). regionCode("서울 마포구")·sido("서울") 로 거른다. 장소·연 사람 닉네임·온도·내 참석을 붙인다.
 * 만 19세 미만은 서버가 0줄을 준다(RLS).
 */
export async function listMeetups(db: LiveDb, options: { userId?: string | null; regionCode?: string | null; sido?: string | null; from?: string; limit?: number; status?: MeetupStatus[]; roomId?: string } = {}): Promise<LiveResult<LiveMeetup[]>> {
  const filters: Filter[] = [{ col: "status", op: "in", value: options.status ?? ["recruiting", "confirmed"] }, { col: "starts_at", op: "gte", value: options.from ?? new Date().toISOString() }];
  if (options.regionCode) filters.push({ col: "region_code", op: "eq", value: options.regionCode });
  else if (options.sido) filters.push({ col: "region_code", op: "like", value: `${options.sido} %` });
  if (options.roomId) filters.push({ col: "room_id", op: "eq", value: options.roomId });
  const rows = await db.query<Row>(LIVE_TABLE.meetups, { select: MEETUP_COLUMNS, filters, order: { col: "starts_at", ascending: true }, limit: options.limit ?? 100 });
  if (rows.error) return fail(toLiveError(rows.error)!);
  const list = rows.data ?? [];
  if (list.length === 0) return { ok: true, data: [] };
  const ids = list.map((row) => String(row.id));
  const hostIds = list.map((row) => String(row.host_id));
  const [places, names, temps, mine] = await Promise.all([
    db.query<Row>(LIVE_TABLE.meetPlaces, { select: "id,name,category,lat,lon,region_code", filters: [{ col: "id", op: "in", value: [...new Set(list.map((row) => String(row.meet_place_id)))] }] }),
    nicknames(db, hostIds),
    getRunningTemps(db, hostIds),
    options.userId
      ? db.query<Row>(LIVE_TABLE.meetupMembers, { select: "meetup_id,status", filters: [{ col: "user_id", op: "eq", value: options.userId }, { col: "meetup_id", op: "in", value: ids }] })
      : Promise.resolve({ data: [] as Row[], error: null }),
  ]);
  const placeById = new Map((places.data ?? []).map((row) => [String(row.id), toPlace(row)]));
  const mineById = new Map((mine.data ?? []).map((row) => [String(row.meetup_id), row.status as MyMeetupStatus]));
  return {
    ok: true,
    data: list.map((row) => ({
      id: String(row.id),
      hostId: String(row.host_id),
      roomId: str(row.room_id),
      placeId: String(row.meet_place_id),
      regionCode: str(row.region_code),
      title: String(row.title ?? ""),
      description: String(row.description ?? ""),
      startsAt: String(row.starts_at),
      distanceM: row.distance_m === null || row.distance_m === undefined ? null : num(row.distance_m),
      paceLabel: str(row.pace_label),
      beginnerWelcome: row.beginner_welcome === true,
      capacity: num(row.capacity),
      goingCount: num(row.going_count),
      status: (row.status as MeetupStatus) ?? "recruiting",
      masked: row.masked === true,
      attendanceCheckedAt: str(row.attendance_checked_at),
      place: placeById.get(String(row.meet_place_id)) ?? null,
      hostNickname: names.get(String(row.host_id)) ?? null,
      hostTemp: temps.ok ? temps.data.get(String(row.host_id)) ?? null : null,
      mine: mineById.get(String(row.id)) ?? null,
    })),
  };
}

/** 정모 시각 규칙(서버와 같음): 출발 3시간 뒤 ~ 2주 안, 모이는 시각 05:00~22:00(한국 시각). */
export function meetupTimeProblem(startsAt: string, now = new Date()): string | null {
  const at = Date.parse(startsAt);
  if (Number.isNaN(at)) return "날짜·시각 선택";
  if (at < now.getTime() + 3 * 3_600_000) return "출발 3시간 전까지 열기";
  if (at > now.getTime() + 14 * 86_400_000) return "2주 안 날짜만";
  const kst = new Date(at + 9 * 3_600_000);
  const minutes = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  if (minutes < 5 * 60 || minutes > 22 * 60) return "모이는 시각 05:00~22:00";
  return null;
}

export async function createMeetup(db: LiveDb, input: CreateMeetupInput, now = new Date()): Promise<LiveResult<{ meetupId: string; status: MeetupStatus; masked: boolean }>> {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 40) return invalid("정모 이름 2~40자");
  if (hasBadWord(title, input.description)) return fail({ code: "BANNED_WORD", text: BAD_WORD_TEXT });
  if (!Number.isInteger(input.capacity) || input.capacity < 4 || input.capacity > 30) return fail({ code: "MEETUP_CAPACITY", text: "최대 인원 4~30명" });
  if (input.paceLabel && !/^[3-9]:[0-5][0-9]$/.test(input.paceLabel)) return invalid("페이스 확인");
  if (input.distanceM !== undefined && input.distanceM !== null && (input.distanceM < 1000 || input.distanceM > 50000)) return invalid("거리 1~50km");
  const timeProblem = meetupTimeProblem(input.startsAt, now);
  if (timeProblem) return invalid(timeProblem);
  return done(
    await db.rpc<Row>(LIVE_RPC.createMeetup, {
      p_meet_place_id: input.placeId,
      p_starts_at: input.startsAt,
      p_capacity: input.capacity,
      p_title: title,
      p_description: input.description ?? "",
      p_distance_m: input.distanceM ?? null,
      p_pace_label: input.paceLabel ?? null,
      p_beginner_welcome: input.beginnerWelcome ?? false,
      p_room_id: input.roomId ?? null,
    }),
    (raw) => ({ meetupId: String(raw?.meetup_id), status: (raw?.status as MeetupStatus) ?? "recruiting", masked: raw?.masked === true }),
  );
}

export async function joinMeetup(db: LiveDb, meetupId: string): Promise<LiveResult<{ goingCount: number | null; already: boolean }>> {
  return done(await db.rpc<Row>(LIVE_RPC.joinMeetup, { p_meetup_id: meetupId }), (raw) => ({ goingCount: raw?.going_count === undefined ? null : num(raw.going_count), already: raw?.already === true }));
}

/** 참석 취소. 출발 2시간 안이면 "늦은 취소"(러닝 온도 −0.3). */
export async function leaveMeetup(db: LiveDb, meetupId: string): Promise<LiveResult<{ left: boolean; late: boolean; goingCount: number | null }>> {
  return done(await db.rpc<Row>(LIVE_RPC.leaveMeetup, { p_meetup_id: meetupId }), (raw) => ({ left: raw?.left === true, late: raw?.late === true, goingCount: raw?.going_count === undefined ? null : num(raw.going_count) }));
}

export async function cancelMeetup(db: LiveDb, meetupId: string): Promise<LiveResult<{ cancelled: boolean }>> {
  return done(await db.rpc<Row>(LIVE_RPC.cancelMeetup, { p_meetup_id: meetupId }), (raw) => ({ cancelled: raw?.cancelled === true }));
}

export async function listMeetupMembers(db: LiveDb, meetupId: string): Promise<LiveResult<MeetupMember[]>> {
  const rows = await db.query<Row>(LIVE_TABLE.meetupMembers, { select: "user_id,is_host,status", filters: [{ col: "meetup_id", op: "eq", value: meetupId }] });
  if (rows.error) return fail(toLiveError(rows.error)!);
  const names = await nicknames(db, (rows.data ?? []).map((row) => String(row.user_id)));
  return { ok: true, data: (rows.data ?? []).map((row) => ({ userId: String(row.user_id), isHost: row.is_host === true, status: row.status as MyMeetupStatus, nickname: names.get(String(row.user_id)) ?? "러너" })) };
}

/** 출석 확인(연 사람, 출발 뒤 30시간 안 한 번). 남은 참석자를 모두 참석·노쇼로 나눠야 한다. */
export async function confirmAttendance(db: LiveDb, meetupId: string, attended: string[], noShow: string[]): Promise<LiveResult<{ attended: number; noShow: number; tempCounted: boolean }>> {
  if (attended.some((id) => noShow.includes(id))) return fail({ code: "ATTENDANCE_OVERLAP", text: "참석·노쇼 겹침" });
  return done(await db.rpc<Row>(LIVE_RPC.confirmAttendance, { p_meetup_id: meetupId, p_attended: attended, p_no_show: noShow }), (raw) => ({ attended: num(raw?.attended), noShow: num(raw?.no_show), tempCounted: raw?.temp_counted === true }));
}

// ── 칭찬 · 러닝 온도 ──
export const PRAISE_CATEGORIES: { key: PraiseCategory; label: string }[] = [
  { key: "on_time", label: "시간 잘 지킴" },
  { key: "pace", label: "페이스 잘 맞춤" },
  { key: "kind", label: "친절함" },
  { key: "guide", label: "길 안내" },
  { key: "beginner_care", label: "초보 챙김" },
];

export async function praiseRunner(db: LiveDb, meetupId: string, receiverId: string, categories: PraiseCategory[]): Promise<LiveResult<{ tempCounted: boolean }>> {
  const unique = [...new Set(categories)];
  if (unique.length < 1 || unique.length > 5 || unique.some((key) => !PRAISE_CATEGORIES.some((item) => item.key === key))) return invalid("칭찬 항목 1개 이상");
  return done(await db.rpc<Row>(LIVE_RPC.praise, { p_meetup_id: meetupId, p_receiver: receiverId, p_categories: unique }), (raw) => ({ tempCounted: raw?.temp_counted === true }));
}

/** 다른 러너 온도(모임·톡방·러너 프로필에서만). 만 19세 이상만, 차단 관계는 빠짐. */
export async function getRunningTemps(db: LiveDb, userIds: string[]): Promise<LiveResult<Map<string, number>>> {
  const unique = [...new Set(userIds.filter(Boolean))].slice(0, 100);
  if (unique.length === 0) return { ok: true, data: new Map() };
  return done(await db.rpc<Row[]>(LIVE_RPC.temps, { p_users: unique }), (rows) => new Map((rows ?? []).map((row) => [String(row.user_id), num(row.temp, 36.5)])));
}

/** 내 온도가 왜 바뀌었나(새 것이 위). */
export async function getMyTempHistory(db: LiveDb, options: { limit?: number; before?: number } = {}): Promise<LiveResult<TempLine[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.tempHistory, { p_limit: options.limit ?? 50, p_before: options.before ?? null }), (rows) =>
    (rows ?? []).map((row) => ({ id: num(row.id), delta: num(row.delta), reason: String(row.reason), label: String(row.label ?? ""), note: str(row.note), dayKey: String(row.day_key), createdAt: String(row.created_at), appealable: row.appealable === true })));
}

// ── 방장 도구(방장·부방장 · 공식방은 운영자) ──
const voidResult = (result: DbResult<unknown>): LiveResult<true> => done(result, () => true as const);
export const KICK_REASONS: { key: KickReason; label: string }[] = [
  { key: "rule_violation", label: "규칙 위반" },
  { key: "ad", label: "광고" },
  { key: "contact_request", label: "연락처 요구" },
  { key: "other", label: "기타" },
];

export async function pinNotice(db: LiveDb, roomId: string, messageId: string | null): Promise<LiveResult<true>> {
  return voidResult(await db.rpc(LIVE_RPC.pin, { p_room_id: roomId, p_message_id: messageId }));
}
export async function kickMember(db: LiveDb, roomId: string, userId: string, reason: KickReason, note?: string): Promise<LiveResult<{ actionId: string }>> {
  if (!KICK_REASONS.some((item) => item.key === reason)) return fail({ code: "KICK_REASON_REQUIRED", text: "내보내는 사유 선택" });
  return done(await db.rpc<string>(LIVE_RPC.kick, { p_room_id: roomId, p_user: userId, p_reason: reason, p_note: note ? note.slice(0, 200) : null }), (id) => ({ actionId: String(id) }));
}
export async function liftBan(db: LiveDb, roomId: string, userId: string): Promise<LiveResult<true>> {
  return voidResult(await db.rpc(LIVE_RPC.liftBan, { p_room_id: roomId, p_user: userId }));
}
export async function muteMember(db: LiveDb, roomId: string, userId: string, duration: MuteDuration, reason?: string): Promise<LiveResult<true>> {
  if (!["1h", "1d", "off"].includes(duration)) return invalid("말 막기 1시간 · 1일");
  return voidResult(await db.rpc(LIVE_RPC.mute, { p_room_id: roomId, p_user: userId, p_duration: duration, p_reason: reason ?? null }));
}
/** 방 닫기 7일 예고(cancel=true 면 예고 취소). 닫히는 시각을 돌려준다. */
export async function scheduleRoomClose(db: LiveDb, roomId: string, cancel = false): Promise<LiveResult<{ closeAt: string | null }>> {
  return done(await db.rpc<string | null>(LIVE_RPC.closeRoom, { p_room_id: roomId, p_cancel: cancel }), (at) => ({ closeAt: at ? String(at) : null }));
}
export async function transferLeader(db: LiveDb, roomId: string, newLeaderId: string): Promise<LiveResult<true>> {
  return voidResult(await db.rpc(LIVE_RPC.transfer, { p_room_id: roomId, p_new_leader: newLeaderId }));
}
export async function setCoLeader(db: LiveDb, roomId: string, userId: string, on: boolean): Promise<LiveResult<true>> {
  return voidResult(await db.rpc(LIVE_RPC.coLeader, { p_room_id: roomId, p_user: userId, p_on: on }));
}
export async function updateRoomInfo(db: LiveDb, roomId: string, info: { title: string; description: string; rules: string }): Promise<LiveResult<{ masked: boolean }>> {
  const title = info.title.trim();
  if (title.length < 2 || title.length > 30) return invalid("방 이름 2~30자");
  return done(await db.rpc<Row>(LIVE_RPC.roomInfo, { p_room_id: roomId, p_title: title, p_description: info.description, p_rules: info.rules }), (raw) => ({ masked: raw?.masked === true }));
}
/** 방 알림 줄("○○님이 내보냈어요"). 사유는 방장·부방장·운영자에게만 온다. */
export async function getRoomEvents(db: LiveDb, roomId: string, limit = 30): Promise<LiveResult<RoomEvent[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.roomEvents, { p_room_id: roomId, p_limit: limit }), (rows) =>
    (rows ?? []).map((row) => ({ id: String(row.id), action: String(row.action), actorNickname: str(row.actor_nickname), targetNickname: str(row.target_nickname), reason: str(row.reason), createdAt: String(row.created_at) })));
}

// ── 신고 · 차단 ──
/** 톡 신고(서로 다른 3명이 신고하면 서버가 바로 가림). reason 은 화면의 사유 이름 그대로(2~100자). */
export async function reportMessage(db: LiveDb, userId: string, messageId: string, reason: string, details = ""): Promise<LiveResult<true>> {
  const text = [reason.trim(), details.trim()].filter(Boolean).join(" · ").slice(0, 100);
  if (text.length < 2) return invalid("신고 사유 선택");
  const { error } = await db.insert(LIVE_TABLE.chatReports, { reporter_id: userId, message_id: messageId, reason: text });
  if (error?.code === "23505") return fail({ code: "REPORT_ALREADY_OPEN", text: "이미 신고함" });
  return voidResult({ data: null, error });
}
/** 사람 신고(톡방 신고·정모 연 사람 신고). 서버 submit_report('PROFILE'). */
export async function reportUser(db: LiveDb, targetUserId: string, reason: string, details = ""): Promise<LiveResult<{ reportId: string }>> {
  if (reason.trim().length < 2) return invalid("신고 사유 선택");
  return done(await db.rpc<string>(LIVE_RPC.reportContent, { next_target_type: "PROFILE", next_target_id: targetUserId, next_reason: reason.trim().slice(0, 100), next_details: details.trim().slice(0, 1000) }), (id) => ({ reportId: String(id) }));
}
export const ROOM_ACTION_REPORT_REASONS: { key: RoomActionReportReason; label: string }[] = [
  { key: "abuse", label: "권한 남용" },
  { key: "unfair_kick", label: "부당한 내보내기" },
  { key: "harassment", label: "괴롭힘" },
  { key: "other", label: "기타" },
];
export async function reportRoomAction(db: LiveDb, actionId: string, reason: RoomActionReportReason, details = ""): Promise<LiveResult<{ reportId: string }>> {
  return done(await db.rpc<string>(LIVE_RPC.reportRoomAction, { p_action_id: actionId, p_reason: reason, p_details: details.slice(0, 500) }), (id) => ({ reportId: String(id) }));
}
export async function blockUser(db: LiveDb, userId: string, targetUserId: string): Promise<LiveResult<true>> {
  if (userId === targetUserId) return invalid("나는 차단 불가");
  const { error } = await db.insert(LIVE_TABLE.blocks, { blocker_id: userId, blocked_id: targetUserId });
  if (error?.code === "23505") return { ok: true, data: true };
  return voidResult({ data: null, error });
}

/** 내가 차단한 회원의 번호(새것부터). 차단한 사이에는 이름을 읽을 수 없어 이름은 화면이 이 기기에 기억한 것을 쓴다. */
export async function listMyBlocks(db: LiveDb, userId: string): Promise<LiveResult<{ id: string; at: string }[]>> {
  const rows = await db.query<Row>(LIVE_TABLE.blocks, { select: "blocked_id,created_at", filters: [{ col: "blocker_id", op: "eq", value: userId }], order: { col: "created_at", ascending: false }, limit: 200 });
  if (rows.error) return fail(toLiveError(rows.error)!);
  return { ok: true, data: (rows.data ?? []).map((row) => ({ id: String(row.blocked_id), at: String(row.created_at) })) };
}

/** 차단 풀기: 내 줄만 지운다. */
export async function unblockUser(db: LiveDb, userId: string, targetUserId: string): Promise<LiveResult<true>> {
  return voidResult(await (db.remove?.(LIVE_TABLE.blocks, { blocker_id: userId, blocked_id: targetUserId }) ?? { data: null, error: { message: "FEATURE_OFF" } }));
}

// ── 제재 · 이의 신청 ──
export async function getMySanction(db: LiveDb, userId: string, now = new Date()): Promise<LiveResult<MySanction | null>> {
  const rows = await db.query<Row>(LIVE_TABLE.sanctions, { select: "id,stage,reason,ends_at,moderation_action_id,lifted_at", filters: [{ col: "user_id", op: "eq", value: userId }, { col: "lifted_at", op: "is", value: null }], order: { col: "created_at", ascending: false }, limit: 5 });
  if (rows.error) return fail(toLiveError(rows.error)!);
  const active = (rows.data ?? []).find((row) => row.ends_at === null || Date.parse(String(row.ends_at)) > now.getTime());
  if (!active) return { ok: true, data: null };
  let appealed = false;
  if (active.moderation_action_id) {
    const appeals = await db.query<Row>(LIVE_TABLE.appeals, { select: "id", filters: [{ col: "moderation_action_id", op: "eq", value: active.moderation_action_id }], limit: 1 });
    appealed = (appeals.data ?? []).length > 0;
  }
  return { ok: true, data: { id: String(active.id), stage: num(active.stage), reason: String(active.reason ?? ""), endsAt: str(active.ends_at), appealed } };
}
export async function appealSanction(db: LiveDb, sanctionId: string, body: string): Promise<LiveResult<{ appealId: string }>> {
  const text = body.trim();
  if (text.length < 10 || text.length > 2000) return invalid("10자 이상 적기");
  return done(await db.rpc<string>(LIVE_RPC.appealSanction, { p_sanction_id: sanctionId, p_body: text }), (id) => ({ appealId: String(id) }));
}
export async function appealTempChange(db: LiveDb, ledgerId: number, body: string): Promise<LiveResult<{ appealId: string }>> {
  const text = body.trim();
  if (text.length < 10 || text.length > 1000) return invalid("10자 이상 적기");
  return done(await db.rpc<string>(LIVE_RPC.appealTemp, { p_ledger_id: ledgerId, p_body: text }), (id) => ({ appealId: String(id) }));
}

// ── 정모 장소: 로봄 "좋은 장소" 목록(site/data/places.json)에서 고름(§16-2 결정) ──
/** 정모 장소 줄은 서버가 places.json 에서 씨앗으로 넣는다(source 'robom', source_ref = 장소 id). 고른 장소의 서버 id 를 찾는다. 없으면 null. */
export async function resolvePlace(db: LiveDb, placeRef: string): Promise<LiveResult<LiveMeetPlace | null>> {
  return done(await db.query<Row>(LIVE_TABLE.meetPlaces, { select: "id,name,category,lat,lon,region_code", filters: [{ col: "source", op: "eq", value: "robom" }, { col: "source_ref", op: "eq", value: placeRef }, { col: "status", op: "eq", value: "ACTIVE" }], limit: 1 }), (rows) => ((rows ?? [])[0] ? toPlace(rows![0]) : null));
}

/** 사이트 장소 종류 → 서버 정모 장소 종류(meet_place_categories, 씨앗 gen_meet_places_seed.mjs 와 같은 짝). */
export const PLACE_KIND_CATEGORY: Record<string, string> = { 강변: "riverside", 하천: "riverside", 성곽길: "trail", 공원: "park", 호수: "lake", 운동장: "track", 둘레길: "trail", 숲길: "trail", 언덕: "hill", 해변: "beach", 실내: "indoor" };

export type PlaceRequestInput = { name: string; kind: string; lat: number; lon: number; regionCode: string | null; note?: string; sourceUrl?: string | null };
/**
 * 목록에 없는 공공장소 추가 요청(운영자가 확인 뒤 정모 장소로 넣음 · 결과는 알림). 서버 request_meet_place:
 * 이름 2~60자 · 메모 300자 · 연락처·링크·주소 안 됨 · 검토 대기 한도(서버 plan_limits) · 하루 5개(도배 막기). 지도 링크는 https 만.
 */
export async function requestMeetPlace(db: LiveDb, input: PlaceRequestInput): Promise<LiveResult<{ requestId: string }>> {
  const name = input.name.trim();
  const note = (input.note ?? "").trim();
  const url = (input.sourceUrl ?? "").trim();
  if (name.length < 2 || name.length > 60) return invalid("장소 이름 2~60자");
  if (note.length > 300) return invalid("메모 300자까지");
  const category = PLACE_KIND_CATEGORY[input.kind];
  if (!category) return fail({ code: "PLACE_CATEGORY_NOT_ALLOWED", text: "공공장소 종류만" });
  if (url && !/^https:\/\/[^/@\s]+([/?#]\S*)?$/.test(url)) return invalid("지도 링크 https 만");
  if (!(input.lat >= 33 && input.lat <= 39 && input.lon >= 124 && input.lon <= 132)) return invalid("위치 확인");
  return done(await db.rpc<string>(LIVE_RPC.requestPlace, { p_name: name, p_category: category, p_lat: input.lat, p_lon: input.lon, p_region_code: input.regionCode, p_note: note, p_source_url: url || null }), (id) => ({ requestId: String(id) }));
}

// ── 안 읽은 톡 수 ──
/** 방마다 내가 마지막으로 읽은 뒤 남이 보낸 말 수(99까지). 방 10개까지 한 번에. */
export async function listUnreadCounts(db: LiveDb, userId: string, rooms: Pick<MyRoom, "id" | "lastReadAt">[]): Promise<Map<string, number>> {
  const counts = await Promise.all(rooms.slice(0, 10).map(async (room) => {
    const filters: Filter[] = [{ col: "room_id", op: "eq", value: room.id }, { col: "status", op: "eq", value: "ACTIVE" }, { col: "sender_id", op: "neq", value: userId }];
    if (room.lastReadAt) filters.push({ col: "created_at", op: "gt", value: room.lastReadAt });
    const { data } = await db.query<Row>(LIVE_TABLE.messages, { select: "id", filters, limit: 99 });
    return [room.id, (data ?? []).length] as const;
  }));
  return new Map(counts);
}

// ── 지난 정모: 출석 확인 · 칭찬 ──
export type RecentMeetup = LiveMeetup & { members: MeetupMember[]; praisedIds: string[]; needsAttendance: boolean; canPraise: boolean };

/**
 * 내가 열었거나 간 지난 정모(4일 안). 연 사람은 출발 뒤 30시간 안이면 출석 확인, 출석 확인 뒤 72시간 안이면 함께 뛴 사람 칭찬.
 * (서버 규칙과 같음: confirm_meetup_attendance · praise_runner)
 */
export async function listRecentMeetups(db: LiveDb, userId: string, now = new Date()): Promise<LiveResult<RecentMeetup[]>> {
  const mine = await db.query<Row>(LIVE_TABLE.meetupMembers, { select: "meetup_id,status", filters: [{ col: "user_id", op: "eq", value: userId }, { col: "status", op: "in", value: ["going", "attended"] }], limit: 50 });
  if (mine.error) return fail(toLiveError(mine.error)!);
  const ids = (mine.data ?? []).map((row) => String(row.meetup_id));
  if (ids.length === 0) return { ok: true, data: [] };
  const from = new Date(now.getTime() - 4 * 86_400_000).toISOString();
  const listed = await listMeetups(db, { userId, from, status: ["recruiting", "confirmed", "completed"], limit: 50 });
  if (!listed.ok) return listed;
  const past = listed.data.filter((meetup) => ids.includes(meetup.id) && Date.parse(meetup.startsAt) <= now.getTime());
  const [members, praised] = await Promise.all([
    Promise.all(past.map((meetup) => listMeetupMembers(db, meetup.id))),
    past.length ? db.query<Row>(LIVE_TABLE.praises, { select: "meetup_id,receiver_id", filters: [{ col: "giver_id", op: "eq", value: userId }, { col: "meetup_id", op: "in", value: past.map((meetup) => meetup.id) }] }) : Promise.resolve({ data: [] as Row[], error: null }),
  ]);
  return {
    ok: true,
    data: past.map((meetup, index) => {
      const list = members[index].ok ? members[index].data : [];
      const checked = meetup.attendanceCheckedAt ? Date.parse(meetup.attendanceCheckedAt) : null;
      const start = Date.parse(meetup.startsAt);
      return {
        ...meetup,
        members: list,
        praisedIds: (praised.data ?? []).filter((row) => String(row.meetup_id) === meetup.id).map((row) => String(row.receiver_id)),
        needsAttendance: meetup.hostId === userId && meetup.status !== "completed" && !checked && now.getTime() <= start + 30 * 3_600_000,
        canPraise: meetup.status === "completed" && checked !== null && now.getTime() <= checked + 72 * 3_600_000 && list.some((member) => member.userId === userId && member.status === "attended"),
      };
    }),
  };
}

// ── 알림(v24_meet_admin list_my_notifications · 새 것이 위) ──
export async function listNotifications(db: LiveDb, options: { limit?: number; before?: number } = {}): Promise<LiveResult<LiveNotification[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.notifications, { p_limit: options.limit ?? 30, p_before: options.before ?? null }), (rows) =>
    (rows ?? []).map((row) => ({ id: num(row.id), kind: String(row.kind), refId: str(row.ref_id), payload: (row.payload && typeof row.payload === "object" ? row.payload : {}) as Record<string, unknown>, createdAt: String(row.created_at), readAt: str(row.read_at) })));
}
export async function countUnreadNotifications(db: LiveDb): Promise<LiveResult<number>> {
  return done(await db.rpc<number>(LIVE_RPC.unreadNotifications), (n) => num(n));
}
export async function markNotificationsRead(db: LiveDb, ids: number[]): Promise<LiveResult<number>> {
  if (ids.length === 0) return { ok: true, data: 0 };
  return done(await db.rpc<number>(LIVE_RPC.readNotifications, { p_ids: ids }), (n) => num(n));
}
export async function markAllNotificationsRead(db: LiveDb): Promise<LiveResult<number>> {
  return done(await db.rpc<number>(LIVE_RPC.readAllNotifications), (n) => num(n));
}

// ── 방장: 톡방 정보 편집 · 내보낸 사람 · 활동 기록 ──
export const ROOM_RULE_MAX = 40;
export const ROOM_RULE_LINES = 3;
/** 서버 update_room_settings 와 같은 검사(이름 2~30 · 소개 300 · 페이스 꼴 · 규칙 3줄 · 줄마다 40자). */
export function roomSettingsProblem(input: RoomSettingsInput): string | null {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 30) return "방 이름 2~30자";
  if (input.description.length > 300) return "소개 300자까지";
  if (input.paceLabel && !/^[3-9]:[0-5][0-9]$/.test(input.paceLabel)) return "페이스 확인";
  const rules = input.rules.map((rule) => rule.trim()).filter(Boolean);
  if (rules.length > ROOM_RULE_LINES) return `규칙 ${ROOM_RULE_LINES}줄까지`;
  if (rules.some((rule) => rule.length > ROOM_RULE_MAX || rule.includes("\n"))) return `규칙 줄마다 ${ROOM_RULE_MAX}자`;
  return null;
}
export async function updateRoomSettings(db: LiveDb, roomId: string, input: RoomSettingsInput): Promise<LiveResult<{ changed: string[]; masked: boolean; maskKinds: string[] }>> {
  const problem = roomSettingsProblem(input);
  if (problem) return invalid(problem);
  if (hasBadWord(input.title, input.description, ...input.rules)) return fail({ code: "BANNED_WORD", text: BAD_WORD_TEXT });
  return done(
    await db.rpc<Row>(LIVE_RPC.roomSettings, {
      p_room_id: roomId, p_title: input.title.trim(), p_description: input.description, p_region_code: input.regionCode,
      p_pace_label: input.paceLabel || null, p_rules: input.rules.map((rule) => rule.trim()).filter(Boolean),
    }),
    (raw) => ({ changed: arr(raw?.changed), masked: raw?.masked === true, maskKinds: arr(raw?.mask_kinds) }),
  );
}
/** 방 규칙(서버 rules 한 칸, 줄바꿈으로 나눔) → 줄 목록. */
export const ruleLines = (rules: string | null | undefined) => (rules ?? "").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, ROOM_RULE_LINES);

export async function listRoomBans(db: LiveDb, roomId: string): Promise<LiveResult<RoomBan[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.roomBans, { p_room_id: roomId }), (rows) =>
    (rows ?? []).map((row) => ({ userId: String(row.user_id), nickname: String(row.nickname ?? "러너"), reason: (row.reason as KickReason) ?? "other", bannedBy: str(row.banned_by_nickname), bannedByRole: String(row.banned_by_role ?? "former"), createdAt: String(row.created_at), liftedAt: str(row.lifted_at), liftedBy: str(row.lifted_by_nickname) })));
}

export async function getRoomActionLog(db: LiveDb, roomId: string, options: { limit?: number; before?: string } = {}): Promise<LiveResult<RoomActionLine[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.roomActionLog, { p_room_id: roomId, p_limit: options.limit ?? 50, p_before: options.before ?? null }), (rows) =>
    (rows ?? []).map((row) => ({ id: String(row.id), action: String(row.action), actorNickname: str(row.actor_nickname), actorRole: String(row.actor_role ?? "former"), targetNickname: str(row.target_nickname), reason: str(row.reason), detail: str(row.detail), createdAt: String(row.created_at), reportable: row.reportable === true, reported: row.reported === true })));
}
