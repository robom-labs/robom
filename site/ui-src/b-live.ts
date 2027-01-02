// 정모, 톡, 피드의 진짜 자료(모임을 열 때만 받는 묶음). 서버 창구는 lib/live 그대로, 여기서는 화면이 쓰기 쉬운 모양으로만 바꿔요.
// 좌표는 서버로 보내지 않아요: 동네 둘레 시·군·구 이름만 보내고 거리는 이 기기에서 셈해요(정모를 만들 때 고른 모이는 곳만 보내요).
import {
  COMMUNITY_RULES, LIVE_RPC, LIVE_TABLE, appealSanction, blockUser, listMyBlocks, unblockUser, cancelMeetup, changeNickname, confirmMeetBirthday, getMeetEligibility, getMySanction, getNicknameStatus, joinMeetup, joinRoom, leaveMeetup, leaveRoom,
  listMeetPlaces, listMeetupMembers, listMessages, listMyRooms, listRoomMembers, listStickers, listUnreadCounts, nicknameCheck, reportMessage, reportUser, createCrewRoom, sendChat, sendSticker, setBirthYearOnce, toMessage, touchRoom,
} from "@/lib/live/api";
import { talkFindRooms } from "@/lib/live/talk-v2";
import { listFeedV2, reportFeed, FEED_REPORT_REASONS, type FeedPostV2 } from "@/lib/live/feed-v2";
import { getRoomMin, listTime, ROOM_MIN_OLD } from "@/lib/live/chat-list";
import { countMeetupsIn, listMeetupsNear, type FoundMeetup } from "@/lib/live/meet-find";
import {
  addFeedComment, cheerPost, createFeedPost, createMeetupAt, deleteFeedComment, deleteFeedPost, joinDongRoom, joinRaceRoom, listFeedComments, listRoomGroups, mergeOlder, olderCursor, pollWhileVisible, subscribeWhileVisible,
  type CreateMeetupV2Input, type FeedCursor, type RoomGroupLine,
} from "@/lib/live/meet-v2";
import { errorText, toLiveError } from "@/lib/live/errors";
import { getLiveDb } from "@/lib/live/mode";
import { NICKNAME_TEXT } from "@/lib/live/nickname";
import { stickerFromServerId } from "@/lib/live/stickers";
/** 보이는 동안만 이어 두는 기준. PC 에서 톡방을 따로 뜬 창으로 보면 큰 창이 가려져도 이어 둔다(real-pc.js 가 준다). */
const liveDoc = () => (globalThis as { liveDoc?: Document }).liveDoc ?? document;
import { HIDDEN_BODY, isHidden, subscribeTalkRoom, talkFallback, talkHideMessage, talkRoomInfo, talkSetNotify, talkUnreadCounts } from "@/lib/live/talk-v2";
import type { LiveDb } from "@/lib/live/db";
import type { LiveMessage, LiveResult, MeetEligibility } from "@/lib/live/types";
import { regionsNear } from "@/lib/meet-find";
import { REGIONS, findRegion, migrateRegionKey } from "@/data/regions";
import { todayInKorea } from "@/lib/dates";
import { MEET_NAVER_NAME_ON, MEET_PIN_ANYWHERE_ON, NEW_UI_FEED_ON, NEW_UI_MEET_ON, NEW_UI_MORE_ON } from "@/lib/site";
import { editMeetup, getExtras, getMoreFlags, myFriends, mySeatAlerts, photoUrl, sendPhoto, sendPlace, sendPoll, sendReply, setFriend, setSeatAlert, votePoll, type MeetupPatch } from "@/lib/live/talk-more";

type Row = Record<string, unknown>;
export type Me = { id: string; nickname: string | null; region: string | null };
export type Out<T> = { ok: true; data: T } | { ok: false; code: string; text: string };
/** 서버의 한 줄에서 가운뎃점을 쉼표로(새 화면 말투). */
const say = (text: string) => text.replace(/\s*·\s*/g, ", ");
const out = <T, R>(result: LiveResult<T>, map: (data: T) => R): Out<R> => (result.ok ? { ok: true, data: map(result.data) } : { ok: false, code: result.error.code, text: say(result.error.text) });
const same = <T,>(data: T) => data;
/** 서버에 그 기능이 아직 없음(함수를 못 찾음). */
const missing = (result: { ok: boolean; error?: { raw?: string } }) => !result.ok && /could not find the function|PGRST202/i.test(result.error?.raw ?? "");

/** 이 자리 둘레의 시·군·구 이름(30곳까지). 셈은 이 기기에서만. */
const codesNear = (at: readonly [number, number], key: string | null) => regionsNear({ lat: at[0], lng: at[1], key }, null, 30);

/** 화면이 쓰는 시도 이름: 전남광주는 광주와 전남으로 나눠 부른다. */
const sdOf = (sido: string, city: string) => (sido === "전남광주" ? (/^(동구|서구|남구|북구|광산구)$/.test(city) ? "광주" : "전남") : sido);
const spotOf = (code: string | null): { sd: string; gu: string; mid: [number, number] | null } => {
  const region = code ? findRegion(migrateRegionKey(code)) : undefined;
  return region ? { sd: sdOf(region.sido, region.city), gu: region.city, mid: [region.lat, region.lng] } : { sd: "", gu: "", mid: null };
};
/** 지도 칸의 이름(인천 서구, 경기 수원시장안구)을 지금 지역 이름(인천 서해구와 검단구, 경기 수원시)으로. */
const INCHEON_NOW: Record<string, string[]> = { "인천 중구": ["인천 영종구", "인천 제물포구"], "인천 동구": ["인천 제물포구"], "인천 서구": ["인천 서해구", "인천 검단구"] };
const nowNames = (name: string): string[] => INCHEON_NOW[name] ?? [name.replace(/^(\S+ \S+시)\S+구$/, "$1")];
/** 화면에서 고른 지역("all", "sd:부산", "g:부산 해운대구")의 시·군·구 이름. 한 곳이면 둘레까지. "me" 는 빈 목록. */
export const areaCodes = (area: string): string[] => {
  if (area === "all") return REGIONS.map((region) => region.key);
  if (area.startsWith("sd:")) return REGIONS.filter((region) => sdOf(region.sido, region.city) === area.slice(3)).map((region) => region.key);
  if (!area.startsWith("g:")) return [];
  const names = nowNames(area.slice(2));
  const found = REGIONS.filter((item) => { const own = `${sdOf(item.sido, item.city)} ${item.city}`; return names.some((name) => name === own || name.startsWith(`${own} `) || own.startsWith(`${name} `)); });
  return [...new Set((names.length > 1 ? found : found.slice(0, 1)).flatMap((region) => codesNear([region.lat, region.lng], region.key)))];
};

/** 손님: 동네 둘레의 정모 수만(내용 없이). 서버가 안 되면 null. */
/** 손님에게 가까운 정모 수를 물을지. 운영 서버에 meetup_counts_in(20261212140000)이 아직 없어 404 만 남는다. 적용한 뒤에 켠다. */
const GUEST_COUNT_ON: boolean = false;
/** 피드를 여는 스위치(lib/site.ts). 화면 글에서 피드라는 말을 뺄 때도 본다. */
export const feedOn = NEW_UI_FEED_ON;
/** 정모와 톡을 여는 스위치(lib/site.ts). 닫혀 있을 때의 모습은 real-b-closed.js. */
export const meetOn = NEW_UI_MEET_ON;
/** 정모 장소를 지도 아무 곳에나 찍을 수 있는지(lib/site.ts). 꺼져 있으면 로봄 장소 목록에서만. */
export const pinAnywhere = MEET_PIN_ANYWHERE_ON;
/** 고른 자리의 건물 이름을 네이버 지도로 찾을지(lib/site.ts). 아무 곳에나 찍기가 켜져 있을 때만 쓰인다. */
export const naverName = MEET_NAVER_NAME_ON;
export async function guestCount(at: readonly [number, number], key: string | null): Promise<{ n: number; few: boolean } | null> {
  if (!GUEST_COUNT_ON) return null;
  const db = await getLiveDb();
  if (!db) return null;
  const result = await countMeetupsIn(db, codesNear(at, key));
  if (!result.ok) return null;
  return { n: result.data.reduce((sum, row) => sum + (row.meetups ?? 0), 0), few: result.data.some((row) => row.few) };
}
export const configured = async () => Boolean(await getLiveDb());

export type UiMeet = {
  id: string; room: string | null; host: string; title: string; date: string; time: string; place: string; hint: string; at: [number, number] | null;
  km: number | null; paces: string[]; cap: number; going: number; mine: boolean; joined: boolean; open: boolean;
  sd: string; gu: string; mid: [number, number] | null;
};
const toMeet = (meId: string) => (row: FoundMeetup): UiMeet => {
  const kst = new Date(Date.parse(row.startsAt) + 9 * 3_600_000).toISOString();
  const spot = row.pin ?? (row.place ? { lat: row.place.lat, lon: row.place.lon, label: row.place.name } : null);
  return {
    id: row.id, room: row.roomId, host: row.hostId, title: row.title, date: kst.slice(0, 10), time: kst.slice(11, 16), place: spot?.label || row.regionCode || "모이는 곳", hint: row.hint ?? "",
    at: spot ? [spot.lat, spot.lon] : null, km: row.distanceM ? Math.round(row.distanceM / 100) / 10 : null, paces: row.paceGroups, cap: row.capacity, going: row.goingCount,
    mine: row.hostId === meId, joined: row.mine === "going", open: row.status === "recruiting" || row.status === "confirmed", ...spotOf(row.regionCode),
  };
};

export type UiRoom = {
  id: string; title: string; kind: string; count: number; joined: boolean; unread: number; last: string; who: string; when: string; at: number; meet: string | null; race: string | null; region: string | null; waiting: boolean; mode: string; sd: string; gu: string; day?: string;
};
/** 옛 앱의 방 셋. 웹에서는 쓰지 않는다(lib/live/api.ts listRooms 와 같게). */
export const OLD_APP_ROOMS: ReadonlySet<string> = new Set(["daily", "races", "shoes"]);
const roomKey = (line: RoomGroupLine) => line.roomId ?? `dong:${line.regionCode ?? ""}`;
const toUiRoom = (line: RoomGroupLine): UiRoom => ({
  id: roomKey(line), title: line.title, kind: line.roomType, count: line.memberCount, joined: line.joined, unread: line.unread ?? 0,
  last: line.last ? line.last.body.trim() || "이모티콘" : "", who: line.last?.sender ?? "", when: line.last ? listTime(line.last.at) : "", at: Date.parse(line.last?.at ?? line.sortAt ?? "") || 0,
  meet: line.meetupId, race: line.raceId, region: line.regionCode, waiting: line.status === "recruiting", mode: "all", sd: spotOf(line.regionCode).sd, gu: spotOf(line.regionCode).gu,
});

export type UiMessage = { id: string; from: string; text: string; sticker: { set: string; n: number } | null; time: string; at: string };
const toUiMessage = (message: LiveMessage, hidden = false): UiMessage => {
  const kst = new Date(Date.parse(message.createdAt) + 9 * 3_600_000);
  const hour = kst.getUTCHours();
  const today = todayInKorea();
  const day = kst.toISOString().slice(0, 10);
  const clock = `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
  return { id: message.id, from: message.senderId, text: hidden ? HIDDEN_BODY : message.body, sticker: hidden ? null : stickerFromServerId(message.stickerId), time: day === today ? clock : `${Number(day.slice(5, 7))}/${Number(day.slice(8))} ${clock}`, at: message.createdAt };
};

export type UiPost = { id: string; from: string; name: string; text: string; topic: string | null; run: { km: number | null; sec: number | null } | null; cheers: number; cheered: boolean; comments: number; mine: boolean; ago: string; region: string | null };
const ago = (iso: string) => {
  const min = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  return min < 1 ? "방금" : min < 60 ? `${min}분 전` : min < 1440 ? `${Math.floor(min / 60)}시간 전` : min < 1440 * 7 ? `${Math.floor(min / 1440)}일 전` : listTime(iso);
};
const toPost = (post: FeedPostV2): UiPost => ({
  id: post.id, from: post.authorId, name: post.authorNickname, text: post.body, topic: post.topic, run: post.run ? { km: post.run.km, sec: post.run.sec } : null,
  cheers: post.cheerCount, cheered: post.cheered, comments: post.commentCount, mine: post.mine, ago: ago(post.createdAt), region: post.region,
});

export type Lock = "ok" | "teen" | "birthday" | "year" | "sanction";
const lockOf = (elig: MeetEligibility): Lock => (!elig.birthYearSet ? "year" : elig.needsBirthdayCheck ? "birthday" : !elig.meetAgeOk ? "teen" : elig.sanctioned ? "sanction" : "ok");
const PAGE = 50;

/** 로그인한 사람의 모임. 서버 값이 없는 빌드면 null. */
export async function openLive(me: Me) {
  const found = await getLiveDb();
  if (!found) return null;
  const db: LiveDb = found;
  const consent = () => db.rpc(LIVE_RPC.recordConsent, { next_consent_type: COMMUNITY_RULES.type, next_consent_version: COMMUNITY_RULES.version, next_action: "ACCEPTED" });
  const roomsOld = async (): Promise<UiRoom[]> => {
    const mine = await listMyRooms(db, me.id);
    if (!mine.ok) return [];
    const unread = await listUnreadCounts(db, me.id, mine.data);
    return mine.data.map((room) => ({ id: room.id, title: room.title, kind: "crew", count: room.memberCount, joined: true, unread: unread.get(room.id) ?? 0, last: "", who: "", when: "", at: 0, meet: null, race: null, region: room.regionCode, waiting: room.status === "recruiting", mode: "all", sd: spotOf(room.regionCode).sd, gu: spotOf(room.regionCode).gu }));
  };
  return {
    me,
    async lock(): Promise<Out<{ lock: Lock; until: string | null; canOpen: boolean; why: string[] }>> {
      return out(await getMeetEligibility(db), (elig) => ({ lock: lockOf(elig), until: elig.sanctionUntil, canOpen: elig.canOpenMeetup, why: elig.meetupBlockers.map((code) => say(errorText(code))) }));
    },
    birthday: async (passed: boolean) => out(await confirmMeetBirthday(db, passed), (data) => data.meetAgeOk),
    year: async (year: number) => out(await setBirthYearOnce(db, year), (data) => data.meetAgeOk),
    sanction: async () => out(await getMySanction(db, me.id), same),
    appeal: async (id: string, body: string) => out(await appealSanction(db, id, body), () => true),
    consent,
    // 정모
    /** 둘레의 정모와 내가 참가한 정모(다른 동네도). known = 계획에 담아 둔 정모 id. 취소된 것은 cancelled 로 알린다. */
    async meets(at: readonly [number, number], key: string | null, known: readonly string[] = [], area = "me"): Promise<Out<{ list: UiMeet[]; cancelled: { id: string; room: string | null }[] }> & { gone?: boolean }> {
      const going = await db.query<Row>(LIVE_TABLE.meetupMembers, { select: "meetup_id", filters: [{ col: "user_id", op: "eq", value: me.id }, { col: "status", op: "eq", value: "going" }], limit: 50 });
      const ids = [...new Set([...(going.data ?? []).map((row) => String(row.meetup_id)), ...known])].slice(0, 100);
      const rows = ids.length ? (await db.query<Row>(LIVE_TABLE.meetups, { select: "id,room_id,region_code,status", filters: [{ col: "id", op: "in", value: ids }] })).data ?? [] : [];
      const codes = [...new Set([...codesNear(at, key), ...areaCodes(area), ...rows.map((row) => String(row.region_code ?? "")).filter(Boolean)])];
      const result = await listMeetupsNear(db, codes);
      if (!result.ok) return result.missing ? { ok: false, code: "MISSING", text: "", gone: true } : { ok: false, code: result.error.code, text: say(result.error.text) };
      return { ok: true, data: { list: result.data.map(toMeet(me.id)).filter((meet) => meet.open), cancelled: rows.filter((row) => row.status === "cancelled").map((row) => ({ id: String(row.id), room: row.room_id ? String(row.room_id) : null })) } };
    },
    /** 모이기 좋은 곳(서버의 공개 장소). 못 받으면 빈 목록. */
    async places(): Promise<[string, number, number, string][]> {
      const result = await listMeetPlaces(db, { limit: 1000 }); // 이름 차례라 500곳에서 자르면 「한강공원」 같은 뒤쪽 이름이 빠진다
      return result.ok ? result.data.map((place) => [place.name, place.lat, place.lon, place.id]) : [];
    },
    members: async (id: string) => out(await listMeetupMembers(db, id), (rows) => rows.filter((row) => row.status === "going" || row.status === "attended").map((row) => ({ id: row.userId, name: row.nickname, host: row.isHost }))),
    join: async (id: string) => out(await joinMeetup(db, id), same),
    leave: async (id: string) => out(await leaveMeetup(db, id), same),
    cancel: async (id: string) => out(await cancelMeetup(db, id), () => true),
    create: async (input: CreateMeetupV2Input) => out(await createMeetupAt(db, input), (made) => ({ id: made.meetupId, room: made.roomId })),
    // 톡
    async rooms(): Promise<Out<UiRoom[]>> {
      const groups = await listRoomGroups(db, me.region);
      if (!groups.ok) return missing(groups) ? { ok: true, data: await roomsOld() } : { ok: false, code: groups.error.code, text: say(groups.error.text) };
      const seen = new Set<string>();
      const all: UiRoom[] = [];
      for (const key of ["mine", "dong", "meetup_race", "topic"] as const) for (const line of groups.data[key]) {
        const room = toUiRoom(line);
        if (line.status === "closed" || seen.has(room.id) || OLD_APP_ROOMS.has(room.id)) continue;
        seen.add(room.id);
        all.push(room);
      }
      const counts = await talkUnreadCounts(db, all.filter((room) => room.joined).map((room) => room.id));
      if (counts.ok) for (const count of counts.data) { const room = all.find((item) => item.id === count.roomId); if (room) room.mode = count.notifyMode; }
      return { ok: true, data: all };
    },
    /** 전국의 방(들어가지 않은 방도). 지역과 대회는 표에서, 크루는 차단한 사람의 방을 빼 주는 함수에서. */
    async roomsFar(): Promise<Out<UiRoom[]>> {
      const [table, crews] = await Promise.all([
        db.query<Row>(LIVE_TABLE.rooms, { select: "id,title,room_type,status,member_count,region_code,sido,race_id,race_date", filters: [{ col: "room_type", op: "in", value: ["dong", "race"] }, { col: "status", op: "neq", value: "closed" }], order: { col: "member_count", ascending: false }, limit: 1000 }),
        talkFindRooms(db, { limit: 100 }),
      ]);
      const lost = toLiveError(table.error);
      if (lost) return { ok: false, code: lost.code, text: say(lost.text) };
      const base = { joined: false, unread: 0, last: "", who: "", when: "", at: 0, meet: null, mode: "all" };
      const far: UiRoom[] = (table.data ?? []).map((row) => { const region = row.region_code ? String(row.region_code) : null; const spot = spotOf(region);
        return { ...base, id: String(row.id), title: String(row.title ?? ""), kind: String(row.room_type), count: Number(row.member_count) || 0, race: row.race_id ? String(row.race_id) : null, region, waiting: row.status !== "open", sd: spot.sd || String(row.sido ?? ""), gu: spot.gu, day: row.race_date ? String(row.race_date) : "" }; });
      const today = todayInKorea();
      return { ok: true, data: [...far.filter((room) => room.kind === "dong" || (room.day ?? "") >= today).sort((a, b) => (a.day ?? "").localeCompare(b.day ?? "")),
        ...(crews.ok ? crews.data : []).map((room) => { const spot = spotOf(room.regionCode); return { ...base, id: room.roomId, title: room.title, kind: "crew", count: room.memberCount, race: null, region: room.regionCode, waiting: room.status !== "open", sd: spot.sd || room.sido || "", gu: spot.gu }; })] };
    },
    midOf: (code: string) => spotOf(code).mid,
    /** 새 톡방. 지역이 없으면 전국. 몇 명부터 열리는지는 서버 스위치가 정한다. */
    makeRoom: async (title: string, region: string | null) => out(await createCrewRoom(db, { title, regionCode: region, rulesAgreed: true }), (made) => ({ id: made.roomId, open: made.status === "open" })),
    roomMin: () => getRoomMin(db).catch(() => ROOM_MIN_OLD),
    enter: async (room: UiRoom) => out(room.kind === "dong" && room.region ? await joinDongRoom(db, room.region, true) : room.race ? await joinRaceRoom(db, room.race, true) : await joinRoom(db, room.id, true), (data) => data.roomId),
    exit: async (id: string) => out(await leaveRoom(db, id), () => true),
    people: async (id: string) => out(await listRoomMembers(db, id), (rows) => rows.map((row) => ({ id: row.userId, name: row.nickname, role: row.role }))),
    mute: async (id: string, off: boolean) => out(await talkSetNotify(db, id, off ? "off" : "all"), same),
    touch: (id: string) => void touchRoom(db, id),
    async talk(id: string): Promise<Out<{ list: UiMessage[]; more: boolean }>> { return out(await listMessages(db, id, { limit: PAGE }), (rows) => ({ list: rows.map((row) => toUiMessage(row)), more: rows.length >= PAGE })); },
    async older(id: string, list: readonly UiMessage[]): Promise<Out<{ list: UiMessage[]; more: boolean }>> {
      const before = olderCursor(list.map((item) => ({ createdAt: item.at })));
      if (!before) return { ok: true, data: { list: [...list], more: false } };
      return out(await listMessages(db, id, { before, limit: PAGE }), (rows) => ({ list: mergeOlder(rows.map((row) => toUiMessage(row) as UiMessage & { createdAt?: string }), list as UiMessage[]) as UiMessage[], more: rows.length >= PAGE }));
    },
    /** 그 방만 실시간. 화면이 숨으면 끊고, 다시 보이면 놓친 말을 받아요. */
    listen: (id: string, onNew: (message: UiMessage) => void, onHide: (id: string) => void, onBack: (quiet?: boolean) => void) =>
      subscribeWhileVisible(liveDoc(), () => { const slow = talkFallback(() => onBack(true)), off = subscribeTalkRoom(db, id, (row) => { if (row.status === undefined || row.status === "ACTIVE") onNew(toUiMessage(toMessage(row), isHidden(row))); }, (row) => { if (isHidden(row) || (row.status !== undefined && row.status !== "ACTIVE")) onHide(String(row.id)); }, slow.status); return () => { slow.stop(); off(); }; }, () => onBack()),
    every: (run: () => void) => pollWhileVisible(liveDoc(), run),
    send: async (id: string, text: string) => out(await sendChat(db, id, text), (sent) => ({ id: sent.id, text: sent.body, masked: sent.masked, warning: sent.warning ? say(sent.warning) : null })),
    sticker: async (id: string, stickerId: string) => out(await sendSticker(db, id, stickerId), (sent) => sent.id),
    async stickers() { return out(await listStickers(db), (rows) => rows.flatMap((row) => { const key = stickerFromServerId(row.id); return key ? [{ id: row.id, set: key.set, n: key.n, label: row.label ?? "" }] : []; })); },
    /** 방장과 부방장만: 글 가리기. */
    hide: async (id: string) => out(await talkHideMessage(db, id), () => true),
    leader: async (id: string) => { const info = await talkRoomInfo(db, id); return info.ok && (info.data.myRole === "leader" || info.data.myRole === "co_leader"); },
    reportMessage: async (id: string, reason: string) => out(await reportMessage(db, me.id, id, reason), () => true),
    reportUser: async (id: string, reason: string) => out(await reportUser(db, id, reason), () => true),
    block: async (id: string) => out(await blockUser(db, me.id, id), () => true),
    blocks: async () => out(await listMyBlocks(db, me.id), same),
    unblock: async (id: string) => out(await unblockUser(db, me.id, id), () => true),
    // 피드
    async feed(cursor: FeedCursor | null): Promise<Out<{ posts: UiPost[]; next: FeedCursor | null }> & { gone?: boolean }> {
      if (!NEW_UI_FEED_ON) return { ok: false, code: "OFF", text: "", gone: true };
      const result = await listFeedV2(db, { cursor, limit: 20 });
      return { ...out(result, (data) => ({ posts: data.posts.map(toPost), next: data.next })), ...(missing(result) ? { gone: true } : {}) };
    },
    post: async (input: { text: string; topic: string; km?: number; sec?: number }) => out(await createFeedPost(db, { body: input.text, topic: input.topic, region: null, runKm: input.km ?? null, runSec: input.sec ?? null }), same),
    cheer: async (id: string, on: boolean) => out(await cheerPost(db, id, on), same),
    comments: async (id: string) => out(await listFeedComments(db, id, { limit: 50 }), (rows) => rows.map((row) => ({ id: row.id, from: row.authorId, name: row.authorNickname, text: row.body, mine: row.mine }))),
    comment: async (id: string, text: string) => out(await addFeedComment(db, id, text), same),
    removePost: async (id: string) => out(await deleteFeedPost(db, id), same),
    removeComment: async (id: string) => out(await deleteFeedComment(db, id), same),
    reportFeed: async (type: "POST" | "COMMENT", id: string, reason: string) => out(await reportFeed(db, { type, id }, reason), () => true),
    /** 톡과 정모 더하기. 문(NEW_UI_MORE_ON)이 닫혀 있으면 null 이라 화면이 아무것도 안 묻는다. */
    more: !NEW_UI_MORE_ON || !NEW_UI_MEET_ON ? null : {
      flags: () => getMoreFlags(db),
      extras: async (ids: readonly string[]) => out(await getExtras(db, ids), same),
      reply: async (id: string, text: string, to: string) => out(await sendReply(db, id, text, to), (sent) => ({ id: sent.id, text: sent.body, masked: sent.masked, warning: null as string | null })),
      poll: async (id: string, question: string, options: readonly string[]) => out(await sendPoll(db, id, question, options), same),
      vote: async (id: string, choices: readonly number[]) => out(await votePoll(db, id, choices), same),
      place: async (id: string, place: { lat: number; lon: number; label: string }) => out(await sendPlace(db, id, place), same),
      photo: async (id: string, photo: { file: Blob; w: number; h: number }) => out(await sendPhoto(db, me.id, id, photo), same),
      url: (path: string) => photoUrl(db, path),
      edit: async (id: string, patch: MeetupPatch) => out(await editMeetup(db, id, patch), same),
      seat: async (id: string, on: boolean) => out(await setSeatAlert(db, id, on), same),
      seats: async () => out(await mySeatAlerts(db), same),
      friend: async (id: string, on: boolean) => out(await setFriend(db, id, on), same),
      friends: async () => out(await myFriends(db), same),
    },
    // 별명
    nickname: {
      state: async () => out(await getNicknameStatus(db), same),
      check: async (name: string) => { const verdict = await nicknameCheck(db, name); return { ok: verdict === "ok", text: say(NICKNAME_TEXT[verdict]) }; },
      change: async (name: string) => out(await changeNickname(db, name), (data) => data.nickname),
    },
  };
}
export type Live = NonNullable<Awaited<ReturnType<typeof openLive>>>;
export const REASONS = { feed: FEED_REPORT_REASONS.map(say), talk: ["욕설, 비하", "성적인 말", "광고, 도배", "개인정보 노출", "사기, 판매", "기타"] } as const;
/** 피드 신고는 서버가 아는 이름 그대로 보내야 해요(화면 글 → 서버 이름). */
export const feedReason = (text: string) => FEED_REPORT_REASONS.find((reason) => say(reason) === text) ?? text;
