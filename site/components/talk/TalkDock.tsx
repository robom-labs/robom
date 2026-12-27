"use client";
// 톡방 여러 창(MASTER_PLAN_V2 ⑱-19 · 판 Talk). 화면 아래 오른쪽에 나란히 뜨는 톡 창 — 기기마다 창 수가 다르다:
//   PC 1440+ 펼친 창 3(너비 260) + 접힌 띠 2(150) · 1680부터 펼친 창 4 · 넘치면 "＋N" 묶음
//   PC · 태블릿 가로 1024~1439 펼친 창 3~4(너비 280) · 태블릿 세로 아래 반반 2개 · 폰 열린 방 칩 줄(누르면 그 방 창)
// 창마다 접기 · 크게 · 닫기, 방 이름을 누르면 ⋯ 메뉴(왼쪽으로 · 오른쪽으로 · 방 창으로). 새 글은 접힌 띠가 코랄 + 숫자, @내 이름이면 @.
// 무게: 펼친 창만 실시간(use-dock-room), 접힌 띠 · 묶음 · 칩은 방 목록 숫자만 60초에 한 번(lib/talk/poll, 화면이 보일 때만).
// 창 모양은 이 브라우저에만(lib/talk/store · 기기마다 따로). 끌어서 순서 바꾸기는 기획 방 끌기 부품이 들어오면 store.moveTo 로 붙인다.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { useIsClient } from "@/lib/use-today";
import { useBackClose } from "@/lib/back-close";
import { toast } from "@/components/ui";
import { IcCal, IcClose, IcEyeOff, IcFlag, IcMap, IcPin, IcSend, IcUsers } from "@/components/meet/parts";
import { RoleAvatar, RoleTag, type RoomMark } from "@/components/meet/RoleMark";
import { StickerArt } from "@/components/meet/Sticker";
import { useLiveMeet, type LiveMeetState } from "@/components/meet/live";
import { liveRoomViews } from "@/components/meet/live-source";
import { usePreviewRooms } from "@/components/meet/preview-rooms";
import { useGuestAsk, useSampleView } from "@/components/meet/guest-ask";
import { PREVIEW_JOINED_ROOMS, meetPreview, type ChatItem, type Room } from "@/data/meet-preview";
import { findSticker, type StickerSetId } from "@/data/meet-stickers";
import { toChatItems, toMeetView } from "@/lib/live/view";
import { openRoomWindow } from "@/lib/meet-room-window";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { TALK_EDGE, barBadge, bigPanes, dockAvail, layoutDock, liveRooms, mentions, splitChoices, talkDevice, type BarBadge, type TalkDevice, type TalkDockState } from "@/lib/talk/dock";
import { EMPTY_DOCK, talkStore } from "@/lib/talk/store";
import { pollRooms } from "@/lib/talk/poll";
import { showsHead, toTalkLines, type TalkLine } from "@/lib/talk/lines";
import { markOfRole } from "@/components/meet/RoleMark";
import { useDockRoom } from "./use-dock-room";
import "./talk.css";

const PREVIEW_ME = "피리";
const PREVIEW_ROOMS_START = { joined: PREVIEW_JOINED_ROOMS, crews: [] };
/** 창 줄 양옆 여백(px) — 1440 에서 옆 메뉴 빼면 1,192 → 1,176 안에 펼친 3 + 접힌 2 + ＋N. */
const EDGE = TALK_EDGE;

// ── 작은 선 그림(창 단추) ──
const svg = (children: ReactNode) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
const IcMin = () => svg(<path d="M6 12h12" />);
const IcBig = () => svg(<><path d="M14 4h6v6" /><path d="M20 4l-7 7" /><path d="M10 20H4v-6" /><path d="M4 20l7-7" /></>);
const IcSmall = () => svg(<><path d="M20 10h-6V4" /><path d="M14 10l7-7" /><path d="M4 14h6v6" /><path d="M10 14l-7 7" /></>);
const IcLeft = () => svg(<path d="M15 5l-7 7 7 7" />);
const IcRight = () => svg(<path d="M9 5l7 7-7 7" />);
const IcWindow = () => svg(<><rect x="4" y="5" width="16" height="14" rx="2.5" /><path d="M4 9h16" /></>);
function SplitIcon({ n }: { n: number }) {
  const cells = n === 1 ? [[3, 5, 18, 14]] : n === 2 ? [[3, 5, 8.5, 14], [12.5, 5, 8.5, 14]] : n === 3 ? [[3, 5, 8.5, 14], [12.5, 5, 8.5, 6.5], [12.5, 12.5, 8.5, 6.5]] : [[3, 5, 8.5, 6.5], [12.5, 5, 8.5, 6.5], [3, 12.5, 8.5, 6.5], [12.5, 12.5, 8.5, 6.5]];
  return svg(<>{cells.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="1.5" />)}</>);
}

// ── 자료: 미리 보기(손님) 또는 서버(회원). 창은 같은 모양. ──
export type DockRoom = {
  id: string;
  name: string;
  type: Room["type"];
  members: number;
  /** 내 역할(이 방에서). */
  myMark: RoomMark | null;
  /** 방장 · 부방장 닉네임(미리 보기 · 서버는 멤버 목록에서). */
  leader: string | null;
  coLeaders: string[];
  /** 이 방 다음 정모를 연 사람(정모 리더 깃발). */
  meetLead: string | null;
  unread: number;
  lastBody: string | null;
  joined: boolean;
};

type DockSource = {
  me: string;
  live: LiveMeetState | null;
  room: (id: string) => DockRoom | null;
  /** 내 방 전부(크게의 왼쪽 목록). */
  mine: DockRoom[];
  /** 방 목록 숫자를 마지막으로 받은 때. */
  countsAt: number;
  /** 미리 보기 대화. 회원은 창마다 서버에서. */
  previewItems: (id: string) => ChatItem[];
  meetTitle: (id: string) => string | null;
};

const stamps = new WeakMap<object, number>();
function stampOf(key: object): number {
  let at = stamps.get(key);
  if (at === undefined) { at = Date.now(); stamps.set(key, at); }
  return at;
}

function useDockSource(): DockSource {
  const live = useLiveMeet(), sample = useSampleView(Boolean(live));
  const pc = usePreviewClock();
  const mp = meetPreview(pc);
  const [previewRooms] = usePreviewRooms(PREVIEW_ROOMS_START);
  const [loadedAt] = useState(() => Date.now());
  const unread = live?.unread;
  // 숫자가 새로 온 때 = 안 읽은 수 묶음(Map)이 새로 생긴 때. 그 뒤에 본 방만 숫자를 지운다(barBadge).
  const countsAt = unread ? stampOf(unread) : loadedAt;
  return useMemo<DockSource>(() => {
    if (live) {
      const meets = live.meetups.map((meetup) => toMeetView(meetup));
      const views = liveRoomViews(live, meets);
      const toDock = (view: (typeof views.all)[number]): DockRoom => {
        const meet = view.meetId ? meets.find((item) => item.id === view.meetId) : undefined;
        return {
          id: view.id, name: view.name, type: view.type, members: view.members, myMark: markOfRole(view.role),
          leader: view.host || null, coLeaders: [], meetLead: meet?.host ?? null,
          unread: live.unread.get(view.id) ?? 0, lastBody: live.lastByRoom.get(view.id)?.body ?? null, joined: view.role !== null,
        };
      };
      const mine = views.mine.map(toDock);
      return {
        me: live.me.nickname, live, mine, countsAt,
        room: (id) => { const view = views.all.find((item) => item.id === id); return view ? toDock(view) : null; },
        previewItems: () => [],
        meetTitle: (id) => meets.find((meet) => meet.id === id)?.title ?? null,
      };
    }
    if (!sample) return { me: "", live: null, mine: [], countsAt, room: () => null, previewItems: () => [], meetTitle: () => null };
    const crews = previewRooms.crews as Room[];
    const find = (id: string) => crews.find((item) => item.id === id) ?? mp.findRoom(id) ?? null;
    const toDock = (room: Room): DockRoom => {
      const meet = room.meetId ? mp.findMeet(room.meetId) : undefined;
      const items = mp.chatOf(room);
      const last = [...items].reverse().find((item) => item.k === "msg");
      return {
        id: room.id, name: room.name, type: room.type, members: room.members,
        myMark: room.host === PREVIEW_ME ? "leader" : room.coLeaders?.includes(PREVIEW_ME) ? "co" : null,
        leader: room.host, coLeaders: room.coLeaders ?? [], meetLead: meet?.host ?? null,
        unread: room.unread, lastBody: last && last.k === "msg" ? last.parts.map((part) => (part.t === "text" ? part.v : part.label)).join("") : null,
        joined: previewRooms.joined.includes(room.id) || crews.some((item) => item.id === room.id),
      };
    };
    const mine = previewRooms.joined.map(find).filter((room): room is Room => room !== null).map(toDock);
    return {
      me: PREVIEW_ME, live: null, mine, countsAt,
      room: (id) => { const room = find(id); return room ? toDock(room) : null; },
      previewItems: (id) => { const room = find(id); return room ? mp.chatOf(room) : []; },
      meetTitle: (id) => mp.findMeet(id)?.title ?? null,
    };
  }, [live, sample, mp, previewRooms, countsAt]);
}

/** 이 방에서 이 사람의 표시(방장 · 부방장 · 정모 리더). 서버는 멤버 역할이 먼저. */
function markIn(room: DockRoom, name: string, roles: Map<string, RoomMark | null> | null): RoomMark | null {
  const fromServer = roles?.get(name);
  if (fromServer) return fromServer;
  if (!roles && room.leader === name) return "leader";
  if (!roles && room.coLeaders.includes(name)) return "co";
  return room.meetLead === name ? "meetLead" : null;
}

// ── 화면 크기 ──
type Viewport = { vw: number; left: number; right: number };
/** 지금 화면 폭 · 본문 왼쪽 · 오른쪽 곁칸. 브라우저에서만(붙은 뒤 그리는 TalkDockLive 가 첫 그림부터 쓴다). */
function readViewport(): Viewport {
  const main = document.querySelector(".sh-main");
  const left = main ? Math.max(0, Math.round(main.getBoundingClientRect().left)) : 0;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  // 오른쪽 곁칸(화면 틀이 내주는 폭, 없으면 0) — 창은 그 왼쪽부터 쌓는다.
  const right = Math.max(0, Math.round(parseFloat(getComputedStyle(main ?? document.documentElement).getPropertyValue("--frame-right")) || 0));
  return { vw, left, right };
}
function useViewport(): Viewport | null {
  // 붙은 뒤에만 그려지므로(TalkDock 문) 첫 그림부터 실제 폭을 읽는다 — 칩 · 창이 한 박자 늦게 뜨지 않게.
  const [view, setView] = useState<Viewport | null>(() => (typeof document === "undefined" ? null : readViewport()));
  useEffect(() => {
    const read = () => {
      const { vw, left, right } = readViewport();
      setView((prev) => (prev && prev.vw === vw && prev.left === left && prev.right === right ? prev : { vw, left, right }));
    };
    read();
    window.addEventListener("resize", read);
    // 곁칸이 열리고 닫힐 때(틀이 style · class 로 값을 바꿈).
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
    watch.observe(document.body, { attributes: true, attributeFilter: ["style", "class"] });
    return () => { window.removeEventListener("resize", read); watch.disconnect(); };
  }, []);
  return view;
}

const useDock = (): TalkDockState => useSyncExternalStore(talkStore().subscribe, talkStore().get, () => EMPTY_DOCK);

function RoomIcon({ type, size = 32 }: { type: Room["type"]; size?: number }) {
  const icon = type === "크루" ? <IcUsers size={size * 0.52} /> : type === "대회" ? <IcFlag size={size * 0.52} /> : type === "지역" ? <IcMap size={size * 0.52} /> : <IcPin size={size * 0.52} />;
  return <span className="tk-ric" data-type={type} style={{ width: size, height: size }} aria-hidden="true">{icon}</span>;
}

function Badge({ badge }: { badge: BarBadge }) {
  if (!badge.count) return null;
  return (
    <span className="tk-badge" data-mention={badge.mention || undefined}>
      {badge.mention ? "@" : <span className="num">{badge.count > 99 ? "99+" : badge.count}</span>}
    </span>
  );
}
const badgeWords = (badge: BarBadge) => (badge.count ? ` · 새 글 ${badge.count > 99 ? "99+" : badge.count}${badge.mention ? " · 내 이름" : ""}` : "");

// ── 창 하나 ──
type WinProps = {
  room: DockRoom;
  source: DockSource;
  variant: "float" | "pane";
  width?: number;
  /** 실시간으로 받는가(펼쳐 보이는 창만). */
  active: boolean;
  canLeft: boolean;
  canRight: boolean;
  big: boolean;
};

function TalkWindow({ room, source, variant, width, active, canLeft, canRight, big }: WinProps) {
  const store = talkStore();
  const live = source.live;
  const data = useDockRoom(live, room.id, active && Boolean(live) && room.joined);
  const askLogin = useGuestAsk(Boolean(live));
  const [draft, setDraftState] = useState(() => store.draft(room.id));
  const [sentPreview, setSentPreview] = useState<ChatItem[]>([]);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const stick = useRef(true);
  useBackClose(menu, () => setMenu(false));

  const roles = useMemo(() => (live ? new Map(data.members.map((member) => [member.nickname, markOfRole(member.role)])) : null), [live, data.members]);
  const items = live ? toChatItems(data.messages, data.names) : [...source.previewItems(room.id), ...sentPreview];
  const lines = toTalkLines(items, source.me, (body) => mentions(body, source.me));
  const count = lines.length;
  useEffect(() => {
    const box = logRef.current;
    if (box && stick.current) box.scrollTop = box.scrollHeight;
  }, [count, active]);

  const setDraft = (text: string) => { setDraftState(text); store.setDraft(room.id, text); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    if (askLogin("톡을 보내려면")) return;
    if (!live) {
      const now = new Date();
      const hour = now.getHours();
      setSentPreview((prev) => [...prev, { k: "msg", id: `tk-${Date.now()}`, who: source.me, parts: [{ t: "text", v: text }], time: `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}` }]);
      setDraft("");
      stick.current = true;
      return;
    }
    setBusy(true);
    const result = await data.send(text);
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    if (result.data.warning) toast(result.data.warning);
    setDraft("");
    stick.current = true;
  };

  const head = (
    <header className="tk-head">
      <RoomIcon type={room.type} size={variant === "pane" ? 36 : 32} />
      <button type="button" className="tk-name" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((value) => !value)}>
        <b>{room.name}</b>
        <small><span className="num">{room.members}</span>명{room.myMark && <RoleTag mark={room.myMark} />}</small>
      </button>
      <div className="tk-acts">
        {variant === "float" && <button type="button" className="tk-btn" onClick={() => store.collapse(room.id)} aria-label={`${room.name} 접기`} title="접기"><IcMin /></button>}
        {variant === "float" && <button type="button" className="tk-btn" onClick={() => { store.focus(room.id); store.big(true); }} aria-label={`${room.name} 크게`} title="크게"><IcBig /></button>}
        <button type="button" className="tk-btn" onClick={() => store.close(room.id)} aria-label={`${room.name} 닫기`} title="닫기"><IcClose size={18} /></button>
      </div>
      {menu && (
        <div className="tk-menu" role="menu" aria-label={`${room.name} 창`} onKeyDown={(event) => { if (event.key === "Escape") setMenu(false); }}>
          <button type="button" role="menuitem" disabled={!canLeft} onClick={() => { store.move(room.id, -1); setMenu(false); }}><IcLeft />왼쪽으로</button>
          <button type="button" role="menuitem" disabled={!canRight} onClick={() => { store.move(room.id, 1); setMenu(false); }}><IcRight />오른쪽으로</button>
          <button type="button" role="menuitem" onClick={() => { setMenu(false); if (big) store.big(false); openRoomWindow(room.id); }}><IcWindow />방 창</button>
        </div>
      )}
    </header>
  );

  const body = !room.joined && live ? (
    <div className="tk-join">
      <button type="button" className="tk-join-btn" onClick={() => openRoomWindow(room.id)}><IcWindow />톡방 들어가기</button>
    </div>
  ) : (
    <ol
      ref={logRef}
      className="tk-log"
      tabIndex={0}
      aria-label={`${room.name} 대화`}
      aria-busy={live ? data.status === "loading" : undefined}
      onScroll={(event) => { const box = event.currentTarget; stick.current = box.scrollHeight - box.scrollTop - box.clientHeight < 60; }}
    >
      {lines.map((line, index) => <Line key={line.id} line={line} head={showsHead(lines, index)} room={room} roles={roles} meetTitle={source.meetTitle} />)}
    </ol>
  );

  return (
    <section className="tk-win" data-variant={variant} data-room={room.id} data-live={active || undefined} style={width ? { width } : undefined} aria-label={`${room.name} 톡 창`}>
      {head}
      {body}
      {(room.joined || !live) && (
        <form className="tk-compose" onSubmit={submit}>
          <label className="tk-input">
            <span className="tk-sr">{room.name}에 보낼 말</span>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="메시지" maxLength={500} enterKeyHint="send" />
          </label>
          <button type="submit" className="tk-send" disabled={!draft.trim() || busy} aria-label="보내기"><IcSend size={18} /></button>
        </form>
      )}
      {live && active && data.realtime && data.realtime !== "SUBSCRIBED" && <p className="tk-off" role="status">연결 다시 잇는 중</p>}
    </section>
  );
}

function Line({ line, head, room, roles, meetTitle }: { line: TalkLine; head: boolean; room: DockRoom; roles: Map<string, RoomMark | null> | null; meetTitle: (id: string) => string | null }) {
  if (line.k === "day") return <li className="tk-day"><span>{line.text}</span></li>;
  if (line.k === "sys") return <li className="tk-sys"><span>{line.text}</span></li>;
  const mark = line.mine ? null : markIn(room, line.who, roles);
  const who = !line.mine && head ? (
    <span className="tk-who"><b>{line.who}</b><RoleTag mark={mark} /></span>
  ) : null;
  const avatar = !line.mine ? (head ? <RoleAvatar name={line.who} mark={mark} size={28} /> : <span className="tk-ava-gap" aria-hidden="true" />) : null;
  let content: ReactNode;
  if (line.k === "hidden") content = <p className="tk-bubble tk-bubble--hidden"><IcEyeOff size={14} />가려진 글</p>;
  else if (line.k === "sticker") {
    const sticker = findSticker(line.set as StickerSetId, line.n);
    content = sticker ? <StickerArt sticker={sticker} size={64} /> : <p className="tk-bubble">이모티콘</p>;
  } else if (line.k === "meet") content = <p className="tk-bubble tk-bubble--meet"><IcCal size={14} />{meetTitle(line.meetId) ?? "정모 공지"}</p>;
  else content = <p className="tk-bubble" data-mention={line.mention || undefined}>{line.text}</p>;
  return (
    <li className="tk-msg" data-mine={line.mine || undefined} data-head={head || undefined}>
      {avatar}
      <div className="tk-body">{who}{content}</div>
    </li>
  );
}

// ── 접힌 띠 ──
function Bar({ room, badge, width, forced }: { room: DockRoom; badge: BarBadge; width: number; forced: boolean }) {
  const store = talkStore();
  return (
    <div className="tk-bar" data-room={room.id} data-new={badge.count > 0 || undefined} data-mention={badge.mention || undefined} data-forced={forced || undefined} style={{ width }}>
      <button type="button" className="tk-bar-open" onClick={() => store.focus(room.id)} aria-label={`${room.name} 펼치기${badgeWords(badge)}`}>
        <RoomIcon type={room.type} size={26} />
        <b>{room.name}</b>
        <Badge badge={badge} />
      </button>
      <button type="button" className="tk-btn" onClick={() => store.close(room.id)} aria-label={`${room.name} 닫기`}><IcClose size={16} /></button>
    </div>
  );
}

// ── ＋N 묶음 ──
function More({ rooms, badges }: { rooms: DockRoom[]; badges: Map<string, BarBadge> }) {
  const [open, setOpen] = useState(false);
  useBackClose(open, () => setOpen(false));
  const total = rooms.reduce((sum, room) => sum + (badges.get(room.id)?.count ?? 0), 0);
  const mention = rooms.some((room) => badges.get(room.id)?.mention);
  return (
    <div className="tk-more" data-new={total > 0 || undefined}>
      <button type="button" className="tk-more-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)} aria-label={`묶인 방 ${rooms.length}개${total ? ` · 새 글 ${total}` : ""}${mention ? " · 내 이름" : ""}`}>
        <span className="num">＋{rooms.length}</span>
      </button>
      {open && (
        <div className="tk-menu tk-menu--up" role="menu" aria-label="묶인 방" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
          {rooms.map((room) => {
            const badge = badges.get(room.id) ?? { count: 0, mention: false };
            return (
              <button key={room.id} type="button" role="menuitem" onClick={() => { setOpen(false); talkStore().focus(room.id); }} aria-label={`${room.name} 펼치기${badgeWords(badge)}`}>
                <RoomIcon type={room.type} size={24} /><span>{room.name}</span><Badge badge={badge} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── 폰: 열린 방 칩 줄 ──
/** 열린 방 칩. 누르면 onPick(방 창으로 가거나 방 창 안에서 방 바꾸기). current = 지금 방. */
export function TalkChips({ current, onPick, place = "float" }: { current?: string | null; onPick: (id: string) => void; place?: "float" | "top" }) {
  const state = useDock();
  const source = useDockSource();
  const rooms = state.wins.map((win) => source.room(win.roomId)).filter((room): room is DockRoom => room !== null);
  const ids = rooms.map((room) => room.id).join(",");
  const pickRef = useRef(onPick);
  useEffect(() => { pickRef.current = onPick; });
  // 방 창 위(폰): 대화를 옆으로 밀면 옆 방으로(칩 줄 · 입력 칸 · 가로 스크롤 안은 빼고).
  useEffect(() => {
    if (place !== "top" || !current) return;
    const list = ids.split(",").filter(Boolean);
    let start: { x: number; y: number } | null = null;
    const down = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      start = event.touches.length === 1 && !target?.closest(".tk-chips, input, textarea, [data-no-swipe]") ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    };
    const up = (event: TouchEvent) => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
      start = null;
      if (Math.abs(dx) < 70 || Math.abs(dy) > 40) return;
      const at = list.indexOf(current);
      const next = list[at + (dx < 0 ? 1 : -1)];
      if (at >= 0 && next) pickRef.current(next);
    };
    document.addEventListener("touchstart", down, { passive: true });
    document.addEventListener("touchend", up, { passive: true });
    return () => { document.removeEventListener("touchstart", down); document.removeEventListener("touchend", up); };
  }, [place, current, ids]);
  if (!rooms.length) return null;
  return (
    <nav className="tk-chips" data-place={place} aria-label="열린 톡방">
      <ul>
        {rooms.map((room) => {
          const win = state.wins.find((item) => item.roomId === room.id)!;
          const badge = room.id === current ? { count: 0, mention: false } : barBadge({ unread: room.unread, lastBody: room.lastBody, nickname: source.me, seenAt: win.seenAt, countsAt: source.countsAt });
          return (
            <li key={room.id} className="tk-chip" aria-current={room.id === current ? "true" : undefined} data-new={badge.count > 0 || undefined}>
              <button type="button" className="tk-chip-go" onClick={() => onPick(room.id)} aria-label={`${room.name}${badgeWords(badge)}`}>
                <RoomIcon type={room.type} size={24} /><b>{room.name}</b><Badge badge={badge} />
              </button>
              <button type="button" className="tk-btn" onClick={() => talkStore().close(room.id)} aria-label={`${room.name} 닫기`}><IcClose size={16} /></button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// ── 크게(톡 전체 화면) ──
function BigView({ state, device, source, left }: { state: TalkDockState; device: TalkDevice; source: DockSource; left: number }) {
  const store = talkStore();
  const panes = bigPanes(state, device);
  const choices = splitChoices(device);
  useBackClose(true, () => store.big(false));
  const openIds = new Set(state.wins.map((win) => win.roomId));
  const list = [...state.wins.map((win) => source.room(win.roomId)).filter((room): room is DockRoom => room !== null), ...source.mine.filter((room) => !openIds.has(room.id))];
  const n = Math.min(state.split, Math.max(...choices));
  return (
    <div className="tk-big" style={{ left }} role="region" aria-label="톡 크게" onKeyDown={(event) => { if (event.key === "Escape") store.big(false); }}>
      <aside className="tk-big-list" aria-label="톡방">
        <ul>
          {list.map((room) => {
            const win = state.wins.find((item) => item.roomId === room.id);
            const badge = panes.includes(room.id) ? { count: 0, mention: false } : barBadge({ unread: room.unread, lastBody: room.lastBody, nickname: source.me, seenAt: win?.seenAt ?? 0, countsAt: source.countsAt });
            return (
              <li key={room.id}>
                <button type="button" className="tk-big-room" aria-current={panes.includes(room.id) ? "true" : undefined} onClick={() => store.open(room.id)} aria-label={`${room.name}${badgeWords(badge)}`}>
                  <RoomIcon type={room.type} size={32} /><span><b>{room.name}</b><small><span className="num">{room.members}</span>명</small></span><Badge badge={badge} />
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <div className="tk-big-main">
        <div className="tk-big-head">
          <h2>열린 방 <span className="num">{state.wins.length}</span></h2>
          <div className="tk-split" role="group" aria-label="나누기">
            {choices.map((choice) => <button key={choice} type="button" className="tk-btn" aria-pressed={n === choice} onClick={() => store.split(choice)} aria-label={`${choice}칸`}><SplitIcon n={choice} /></button>)}
          </div>
          <button type="button" className="tk-small" onClick={() => store.big(false)}><IcSmall />작게</button>
        </div>
        <div className="tk-panes" data-split={panes.length}>
          {panes.map((id) => {
            const room = source.room(id);
            const index = state.wins.findIndex((win) => win.roomId === id);
            return room ? <TalkWindow key={id} room={room} source={source} variant="pane" active canLeft={index > 0} canRight={index < state.wins.length - 1} big /> : null;
          })}
        </div>
      </div>
    </div>
  );
}

/** 모든 화면에 따라다니는 톡 창 줄. 지금은 모임 · 톡방 화면 안에서 띄우고, 공용 틀 자리가 생기면 그 자리에 그대로 옮긴다(work/REQUESTS.md). */
/** 폰: 아래 탭 위에 떠 있는 열린 방 칩 줄. 아래 탭(.sh-main padding-bottom = --tabs-h)과 같은 꼴로, 칩 줄 높이만큼
 *  .sh-main 아래 여백을 더 비운다(--tk-phone-h) — 쪽 끝 바닥글(고객센터 · 계정 지우기 등)이 칩 줄 밑에 깔리지 않게. 높이는 실제로 잰다. */
const PHONE_H = "--tk-phone-h";
function PhoneDock() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dock = ref.current;
    const main = document.querySelector<HTMLElement>(".sh-main");
    if (!dock || !main) return;
    const put = () => main.style.setProperty(PHONE_H, `${Math.ceil(dock.getBoundingClientRect().height)}px`);
    put();
    const watch = new ResizeObserver(put);
    watch.observe(dock);
    return () => { watch.disconnect(); main.style.removeProperty(PHONE_H); };
  }, []);
  return <div ref={ref} className="tk-dock" data-device="phone"><TalkChips onPick={(id) => { talkStore().focus(id); openRoomWindow(id); }} /></div>;
}

/** 톡 창 자리. 저장된 창 모양은 이 브라우저(localStorage)에만 있어 정적 HTML 에는 늘 빈 자리 — 그래서 화면이 붙는(hydration) 동안은
 *  아무 일도 하지 않고, 붙은 뒤에 TalkDockLive 를 그린다. 붙는 동안 방 목록 · 미리 보기 계산을 더하지 않아 그 쪽 본문(모임 · 톡방)이
 *  지금처럼 빨리 붙는다(⑱-19 + 모임 7묶음: /meet/?mine=1 제목이 붙기 전 모습으로 읽히던 틈). */
export function TalkDock() {
  return useIsClient() ? <TalkDockLive /> : null;
}

function TalkDockLive() {
  const state = useDock();
  const view = useViewport();
  const source = useDockSource();
  const device: TalkDevice = view ? talkDevice(view.vw) : "pc";
  const avail = view ? dockAvail(view.vw, view.left, view.right) : 0;
  const known = useMemo(() => state.wins.filter((win) => source.room(win.roomId)), [state.wins, source]);
  const layout = useMemo(() => layoutDock(device, avail, known), [device, avail, known]);
  const live = source.live;
  const openNow = state.big ? bigPanes(state, device) : liveRooms(state, layout);
  const openKey = openNow.join(",");
  const needCounts = known.length > openNow.length || device === "phone";
  const refreshRooms = live?.refreshRooms;
  const hasLive = Boolean(live);

  // 펼쳐 보는 방은 늘 "본 것"(숫자가 올 때마다).
  useEffect(() => { if (openKey) talkStore().seen(openKey.split(",")); }, [openKey, source.countsAt]);
  // 접힌 띠 · 묶음 · 칩이 있을 때만 방 목록 숫자(60초 · 보일 때만 · 톡방 목록과 한 줄).
  const refreshRef = useRef(refreshRooms);
  useEffect(() => { refreshRef.current = refreshRooms; });
  useEffect(() => {
    if (!hasLive || !needCounts || !state.wins.length) return;
    return pollRooms(() => { void refreshRef.current?.(); });
  }, [hasLive, needCounts, state.wins.length]);

  if (!view || !known.length) return null;
  const badgeOf = (id: string) => {
    const room = source.room(id);
    const win = state.wins.find((item) => item.roomId === id);
    return room && win ? barBadge({ unread: room.unread, lastBody: room.lastBody, nickname: source.me, seenAt: win.seenAt, countsAt: source.countsAt }) : { count: 0, mention: false };
  };

  if (device === "phone") return <PhoneDock />;

  const badges = new Map(state.wins.map((win) => [win.roomId, badgeOf(win.roomId)]));
  const overflowRooms = layout.overflow.map((id) => source.room(id)).filter((room): room is DockRoom => room !== null);
  return (
    <>
      <div className="tk-room" data-device={device} aria-hidden="true" />
      {state.big && <BigView state={state} device={device} source={source} left={view.left} />}
      <section className="tk-dock" data-device={device} data-big={state.big || undefined} style={{ left: view.left + EDGE, right: `calc(var(--frame-right, 0px) + ${EDGE}px)` }} aria-label="톡 창">
        {overflowRooms.length > 0 && <More rooms={overflowRooms} badges={badges} />}
        {layout.placed.map((placed) => {
          const room = source.room(placed.roomId);
          if (!room) return null;
          const index = state.wins.findIndex((win) => win.roomId === placed.roomId);
          if (placed.shape === "bar") return <Bar key={placed.roomId} room={room} badge={badges.get(placed.roomId)!} width={placed.width} forced={placed.forced} />;
          return <TalkWindow key={placed.roomId} room={room} source={source} variant="float" width={placed.width} active={!state.big} canLeft={index > 0} canRight={index < state.wins.length - 1} big={false} />;
        })}
      </section>
    </>
  );
}
