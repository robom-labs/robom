// 서버 자료 → 지금 화면(모임·톡방 미리 보기와 같은 모양) 변환. 화면은 그대로 두고 자료만 바꾸려고 둔 층.
// 여기서는 다른 자료 파일을 "모양(type)"으로만 부른다(시험이 빌드 없이 바로 읽는다). 가림 이름표만 meet-mask 에서 가져온다.
import type { ChatItem, Meet, MeetTag, Room } from "@/data/meet-preview";
import type { Place, PlaceKind } from "@/data/places";
import type { SidoName } from "@/data/regions";
import { MASK_NAMES, type MaskKind, type MaskPart } from "@/data/meet-mask";
import { stickerFromServerId } from "./stickers";
import type { LiveMeetup, LiveMessage, LiveRoom, MyRoom, RoomEvent, TempLine } from "./types";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"] as const;
const KST = 9 * 3_600_000;

/** 한국 시각으로 쪼갠 날짜. */
export function kstParts(iso: string) {
  const at = new Date(Date.parse(iso) + KST);
  const month = at.getUTCMonth() + 1;
  const day = at.getUTCDate();
  const weekday = WEEK[at.getUTCDay()];
  const hour = at.getUTCHours();
  const minute = at.getUTCMinutes();
  return { year: at.getUTCFullYear(), month, day, weekday, hour, minute, time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`, dateKey: at.toISOString().slice(0, 10) };
}
const dayNumber = (dateKey: string) => Math.round(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000);
/** 오늘(한국)에서 며칠 뒤인가. */
export function daysFromToday(iso: string, now = new Date()) {
  return dayNumber(kstParts(iso).dateKey) - dayNumber(kstParts(now.toISOString()).dateKey);
}

/** "오전 7:00" · "오후 1:30" · "저녁 7:30"(톡 시각). */
export function clockOf(iso: string) {
  const { hour, minute } = kstParts(iso);
  const word = hour < 12 ? "오전" : hour < 17 ? "오후" : "저녁";
  return `${word} ${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
}

/** 서버 장소 종류 → 사이트 장소 종류(그린 지도 바탕). */
const CATEGORY_KIND: Record<string, PlaceKind> = { park: "공원", riverside: "강변", track: "운동장", lake: "호수", trail: "숲길", hill: "언덕", beach: "해변", indoor: "실내", station_exit: "공원", plaza: "공원" };
export const CATEGORY_LABEL: Record<string, string> = { park: "공원", riverside: "강변", track: "트랙·운동장", lake: "호수", trail: "둘레길·산책로", hill: "언덕", beach: "해변", indoor: "실내", station_exit: "역 출구", plaza: "광장" };
/** 서버 장소 종류 → 사이트 장소 종류(그린 지도 바탕 · 칩 그림). 모르는 종류는 공원. */
export const placeKindOf = (category: string): PlaceKind => CATEGORY_KIND[category] ?? "공원";

export function splitRegion(code: string | null | undefined): { sido: SidoName; city: string } {
  const [sido, ...rest] = (code ?? "").split(" ");
  return { sido: (sido || "서울") as SidoName, city: rest.join(" ") || (sido === "세종" ? "세종시" : "") };
}

export type LiveMeet = Meet & { livePlace: Place; diff: number; hostId: string; hostTemp: number | null; mine: LiveMeetup["mine"]; startsAt: string; status: LiveMeetup["status"]; live: true };

export function toMeetView(meetup: LiveMeetup, now = new Date()): LiveMeet {
  const when = kstParts(meetup.startsAt);
  const region = splitRegion(meetup.regionCode ?? meetup.place?.regionCode);
  const place: Place = meetup.place
    ? { id: meetup.place.id, name: meetup.place.name, kind: CATEGORY_KIND[meetup.place.category] ?? "공원", sido: region.sido, city: region.city, lat: meetup.place.lat, lng: meetup.place.lon, course: null }
    : { id: meetup.placeId, name: "정모 장소", kind: "공원", sido: region.sido, city: region.city, lat: 37.5665, lng: 126.978, course: null };
  const tags: MeetTag[] = [];
  if (when.weekday === "토" || when.weekday === "일") tags.push("주말");
  else if (when.hour >= 17) tags.push("평일 저녁");
  if (meetup.beginnerWelcome) tags.push("초보 환영");
  return {
    id: meetup.id,
    title: meetup.title,
    month: when.month,
    day: when.day,
    weekday: when.weekday,
    time: when.time,
    placeId: meetup.placeId,
    spot: meetup.place ? CATEGORY_LABEL[meetup.place.category] ?? "공공장소" : "공공장소",
    sido: region.sido,
    city: region.city,
    km: meetup.distanceM ? Math.round(meetup.distanceM / 100) / 10 : 0,
    paces: meetup.paceLabel ? [meetup.paceLabel] : [],
    host: meetup.hostNickname ?? "러너",
    going: meetup.goingCount,
    cap: meetup.capacity,
    room: meetup.roomId ?? "",
    tags,
    recruiting: meetup.goingCount < 3,
    livePlace: place,
    diff: daysFromToday(meetup.startsAt, now),
    hostId: meetup.hostId,
    hostTemp: meetup.hostTemp,
    mine: meetup.mine,
    startsAt: meetup.startsAt,
    status: meetup.status,
    live: true,
  };
}

export type LiveRoomView = Room & { live: true; status: LiveRoom["status"]; kind: LiveRoom["kind"]; role: MyRoom["role"] | null; mutedUntil: string | null; recruiting: boolean; closeAt: string | null; pinnedMessageId: string | null; regionCode: string | null };

/** extras.roomMin = 방이 열리는 최소 인원(서버 스위치 meet.room_min_members, lib/live/chat-list). 모르면 옛 3명. */
export function toRoomView(room: LiveRoom | MyRoom, extras: { leaderName?: string | null; meetId?: string; last?: Room["last"]; unread?: number; roomMin?: number } = {}): LiveRoomView {
  const region = room.regionCode ? splitRegion(room.regionCode) : null;
  const sido = (room.sido ?? region?.sido ?? "서울") as SidoName;
  const mine = "role" in room ? room : null;
  const area = room.regionCode ?? (room.isOfficial ? `${sido} 전체` : sido);
  const min = extras.roomMin ?? 3;
  return {
    id: room.id,
    name: room.title,
    type: room.kind === "crew" ? "크루" : room.regionCode ? "동네" : "지역",
    area,
    members: room.memberCount,
    host: room.isOfficial ? "로봄 운영팀" : extras.leaderName ?? "",
    meetId: extras.meetId,
    last: extras.last ?? { who: "", text: room.status === "recruiting" ? `모집 중 · ${min}명이면 열림` : room.status === "paused" ? `${min}명 모이면 대화 시작` : room.description || "새 말 없음", time: "" },
    unread: extras.unread ?? 0,
    sido,
    official: room.isOfficial || undefined,
    live: true,
    status: room.status,
    kind: room.kind,
    role: mine?.role ?? null,
    mutedUntil: mine?.mutedUntil ?? null,
    recruiting: room.status === "recruiting",
    closeAt: room.closeAt,
    pinnedMessageId: room.pinnedMessageId,
    regionCode: room.regionCode,
  };
}

/** 서버 가림 표시("(가림)")를 화면 조각으로. 서버 종류 이름(messenger) → 사이트 이름(id). */
const SERVER_MASK: Record<string, MaskKind> = { phone: "phone", email: "email", account: "account", link: "link", messenger: "id" };
export const SERVER_MASK_TOKEN = "(가림)";
export function maskKindsOf(kinds: string[]): MaskKind[] {
  return [...new Set(kinds.map((kind) => SERVER_MASK[kind]).filter((kind): kind is MaskKind => Boolean(kind)))];
}
export function serverMaskParts(body: string, kinds: string[]): MaskPart[] {
  const mapped = maskKindsOf(kinds);
  const kind: MaskKind = mapped[0] ?? "link";
  const label = mapped.length === 1 ? `${MASK_NAMES[kind]} 가림` : "연락처 가림";
  const parts: MaskPart[] = [];
  body.split(SERVER_MASK_TOKEN).forEach((piece, index) => {
    if (index > 0) parts.push({ t: "mask", kind, label });
    if (piece) parts.push({ t: "text", v: piece });
  });
  return parts.length ? parts : [{ t: "text", v: body }];
}

function dateLabel(iso: string, now: Date) {
  const { month, day, weekday } = kstParts(iso);
  const diff = daysFromToday(iso, now);
  return `${diff === 0 ? "오늘 · " : diff === -1 ? "어제 · " : ""}${month}월 ${day}일 ${weekday}요일`;
}

const EVENT_TEXT: Record<string, (event: RoomEvent) => string> = {
  kick: (e) => `${e.actorNickname ?? "방장"}님이 ${e.targetNickname ?? "멤버"}님을 내보냈어요`,
  mute: (e) => `${e.targetNickname ?? "멤버"}님 말 막기`,
  pin: (e) => `${e.actorNickname ?? "방장"}님이 공지를 고정했어요`,
  transfer: (e) => `${e.actorNickname ?? "방장"}님이 ${e.targetNickname ?? "멤버"}님에게 방장을 넘겼어요`,
  auto_transfer: (e) => `방장 바뀜 · ${e.targetNickname ?? "멤버"}님`,
  admin_revoke: () => "운영팀이 방장을 바꿨어요",
  close_notice: () => "방 닫기 예고 · 7일 뒤",
  close_cancel: () => "방 닫기 예고 취소",
  close: () => "방 닫힘",
  // 몇 명에서 열리고 멈추는지는 그때 서버 스위치 값이라 숫자를 적지 않는다.
  open: () => "대화 시작",
  pause: () => "인원 부족 · 대화 멈춤",
  co_leader_add: (e) => `${e.targetNickname ?? "멤버"}님 부방장 지정`,
  co_leader_remove: (e) => `${e.targetNickname ?? "멤버"}님 부방장 해제`,
  edit_info: () => "방 소개·규칙 바뀜",
};
const KICK_LABEL: Record<string, string> = { rule_violation: "규칙 위반", ad: "광고", contact_request: "연락처 요구", other: "기타" };

/** 대화 + 방 알림 → 날짜 줄이 끼인 화면 목록(오래된 것 → 새 것). names 는 user id → 닉네임. */
export function toChatItems(messages: LiveMessage[], names: Map<string, string>, events: RoomEvent[] = [], now = new Date()): ChatItem[] {
  type Entry = { at: string; item: ChatItem };
  const entries: Entry[] = [];
  for (const message of messages) {
    const who = names.get(message.senderId) ?? "러너";
    const sticker = stickerFromServerId(message.stickerId);
    if (sticker) entries.push({ at: message.createdAt, item: { k: "sticker", id: message.id, who, set: sticker.set as Extract<ChatItem, { k: "sticker" }>["set"], n: sticker.n, time: clockOf(message.createdAt) } });
    else {
      const masks = message.masked ? maskKindsOf(message.maskKinds) : [];
      entries.push({ at: message.createdAt, item: { k: "msg", id: message.id, who, parts: message.masked ? serverMaskParts(message.body, message.maskKinds) : [{ t: "text", v: message.body }], time: clockOf(message.createdAt), masks: masks.length ? masks : undefined } });
    }
  }
  for (const event of events) {
    const text = EVENT_TEXT[event.action]?.(event);
    if (!text) continue;
    const leaderNote = event.reason ? `사유 ${KICK_LABEL[event.reason] ?? event.reason}` : undefined;
    entries.push({ at: event.createdAt, item: { k: "sys", id: `ev-${event.id}`, text, leaderNote } });
  }
  entries.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const out: ChatItem[] = [];
  let lastDay = "";
  for (const entry of entries) {
    const key = kstParts(entry.at).dateKey;
    if (key !== lastDay) {
      out.push({ k: "date", id: `d-${key}`, text: dateLabel(entry.at, now) });
      lastDay = key;
    }
    out.push(entry.item);
  }
  return out;
}

/** 온도 원장 한 줄 → "왜 바뀌었나" 줄(내 정보·모임에서 보이는 나). */
export function toTempLines(lines: TempLine[]) {
  return lines.map((line) => ({ id: line.id, date: line.dayKey, label: line.label, note: line.note ?? undefined, applied: line.delta, appealable: line.appealable }));
}

/** 이름 → 얼굴 동그라미 색(닉네임마다 늘 같은 색). */
const COLORS = ["#f35f46", "#5b8dff", "#ff8a3d", "#1fbf75", "#8b5cf6", "#0ea5b7", "#d6457a", "#a0703c", "#2c5bd6", "#0a6a3c"];
export function colorOf(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return COLORS[hash % COLORS.length];
}
