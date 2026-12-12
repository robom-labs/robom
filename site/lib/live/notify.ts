// 알림 한 줄 → 화면 모양(보드 PcTop "알림 패널"). 명사형 한 줄 제목 + 작은 글씨 한 줄 + 갈 곳.
// 서버 알림 종류(meet_notifications.kind)는 v24_meet_safety · v24_meet_admin 이 만든다. 모르는 종류는 "알림" 한 줄로.
import type { LiveNotification } from "./types";

export type NotifyGroup = "meet" | "room" | "ops";
export type NotifyTone = "coral" | "green" | "blue" | "amber" | "red" | "plain";
export type NotifyIcon = "cal" | "users" | "chat" | "clock" | "pin" | "scale" | "shield";
export type NotifyView = { title: string; sub: string; href: string; group: NotifyGroup; tone: NotifyTone; icon: NotifyIcon };

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : "");
const KST = 9 * 3_600_000;

/** "오전 7:00" 꼴(한국 시각). */
export function clockWordOf(iso: string) {
  const at = new Date(Date.parse(iso) + KST);
  const hour = at.getUTCHours();
  return `${hour < 12 ? "오전" : hour < 18 ? "오후" : "저녁"} ${hour % 12 || 12}:${String(at.getUTCMinutes()).padStart(2, "0")}`;
}
/** "오늘 · 내일 · 12월 14일" 꼴(한국 날짜, now 기준). */
export function dayWordOf(iso: string, now = Date.now()) {
  const day = (ms: number) => Math.floor((ms + KST) / 86_400_000);
  const diff = day(Date.parse(iso)) - day(now);
  if (diff === 0) return "오늘";
  if (diff === 1) return "내일";
  const at = new Date(Date.parse(iso) + KST);
  return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일`;
}
/** 알림 받은 때: "방금 · n분 전 · n시간 전 · 어제 · 12월 4일". */
export function agoWordOf(iso: string, now = Date.now()) {
  const ms = now - Date.parse(iso);
  if (ms < 60_000) return "방금";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}분 전`;
  const days = Math.floor((now + KST) / 86_400_000) - Math.floor((Date.parse(iso) + KST) / 86_400_000);
  if (days <= 0) return `${Math.max(1, Math.floor(ms / 3_600_000))}시간 전`;
  if (days === 1) return "어제";
  return dayWordOf(iso, now);
}

const STAGE = ["경고", "1일", "3일", "7일", "30일", "영구"];

export function notificationView(item: LiveNotification, now = Date.now()): NotifyView {
  const p = item.payload ?? {};
  const title = text(p.title);
  const room = item.refId ? `/meet/chat/room/?room=${encodeURIComponent(item.refId)}` : "/meet/chat/";
  switch (item.kind) {
    case "meetup_reminder": {
      const at = text(p.starts_at);
      return { title: at ? `정모 · ${dayWordOf(at, now)} ${clockWordOf(at)}` : "정모 알림", sub: [title, text(p.place)].filter(Boolean).join(" · "), href: "/meet/", group: "meet", tone: "coral", icon: "cal" };
    }
    case "meetup_confirmed": return { title: "정모 확정 · 3명 모임", sub: title, href: "/meet/", group: "meet", tone: "green", icon: "cal" };
    case "meetup_cancelled": return { title: p.reason === "not_enough" ? "정모 취소 · 3명 안 됨" : "정모 취소", sub: title, href: "/meet/", group: "meet", tone: "red", icon: "cal" };
    case "meetup_at_risk": {
      const at = text(p.cancel_at);
      return { title: `정모 취소 예고 · ${Number(p.going ?? 0)}/3명`, sub: [title, at ? `${clockWordOf(at)}까지 3명 안 되면 취소` : ""].filter(Boolean).join(" · "), href: "/meet/", group: "meet", tone: "amber", icon: "clock" };
    }
    case "meetup_join_ban": return { title: "정모 참석 막힘 · 30일", sub: "노쇼 2번", href: "/meet/", group: "ops", tone: "red", icon: "shield" };
    case "room_opened": return { title: "크루방 열림 · 3명 모임", sub: [title, "대화 시작"].filter(Boolean).join(" · "), href: room, group: "room", tone: "green", icon: "users" };
    case "room_member_joined": return { title: `새 멤버 · ${text(p.nickname) || "러너"}님`, sub: [title, p.members ? `${Number(p.members)}명` : ""].filter(Boolean).join(" · "), href: room, group: "room", tone: "blue", icon: "chat" };
    case "room_recruit_expiring": {
      const at = text(p.close_at);
      return { title: `자동 닫힘 예고 · ${at ? dayWordOf(at, now) : "곧"}`, sub: [title, `모집 ${Number(p.members ?? 1)}/3명`].filter(Boolean).join(" · "), href: room, group: "room", tone: "amber", icon: "clock" };
    }
    case "room_paused": return { title: "대화 멈춤 · 3명 미만", sub: title, href: room, group: "room", tone: "plain", icon: "users" };
    case "room_closed": return { title: "방 닫힘", sub: title, href: "/meet/chat/", group: "room", tone: "plain", icon: "users" };
    case "room_close_notice": {
      const at = text(p.close_at);
      return { title: `방 닫기 예고 · ${at ? dayWordOf(at, now) : "7일 뒤"}`, sub: title, href: room, group: "room", tone: "amber", icon: "clock" };
    }
    case "room_kicked": return { title: "톡방에서 내보내짐", sub: [title, "부당하면 신고"].filter(Boolean).join(" · "), href: `/meet/chat/?report=${encodeURIComponent(text(p.action_id))}`, group: "ops", tone: "red", icon: "shield" };
    case "room_muted": { const at = text(p.until); return { title: "말 막기", sub: at ? `${dayWordOf(at, now)} ${clockWordOf(at)}까지` : "", href: room, group: "ops", tone: "amber", icon: "shield" }; }
    case "room_leader_changed": return { title: p.auto ? "방장 넘겨받음 · 자동" : "방장 넘겨받음", sub: title, href: room, group: "room", tone: "blue", icon: "users" };
    case "sanction": {
      const stage = Number(p.stage ?? 0);
      const at = text(p.ends_at);
      return { title: `이용 제한 · ${STAGE[stage] ?? "제재"}`, sub: stage === 0 ? "경고 · 다음엔 기간 제한" : at ? `${dayWordOf(at, now)} ${clockWordOf(at)}까지 · 이의 신청 1번` : "이의 신청 1번", href: "/meet/", group: "ops", tone: "red", icon: "shield" };
    }
    case "appeal_result": return { title: `이의 신청 결과 · ${p.accepted ? "받아들임" : "거절"}`, sub: p.kind === "temp" ? (p.accepted ? "러닝 온도 되돌림" : "러닝 온도 그대로") : p.accepted ? "제재 풂" : "제재 그대로", href: "/me/", group: "ops", tone: p.accepted ? "green" : "plain", icon: "scale" };
    // ⑲ 게시판(BOARD_API §7): 내 글에 댓글 · 내 댓글에 답글. 1시간에 한 줄로 묶임 — payload.comments · replies · last_nickname · last_comment_id. ref_id = 글 id.
    case "board_comment":
    case "board_reply": {
      const reply = item.kind === "board_reply";
      const n = Math.max(1, Number(reply ? p.replies ?? p.comments : p.comments) || 1);
      const who = text(p.last_nickname);
      const postId = item.refId ?? text(p.post_id);
      const spot = text(p.last_comment_id) ? `#c-${encodeURIComponent(text(p.last_comment_id))}` : "#bd-comments";
      return { title: [reply ? `내 댓글에 답글 ${n}개` : `내 글에 댓글 ${n}개`, who].filter(Boolean).join(" · "), sub: title, href: postId ? `/board/post/?id=${encodeURIComponent(postId)}${spot}` : "/board/", group: "meet", tone: "blue", icon: "chat" };
    }
    case "place_request_result": return p.approved
      ? { title: `장소 요청 승인 · ${text(p.name)}`, sub: "정모 장소로 추가됨", href: "/meet/", group: "meet", tone: "green", icon: "pin" }
      : { title: `장소 요청 거절 · ${text(p.name)}`, sub: text(p.reason) || "공공장소만", href: "/meet/", group: "meet", tone: "plain", icon: "pin" };
    default: return { title: "알림", sub: title, href: "/meet/", group: "ops", tone: "plain", icon: "chat" };
  }
}

export const NOTIFY_TABS: { key: "all" | NotifyGroup; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "meet", label: "정모" },
  { key: "room", label: "톡방" },
  { key: "ops", label: "운영" },
];
