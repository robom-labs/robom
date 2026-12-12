// 서버 자료 모양(화면 쪽 이름). 서버 열 이름(snake_case)은 api.ts 의 변환 함수에서만 다룬다.
import type { LiveError } from "./errors";

export type LiveResult<T> = { ok: true; data: T } | { ok: false; error: LiveError };

export type QuizAnswers = { goals: string[]; level: string | null; days: number[]; raceId: string | null };

export type MeetEligibility = {
  meetAgeOk: boolean;
  birthYearSet: boolean;
  needsBirthdayCheck: boolean;
  sanctioned: boolean;
  /** ISO 시각 또는 "infinity"(영구). */
  sanctionUntil: string | null;
  meetupJoinBannedUntil: string | null;
  temp: number;
  level: number;
  runs: number;
  accountDays: number | null;
  isPremium: boolean;
  crewConditionsOn: boolean;
  meetMinTempOn: boolean;
  /** limit null = 무제한(프리미엄, MASTER_PLAN §15-20 · 서버 plan_limits.pass_limit null). */
  limits: {
    crewRoomsOwned: { used: number; limit: number | null };
    chatRooms: { used: number; limit: number | null };
    /** 동시에 여는 정모(모집 중·확정, 시작 전). */
    meetupsHosting: { used: number; limit: number | null };
    /** 장소 추가 요청 검토 대기. */
    placeRequestsPending: { used: number; limit: number | null };
  };
  canCreateRoom: boolean;
  roomBlockers: string[];
  canOpenMeetup: boolean;
  meetupBlockers: string[];
};

export type RoomKind = "legacy" | "official" | "crew";
export type RoomStatus = "recruiting" | "open" | "paused" | "closed";
export type RoomRole = "leader" | "co_leader" | "member";

export type LiveRoom = {
  id: string;
  title: string;
  kind: RoomKind;
  isOfficial: boolean;
  status: RoomStatus;
  ownerId: string | null;
  sido: string | null;
  regionCode: string | null;
  description: string;
  rules: string;
  memberCount: number;
  recruitDeadline: string | null;
  closeAt: string | null;
  pinnedMessageId: string | null;
  createdAt: string | null;
  /** 방장이 고른 페이스 조("6:30"), 없으면 null(v24_meet_admin). */
  paceLabel: string | null;
};
export type MyRoom = LiveRoom & { role: RoomRole; mutedUntil: string | null; lastReadAt: string | null };

export type LiveMember = { userId: string; role: RoomRole; mutedUntil: string | null; nickname: string; temp: number | null };

export type LiveMessage = {
  id: string;
  roomId: string;
  senderId: string;
  body: string;
  stickerId: string | null;
  masked: boolean;
  maskKinds: string[];
  createdAt: string;
};
export type SentMessage = { id: string; body: string; masked: boolean; maskKinds: string[]; warning: string | null };

export type RoomEvent = { id: string; action: string; actorNickname: string | null; targetNickname: string | null; reason: string | null; createdAt: string };

export type LiveSticker = { id: string; setId: string; label: string | null; assetPath: string; sortOrder: number };

export type LiveMeetPlace = { id: string; name: string; category: string; lat: number; lon: number; regionCode: string | null };

export type MeetupStatus = "recruiting" | "confirmed" | "cancelled" | "completed" | "hidden";
export type MyMeetupStatus = "going" | "cancelled" | "late_cancel" | "attended" | "no_show";

export type LiveMeetup = {
  id: string;
  hostId: string;
  roomId: string | null;
  placeId: string;
  regionCode: string | null;
  title: string;
  description: string;
  startsAt: string;
  distanceM: number | null;
  paceLabel: string | null;
  beginnerWelcome: boolean;
  capacity: number;
  goingCount: number;
  status: MeetupStatus;
  masked: boolean;
  attendanceCheckedAt: string | null;
  place: LiveMeetPlace | null;
  hostNickname: string | null;
  hostTemp: number | null;
  /** 내 참석 상태(없으면 null). */
  mine: MyMeetupStatus | null;
};
export type MeetupMember = { userId: string; isHost: boolean; status: MyMeetupStatus; nickname: string };

export type CreateMeetupInput = {
  placeId: string;
  startsAt: string;
  capacity: number;
  title: string;
  description?: string;
  distanceM?: number | null;
  paceLabel?: string | null;
  beginnerWelcome?: boolean;
  roomId?: string | null;
};

export type TempLine = { id: number; delta: number; reason: string; label: string; note: string | null; dayKey: string; createdAt: string; appealable: boolean };

export type MySanction = { id: string; stage: number; reason: string; endsAt: string | null; appealed: boolean };

export type KickReason = "rule_violation" | "ad" | "contact_request" | "other";
export type MuteDuration = "1h" | "1d" | "off";
export type PraiseCategory = "on_time" | "pace" | "kind" | "guide" | "beginner_care";
export type RoomActionReportReason = "abuse" | "unfair_kick" | "harassment" | "other";

// ── v24_meet_admin: 알림 · 방장 화면 ──
export type NotificationKind =
  | "meetup_confirmed" | "meetup_cancelled" | "room_opened" | "room_paused" | "room_closed" | "room_close_notice" | "room_kicked" | "room_muted"
  | "room_leader_changed" | "sanction" | "meetup_join_ban" | "appeal_result" | "place_request_result"
  | "meetup_reminder" | "room_member_joined" | "room_recruit_expiring" | "meetup_at_risk"
  // v2s ⑲ 게시판(20261212160000): refId = 글 id · payload { post_id, title, comments, replies, last_at, last_comment_id, last_nickname } · 글 · 사람마다 1시간에 한 줄
  | "board_comment" | "board_reply";
export type LiveNotification = { id: number; kind: NotificationKind | string; refId: string | null; payload: Record<string, unknown>; createdAt: string; readAt: string | null };

export type RoomSettingsInput = { title: string; description: string; regionCode: string | null; paceLabel: string | null; rules: string[] };
export type RoomBan = { userId: string; nickname: string; reason: KickReason; bannedBy: string | null; bannedByRole: string; createdAt: string; liftedAt: string | null; liftedBy: string | null };
export type RoomActionLine = {
  id: string; action: string; actorNickname: string | null; actorRole: string; targetNickname: string | null;
  /** 사유(방장·부방장·운영자에게만). */
  reason: string | null;
  /** 말 막기 길이 · 바꾼 칸 이름 · 닫힌 이유(모두에게). */
  detail: string | null;
  createdAt: string; reportable: boolean; reported: boolean;
};
