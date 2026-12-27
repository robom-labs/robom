"use client";
// 톡방(§55, 카톡처럼 둘로 나눔): mode="list" = /meet/chat/ 톡방 목록(내 톡방 · 방 찾기 · 방 만들기, 사전 체험 3개 한도),
// mode="room" = /meet/chat/room/?room=<id> 방 창(PC는 따로 뜨는 창, 폰은 같은 탭) · 대화 + 방 정보 서랍(다음 정모·규칙·멤버 온도·알림·신고·나가기).
// 이 화면의 주 버튼은 "보내기" 하나. 다음 정모 띠의 "참석해요"는 흰 바탕 산호 테두리, 참석한 뒤에는 초록 "참석함 ✓".
import { Fragment, cloneElement, useEffect, useRef, useState, type FormEvent, type CSSProperties, type KeyboardEvent, type ReactElement } from "react";
import { OverlayButton } from "@/components/shell/OverlayButton";
import { A, EmptyState, Modal, buttonClass, toast } from "@/components/ui";
import { Skeleton } from "@/components/ui/ds";
import { openLogin } from "@/components/auth/LoginSheet";
import { useSession } from "@/lib/auth/session";
import {
  AttendButton, Avatar, GoingBar, IcBack, IcCal, IcChat, IcCheck, IcClose, IcExit, IcEyeOff, IcFlag, IcHeart, IcInfo, IcLock, IcMap, IcPhone,
  IcPin, IcPlus, IcReply, IcRoute, IcSearch, IcSend, IcShield, IcThumb, IcUsers, SanctionBar, TempPill, When, AgeLock,
  naverDirectionsUrl, runnerOf, type PreviewState,
} from "@/components/meet/parts";
import { usePreviewStateParam } from "@/components/meet/preview-state";
import {
  PREVIEW_JOINED_MEETS, PREVIEW_JOINED_ROOMS, REPORT_REASONS, ROOM_LIMIT, ROOM_LIMIT_PREMIUM, ROOM_MEMBERS, ROOM_RULES, HOME,
  CREW_CONDITIONS, CREW_RECRUIT_DAYS, RUN_LIMIT, RUN_LIMIT_PREMIUM, findBlocked, meetPlace, meetPreview, whenOf, type ChatItem, type Part, type Room,
} from "@/data/meet-preview";
import { MASK_NAMES, maskContacts, maskWarning, type MaskKind } from "@/data/meet-mask";
import { flagOn } from "@/data/meet-config";
import { STICKER_SIZE, STICKER_STREAK_MAX, findSticker, type Sticker as StickerItem, type StickerSetId } from "@/data/meet-stickers";
import { StickerArt, StickerPicker } from "@/components/meet/Sticker";
import { usePreviewRooms } from "@/components/meet/preview-rooms";
import { StealthChrome, StealthCover, StealthFoot, StealthSettings, useStealth, useStealthDocument, useStealthKeys } from "@/components/meet/Stealth";
import { byDistance, useMeetHome } from "@/lib/meet-near";
import { leaveRoomWindow, openRoomWindow, roomHref } from "@/lib/meet-room-window";
import { ActionLog, BanListModal, ReportActionModal, RoomSettingsModal, actionSentence, previewBans, previewLog, stampWord, type RoomSettingsValue } from "@/components/meet/RoomTools";
import { SpotMap } from "@/components/meet/SpotMap";
import { useLiveMeet, useLiveRoom } from "@/components/meet/live";
import { useGuestAsk, useSampleView } from "@/components/meet/guest-ask";
import { useRoomMin } from "@/components/meet/room-min";
import { pollRooms } from "@/lib/talk/poll";
import { openRoomTalk } from "@/lib/talk/open";
import { talkStore } from "@/lib/talk/store";
import { TalkChips } from "@/components/talk/TalkDock";
import { RoleAvatar, RoleTag, markOfWord, type RoomMark } from "@/components/meet/RoleMark";
import { useQueryParam } from "@/components/auth/hooks";
import { LiveAppeal, LiveBirthday, LiveStatus, liveMeetSource, liveState, sanctionInfo } from "@/components/meet/live-source";
import {
  blockUser, createCrewRoom, errorText, joinRoom, kickMember, leaveRoom, muteMember, pinNotice as pinRoomNotice, reportMessage, reportUser, scheduleRoomClose,
  atLimit, sendChat, sendSticker as sendServerSticker, setCoLeader, stickerServerId, transferLeader, KICK_REASONS, ruleLines, type LiveResult, type RoomActionLine,
} from "@/lib/live";
import { clockOf, toChatItems, type LiveRoomView } from "@/lib/live/view";
import { PREMIUM_NOTIFY, PREMIUM_NOTIFY_MESSAGE, PREMIUM_OPEN, PREMIUM_VISIBLE } from "@/lib/site";
import { isoPlus } from "@/lib/preview-clock";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { Scene, sceneOf } from "@/components/meet/Scene";
import { BoardTabLink } from "@/components/board/parts";
import { setRoomQuiet, useQuietRooms } from "@/lib/talk/quiet";

const PREVIEW_ME = "피리";

type ReportTarget = { kind: "msg"; id: string; who: string; text: string; time: string } | { kind: "room"; who: string; roomId?: string };

function clock() {
  const now = new Date();
  const hour = now.getHours();
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
}
const plain = (parts: Part[]) => parts.map((part) => (part.t === "text" ? part.v : part.label)).join("");
type MyRoom = Room & { recruiting?: boolean };
const PREVIEW_ROOMS_START = { joined: PREVIEW_JOINED_ROOMS, crews: [] };

function RoomIcon({ room, size = 40 }: { room: Room; size?: number }) {
  const icon = room.type === "크루" ? <IcUsers size={size * 0.5} /> : room.type === "대회" ? <IcFlag size={size * 0.5} /> : room.type === "지역" ? <IcMap size={size * 0.5} /> : <IcPin size={size * 0.5} />;
  return <span className="mc-ric" data-type={room.type} style={{ width: size, height: size }} aria-hidden="true">{icon}</span>;
}

function Parts({ parts }: { parts: Part[] }) {
  return <>{parts.map((part, index) => (part.t === "text" ? <Fragment key={index}>{part.v}</Fragment> : <span key={index} className="mc-mask" title={`${MASK_NAMES[part.kind]} 가림`}><IcLock size={12} strokeWidth={2.3} /><span className={part.kind === "phone" ? "num" : undefined}>{part.label}</span></span>))}</>;
}

/** mode "list" = 톡방 목록(/meet/chat/, 카톡 채팅 목록처럼) · "room" = 방 창(/meet/chat/room/?room=, 따로 뜨는 꽉 찬 대화). §55 */
export function ChatBoard({ mode = "list" }: { mode?: "list" | "room" }) {
  const live = useLiveMeet(), sample = useSampleView(Boolean(live)), signedIn = useSession().status === "signed-in";
  if (live || sample) return <ChatBoardBody mode={mode} />;
  // 손님과 아직 자료를 받는 회원: 보기용 방을 그리지 않는다.
  return (
    <div className="mc-page mc-page--list">
      <div className="mc-head t3k-head">
        <h1 id="page-title" className="sr-only">톡</h1>
        <nav className="mt-tabs" aria-label="모임 보기"><A href="/meet/">정모</A><A href="/meet/chat/" aria-current="page">톡</A><BoardTabLink /></nav>
      </div>
      {signedIn ? <Skeleton lines={6} label="톡방 불러오는 중" /> : <EmptyState title="톡" action={<button type="button" className={buttonClass({ variant: "primary", size: "lg" })} onClick={() => openLogin("톡을 보려면")}>로그인</button>} />}
    </div>
  );
}

function ChatBoardBody({ mode }: { mode: "list" | "room" }) {
  const live = useLiveMeet();
  // 미리 보기 톡방: 날짜 줄·정모·요일 말은 미리 보기 시계(lib/preview-clock)로 진짜 오늘에 맞춰 민 값.
  const pc = usePreviewClock();
  const mp = meetPreview(pc);
  const { chatOf, findMeet, findRoom, ROOMS } = mp;
  /** 방 닫기 예고: 미리 보기 오늘부터 7일 뒤. */
  const CLOSE_ON = isoPlus(pc.today, 7);
  const CLOSE_DAY = `${+CLOSE_ON.slice(5, 7)}월 ${+CLOSE_ON.slice(8, 10)}일`;
  // 손님 미리 보기: 들어간 방 · 만든 크루방은 목록 창과 방 창이 같이 본다(이 브라우저에만).
  const [previewRooms, setPreviewRooms] = usePreviewRooms(PREVIEW_ROOMS_START);
  const joinedPreview = previewRooms.joined;
  const myCrews = previewRooms.crews as MyRoom[];
  const setJoinedRooms = (next: string[] | ((prev: string[]) => string[])) => setPreviewRooms((prev) => ({ ...prev, joined: typeof next === "function" ? next(prev.joined) : next }));
  const setMyCrews = (next: (prev: MyRoom[]) => MyRoom[]) => setPreviewRooms((prev) => ({ ...prev, crews: next(prev.crews as MyRoom[]) }));
  // 방 창: 주소 ?room= 의 방(정적 쪽이라 붙은 뒤에 읽는다 — 서버 그림은 첫 방). 목록: 고른 방 없음(나가기 창에서만 씀).
  const roomParam = useQueryParam("room");
  const [pickedId, setActiveId] = useState<string | null>(null);
  const [rowMenu, setRowMenu] = useState<string | null>(null);
  // 방 창에서 고른 방이 없으면 주소의 방 → 내 첫 방.
  const activeId = pickedId ?? (mode === "room" ? roomParam ?? (live ? live.myRooms[0]?.id ?? null : PREVIEW_JOINED_ROOMS[0]) : null);
  const [renderNow] = useState(() => Date.now());
  const [infoOpen, setInfoOpen] = useState(false);
  // 처음엔 아무 방도 읽지 않은 상태(모임 머리줄과 같은 안 읽은 톡 수). 방을 누르면 읽음.
  const [readRooms, setReadRooms] = useState<Set<string>>(() => new Set());
  const [sent, setSent] = useState<Record<string, ChatItem[]>>({});
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<{ who: string; text: string } | null>(null);
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [joinedMeetsPreview, setJoinedMeets] = useState<Set<string>>(() => new Set(PREVIEW_JOINED_MEETS));
  const [query, setQuery] = useState("");
  const [report, setReport] = useState<{ target: ReportTarget; step: 1 | 2 | 3; reason: string; detail: string; block: boolean } | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [limitFor, setLimitFor] = useState<string | null>(null);
  const [rulesFor, setRulesFor] = useState<string | null>(null);
  const [crewOpen, setCrewOpen] = useState(false);
  const [crewName, setCrewName] = useState("");
  const [warn, setWarn] = useState("");
  const previewState = usePreviewStateParam();
  const [appealedPreview, setAppealed] = useState(false);
  const [appealOpen, setAppealOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  // 카톡처럼(§55): 한 번 누른 이모티콘은 입력창 위에 크게 미리 보기 → 한 번 더(두 번 누르기)·미리 보기·보내기 = 1개.
  const [stickerPick, setStickerPick] = useState<StickerItem | null>(null);
  const [newBelow, setNewBelow] = useState(false);
  const stickRef = useRef(true);
  // [이전 말 더 보기]: 누르기 전 "맨 아래에서 떨어진 거리" — 옛 말이 위에 붙은 뒤 보던 자리를 그대로 둔다.
  const olderGap = useRef<number | null>(null);
  // 손님 문(3-1 B-9): 로그인 창구가 붙은 빌드에서 손님이 방 만들기 · 들어가기 · 보내기를 누르면 그 자리에서 로그인 시트.
  const askLogin = useGuestAsk(Boolean(live));
  // 방이 열리는 인원 = 서버 스위치(meet.room_min_members). 꺼짐·못 읽음 = 옛 3명.
  const roomMin = useRoomMin(live ? live.roomMin : null);
  // 몰래 모드(§55-2): 방 창에서만. 테마·글자 진하기·배경 숨기기 등은 이 브라우저에만 저장.
  const [stealth, setStealth] = useStealth();
  const [stealthOpen, setStealthOpen] = useState(false);
  const [cover, setCover] = useState(false);
  const [awayNow, setAwayNow] = useState(false);
  // 대화 검색(카톡 방 안 돋보기): 찾은 말 수 · 위/아래로 옮겨 가기.
  const [findOpen, setFindOpen] = useState(false);
  const [findQ, setFindQ] = useState("");
  const [findAt, setFindAt] = useState(0);
  const [recent, setRecent] = useState<{ set: StickerSetId; n: number }[]>([]);
  // 방장 도구(미리 보기 · 서버가 생기기 전까지 이 화면 안에서만)
  const [notice, setNotice] = useState<Record<string, { who: string; text: string } | undefined>>({});
  const [removed, setRemoved] = useState<Record<string, string[]>>({});
  const [muted, setMuted] = useState<Record<string, string>>({});
  const [coLeaders, setCoLeaders] = useState<Record<string, string[]>>({});
  const [leaderOf, setLeaderOf] = useState<Record<string, string>>({});
  const [closing, setClosing] = useState<Record<string, boolean>>({});
  const [manage, setManage] = useState<{ name: string; step: "menu" | "kick" | "pass"; reason: string } | null>(null);
  const [closeAsk, setCloseAsk] = useState(false);
  // 방장 화면(톡방 정보 편집 · 내보낸 사람 · 활동 기록 · 방장 행동 신고)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bansOpen, setBansOpen] = useState(false);
  const [logReload, setLogReload] = useState(0);
  const [reportPicked, setReportAction] = useState<{ id: string; sentence: string; when: string } | null>(null);
  // 알림 "톡방에서 내보내짐" → ?report=<행동 id> 로 오면 방장 행동 신고 창을 바로 연다(멤버가 아니어도 신고 가능, 서버 report_room_action).
  const reportParam = useQueryParam("report");
  const [reportUrlDone, setReportUrlDone] = useState(false);
  const reportAction = reportPicked ?? (reportParam && !reportUrlDone && /^[0-9a-f-]{36}$/.test(reportParam) ? { id: reportParam, sentence: "톡방에서 내보내짐", when: "부당하면 신고 · 운영팀 검토" } : null);
  const [previewEdits, setPreviewEdits] = useState<Record<string, RoomSettingsValue>>({});
  const [pollPick, setPollPick] = useState<Record<string, number | undefined>>({}); // 톡 투표: 미리 보기에서 내 표(이 화면에서만)
  // ── 자료: 미리 보기(예시) 또는 서버(로그인 회원). 화면은 같다. ──
  const ME = live ? live.me.nickname : PREVIEW_ME;
  const joinedRooms = live ? live.myRooms.map((item) => item.id) : joinedPreview;
  const liveJoined = Boolean(live && activeId && joinedRooms.includes(activeId));
  const roomData = useLiveRoom(live, live ? activeId : null, liveJoined);
  const src = live ? liveMeetSource(live, roomData.members.map((member) => ({ nickname: member.nickname, temp: member.temp }))) : null;
  const state: PreviewState = live ? liveState(live) : previewState;
  const appealed = live ? Boolean(live.sanction?.appealed) : appealedPreview;
  const joinedMeets = src ? new Set(src.joined) : joinedMeetsPreview;
  const findMeetAny = (id: string) => (src ? src.findMeet(id) : findMeet(id));
  const roomOf = (id: string): MyRoom | undefined => (src ? (src.findRoom(id) as LiveRoomView | undefined) : myCrews.find((item) => item.id === id) ?? findRoom(id));
  const liveRole = (name: string) => {
    const role = roomData.members.find((member) => member.nickname === name)?.role;
    return role === "leader" ? "방장" : role === "co_leader" ? "부방장" : null;
  };
  const leaderName = (item: Room) => leaderOf[item.id] ?? item.host;
  const coOf = (item: Room) => (live ? roomData.members.filter((member) => member.role === "co_leader").map((member) => member.nickname) : coLeaders[item.id] ?? item.coLeaders ?? []);
  const roleOf = (item: Room, name: string) => (live ? liveRole(name) : leaderName(item) === name ? "방장" : coOf(item).includes(name) ? "부방장" : null);
  /** 왕관 · 깃발(⑱-20, RoleMark 하나): 방장 금 · 부방장 은 · 이 방 다음 정모를 연 사람 깃발. */
  const markIn = (name: string): RoomMark | null => {
    const word = room ? roleOf(room, name) : null;
    return markOfWord(word) ?? (nextMeet && nextMeet.host === name ? "meetLead" : null);
  };
  const userIdOf = (name: string) => roomData.members.find((member) => member.nickname === name)?.userId ?? null;
  /** 서버 일 하나: 바쁨 표시 → 결과 한 줄 → 자료 다시 읽기. 성공이면 결과, 실패면 null. */
  const act = async <T,>(work: () => Promise<LiveResult<T>>, done?: (data: T) => string | void): Promise<T | null> => {
    if (!live) return null;
    setBusy(true);
    const result = await work();
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return null; }
    const line = done?.(result.data);
    if (line) toast(line);
    await Promise.all([live.refresh(), roomData.reload()]);
    return result.data;
  };
  const addSys = (roomId: string, text: string, leaderNote?: string) => setSent((prev) => ({ ...prev, [roomId]: [...(prev[roomId] ?? []), { k: "sys", id: `sys-${Date.now()}-${Math.random()}`, text, leaderNote }] }));

  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const infoCloseRef = useRef<HTMLButtonElement>(null);

  const room: MyRoom | null = activeId ? roomOf(activeId) ?? null : null;
  const liveRoom = live && room ? (room as LiveRoomView) : null;
  const joined = room ? joinedRooms.includes(room.id) : false;
  const items = room ? (live ? [...toChatItems(roomData.messages, roomData.names, roomData.events), ...(sent[room.id] ?? [])] : [...chatOf(room), ...(sent[room.id] ?? [])]) : [];
  const blocked = findBlocked(draft);
  const myRooms = live ? (src?.myRooms ?? []) : joinedRooms.map((id) => roomOf(id)!);
  const quiet = useQuietRooms();
  const unread = myRooms.reduce((sum, item) => sum + (readRooms.has(item.id) || quiet.includes(item.id) ? 0 : item.unread), 0);
  const nextMeet = room?.meetId ? findMeetAny(room.meetId) : undefined;
  const going = (id: string, base: number) => (live ? base : base + (joinedMeets.has(id) ? 1 : 0) - (PREVIEW_JOINED_MEETS.includes(id) ? 1 : 0));
  // 한도 null = 무제한(프리미엄 §15-20). 숫자는 서버 값만 쓴다(미리 보기는 무료 한도).
  const roomLimit: number | null = live?.eligibility ? live.eligibility.limits.chatRooms.limit : ROOM_LIMIT;
  const runLimit: number | null = live?.eligibility ? live.eligibility.limits.crewRoomsOwned.limit : RUN_LIMIT;
  // 톡방 한도(3 · 프리미엄 10)는 크루방만 셈 — 공식 동네방은 안 셈(§15-16, 서버 join_room 과 같음, QA 12).
  const crewJoined = live ? live.eligibility?.limits.chatRooms.used ?? 0 : joinedRooms.filter((id) => !roomOf(id)?.official).length;


  // 카톡처럼: 방을 열면 마지막 말부터, 새 말이 오면 맨 아래로. 위를 읽는 중이면 "새 말 ↓" 단추만.
  const itemCount = items.length;
  const roomKey = room?.id ?? "";
  // 방 창은 화면 전체가 스크롤(머리줄·입력줄은 붙어 있음) → 스크롤 상자는 문서.
  const scroller = () => (typeof document === "undefined" ? null : (document.scrollingElement as HTMLElement | null));
  const toBottom = () => { const box = scroller(); if (box) box.scrollTop = box.scrollHeight; stickRef.current = true; setNewBelow(false); };
  const sTheme = mode === "room" ? stealth.theme : "off";
  useStealthDocument(sTheme);
  useStealthKeys(() => { if (mode === "room") setCover((value) => !value); }, mode === "room" && stealth.away, setAwayNow);
  useEffect(() => { if (mode !== "room") return; stickRef.current = true; const box = scroller(); if (box) box.scrollTop = box.scrollHeight; }, [mode, roomKey]);
  useEffect(() => {
    const box = scroller();
    if (mode !== "room" || !box || !itemCount) return;
    if (olderGap.current !== null) { box.scrollTop = box.scrollHeight - olderGap.current; olderGap.current = null; return; }
    if (stickRef.current) box.scrollTop = box.scrollHeight;
    else setNewBelow(true);
  }, [mode, itemCount]);
  useEffect(() => {
    if (mode !== "room") return;
    const onScroll = () => {
      const box = scroller();
      if (!box) return;
      stickRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
      if (stickRef.current) setNewBelow(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mode]);
  // 폰 방 창: 지금 방도 열린 방 칩에(⑱-19 "폰 1개 + 위 방 칩 줄").
  useEffect(() => { if (mode === "room" && roomKey && window.innerWidth < 768) talkStore().open(roomKey); }, [mode, roomKey]);
  // 예전 주소(/meet/chat/?room=…, 알림 링크)는 그 방 창으로.
  useEffect(() => { if (mode === "list" && roomParam) window.location.replace(roomHref(roomParam)); }, [mode, roomParam]);
  // 목록 창: 따로 뜬 방 창에서 읽고 돌아오면 안 읽은 수·방 목록을 새로.
  useEffect(() => {
    if (mode !== "list" || !live) return;
    const again = () => { void live.refresh(); };
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, [mode, live]);
  // 목록 창이 보이는 동안 60초마다 안 읽은 수 · 마지막 말만 가볍게(list_room_groups 한 번). 처음 한 번은 위에서 이미 읽음.
  const refreshRoomsRef = useRef(live?.refreshRooms);
  useEffect(() => { refreshRoomsRef.current = live?.refreshRooms; });
  const hasLive = Boolean(live);
  useEffect(() => {
    if (mode !== "list" || !hasLive) return;
    // 톡 창(접힌 띠 · 칩)과 같은 시계 하나(lib/talk/poll — 처음 한 번은 건너뜀).
    return pollRooms(() => { void refreshRoomsRef.current?.(); });
  }, [mode, hasLive]);
  useEffect(() => { if (infoOpen) infoCloseRef.current?.focus(); }, [infoOpen]);
  const loadOlder = async () => {
    const box = scroller();
    olderGap.current = box ? box.scrollHeight - box.scrollTop : null;
    const added = await roomData.loadOlder();
    if (!added) olderGap.current = null;
  };

  const openRoom = (id: string) => {
    // 목록에서는 방마다 따로 뜨는 창(폰은 같은 탭 꽉 찬 창).
    // 목록에서는 화면 아래 톡 창(⑱-19, 폰은 칩 + 같은 탭 방 창).
    if (mode === "list") { setReadRooms((prev) => new Set(prev).add(id)); openRoomTalk(id); return; }
    setActiveId(id);
    setReply(null);
    setDraft("");
    setStickerPick(null);
    setReadRooms((prev) => new Set(prev).add(id));
  };

  // 새로 만든 방은 모집 안내까지 보이는 방 창으로(목록에서는 따로 뜨는 창).
  const openNewRoom = (id: string) => { if (mode === "list") { setReadRooms((prev) => new Set(prev).add(id)); openRoomWindow(id); return; } openRoom(id); };

  // 폰 방 창 위 열린 방 칩(⑱-19): 누르면 같은 창 안에서 방 바꾸기(주소도 같이).
  const pickTalk = (id: string) => {
    if (id === activeId) return;
    talkStore().focus(id);
    openRoom(id);
    window.history.replaceState(window.history.state, "", roomHref(id));
  };

  const toggleMeet = (id: string, title: string) => {
    const was = joinedMeets.has(id);
    if (src?.toggleJoin) { const meet = findMeetAny(id); if (meet) void src.toggleJoin(meet, was); return; }
    setJoinedMeets((prev) => { const next = new Set(prev); if (was) next.delete(id); else next.add(id); return next; });
    toast(was ? `참석 취소 · ${title}` : `참석 · ${title}`);
  };

  const join = (id: string) => {
    if (joinedRooms.includes(id)) return;
    if (askLogin("톡방에 들어가려면")) return;
    if (state === "sanction") { toast("제재 중 · 톡방 들어가기 막힘"); return; }
    // 한도는 크루방만 셈(공식 동네방은 안 셈, 서버와 같음).
    const countsLimit = live ? (roomOf(id) as LiveRoomView | undefined)?.kind === "crew" : !roomOf(id)?.official;
    if (countsLimit && atLimit(crewJoined, roomLimit)) { setLimitFor(id); return; }
    setRulesFor(id);
  };
  // 처음 들어갈 때 규칙 3줄에 동의해야 들어간다.
  const agreeAndJoin = (id: string) => {
    setRulesFor(null);
    if (live) {
      void act(() => joinRoom(live.db, id, true), (data) => (data.status === "open" ? `들어감 · ${roomOf(id)?.name}` : `들어감 · ${roomMin}명 모이면 대화 시작`)).then((data) => { if (data) openRoom(id); });
      return;
    }
    setJoinedRooms((prev) => [...prev, id]);
    openRoom(id);
    toast(`들어감 · ${roomOf(id)?.name}`);
  };
  const runCount = live ? live.eligibility?.limits.crewRoomsOwned.used ?? 0 : myCrews.length;
  const openCrew = () => {
    if (askLogin("크루방을 만들려면")) return;
    if (state === "sanction") { toast("제재 중 · 크루방 만들기 막힘"); return; }
    setCrewOpen(true);
  };
  const createCrew = () => {
    const name = maskContacts(crewName.trim()).parts.map((part) => (part.t === "text" ? part.v : part.label)).join("").trim();
    if (live) {
      if (!name || atLimit(runCount, runLimit) || atLimit(crewJoined, roomLimit) || busy) return;
      void act(() => createCrewRoom(live.db, { title: name, regionCode: live.me.regionKey, rulesAgreed: true }), (data) => (data.status === "recruiting" ? `모집 중 1/${roomMin}명 · ${data.title}` : `크루방 열림 · ${data.title}`)).then((data) => {
        if (!data) return;
        setCrewOpen(false);
        setCrewName("");
        openNewRoom(data.roomId);
      });
      return;
    }
    if (!name || runCount >= RUN_LIMIT || crewJoined >= ROOM_LIMIT) return;
    const crew: MyRoom = { id: `my-crew-${Date.now()}`, name, type: "크루", area: HOME.label, members: 1, host: ME, last: { who: ME, text: "크루방 만듦", time: clock() }, unread: 0, sido: HOME.sido, recruiting: roomMin > 1 };
    setMyCrews((prev) => [...prev, crew]);
    setJoinedRooms((prev) => [...prev, crew.id]);
    setCrewOpen(false);
    setCrewName("");
    openNewRoom(crew.id);
    toast(crew.recruiting ? `모집 중 1/${roomMin}명 · ${crew.name}` : `크루방 열림 · ${crew.name}`);
  };

  const leave = (id: string) => {
    const rest = joinedRooms.filter((item) => item !== id);
    if (live) {
      const name = roomOf(id)?.name;
      void act(() => leaveRoom(live.db, id), () => `나감 · ${name}`);
      if (activeId === id) { setActiveId(rest[0] ?? null); setInfoOpen(false); if (mode === "room") leaveRoomWindow(); }
      return rest;
    }
    setJoinedRooms(rest);
    if (activeId === id) { setActiveId(rest[0] ?? null); setInfoOpen(false); if (mode === "room") leaveRoomWindow(); }
    setMyCrews((prev) => prev.filter((item) => item.id !== id));
    toast(`나감 · ${roomOf(id)?.name}`);
    return rest;
  };

  const myStreak = (() => {
    if (live) {
      let count = 0;
      for (let index = roomData.messages.length - 1; index >= 0; index -= 1) {
        const message = roomData.messages[index];
        if (message.senderId !== live.me.id) continue;
        if (message.stickerId) count += 1; else break;
      }
      return count;
    }
    const list = room ? sent[room.id] ?? [] : [];
    let count = 0;
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const item = list[index];
      if (item.k === "sticker" && item.who === ME) count += 1;
      else if (item.k === "msg" && item.who === ME) break;
    }
    return count;
  })();
  const sendSticker = (sticker: StickerItem) => {
    if (!room || myStreak >= STICKER_STREAK_MAX) return;
    if (askLogin("톡을 보내려면")) return;
    // 1개 보내면 미리 보기와 고르는 판을 닫고 맨 아래로(카톡처럼).
    setStickerPick(null);
    setPickerOpen(false);
    stickRef.current = true;
    if (live) {
      const stickerId = stickerServerId(sticker.set, sticker.n);
      void sendServerSticker(live.db, room.id, stickerId).then((result) => {
        if (!result.ok) { setWarn(result.error.text); return; }
        roomData.add({ id: result.data.id, roomId: room.id, senderId: live.me.id, body: "", stickerId, masked: false, maskKinds: [], createdAt: new Date().toISOString() });
        setRecent((prev) => [{ set: sticker.set, n: sticker.n }, ...prev.filter((item) => !(item.set === sticker.set && item.n === sticker.n))].slice(0, 16));
      });
      return;
    }
    setSent((prev) => ({ ...prev, [room.id]: [...(prev[room.id] ?? []), { k: "sticker", id: `st-${Date.now()}`, who: ME, set: sticker.set, n: sticker.n, time: clock() }] }));
    setRecent((prev) => [{ set: sticker.set, n: sticker.n }, ...prev.filter((item) => !(item.set === sticker.set && item.n === sticker.n))].slice(0, 16));
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (stickerPick) sendSticker(stickerPick);
    stickRef.current = true;
    const text = draft.trim();
    if (!room || !text || blocked) return;
    if (askLogin("톡을 보내려면")) return;
    if (live) {
      // 가림은 서버가 한다(send_chat 이 가린 말과 경고 한 줄을 돌려준다). 답장 표시는 아직 서버에 없음.
      if (busy) return;
      setBusy(true);
      void sendChat(live.db, room.id, text).then((result) => {
        setBusy(false);
        if (!result.ok) { setWarn(result.error.text); return; }
        roomData.add({ id: result.data.id, roomId: room.id, senderId: live.me.id, body: result.data.body, stickerId: null, masked: result.data.masked, maskKinds: result.data.maskKinds, createdAt: new Date().toISOString() });
        setWarn(result.data.warning ?? "");
        setDraft("");
        setReply(null);
        inputRef.current?.focus();
      });
      return;
    }
    const { parts, kinds } = maskContacts(text);
    const item: ChatItem = { k: "msg", id: `me-${(seq.current += 1)}`, who: ME, parts, time: clock(), masks: kinds.length ? kinds : undefined, reply: reply ?? undefined };
    setWarn(maskWarning(kinds));
    setSent((prev) => ({ ...prev, [room.id]: [...(prev[room.id] ?? []), item] }));
    setDraft("");
    setReply(null);
    inputRef.current?.focus();
  };

  const onInfoKey = (event: KeyboardEvent) => { if (event.key === "Escape" && infoOpen) setInfoOpen(false); };

  // ── 톡방 목록(카톡 채팅 목록처럼, §55): 내 톡방 · 방 찾기. 방을 누르면 따로 뜨는 창. ──
  const HOME_NOW = useMeetHome(live ? { sido: live.me.sido, city: live.me.city, label: live.me.label } : HOME);

  const region = HOME_NOW.sido;
  const allRooms: Room[] = src?.allRooms ?? ROOMS;
  const q = query.trim();
  // 내 주변: 기준 동네에서 가까운 순(지역 글로 계산, 좌표는 브라우저 안에서만). 대회 방처럼 지역이 없는 방은 뒤로.
  const nearRooms = byDistance(allRooms.filter((item) => !joinedRooms.includes(item.id)), HOME_NOW, (item) => item.area).filter((entry) => entry.km <= 40).slice(0, 8);
  const recRooms = nearRooms.map((entry) => entry.item);
  const regionRooms = allRooms.filter((item) => (q ? item.name.includes(q) || item.area.includes(q) : item.sido === region) && !joinedRooms.includes(item.id));
  // 안 읽은 방이 위로(카톡처럼), 같으면 원래 순서.
  const sortedMine = myRooms.map((item, index) => ({ item, index, n: readRooms.has(item.id) ? 0 : item.unread })).sort((a, b) => Number(b.n > 0) - Number(a.n > 0) || a.index - b.index);

  // 시안 2판 MeetC 톡: [검색 ＋] → 내 톡방 줄(그림 · 이름 · 마지막 말 · 때 · 안 읽은 수). 찾기 글을 넣으면 들어가지 않은 방도 함께.
  const mineShown = q ? sortedMine.filter(({ item }) => item.name.includes(q) || item.area.includes(q)) : sortedMine;
  const tkRow = ({ item, n }: { item: Room; n: number }) => {
    const last = sent[item.id]?.at(-1);
    const time = last?.k === "msg" ? last.time : item.last.time;
    const lastText = last?.k === "msg" ? `나: ${plain(last.parts)}` : item.last.text;
    const hush = quiet.includes(item.id);
    return (
      <li key={item.id} className="t3k-row">
        <a className="t3k-row-in" href={roomHref(item.id)} onClick={(event) => { event.preventDefault(); openRoom(item.id); }} aria-label={`${item.name} 열기${n > 0 ? ` · 안 읽은 톡 ${n}` : ""}${hush ? " · 알림 꺼짐" : ""}`}>
          <Scene i={sceneOf(item.id)} size={52} />
          <span className="t3k-t"><b>{item.name}</b><small>{lastText}</small></span>
          <span className="t3k-side">
            {time && <small>{time}</small>}
            {n > 0 && <em className="t3k-badge" data-quiet={hush || undefined} aria-hidden="true">{n > 99 ? "99+" : n}</em>}
          </span>
        </a>
      </li>
    );
  };
  const tkOther = (item: Room) => (
    <li key={item.id} className="t3k-row">
      <a className="t3k-row-in" href={roomHref(item.id)} onClick={(event) => { event.preventDefault(); openRoom(item.id); }}>
        <Scene i={sceneOf(item.id)} size={52} />
        <span className="t3k-t"><b>{item.name}</b><small>{item.area}{item.official ? "" : ` · ${item.members}명`}</small></span>
        <span className="t3k-side"><span className="t3k-go">{live ? "보기" : "미리 보기"}</span></span>
      </a>
    </li>
  );
  const left = (
    <div className="t3k">
      <div className="t3k-find">
        <label className="t3k-search">
          <IcSearch size={18} />
          <span className="sr-only">톡방 찾기</span>
          <input id="mc-find" type="search" placeholder="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <button type="button" className="t3k-new" aria-label="방 만들기" onClick={openCrew} disabled={state !== "normal"}><IcPlus size={20} /></button>
      </div>
      {mineShown.length > 0 && <ul className="t3k-list" aria-label="내 톡방">{mineShown.map(tkRow)}</ul>}
      {!q && sortedMine.length === 0 && <p className="t3k-none">들어간 톡방이 없어요</p>}
      {q && regionRooms.length > 0 && (
        <section aria-labelledby="t3k-found">
          <h2 id="t3k-found" className="t3k-cap">찾은 방</h2>
          <ul className="t3k-list">{regionRooms.map(tkOther)}</ul>
        </section>
      )}
      {q && mineShown.length + regionRooms.length === 0 && <p className="t3k-none">&ldquo;{q}&rdquo; 톡방이 없어요</p>}
    </div>
  );
  // ── 가운데: 대화 ──
  const myRole = room ? roleOf(room, ME) : null;
  const isLeader = Boolean(myRole) && joined;
  const pinNotice = (who: string, text: string, messageId?: string) => {
    if (!room) return;
    if (live) { if (messageId) void act(() => pinRoomNotice(live.db, room.id, messageId), () => "공지 고정"); return; }
    setNotice((prev) => ({ ...prev, [room.id]: { who, text } }));
    addSys(room.id, `${ME}님이 공지를 고정했어요`);
  };
  const pinned = liveRoom?.pinnedMessageId ? roomData.messages.find((message) => message.id === liveRoom.pinnedMessageId) : undefined;
  const roomNotice = live ? (pinned ? { who: roomData.names.get(pinned.senderId) ?? "러너", text: pinned.body } : undefined) : room ? notice[room.id] : undefined;
  const myMember = live ? roomData.members.find((member) => member.userId === live.me.id) : undefined;
  const iAmMuted = live ? Boolean(myMember?.mutedUntil && Date.parse(myMember.mutedUntil) > renderNow) : room ? Boolean(muted[`${room.id}:${ME}`]) : false;
  const roomClosing = live ? Boolean(liveRoom?.closeAt) : room ? Boolean(closing[room.id]) : false;
  const dayWord = (at: number) => { const kst = new Date(at + 9 * 3_600_000); return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`; };
  const closeDay = liveRoom?.closeAt ? dayWord(Date.parse(liveRoom.closeAt)) : CLOSE_DAY;

  const renderBase = (item: ChatItem) => {
    if (item.k === "date") return <li key={item.id} className="mc-day"><span>{item.text}</span></li>;
    if (item.k === "sys") return <li key={item.id} className="mc-sys"><span>{item.text}{item.leaderNote && isLeader && <small> · {item.leaderNote} · 방장만 보임</small>}</span></li>;
    const runner = runnerOf(item.who);
    const mine = item.who === ME;
    const mark = markIn(item.who);
    const head = !mine && (
      <span className="mc-who"><b>{runner.name}</b><RoleTag mark={mark} /><TempPill value={runner.temp} /></span>
    );
    const face = <RoleAvatar name={item.who} mark={mark} size={34} />;
    if (item.k === "sticker") {
      const sticker = findSticker(item.set, item.n);
      return (
        <li key={item.id} className={`mc-msg mc-msg--sticker${mine ? " mc-msg--mine" : ""}`}>
          {!mine && face}
          <div className="mc-body">
            {head}
            {sticker && <StickerArt sticker={sticker} size={STICKER_SIZE} />}
            <span className="mc-time">{item.time}</span>
            {!mine && (
              <span className="mc-acts" role="group" aria-label={`${runner.name}의 이모티콘`}>
                <button type="button" onClick={() => setReport({ target: { kind: "msg", id: item.id, who: runner.name, text: `이모티콘 ${sticker?.name ?? ""}`, time: item.time }, step: 1, reason: "", detail: "", block: false })} aria-label="신고" title="신고"><IcFlag size={16} /></button>
              </span>
            )}
          </div>
        </li>
      );
    }
    if (hidden.has(item.id)) {
      return <li key={item.id} className="mc-msg">{face}<div className="mc-body">{head}<p className="mc-bubble mc-bubble--gone"><IcShield size={15} />신고한 글 · 내 화면에서 가림</p></div></li>;
    }
    if (item.k === "meet") {
      const meet = findMeetAny(item.meetId);
      if (!meet) return null;
      const place = meetPlace(meet);
      return (
        <li key={item.id} className="mc-msg">
          {face}
          <div className="mc-body">
            {head}
            <div className="mc-meetcard">
              <p className="mc-meetcard-tag"><IcCal size={14} />정모 공지</p>
              <div className="mc-meetcard-top"><When meet={meet} className="mt-when mt-when--pick" /><span><b>{meet.title}</b><small>{place.name} · {meet.spot}</small></span></div>
              <p className="mc-meetcard-meta">{meet.paces.map((pace) => <span key={pace} className="mt-chip mt-chip--pace num">{pace}</span>)}<span>페이스 조 · {meet.km}km · {meet.cap}명까지</span></p>
              <div className="mc-meetcard-foot"><AttendButton joined={joinedMeets.has(meet.id)} onClick={() => toggleMeet(meet.id, meet.title)} name={meet.title} /><span>참석 <b>{going(meet.id, meet.going)}</b> / {meet.cap}</span></div>
            </div>
            <span className="mc-time">{item.time}</span>
          </div>
        </li>
      );
    }
    if (item.k === "poll") {
      const pick = pollPick[item.id];
      const top = Math.max(...item.options.map((option, index) => option.votes + (pick === index ? 1 : 0)));
      return (
        <li key={item.id} className="mc-msg">
          {face}
          <div className="mc-body">
            {head}
            <div className="mc-poll" role="group" aria-label={`투표 · ${item.q}`}>
              <p className="mc-poll-q">{item.q}</p>
              {item.options.map((option, index) => {
                const n = option.votes + (pick === index ? 1 : 0);
                return (
                  <button key={option.label} type="button" className="mc-poll-o" aria-pressed={pick === index} data-top={n === top || undefined} onClick={() => setPollPick((prev) => ({ ...prev, [item.id]: pick === index ? undefined : index }))}>
                    <span>{option.label}</span>
                    <span className="mc-poll-dots" aria-label={`${n}표`}>{Array.from({ length: 9 }, (_, dot) => <i key={dot} data-on={dot < n || undefined} />)}</span>
                  </button>
                );
              })}
            </div>
            <span className="mc-time">{item.time}</span>
          </div>
        </li>
      );
    }
    if (item.k === "filtered") {
      const open = revealed.has(item.id);
      return (
        <li key={item.id} className="mc-msg">
          {face}
          <div className="mc-body">
            {head}
            <p className="mc-bubble mc-bubble--filtered">
              {open ? <span className="mc-filtered-text">{item.shown}</span> : <><IcEyeOff size={15} /><span>거른 말이 있어 가렸어요</span></>}
              <button type="button" className="mc-peek" aria-pressed={open} onClick={() => setRevealed((prev) => { const next = new Set(prev); if (open) next.delete(item.id); else next.add(item.id); return next; })}>{open ? "가리기" : "보기"}</button>
            </p>
            <span className="mc-time">{item.time}</span>
          </div>
        </li>
      );
    }
    const text = plain(item.parts);
    const likeCount = (item.likes ?? 0) + (liked.has(item.id) ? 1 : 0);
    return (
      <li key={item.id} className={`mc-msg${mine ? " mc-msg--mine" : ""}`}>
        {!mine && face}
        <div className="mc-body">
          {head}
          {item.reply && <p className="mc-quote"><IcReply size={13} />{item.reply.who}: {item.reply.text}</p>}
          <p className="mc-bubble"><Parts parts={item.parts} /></p>
          <span className="mc-time">{item.time}</span>
          {item.masks && <p className="mc-note"><IcShield size={13} />연락처 가림 · {item.masks.map((kind: MaskKind) => MASK_NAMES[kind]).join("·")}</p>}
          {likeCount > 0 && <span className="mc-likes"><IcHeart size={13} strokeWidth={2.4} />{likeCount}</span>}
          {!mine && (
            <span className="mc-acts" role="group" aria-label={`${runner.name}의 말`}>
              {!live && <button type="button" onClick={() => { setReply({ who: runner.name, text }); inputRef.current?.focus(); }} aria-label="답장" title="답장"><IcReply size={16} /></button>}
              {!live && <button type="button" aria-pressed={liked.has(item.id)} onClick={() => setLiked((prev) => { const next = new Set(prev); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next; })} aria-label="좋아요" title="좋아요"><IcThumb size={16} /></button>}
              {isLeader && <button type="button" onClick={() => pinNotice(runner.name, text, item.id)} aria-label="공지 고정" title="공지 고정"><IcPin size={16} /></button>}
              <button type="button" onClick={() => setReport({ target: { kind: "msg", id: item.id, who: runner.name, text, time: item.time }, step: 1, reason: "", detail: "", block: false })} aria-label="신고" title="신고"><IcFlag size={16} /></button>
            </span>
          )}
        </div>
      </li>
    );
  };

  // 대화 검색: 글·이름·정모 제목에 찾는 말이 든 줄. 위에서부터 차례, 처음엔 맨 아래(가장 최근)부터.
  const findWord = findOpen ? findQ.trim().toLowerCase() : "";
  const findHits = findWord ? items.filter((item) => {
    if (item.k === "msg") return `${item.who} ${plain(item.parts)}`.toLowerCase().includes(findWord);
    if (item.k === "meet") return `${item.who} ${findMeetAny(item.meetId)?.title ?? ""}`.toLowerCase().includes(findWord);
    if (item.k === "sticker" || item.k === "filtered") return item.who.toLowerCase().includes(findWord);
    if (item.k === "poll") return `${item.who} ${item.q} ${item.options.map((option) => option.label).join(" ")}`.toLowerCase().includes(findWord);
    return false;
  }).map((item) => item.id) : [];
  const findCur = findHits.length ? findHits[Math.min(Math.max(findHits.length - 1 - findAt, 0), findHits.length - 1)] : null;
  const findGo = (step: number) => {
    if (!findHits.length) return;
    const next = (findAt + step + findHits.length) % findHits.length;
    setFindAt(next);
  };
  useEffect(() => {
    if (!findCur) return;
    stickRef.current = false;
    document.querySelector(`.mc-list [data-item="${CSS.escape(findCur)}"]`)?.scrollIntoView({ block: "center" });
  }, [findCur]);
  const renderItem = (item: ChatItem) => {
    const el = renderBase(item) as ReactElement<Record<string, unknown>> | null;
    if (!el || !findWord) return el;
    const hit = findHits.includes(item.id);
    return hit ? cloneElement(el, { "data-item": item.id, "data-hit": "true", "data-cur": findCur === item.id ? "true" : undefined }) : el;
  };

  const stealthOn = sTheme !== "off";
  const findBar = findOpen ? (
    <form className="mc-rfind" role="search" onSubmit={(event) => { event.preventDefault(); findGo(1); }}>
      <IcSearch size={16} />
      <label className="sr-only" htmlFor="mc-find-in">대화에서 찾기</label>
      <input id="mc-find-in" className="mc-rfind-in" value={findQ} onChange={(event) => { setFindQ(event.target.value); setFindAt(0); }} placeholder="대화에서 찾기" autoComplete="off" autoFocus />
      <span className="mc-rfind-n num" aria-live="polite">{findWord ? (findHits.length ? `${findAt + 1}/${findHits.length}` : "0개") : ""}</span>
      <button type="button" className="mc-rfind-go" onClick={() => findGo(1)} disabled={findHits.length < 2} aria-label="이전 찾은 말" title="위로">▲</button>
      <button type="button" className="mc-rfind-go" onClick={() => findGo(-1)} disabled={findHits.length < 2} aria-label="다음 찾은 말" title="아래로">▼</button>
      <button type="button" className="mc-rfind-x" onClick={() => { setFindOpen(false); setFindQ(""); }} aria-label="검색 닫기" title="닫기"><IcClose size={16} /></button>
    </form>
  ) : null;
  const headTools = room ? (
    <>
      <button type="button" className="mc-findbtn" aria-pressed={findOpen} aria-label="대화 검색" title="대화 검색" onClick={() => { setFindOpen((value) => !value); setFindQ(""); setFindAt(0); }}><IcSearch size={18} /></button>
      <button type="button" className="mc-stealthbtn" aria-haspopup="dialog" aria-pressed={stealthOn} aria-label="몰래 모드" title="몰래 모드" onClick={() => setStealthOpen(true)}><IcEyeOff size={18} /></button>
    </>
  ) : null;
  const center = room ? (
    <section className="mc-chat" aria-labelledby="mc-room-name">
      {sTheme !== "off" ? (
        <StealthChrome
          theme={sTheme}
          roomName={room.name}
          tools={
            <>
              <button type="button" className="mc-back" onClick={leaveRoomWindow} aria-label="톡방 목록" title="톡방 목록"><IcBack size={18} /></button>
              {headTools}
              <button type="button" className="mc-coverbtn" aria-label="지금 가리기" title="지금 가리기(Esc 두 번)" onClick={() => setCover(true)}><IcLock size={17} /></button>
              <button type="button" className="mc-infobtn" aria-label="정보" title="정보" aria-expanded={infoOpen} aria-controls="mc-info" onClick={() => setInfoOpen((value) => !value)}><IcInfo size={18} /></button>
            </>
          }
          extra={findBar}
        />
      ) : (
        <header className="mc-chat-head t3k-rhead">
          <button type="button" className="mc-back" onClick={leaveRoomWindow} aria-label="톡방 목록"><IcBack size={22} /></button>
          <div className="mc-chat-t">
            <h2 id="mc-room-name">{room.name}</h2>
            {room.recruiting && <p><span className="mc-recruit">모집 중 {live ? room.members : 1}/{roomMin}명 · {CREW_RECRUIT_DAYS}일 뒤 자동 닫힘</span></p>}
          </div>
          <button type="button" className="t3k-dots" aria-label="더 보기" aria-haspopup="dialog" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></svg>
          </button>
          {findBar}
        </header>
      )}

      {nextMeet && (
        <div className="mc-pin">
          <span className="mc-pin-tag"><IcPin size={14} />다음 정모</span>
          <span className="mc-pin-t"><b>{whenOf(nextMeet).big}</b><span className="mc-pin-day"> · {whenOf(nextMeet).small}</span> · {meetPlace(nextMeet).name}<span className="mc-pin-day"> {nextMeet.spot}</span></span>
          <span className="mc-pin-go">참석 <b>{going(nextMeet.id, nextMeet.going)}</b>/{nextMeet.cap}</span>
          <AttendButton joined={joinedMeets.has(nextMeet.id)} onClick={() => toggleMeet(nextMeet.id, nextMeet.title)} label="참석해요" name={nextMeet.title} />
        </div>
      )}

      {roomNotice && (
        <div className="mc-notice"><span className="mc-notice-tag"><IcPin size={14} />공지</span><span className="mc-notice-t"><b>{roomNotice.who}</b> · {roomNotice.text}</span>{isLeader && <button type="button" className={buttonClass({ size: "sm", variant: "quiet" })} onClick={() => { if (live) { void act(() => pinRoomNotice(live.db, room.id, null), () => "공지 고정 풀기"); return; } setNotice((prev) => ({ ...prev, [room.id]: undefined })); addSys(room.id, `${ME}님이 공지 고정을 풀었어요`); }}>고정 풀기</button>}</div>
      )}
      {roomClosing && (
        <div className="mc-closing" role="status"><IcLock size={15} /><span><b>방 닫기 예고 · 7일 뒤 {closeDay}</b> · 그때까지 대화 가능</span>{myRole === "방장" && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => { if (live) { void act(() => scheduleRoomClose(live.db, room.id, true), () => "방 닫기 예고 취소"); return; } setClosing((prev) => ({ ...prev, [room.id]: false })); addSys(room.id, "방 닫기 예고 취소"); }}>예고 취소</button>}</div>
      )}
      <div className="mc-log" role="log" aria-label={`${room.name} 대화`} tabIndex={0}>
        <ol className="mc-list">
          {live && joined && roomData.hasOlder && <li className="mc-day"><button type="button" className={`${buttonClass({ size: "sm", variant: "quiet" })} mc-older`} onClick={() => void loadOlder()} disabled={roomData.olderBusy}>이전 말 더 보기</button></li>}
          {items.map(renderItem)}
          {live && !joined && <li className="mc-day"><span>들어가면 대화 보임</span></li>}
          {live && joined && roomData.status === "loading" && <li className="mc-day"><span>불러오는 중</span></li>}
          {live && joined && roomData.status === "error" && <li className="mc-day"><span>{roomData.error ?? "연결 끊김"} · <button type="button" className="mc-peek" onClick={() => void roomData.reload()}>다시</button></span></li>}
          {live && joined && roomData.status === "ready" && items.length === 0 && <li className="mc-day"><span>첫 말 기다리는 중</span></li>}
          {live && joined && roomData.realtime && roomData.realtime !== "SUBSCRIBED" && <li className="mc-day"><span>실시간 끊김 · 새로 고침</span></li>}
        </ol>
      </div>
      {newBelow && <button type="button" className="mc-newbelow" onClick={toBottom} aria-label="새 말 보기">{stealthOn ? "↓" : "새 말 ↓"}</button>}

      {joined && state === "sanction" ? (
        <div className="mc-compose"><SanctionBar appealed={appealed} info={live ? sanctionInfo(live) : mp.SANCTION_PREVIEW} onAppeal={() => { if (live) { setAppealOpen(true); return; } setAppealed(true); toast("이의 신청 · 7일 안 결과 알림"); }} /><p className="mc-readonly"><IcLock size={15} />읽기만 가능</p></div>
      ) : joined && iAmMuted ? (
        <div className="mc-compose"><p className="mc-readonly"><IcLock size={15} />말 막기 중 · 읽기만 가능</p></div>
      ) : joined && room.recruiting ? (
        <div className="mc-compose mc-compose--recruit">
          <p className="mc-recruit-big"><b>모집 중 {live ? room.members : 1}/{roomMin}명</b><small>{roomMin}명이 되면 대화 시작 · {CREW_RECRUIT_DAYS}일 안에 못 채우면 자동 닫힘</small></p>
        </div>
      ) : joined && liveRoom && liveRoom.status === "paused" ? (
        <div className="mc-compose mc-compose--recruit">
          <p className="mc-recruit-big"><b>{room.members}/{roomMin}명 · 대화 멈춤</b><small>{roomMin}명이 되면 대화 시작</small></p>
        </div>
      ) : joined ? (
        <div className="mc-compose">
          {blocked && (
            <p className="mc-blocked" id="mc-blocked" role="alert"><IcShield size={16} />이 말은 보낼 수 없어요<s>{blocked}</s></p>
          )}
          {reply && (
            <p className="mc-replying"><IcReply size={14} /><span><b>{reply.who}</b>님에게 답장 · {reply.text}</span><button type="button" onClick={() => setReply(null)} aria-label="답장 그만두기"><IcClose size={16} /></button></p>
          )}
          {warn && <p className="mc-warn" role="status"><IcShield size={15} />{warn}</p>}
          {stickerPick && (
            <div className="mc-stpick" role="group" aria-label="고른 이모티콘">
              <button type="button" className="mc-stpick-art" onClick={() => sendSticker(stickerPick)} aria-label={`${stickerPick.name} 보내기`} disabled={myStreak >= STICKER_STREAK_MAX}>
                <StickerArt sticker={stickerPick} size={120} />
              </button>
              <span className="mc-stpick-t">{myStreak >= STICKER_STREAK_MAX ? `연속 ${STICKER_STREAK_MAX}개까지 · 말 한 줄 뒤 다시` : "한 번 더 누르면 보내요"}</span>
              <button type="button" className="mc-stpick-x" onClick={() => setStickerPick(null)} aria-label="이모티콘 고르기 그만두기"><IcClose size={18} /></button>
            </div>
          )}
          {pickerOpen && <StickerPicker recent={recent} selected={stickerPick} onSelect={setStickerPick} onPick={sendSticker} onClose={() => { setPickerOpen(false); setStickerPick(null); }} blockedNote={myStreak >= STICKER_STREAK_MAX ? `이모티콘 연속 ${STICKER_STREAK_MAX}개까지 · 말 한 줄 뒤 다시` : undefined} />}
          <form className="mc-form" onSubmit={send}>
            <button type="button" className="mc-emo" aria-expanded={pickerOpen} aria-label="이모티콘" title="이모티콘" onClick={() => { setPickerOpen((value) => !value); if (pickerOpen) setStickerPick(null); }}><IcPlus size={22} /></button>
            <label className="sr-only" htmlFor="mc-input">{room.name}에 보낼 말</label>
            <input
              id="mc-input"
              ref={inputRef}
              className="mc-input"
              value={draft}
              onChange={(event) => { setDraft(event.target.value); if (warn) setWarn(""); }}
              placeholder={stealthOn ? (sTheme === "excel" ? "값 입력" : "내용 입력") : "메시지 보내기"}
              maxLength={500}
              autoComplete="off"
              aria-invalid={blocked ? true : undefined}
              aria-describedby={blocked ? "mc-blocked" : undefined}
            />
            <button type="submit" className="ui-btn ui-btn--primary mc-send" disabled={Boolean(blocked) || (Boolean(live) && busy) || (!draft.trim() && !stickerPick)} aria-label="보내기"><IcSend size={20} />{stealthOn && "입력"}</button>
          </form>
        </div>
      ) : (
        <div className="mc-join">
          <span><b>{room.name}</b> {live ? "들어가기 전" : "미리 보기"}{room.official ? " · 공식 · 조건 없이 참여" : ` · ${room.members}명`}</span>
          <button type="button" className={buttonClass({ variant: "dark" })} onClick={() => join(room.id)} disabled={state === "sanction" || busy}>{state === "sanction" ? "제재 중" : "들어가기"}</button>
        </div>
      )}
      {sTheme !== "off" && <StealthFoot theme={sTheme} roomName={room.name} lines={items.length} />}
    </section>
  ) : (
    <section className="mc-chat mc-chat--empty" aria-labelledby="mc-empty-h">
      <div className="mc-empty">
        <IcChat size={30} />
        <h2 id="mc-empty-h">아직 톡방이 없어요</h2>
        <p>{HOME_NOW.label} 추천 톡방</p>
        <ul className="mc-empty-list">
          {recRooms.slice(0, 3).map((item) => (
            <li key={item.id} className="ui-card">
              <RoomIcon room={item} size={36} />
              <b>{item.name}</b>
              <small>{item.area} · {item.members}명</small>
              <span className="row">
                <button type="button" className={buttonClass({ size: "sm" })} onClick={() => openRoom(item.id)}>미리 보기</button>
                <button type="button" className={buttonClass({ size: "sm", variant: "dark" })} onClick={() => join(item.id)}>들어가기</button>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );

  // ── 오른쪽: 방 정보 ──
  const memberNames = live ? roomData.members.map((member) => member.nickname) : room ? (ROOM_MEMBERS[room.id] ?? [room.host, room.last.who].filter((name, index, list) => list.indexOf(name) === index)).filter((name) => !(removed[room.id] ?? []).includes(name)) : [];
  // 멤버 목록 맨 위 = 방장 → 부방장 → 정모 리더(⑱-20 왕관 네 곳 중 하나). 같은 역할 안은 원래 순서.
  const RANK: Record<RoomMark, number> = { leader: 0, co: 1, meetLead: 2 };
  const rank = (name: string) => { const mark = markIn(name); return mark ? RANK[mark] : 3; };
  const members = [...memberNames].sort((a, b) => rank(a) - rank(b));
  const leaderNow = live ? roomData.members.find((member) => member.role === "leader")?.nickname ?? null : null;
  const mutedText = (name: string) => {
    if (!live) return muted[`${room?.id}:${name}`] ? `말 막기 ${muted[`${room?.id}:${name}`]}` : null;
    const until = roomData.members.find((member) => member.nickname === name)?.mutedUntil;
    return until && Date.parse(until) > renderNow ? `말 막기 · ${clockOf(until)}까지` : null;
  };
  // 방 소개·규칙 3줄·페이스 조(서버 chat_rooms · 미리 보기는 이 화면에서 고친 값)
  const rawRoom = live && room ? [...live.myRooms, ...live.rooms].find((item) => item.id === room.id) ?? null : null;
  const previewEdit = room ? previewEdits[room.id] : undefined;
  const roomRules = rawRoom ? ruleLines(rawRoom.rules) : previewEdit?.rules ?? [];
  const roomPace = rawRoom ? rawRoom.paceLabel : previewEdit?.paceLabel ?? null;
  const settingsInitial: RoomSettingsValue | null = room ? (rawRoom
    ? { title: rawRoom.title, description: rawRoom.description, regionCode: rawRoom.regionCode, paceLabel: rawRoom.paceLabel, rules: ruleLines(rawRoom.rules) }
    : previewEdit ?? { title: room.name, description: "", regionCode: room.area.includes(" ") ? room.area : null, paceLabel: null, rules: [] }) : null;
  const info = room && (
    <aside className="mc-info" id="mc-info" data-open={infoOpen || undefined} aria-labelledby="mc-info-h" onKeyDown={onInfoKey}>
      <div className="mc-info-head">
        <h2 id="mc-info-h">방 정보</h2>
        <button type="button" ref={infoCloseRef} className="ui-modal-close mc-info-close" onClick={() => setInfoOpen(false)} aria-label="방 정보 닫기"><IcClose size={20} /></button>
      </div>
      <div className="mc-info-body">
        <section className="mc-isec" aria-label="방">
          <p className="mc-iroom"><RoomIcon room={room} size={36} /><span><b>{room.name}</b><small>{room.area} · {room.members}명{live ? (room.official ? " · 방장 로봄 운영팀" : leaderNow ? ` · 방장 ${leaderNow}` : "") : ` · 방장 ${room.host}`}</small></span></p>
        </section>

        {nextMeet && (
          <section className="mc-isec" aria-labelledby="mc-i-meet">
            <div className="mc-isec-head"><h3 id="mc-i-meet">다음 정모</h3></div>
            <div className="mc-imeet"><When meet={nextMeet} className="mt-when mt-when--pick" /><span><b>{nextMeet.title}</b><small>{nextMeet.km}km · 최소 3명</small></span></div>
            <SpotMap place={meetPlace(nextMeet)} spot={nextMeet.spot} height={130} />
            <p className="mc-iplace"><b>{meetPlace(nextMeet).name}</b><small>{nextMeet.sido} {nextMeet.city} · {nextMeet.spot}</small></p>
            <GoingBar going={going(nextMeet.id, nextMeet.going)} cap={nextMeet.cap} />
            <div className="mc-iacts">
              <A className={buttonClass({ size: "sm" })} href={naverDirectionsUrl(meetPlace(nextMeet))} aria-label={`${meetPlace(nextMeet).name} 네이버 지도 길찾기`}><IcRoute size={15} />길찾기</A>
              <OverlayButton overlay="phone" className={buttonClass({ size: "sm" })}><IcPhone size={15} />휴대폰으로 보내기</OverlayButton>
            </div>
          </section>
        )}

        {(roomRules.length > 0 || roomPace) && (
          <section className="mc-isec" aria-labelledby="mc-i-rules">
            <div className="mc-isec-head"><h3 id="mc-i-rules">톡방 규칙</h3>{roomPace && <small className="mc-isec-meta num">페이스 {roomPace}</small>}</div>
            {roomRules.length > 0 && <ol className="rt-join-list rt-join-list--info" aria-label="이 방 규칙">{roomRules.map((rule, index) => <li key={index}><span className="rt-n" aria-hidden="true">{index + 1}</span>{rule}</li>)}</ol>}
          </section>
        )}

        <section className="mc-isec" aria-labelledby="mc-i-mem">
          <div className="mc-isec-head"><h3 id="mc-i-mem">멤버 {room.members}명</h3></div>
          <ul className="mc-members">
            {members.map((name) => {
              const runner = runnerOf(name);
              return (
                <li key={name}>
                  <RoleAvatar name={name} mark={markIn(name)} size={34} />
                  <span><b>{runner.name}<RoleTag mark={markIn(name)} />{name === ME && <span className="mc-me">나</span>}</b><small>{mutedText(name) ?? (live ? room.area : `${runner.area || room.area} · 정모 ${runner.meets}번`)}</small></span>
                  <TempPill value={runner.temp} />
                  {isLeader && name !== ME && roleOf(room, name) !== "방장" && <button type="button" className="mc-manage" onClick={() => setManage({ name, step: "menu", reason: "" })} aria-label={`${runner.name} 관리`}>관리</button>}
                </li>
              );
            })}
          </ul>
        </section>


        {isLeader && (
          <section className="mc-isec" aria-labelledby="mc-i-lead">
            <div className="mc-isec-head"><h3 id="mc-i-lead">{myRole} 도구</h3>{!live && <small className="mc-isec-meta">미리 보기</small>}</div>
            <ul className="mc-leadlist">
              <li><b>공지 고정</b><span>말 위 핀 · 1개</span></li>
              <li><b>내보내기 · 말 막기</b><span>멤버 “관리” · 사유 필수</span></li>
              <li><b>부방장</b><span>{coOf(room).length ? coOf(room).join(" · ") : "없음"} · 최대 2명</span></li>
            </ul>
            <div className="mc-iacts">
              <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setBansOpen(true)}>내보낸 사람</button>
              {myRole === "방장" && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setSettingsOpen(true)}>정보 편집</button>}
              {myRole === "방장" && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setCloseAsk(true)} disabled={roomClosing}>방 닫기</button>}
            </div>
          </section>
        )}

        {joined && (
          <ActionLog
            key={room.id}
            roomId={room.id}
            db={live ? live.db : null}
            isManager={isLeader}
            preview={live ? [] : previewLog(leaderName(room), ME, pc.offset)}
            reloadKey={logReload}
            onReport={(line: RoomActionLine) => setReportAction({ id: line.id, sentence: actionSentence(line), when: stampWord(line.createdAt) })}
          />
        )}

        <section className="mc-isec mc-isec--last" aria-label="신고와 나가기">
          <button type="button" className={`${buttonClass({ size: "sm" })} mc-report`} onClick={() => setReport({ target: { kind: "room", who: room.name, roomId: room.id }, step: 1, reason: "", detail: "", block: false })}><IcFlag size={15} />신고하기</button>
          {joined && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setLeaveOpen(true)}><IcExit size={15} />나가기</button>}
        </section>
      </div>
    </aside>
  );

  // ── 머리줄 ──
  const head = (
    <div className="mc-head t3k-head">
      <h1 id="page-title" className="sr-only">톡</h1>
      <nav className="mt-tabs" aria-label="모임 보기">
        <A href="/meet/">정모</A>
        <A href="/meet/chat/" aria-current="page">톡{unread > 0 && <span className="mt-badge" aria-label={`안 읽은 톡 ${unread}`}>{unread}</span>}</A>
        <BoardTabLink />
        {!live && <A href="/meet/#feed">피드</A>}
      </nav>
      {live && <LiveStatus live={live} />}
    </div>
  );

  const reportModal = report && (() => {
    const { target, step } = report;
    const close = () => setReport(null);
    const finish = () => {
      if (live) {
        // 톡 신고 = chat_reports 한 줄(3명이면 서버가 가림) · 방 신고 = 방장 신고(공식방은 고객센터) · 차단 = blocks 한 줄.
        const ownerId = target.kind === "room" ? [...live.myRooms, ...live.rooms].find((item) => item.id === target.roomId)?.ownerId ?? null : null;
        const senderId = target.kind === "msg" ? roomData.messages.find((message) => message.id === target.id)?.senderId ?? userIdOf(target.who) : null;
        const work: (() => Promise<LiveResult<unknown>>) | null = target.kind === "msg"
          ? () => reportMessage(live.db, live.me.id, target.id, report.reason, report.detail)
          : ownerId ? () => reportUser(live.db, ownerId, `톡방 · ${report.reason}`, `${target.who} · ${report.detail}`) : null;
        if (!work) { toast("공식 동네방 · 고객센터로"); setReport(null); return; }
        setBusy(true);
        void work().then(async (result) => {
          if (result.ok && report.block && senderId) await blockUser(live.db, live.me.id, senderId);
          setBusy(false);
          if (!result.ok) { toast(result.error.text); return; }
          if (target.kind === "msg") setHidden((prev) => new Set(prev).add(target.id));
          setReport({ ...report, step: 3 });
        });
        return;
      }
      if (target.kind === "msg") setHidden((prev) => new Set(prev).add(target.id));
      setReport({ ...report, step: 3 });
    };
    return (
      <Modal open onClose={close} title={step === 3 ? "신고했어요" : "신고하기"} labelledBy="mc-report-title">
        {step === 1 && (
          <div className="mc-rep">
            <p className="mc-rep-target">
              {target.kind === "msg" ? <><Avatar name={target.who} size={34} /><span><b>{target.who}</b><small>{room?.name} · {target.time}</small></span></> : <><IcFlag size={18} /><span><b>{target.who}</b><small>톡방 신고</small></span></>}
            </p>
            <fieldset className="mc-reasons">
              <legend>어떤 점이 문제인가요?</legend>
              {REPORT_REASONS.map((reason) => (
                <label key={reason} className="mc-reason">
                  <input type="radio" name="mc-reason" value={reason} checked={report.reason === reason} onChange={() => setReport({ ...report, reason })} />
                  <span>{reason}</span>
                </label>
              ))}
            </fieldset>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" disabled={!report.reason} onClick={() => setReport({ ...report, step: 2 })}>다음</button>
          </div>
        )}
        {step === 2 && (
          <div className="mc-rep">
            <p className="mc-rep-reason"><span className="ui-chip ui-chip--coral">{report.reason}</span>{target.kind === "msg" ? `${target.who}님 신고` : `${target.who} 신고`}</p>
            {target.kind === "msg" && <blockquote className="mc-rep-quote"><b>{target.who}</b> · {target.time}<br />{target.text}</blockquote>}
            <label className="ui-label" htmlFor="mc-rep-detail">자세한 내용 · 선택 <small>{report.detail.length}/300</small></label>
            <textarea id="mc-rep-detail" className="ui-textarea" rows={3} maxLength={300} value={report.detail} onChange={(event) => setReport({ ...report, detail: event.target.value })} />
            {target.kind === "msg" && (
              <label className="mc-rep-block"><input type="checkbox" checked={report.block} onChange={(event) => setReport({ ...report, block: event.target.checked })} />{target.who}님 차단도 하기</label>
            )}
            <div className="mc-rep-acts">
              <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setReport({ ...report, step: 1 })}>이전</button>
              <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={finish} disabled={busy}>신고하기</button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="mc-rep">
            <p className="mc-rep-done"><span className="mc-rep-ok"><IcCheck size={26} strokeWidth={2.6} /></span><b>검토 후 결과 알림</b><small>신고자 비공개</small></p>
            <ol className="mc-rep-steps"><li data-on>접수</li><li>검토 중</li><li>결과 알림</li></ol>
            <ul className="mc-rep-list">
              <li><span>사유</span><b>{report.reason}</b></li>
              {target.kind === "msg" && <li><span>그 말</span><b>내 화면에서 가림</b></li>}
              {report.block && <li><span>차단</span><b>{target.who}님 차단함</b></li>}
              <li><span>확정되면</span><b>글 가림 · 상대 러닝 온도 내려감</b></li>
            </ul>
            {!live && <p className="mc-rep-note">미리 보기 · 실제 접수 없음</p>}
            <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" onClick={close}>확인</button>
          </div>
        )}
      </Modal>
    );
  })();

  const limitRoom = limitFor ? roomOf(limitFor) : null;

  const menuRoom = rowMenu ? roomOf(rowMenu) : null;

  return (
    <div
      className={mode === "room" ? "mc-win" : "mc-page mc-page--list"}
      data-info={(mode === "room" && infoOpen) || undefined}
      data-stealth={mode === "room" && sTheme !== "off" ? sTheme : undefined}
      data-plain={(mode === "room" && stealth.plain) || undefined}
      data-peek={(mode === "room" && stealth.peek) || undefined}
      data-away={(mode === "room" && awayNow) || undefined}
      data-ink={mode === "room" && stealth.ink < 100 ? stealth.ink : undefined}
      style={mode === "room" && stealth.ink < 100 ? ({ "--ms-ink": String(stealth.ink / 100) } as CSSProperties) : undefined}
    >
      {mode === "list" && head}
      {state === "teen" ? <div className="mc-lockwrap"><AgeLock>{live && <LiveBirthday live={live} />}</AgeLock></div> : mode === "room" ? (
        <>
          <TalkChips current={room?.id ?? null} place="top" onPick={pickTalk} />
          {center}
          {info}
          {infoOpen && <div className="mc-scrim" aria-hidden="true" onClick={() => setInfoOpen(false)} />}
          {cover && <StealthCover theme={stealth.theme} onClose={() => setCover(false)} />}
          {stealthOpen && <StealthSettings prefs={stealth} set={setStealth} onClose={() => setStealthOpen(false)} onCover={() => setCover(true)} />}
        </>
      ) : left}

      <Modal open={Boolean(menuRoom)} onClose={() => setRowMenu(null)} title={menuRoom ? menuRoom.name : "톡방"} labelledBy="mc-rowmenu-title">
        {menuRoom && (
          <div className="mc-manage-menu">
            <button type="button" className={buttonClass({ size: "lg", block: true })} onClick={() => { const id = menuRoom.id; setRowMenu(null); openRoom(id); }}><IcChat size={17} />창으로 열기</button>
            <A className={buttonClass({ size: "lg", block: true })} href={roomHref(menuRoom.id)}>이 탭에서 열기</A>
            <button type="button" className={buttonClass({ size: "lg", block: true })} onClick={() => { const id = menuRoom.id; setRowMenu(null); setActiveId(id); setLeaveOpen(true); }}><IcExit size={17} />나가기</button>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(manage)} onClose={() => setManage(null)} title={manage ? `${manage.name} 관리` : "관리"} labelledBy="mc-manage-title">
        {manage && room && (() => {
          const roomId = room.id;
          const name = manage.name;
          const isCo = coOf(room).includes(name);
          if (manage.step === "kick") {
            return (
              <div className="mc-rep">
                <fieldset className="mc-reasons">
                  <legend>내보내는 사유</legend>
                  {["규칙 위반", "광고", "연락처 요구", "기타"].map((reason) => (
                    <label key={reason} className="mc-reason"><input type="radio" name="mc-kick" checked={manage.reason === reason} onChange={() => setManage({ ...manage, reason })} /><span>{reason}</span></label>
                  ))}
                </fieldset>
                <p className="mc-limit-pm">다시 못 들어옴 · 방장이 풀기 가능 · 멤버에게는 한 줄만</p>
                <div className="mc-rep-acts">
                  <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setManage({ ...manage, step: "menu" })}>이전</button>
                  <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={!manage.reason || busy} onClick={() => {
                    if (live) {
                      const userId = userIdOf(name);
                      const reason = KICK_REASONS.find((item) => item.label === manage.reason)?.key ?? "other";
                      if (userId) void act(() => kickMember(live.db, roomId, userId, reason), () => `내보냄 · ${name}`);
                      setManage(null);
                      return;
                    }
                    setRemoved((prev) => ({ ...prev, [roomId]: [...(prev[roomId] ?? []), name] }));
                    setCoLeaders((prev) => ({ ...prev, [roomId]: coOf(room).filter((item) => item !== name) }));
                    addSys(roomId, `${ME}님이 ${name}님을 내보냈어요`, `사유 ${manage.reason}`);
                    setManage(null);
                  }}>내보내기</button>
                </div>
              </div>
            );
          }
          if (manage.step === "pass") {
            return (
              <div className="mc-rep">
                <p className="mc-limit-to"><b>{name}</b>님에게 방장 넘기기</p>
                <p className="mc-limit-pm">넘긴 뒤 나는 멤버 · 되돌리기는 새 방장만</p>
                <div className="mc-rep-acts">
                  <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setManage({ ...manage, step: "menu" })}>이전</button>
                  <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={busy} onClick={() => {
                    if (live) {
                      const userId = userIdOf(name);
                      if (userId) void act(() => transferLeader(live.db, roomId, userId), () => `방장 넘김 · ${name}`);
                      setManage(null);
                      return;
                    }
                    setLeaderOf((prev) => ({ ...prev, [roomId]: name }));
                    setCoLeaders((prev) => ({ ...prev, [roomId]: coOf(room).filter((item) => item !== name) }));
                    addSys(roomId, `${ME}님이 ${name}님에게 방장을 넘겼어요`);
                    setManage(null);
                  }}>방장 넘기기</button>
                </div>
              </div>
            );
          }
          return (
            <div className="mc-manage-menu">
              <p className="mc-prof"><RoleAvatar name={name} mark={markIn(name)} size={44} /><span><b>{runnerOf(name).name}<RoleTag mark={markIn(name)} /></b><small>{room.name}</small></span></p>
              <button type="button" className={buttonClass({ size: "lg", block: true })} onClick={() => setManage({ ...manage, step: "kick" })}>내보내기</button>
              <div className="mc-rep-acts">
                <button type="button" className={buttonClass({ size: "lg" })} onClick={() => { if (live) { const userId = userIdOf(name); if (userId) void act(() => muteMember(live.db, roomId, userId, "1h"), () => `${name}님 말 막기 1시간`); setManage(null); return; } setMuted((prev) => ({ ...prev, [`${roomId}:${name}`]: "1시간" })); addSys(roomId, `${name}님 말 막기 1시간`); setManage(null); }}>말 막기 1시간</button>
                <button type="button" className={buttonClass({ size: "lg" })} onClick={() => { if (live) { const userId = userIdOf(name); if (userId) void act(() => muteMember(live.db, roomId, userId, "1d"), () => `${name}님 말 막기 1일`); setManage(null); return; } setMuted((prev) => ({ ...prev, [`${roomId}:${name}`]: "1일" })); addSys(roomId, `${name}님 말 막기 1일`); setManage(null); }}>말 막기 1일</button>
              </div>
              {myRole === "방장" && (
                <div className="mc-rep-acts">
                  <button type="button" className={buttonClass({ size: "lg" })} disabled={!isCo && coOf(room).length >= 2} onClick={() => {
                    if (live) {
                      const userId = userIdOf(name);
                      if (userId) void act(() => setCoLeader(live.db, roomId, userId, !isCo), () => (isCo ? `${name}님 부방장 해제` : `${name}님 부방장 지정`));
                      setManage(null);
                      return;
                    }
                    setCoLeaders((prev) => ({ ...prev, [roomId]: isCo ? coOf(room).filter((item) => item !== name) : [...coOf(room), name] }));
                    addSys(roomId, isCo ? `${name}님 부방장 해제` : `${name}님 부방장 지정`);
                    setManage(null);
                  }}>{isCo ? "부방장 해제" : coOf(room).length >= 2 ? "부방장 2명 다 참" : "부방장 지정"}</button>
                  <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setManage({ ...manage, step: "pass" })}>방장 넘기기</button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      <Modal open={closeAsk} onClose={() => setCloseAsk(false)} title="방 닫기 · 7일 예고" labelledBy="mc-close-title">
        <ul className="mc-leave">
          <li>멤버에게 7일 전 알림</li>
          <li>7일 뒤 {live ? dayWord(renderNow + 7 * 86_400_000) : CLOSE_DAY} 닫힘 · 대화 보관 없음</li>
          <li>그 전까지 예고 취소 가능</li>
        </ul>
        <div className="mc-rep-acts">
          <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setCloseAsk(false)}>취소</button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={() => { if (live && room) { void act(() => scheduleRoomClose(live.db, room.id), () => "방 닫기 예고 · 7일 뒤"); setCloseAsk(false); return; } if (room) { setClosing((prev) => ({ ...prev, [room.id]: true })); addSys(room.id, `방 닫기 예고 · 7일 뒤 ${CLOSE_DAY}`); } setCloseAsk(false); }}>예고하기</button>
        </div>
      </Modal>

      <Modal open={Boolean(rulesFor)} onClose={() => setRulesFor(null)} title="톡방 규칙 3줄" labelledBy="mc-rules-title">
        {rulesFor && (
          <div className="mc-rep">
            <p className="mc-limit-to"><b>{roomOf(rulesFor)?.name}</b>{roomOf(rulesFor)?.official ? " · 공식" : ""}</p>
            {(() => { const target = live ? [...live.myRooms, ...live.rooms].find((item) => item.id === rulesFor) : null; const lines = target ? ruleLines(target.rules) : previewEdits[rulesFor]?.rules ?? []; return lines.length > 0 ? <ol className="rt-join-list" aria-label="이 방 규칙">{lines.map((rule, index) => <li key={index}><span className="rt-n" aria-hidden="true">{index + 1}</span>{rule}</li>)}</ol> : null; })()}
            <ul className="mc-rules">
              {ROOM_RULES.map((rule) => (
                <li key={rule.title}>
                  <span className="mc-rule-ic" data-k={rule.icon}>{rule.icon === "heart" ? <IcHeart size={16} /> : rule.icon === "lock" ? <IcLock size={16} /> : <IcCal size={16} />}</span>
                  <span><b>{rule.title}</b><small>{rule.text}</small></span>
                </li>
              ))}
            </ul>
            <div className="mc-rep-acts">
              <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setRulesFor(null)}>취소</button>
              <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={() => agreeAndJoin(rulesFor)} disabled={busy}>동의하고 들어가기</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={crewOpen} onClose={() => setCrewOpen(false)} title="크루방 만들기" labelledBy="mc-crew-title">
        <div className="mc-rep">
          {!live && flagOn("crew.create_conditions") && <ul className="mc-conds" aria-label="만들기 조건">
            {CREW_CONDITIONS.map((cond) => (
              <li key={cond.label} data-ok={cond.ok || undefined}><span className="mc-cond-ic">{cond.ok ? <IcCheck size={15} strokeWidth={2.6} /> : <IcClose size={15} />}</span><b>{cond.label}</b><small>{cond.now}</small></li>
            ))}
          </ul>}
          <ul className="mc-crew-rules">
            <li>만 19세 이상</li>
            {roomMin > 1 ? <>
              <li>만든 사람 포함 {roomMin}명이면 열림</li>
              <li>{CREW_RECRUIT_DAYS}일 안에 {roomMin}명 미만이면 자동 닫힘</li>
            </> : <li>만들면 바로 열림</li>}
            <li>{runLimit === null ? `운영 무제한 · 지금 ${runCount}개` : `운영 ${runLimit}개${PREMIUM_VISIBLE ? ` · 프리미엄 ${RUN_LIMIT_PREMIUM}개` : ""} · 지금 ${runCount}개`}</li>
            {live && <li>톡방 규칙 3줄 동의 포함</li>}
            {live && live.eligibility && !live.eligibility.canCreateRoom && live.eligibility.roomBlockers.length > 0 && <li>{live.eligibility.roomBlockers.map(errorText).join(" · ")}</li>}
          </ul>
          {atLimit(runCount, runLimit) ? <p className="mt-create-block">운영 {runLimit}개 다 씀{PREMIUM_VISIBLE && ` · 프리미엄 ${RUN_LIMIT_PREMIUM}개`}</p>
            : atLimit(crewJoined, roomLimit) ? <p className="mt-create-block">톡방 참여 {roomLimit}개 다 참 · 방 하나 나가기</p> : null}
          <label className="ui-field">
            <span className="ui-label">방 이름 <small>20자 · 연락처 자동 가림</small></span>
            <input className="ui-input" value={crewName} maxLength={20} onChange={(event) => setCrewName(event.target.value)} placeholder="예: 망원 토요 새벽런" />
          </label>
          <div className="mc-rep-acts">
            <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setCrewOpen(false)}>취소</button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={createCrew} disabled={!crewName.trim() || atLimit(runCount, runLimit) || atLimit(crewJoined, roomLimit) || busy}>만들기 · 모집 시작</button>
          </div>
        </div>
      </Modal>

      {reportModal}
      {room && settingsInitial && (
        <RoomSettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          roomId={room.id}
          initial={settingsInitial}
          db={live ? live.db : null}
          onSaved={(value, changed) => {
            if (live) { void Promise.all([live.refresh(), roomData.reload()]); setLogReload((n) => n + 1); return; }
            setPreviewEdits((prev) => ({ ...prev, [room.id]: value }));
            if (changed.length) addSys(room.id, `${ME}님이 방 정보를 바꿨어요`, changed.join(" · "));
          }}
        />
      )}
      {room && (
        <BanListModal
          key={`bans-${room.id}-${pc.offset}`}
          open={bansOpen}
          onClose={() => setBansOpen(false)}
          roomId={room.id}
          db={live ? live.db : null}
          preview={live ? [] : previewBans(pc.offset)}
          onLifted={(ban) => { if (live) setLogReload((n) => n + 1); else addSys(room.id, `${ME}님이 ${ban.nickname}님 내보내기 해제`); }}
        />
      )}
      <ReportActionModal target={reportAction} onClose={() => { setReportAction(null); setReportUrlDone(true); }} db={live ? live.db : null} onDone={() => setLogReload((n) => n + 1)} />
      {live && <LiveAppeal live={live} open={appealOpen} onClose={() => setAppealOpen(false)} />}

      {moreOpen && room && (
        <div className="t3k-sheet-wrap" onClick={(event) => { if (event.target === event.currentTarget) setMoreOpen(false); }}>
          <div className="t3k-sheet" role="dialog" aria-modal="true" aria-label={`${room.name} 더 보기`} onKeyDown={(event) => { if (event.key === "Escape") setMoreOpen(false); }}>
            <span className="t3k-grab" aria-hidden="true" />
            <button type="button" className="t3k-sheet-x" aria-label="닫기" autoFocus onClick={() => setMoreOpen(false)}><IcClose size={20} /></button>
            <button type="button" className="t3k-sheet-row" aria-pressed={quiet.includes(room.id)} onClick={() => { const on = !quiet.includes(room.id); setRoomQuiet(room.id, on); setMoreOpen(false); toast(on ? "알림을 껐어요" : "알림을 켰어요"); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6.25 16.25V11a5.75 5.75 0 1 1 11.5 0v5.25l1.5 1.75H4.75zM10 20.25a2 2 0 0 0 4 0" />{!quiet.includes(room.id) && <path d="M3.5 3.5l17 17" />}</svg>
              {quiet.includes(room.id) ? "알림 켜기" : "알림 끄기"}
            </button>
            <button type="button" className="t3k-sheet-row" onClick={() => { setMoreOpen(false); setInfoOpen(true); }}><IcUsers size={20} />참여자<svg className="t3k-sheet-go" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
            <button type="button" className="t3k-sheet-row" onClick={() => { setMoreOpen(false); setFindOpen(true); setFindQ(""); setFindAt(0); }}><IcSearch size={20} />대화 검색</button>
            <button type="button" className="t3k-sheet-row" onClick={() => { setMoreOpen(false); setStealthOpen(true); }}><IcEyeOff size={20} />몰래 모드</button>
            {joined && <button type="button" className="t3k-sheet-row t3k-sheet-out" onClick={() => { setMoreOpen(false); setLeaveOpen(true); }}><IcExit size={20} />방 나가기</button>}
          </div>
        </div>
      )}
      {leaveOpen && room && (
        <div className="m3-ask-wrap t3k-ask-wrap">
          <div className="m3-ask" role="alertdialog" aria-modal="true" aria-labelledby="t3k-ask-h">
            <h2 id="t3k-ask-h">방에서 나갈까요</h2>
            <div><button type="button" className="m3-ask-yes" onClick={() => { leave(room.id); setLeaveOpen(false); }}>나가기</button><button type="button" className="m3-ask-no" autoFocus onClick={() => setLeaveOpen(false)}>취소</button></div>
          </div>
        </div>
      )}

      <Modal open={Boolean(limitRoom)} onClose={() => setLimitFor(null)} title={`톡방 ${roomLimit}개가 다 찼어요`} labelledBy="mc-limit-title">
        {limitRoom && (
          <div className="mc-rep">
            <p className="mc-limit-to">들어가려는 방 <b>{limitRoom.name}</b> · {limitRoom.area}</p>
            {/* 한도 팝업(§15-20): 무료는 서버 한도로 "톡방 3/3 · 프리미엄은 30개", 프리미엄(한도가 더 크거나 없음)은 "안 쓰는 방 나가기" */}
            <p className="mc-limit-pm">{roomLimit !== null && roomLimit <= ROOM_LIMIT ? `톡방 ${crewJoined}/${roomLimit}${PREMIUM_VISIBLE ? ` · 프리미엄은 ${ROOM_LIMIT_PREMIUM}개` : ""}` : "안 쓰는 방 나가기"}</p>
            <p className="mc-limit-sub">방 하나 나가기</p>
            <ul className="mc-limit-rooms">
              {myRooms.filter((item) => (live ? (item as LiveRoomView).kind === "crew" : !item.official)).map((item) => (
                <li key={item.id}>
                  <RoomIcon room={item} size={32} /><b>{item.name}</b>
                  <button type="button" className={buttonClass({ size: "sm" })} onClick={() => {
                    if (live) {
                      const target = limitRoom.id;
                      setLimitFor(null);
                      void act(() => leaveRoom(live.db, item.id), () => `나감 · ${item.name}`).then((data) => { if (data) setRulesFor(target); });
                      return;
                    }
                    const rest = leave(item.id);
                    setJoinedRooms([...rest, limitRoom.id]);
                    setLimitFor(null);
                    openRoom(limitRoom.id);
                  }}>나가고 들어가기</button>
                </li>
              ))}
            </ul>
            {PREMIUM_VISIBLE && (PREMIUM_OPEN
              ? <A className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" href="/premium/">프리미엄 보기</A>
              : <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" onClick={() => { toast(PREMIUM_NOTIFY_MESSAGE, 4200); setLimitFor(null); }}>{PREMIUM_NOTIFY}</button>)}
          </div>
        )}
      </Modal>
    </div>
  );
}
