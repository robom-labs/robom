"use client";
// 톡방(틀 C 전체 폭 3칸): 왼쪽 내 톡방(사전 체험 3개 한도) · 가운데 대화 · 오른쪽 방 정보(다음 정모·규칙·멤버 온도·알림·신고·나가기).
// 1440 아래는 방 정보를 접고 "정보" 버튼, 1100 아래는 2칸, 768 아래는 방 목록 → 대화 화면.
// 이 화면의 주 버튼은 "보내기" 하나. 다음 정모 띠의 "참석해요"는 흰 바탕 산호 테두리, 참석한 뒤에는 초록 "참석함 ✓".
import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { NoticeButton, OverlayButton } from "@/components/shell/OverlayButton";
import { A, Breadcrumb, Modal, Segmented, buttonClass, toast } from "@/components/ui";
import {
  AttendButton, Avatar, GoingBar, IcBack, IcCal, IcChat, IcCheck, IcClose, IcExit, IcEyeOff, IcFlag, IcHeart, IcInfo, IcLock, IcMap, IcPhone,
  IcPin, IcPlus, IcReply, IcRoute, IcSearch, IcSmile, IcSend, IcShield, IcThumb, IcUsers, OfficialBadge, PREVIEW_STATES, RoomLimit, SanctionBar, TempPill, When, AgeLock,
  naverDirectionsUrl, runnerOf, type PreviewState,
} from "@/components/meet/parts";
import {
  PREVIEW_JOINED_MEETS, PREVIEW_JOINED_ROOMS, RECOMMENDED_ROOMS, REPORT_REASONS, ROOM_LIMIT, ROOM_LIMIT_PREMIUM, ROOM_MEMBERS, ROOM_RULES, ROOMS, HOME,
  CREW_CONDITIONS, CREW_OPEN_AT, CREW_RECRUIT_DAYS, RUN_LIMIT, RUN_LIMIT_PREMIUM, chatOf, findBlocked, findMeet, findRoom, meetPlace, whenOf, type ChatItem, type Part, type Room,
} from "@/data/meet-preview";
import { MASK_NAMES, maskContacts, maskWarning, type MaskKind } from "@/data/meet-mask";
import { flagOn } from "@/data/meet-config";
import { STICKER_SIZE, STICKER_STREAK_MAX, findSticker, type Sticker as StickerItem, type StickerSetId } from "@/data/meet-stickers";
import { StickerArt, StickerPicker } from "@/components/meet/Sticker";
import { SpotMap } from "@/components/meet/SpotMap";
import { SIDO } from "@/data/regions";
import { PREMIUM_NOTIFY, PREMIUM_NOTIFY_MESSAGE } from "@/lib/site";
import { PREVIEW_TODAY, isoPlus } from "@/lib/preview-clock";

/** 방 닫기 예고: 미리 보기 오늘(lib/preview-clock)부터 7일 뒤. */
const CLOSE_ON = isoPlus(PREVIEW_TODAY, 7);
const CLOSE_DAY = `${+CLOSE_ON.slice(5, 7)}월 ${+CLOSE_ON.slice(8, 10)}일`;

const ME = "피리";
const APP_ONLY = "새 앱 준비 중";
const otherSido = SIDO.filter((item) => item.name !== HOME.sido);

type ReportTarget = { kind: "msg"; id: string; who: string; text: string; time: string } | { kind: "room"; who: string };

function clock() {
  const now = new Date();
  const hour = now.getHours();
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
}
const plain = (parts: Part[]) => parts.map((part) => (part.t === "text" ? part.v : part.label)).join("");
type MyRoom = Room & { recruiting?: boolean };

function RoomIcon({ room, size = 40 }: { room: Room; size?: number }) {
  const icon = room.type === "크루" ? <IcUsers size={size * 0.5} /> : room.type === "대회" ? <IcFlag size={size * 0.5} /> : room.type === "지역" ? <IcMap size={size * 0.5} /> : <IcPin size={size * 0.5} />;
  return <span className="mc-ric" data-type={room.type} style={{ width: size, height: size }} aria-hidden="true">{icon}</span>;
}

function Parts({ parts }: { parts: Part[] }) {
  return <>{parts.map((part, index) => (part.t === "text" ? <Fragment key={index}>{part.v}</Fragment> : <span key={index} className="mc-mask" title={`${MASK_NAMES[part.kind]} 가림`}><IcLock size={12} strokeWidth={2.3} /><span className={part.kind === "phone" ? "num" : undefined}>{part.label}</span></span>))}</>;
}

export function ChatBoard() {
  const [joinedRooms, setJoinedRooms] = useState<string[]>(PREVIEW_JOINED_ROOMS);
  const [activeId, setActiveId] = useState<string | null>(PREVIEW_JOINED_ROOMS[0]);
  const [view, setView] = useState<"list" | "chat">("list");
  const [infoOpen, setInfoOpen] = useState(false);
  // 처음엔 아무 방도 읽지 않은 상태(모임 머리줄과 같은 안 읽은 톡 수). 방을 누르면 읽음.
  const [readRooms, setReadRooms] = useState<Set<string>>(() => new Set());
  const [sent, setSent] = useState<Record<string, ChatItem[]>>({});
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<{ who: string; text: string } | null>(null);
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [joinedMeets, setJoinedMeets] = useState<Set<string>>(() => new Set(PREVIEW_JOINED_MEETS));
  const [alerts, setAlerts] = useState({ talk: true, meet: true });
  const [region, setRegion] = useState<string>("부산");
  const [query, setQuery] = useState("");
  const [report, setReport] = useState<{ target: ReportTarget; step: 1 | 2 | 3; reason: string; detail: string; block: boolean } | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [limitFor, setLimitFor] = useState<string | null>(null);
  const [rulesFor, setRulesFor] = useState<string | null>(null);
  const [crewOpen, setCrewOpen] = useState(false);
  const [crewName, setCrewName] = useState("");
  const [myCrews, setMyCrews] = useState<MyRoom[]>([]);
  const [warn, setWarn] = useState("");
  const [state, setState] = useState<PreviewState>("normal");
  const [appealed, setAppealed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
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
  const roomOf = (id: string): MyRoom | undefined => myCrews.find((item) => item.id === id) ?? findRoom(id);
  const leaderName = (item: Room) => leaderOf[item.id] ?? item.host;
  const coOf = (item: Room) => coLeaders[item.id] ?? item.coLeaders ?? [];
  const roleOf = (item: Room, name: string) => (leaderName(item) === name ? "방장" : coOf(item).includes(name) ? "부방장" : null);
  const addSys = (roomId: string, text: string, leaderNote?: string) => setSent((prev) => ({ ...prev, [roomId]: [...(prev[roomId] ?? []), { k: "sys", id: `sys-${Date.now()}-${Math.random()}`, text, leaderNote }] }));

  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const infoCloseRef = useRef<HTMLButtonElement>(null);

  const room: MyRoom | null = activeId ? roomOf(activeId) ?? null : null;
  const joined = room ? joinedRooms.includes(room.id) : false;
  const items = useMemo(() => (room ? [...chatOf(room), ...(sent[room.id] ?? [])] : []), [room, sent]);
  const blocked = findBlocked(draft);
  const myRooms = joinedRooms.map((id) => roomOf(id)!);
  const unread = myRooms.reduce((sum, item) => sum + (readRooms.has(item.id) ? 0 : item.unread), 0);
  const weekMeets = new Set(myRooms.map((item) => item.meetId).filter(Boolean)).size;
  const nextMeet = room?.meetId ? findMeet(room.meetId) : undefined;
  const going = (id: string, base: number) => base + (joinedMeets.has(id) ? 1 : 0) - (PREVIEW_JOINED_MEETS.includes(id) ? 1 : 0);

  // 내가 새 말을 보내면 그 말이 보이게(처음 열 때는 위에서부터).
  const sentCount = room ? (sent[room.id]?.length ?? 0) : 0;
  useEffect(() => {
    if (!sentCount) return;
    logRef.current?.querySelector("li:last-child")?.scrollIntoView({ block: "nearest" });
  }, [sentCount]);
  useEffect(() => { if (infoOpen) infoCloseRef.current?.focus(); }, [infoOpen]);

  const openRoom = (id: string) => {
    setActiveId(id);
    setView("chat");
    setReply(null);
    setDraft("");
    setReadRooms((prev) => new Set(prev).add(id));
  };

  const toggleMeet = (id: string, title: string) => {
    const was = joinedMeets.has(id);
    setJoinedMeets((prev) => { const next = new Set(prev); if (was) next.delete(id); else next.add(id); return next; });
    toast(was ? `참석 취소 · ${title}` : `참석 · ${title}`);
  };

  const join = (id: string) => {
    if (joinedRooms.includes(id)) return;
    if (state === "sanction") { toast("제재 중 · 톡방 들어가기 막힘"); return; }
    if (joinedRooms.length >= ROOM_LIMIT) { setLimitFor(id); return; }
    setRulesFor(id);
  };
  // 처음 들어갈 때 규칙 3줄에 동의해야 들어간다.
  const agreeAndJoin = (id: string) => {
    setRulesFor(null);
    setJoinedRooms((prev) => [...prev, id]);
    openRoom(id);
    toast(`들어감 · ${roomOf(id)?.name}`);
  };
  const runCount = myCrews.length;
  const openCrew = () => {
    if (state === "sanction") { toast("제재 중 · 크루방 만들기 막힘"); return; }
    setCrewOpen(true);
  };
  const createCrew = () => {
    const name = maskContacts(crewName.trim()).parts.map((part) => (part.t === "text" ? part.v : part.label)).join("").trim();
    if (!name || runCount >= RUN_LIMIT || joinedRooms.length >= ROOM_LIMIT) return;
    const crew: MyRoom = { id: `my-crew-${Date.now()}`, name, type: "크루", area: HOME.label, members: 1, host: ME, last: { who: ME, text: "크루방 만듦", time: clock() }, unread: 0, sido: HOME.sido, recruiting: true };
    setMyCrews((prev) => [...prev, crew]);
    setJoinedRooms((prev) => [...prev, crew.id]);
    setCrewOpen(false);
    setCrewName("");
    openRoom(crew.id);
    toast(`모집 중 1/${CREW_OPEN_AT}명 · ${crew.name}`);
  };

  const leave = (id: string) => {
    const rest = joinedRooms.filter((item) => item !== id);
    setJoinedRooms(rest);
    if (activeId === id) { setActiveId(rest[0] ?? null); setView("list"); setInfoOpen(false); }
    setMyCrews((prev) => prev.filter((item) => item.id !== id));
    toast(`나감 · ${roomOf(id)?.name}`);
    return rest;
  };

  const myStreak = (() => {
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
    setSent((prev) => ({ ...prev, [room.id]: [...(prev[room.id] ?? []), { k: "sticker", id: `st-${Date.now()}`, who: ME, set: sticker.set, n: sticker.n, time: clock() }] }));
    setRecent((prev) => [{ set: sticker.set, n: sticker.n }, ...prev.filter((item) => !(item.set === sticker.set && item.n === sticker.n))].slice(0, 16));
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!room || !text || blocked) return;
    const { parts, kinds } = maskContacts(text);
    const item: ChatItem = { k: "msg", id: `me-${Date.now()}`, who: ME, parts, time: clock(), masks: kinds.length ? kinds : undefined, reply: reply ?? undefined };
    setWarn(maskWarning(kinds));
    setSent((prev) => ({ ...prev, [room.id]: [...(prev[room.id] ?? []), item] }));
    setDraft("");
    setReply(null);
    inputRef.current?.focus();
  };

  const onInfoKey = (event: KeyboardEvent) => { if (event.key === "Escape" && infoOpen) setInfoOpen(false); };

  // ── 왼쪽: 방 목록 ──
  const recRooms = RECOMMENDED_ROOMS.map((id) => roomOf(id)!).filter((item) => !joinedRooms.includes(item.id));
  const q = query.trim();
  const regionRooms = ROOMS.filter((item) => (q ? item.sido !== HOME.sido && (item.name.includes(q) || item.area.includes(q)) : item.sido === region) && !joinedRooms.includes(item.id));

  const left = (
    <div className="mc-left">
      <div className="mc-left-head">
        <h2>내 톡방</h2>
        <button type="button" className={buttonClass({ size: "sm" })} onClick={openCrew} disabled={state !== "normal"}><IcPlus size={15} />크루방 만들기</button>
      </div>
      <RoomLimit used={joinedRooms.length} run={runCount} />
      {myRooms.length > 0 ? (
        <ul className="mc-mine">
          {myRooms.map((item) => {
            const next = item.meetId ? findMeet(item.meetId) : undefined;
            const n = readRooms.has(item.id) ? 0 : item.unread;
            const last = sent[item.id]?.at(-1);
            return (
              <li key={item.id}>
                <button type="button" className="mc-roombtn" aria-current={item.id === activeId ? "true" : undefined} onClick={() => openRoom(item.id)}>
                  <RoomIcon room={item} />
                  <span className="mc-roombtn-t">
                    <span className="mc-roombtn-top"><b>{item.name}</b><small>{last?.k === "msg" ? last.time : item.last.time}</small>{n > 0 && <span className="mt-badge" aria-label={`안 읽은 톡 ${n}`}>{n}</span>}</span>
                    <span className="mc-roombtn-meta"><span className="mc-type" data-type={item.type}>{item.type}</span>{item.official && <OfficialBadge />}{item.area}{item.official ? "" : ` · ${item.members}명`}</span>
                    {(item as MyRoom).recruiting && <span className="mc-recruit">모집 중 1/{CREW_OPEN_AT}명 · {CREW_RECRUIT_DAYS}일 뒤 자동 닫힘</span>}
                    <span className="mc-roombtn-last">{last?.k === "msg" ? `나: ${plain(last.parts)}` : `${item.last.who}: ${item.last.text}`}</span>
                    {next && <span className="mc-roombtn-next"><IcCal size={12} />정모 {whenOf(next).big}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="mc-none"><IcChat size={16} />들어간 톡방 없음</p>}
      {joinedRooms.length < ROOM_LIMIT && (
        <button type="button" className="mc-slot" onClick={() => document.getElementById("mc-find")?.focus()}>
          <span><IcPlus size={18} /></span><b>빈자리 {ROOM_LIMIT - joinedRooms.length}개</b><small>톡방 찾기</small>
        </button>
      )}

      {recRooms.length > 0 && (
        <section className="mc-sec" aria-labelledby="mc-rec">
          <div className="mc-sec-head"><h3 id="mc-rec">추천 톡방</h3><small>{HOME.label}</small></div>
          <ul className="mc-other">{recRooms.map((item) => otherRow(item))}</ul>
        </section>
      )}

      <section className="mc-sec" aria-labelledby="mc-region">
        <div className="mc-sec-head"><h3 id="mc-region">다른 지역 톡방</h3><small>{HOME.sido} 밖</small></div>
        <label className="mc-find">
          <IcSearch size={16} />
          <span className="sr-only">톡방 찾기</span>
          <input id="mc-find" type="search" placeholder="톡방 찾기 (방 이름·지역)" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        {!q && (
          <div className="mc-sido" role="group" aria-label="시·도 고르기">
            {otherSido.map((item) => {
              const n = ROOMS.filter((r) => r.sido === item.name).length;
              return <button key={item.name} type="button" className="mt-fchip" data-zero={n === 0 || undefined} aria-pressed={region === item.name} onClick={() => setRegion(item.name)}>{item.name} <small>{n}</small></button>;
            })}
          </div>
        )}
        {regionRooms.length > 0 ? <ul className="mc-other">{regionRooms.map((item) => otherRow(item))}</ul> : (
          <div className="mc-none mc-none--col">
            <span>{q ? `"${q}" 톡방 없음` : `${region} 톡방 0개`}</span>
            {!q && <NoticeButton className={buttonClass({ size: "sm" })} message="알림: 새 앱 준비 중">생기면 알림</NoticeButton>}
          </div>
        )}
      </section>
    </div>
  );

  function otherRow(item: Room) {
    return (
      <li key={item.id}>
        <button type="button" className="mc-orow" data-on={item.id === activeId || undefined} aria-current={item.id === activeId ? "true" : undefined} onClick={() => openRoom(item.id)}>
          <RoomIcon room={item} size={36} />
          <span className="mc-orow-name">{item.name}{item.official && <OfficialBadge />}</span>
          <span className="mc-orow-go">미리 보기</span>
          <small className="mc-orow-meta">{item.official ? `${item.area} · 조건 없이 참여` : `${item.area} · ${item.members}명`}</small>
        </button>
      </li>
    );
  }

  // ── 가운데: 대화 ──
  const myRole = room ? roleOf(room, ME) : null;
  const isLeader = Boolean(myRole) && joined;
  const pinNotice = (who: string, text: string) => {
    if (!room) return;
    setNotice((prev) => ({ ...prev, [room.id]: { who, text } }));
    addSys(room.id, `${ME}님이 공지를 고정했어요`);
  };
  const roomNotice = room ? notice[room.id] : undefined;
  const iAmMuted = room ? Boolean(muted[`${room.id}:${ME}`]) : false;

  const renderItem = (item: ChatItem) => {
    if (item.k === "date") return <li key={item.id} className="mc-day"><span>{item.text}</span></li>;
    if (item.k === "sys") return <li key={item.id} className="mc-sys"><span>{item.text}{item.leaderNote && isLeader && <small> · {item.leaderNote} · 방장만 보임</small>}</span></li>;
    const runner = runnerOf(item.who);
    const mine = item.who === ME;
    const role = room ? roleOf(room, item.who) : null;
    const head = !mine && (
      <span className="mc-who"><b>{runner.name}</b>{role && <span className="mc-host">{role}</span>}<TempPill value={runner.temp} /></span>
    );
    if (item.k === "sticker") {
      const sticker = findSticker(item.set, item.n);
      return (
        <li key={item.id} className={`mc-msg${mine ? " mc-msg--mine" : ""}`}>
          {!mine && <Avatar name={item.who} size={34} />}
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
      return <li key={item.id} className="mc-msg"><Avatar name={item.who} size={34} /><div className="mc-body">{head}<p className="mc-bubble mc-bubble--gone"><IcShield size={15} />신고한 글 · 내 화면에서 가림</p></div></li>;
    }
    if (item.k === "meet") {
      const meet = findMeet(item.meetId)!;
      const place = meetPlace(meet);
      return (
        <li key={item.id} className="mc-msg">
          <Avatar name={item.who} size={34} />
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
    if (item.k === "filtered") {
      const open = revealed.has(item.id);
      return (
        <li key={item.id} className="mc-msg">
          <Avatar name={item.who} size={34} />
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
        {!mine && <Avatar name={item.who} size={34} />}
        <div className="mc-body">
          {head}
          {item.reply && <p className="mc-quote"><IcReply size={13} />{item.reply.who}: {item.reply.text}</p>}
          <p className="mc-bubble"><Parts parts={item.parts} /></p>
          <span className="mc-time">{item.time}</span>
          {item.masks && <p className="mc-note"><IcShield size={13} />연락처 가림 · {item.masks.map((kind: MaskKind) => MASK_NAMES[kind]).join("·")}</p>}
          {likeCount > 0 && <span className="mc-likes"><IcHeart size={13} strokeWidth={2.4} />{likeCount}</span>}
          {!mine && (
            <span className="mc-acts" role="group" aria-label={`${runner.name}의 말`}>
              <button type="button" onClick={() => { setReply({ who: runner.name, text }); inputRef.current?.focus(); }} aria-label="답장" title="답장"><IcReply size={16} /></button>
              <button type="button" aria-pressed={liked.has(item.id)} onClick={() => setLiked((prev) => { const next = new Set(prev); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next; })} aria-label="좋아요" title="좋아요"><IcThumb size={16} /></button>
              {isLeader && <button type="button" onClick={() => pinNotice(runner.name, text)} aria-label="공지 고정" title="공지 고정"><IcPin size={16} /></button>}
              <button type="button" onClick={() => setReport({ target: { kind: "msg", id: item.id, who: runner.name, text, time: item.time }, step: 1, reason: "", detail: "", block: false })} aria-label="신고" title="신고"><IcFlag size={16} /></button>
            </span>
          )}
        </div>
      </li>
    );
  };

  const center = room ? (
    <section className="mc-chat" aria-labelledby="mc-room-name">
      <header className="mc-chat-head">
        <button type="button" className="mc-back" onClick={() => setView("list")} aria-label="톡방 목록"><IcBack size={22} /></button>
        <RoomIcon room={room} size={42} />
        <div className="mc-chat-t">
          <h2 id="mc-room-name">{room.name}</h2>
          <p><span className="mc-type" data-type={room.type}>{room.type}</span>{room.official && <OfficialBadge />}{room.area}{room.official ? "" : ` · ${room.members}명`}{room.recruiting && <span className="mc-recruit">모집 중 1/{CREW_OPEN_AT}명</span>}{!joined && <span className="mc-previewtag">미리 보기</span>}</p>
        </div>
        <button type="button" className={`${buttonClass({ size: "sm" })} mc-infobtn`} aria-expanded={infoOpen} aria-controls="mc-info" onClick={() => setInfoOpen((value) => !value)}><IcInfo size={16} />정보</button>
      </header>

      {nextMeet && (
        <div className="mc-pin">
          <span className="mc-pin-tag"><IcPin size={14} />다음 정모</span>
          <span className="mc-pin-t"><b>{whenOf(nextMeet).big}</b> · {whenOf(nextMeet).small} · {meetPlace(nextMeet).name} {nextMeet.spot}</span>
          <span className="mc-pin-go">참석 <b>{going(nextMeet.id, nextMeet.going)}</b>/{nextMeet.cap}</span>
          <AttendButton joined={joinedMeets.has(nextMeet.id)} onClick={() => toggleMeet(nextMeet.id, nextMeet.title)} label="참석해요" name={nextMeet.title} />
        </div>
      )}

      {roomNotice && (
        <div className="mc-notice"><span className="mc-notice-tag"><IcPin size={14} />공지</span><span className="mc-notice-t"><b>{roomNotice.who}</b> · {roomNotice.text}</span>{isLeader && <button type="button" className={buttonClass({ size: "sm", variant: "quiet" })} onClick={() => { setNotice((prev) => ({ ...prev, [room.id]: undefined })); addSys(room.id, `${ME}님이 공지 고정을 풀었어요`); }}>고정 풀기</button>}</div>
      )}
      {closing[room.id] && (
        <div className="mc-closing" role="status"><IcLock size={15} /><span><b>방 닫기 예고 · 7일 뒤 {CLOSE_DAY}</b> · 그때까지 대화 가능</span>{myRole === "방장" && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => { setClosing((prev) => ({ ...prev, [room.id]: false })); addSys(room.id, "방 닫기 예고 취소"); }}>예고 취소</button>}</div>
      )}
      <div className="mc-log" ref={logRef} role="log" aria-label={`${room.name} 대화`} tabIndex={0}>
        <ol className="mc-list">{items.map(renderItem)}</ol>
      </div>

      {joined && state === "sanction" ? (
        <div className="mc-compose"><SanctionBar appealed={appealed} onAppeal={() => { setAppealed(true); toast("이의 신청 · 7일 안 결과 알림"); }} /><p className="mc-readonly"><IcLock size={15} />읽기만 가능</p></div>
      ) : joined && iAmMuted ? (
        <div className="mc-compose"><p className="mc-readonly"><IcLock size={15} />말 막기 중 · 읽기만 가능</p></div>
      ) : joined && room.recruiting ? (
        <div className="mc-compose mc-compose--recruit">
          <p className="mc-recruit-big"><b>모집 중 1/{CREW_OPEN_AT}명</b><small>{CREW_OPEN_AT}명이 되면 대화 시작 · {CREW_RECRUIT_DAYS}일 안에 못 채우면 자동 닫힘</small></p>
        </div>
      ) : joined ? (
        <div className="mc-compose">
          <div className="mc-attach" role="group" aria-label="보내기 더하기">
            {["사진", "코스", "정모", "투표", "내 기록"].map((label) => <NoticeButton key={label} className="mc-attach-btn" message={`${label}: ${APP_ONLY}`}>{label}</NoticeButton>)}
          </div>
          {blocked && (
            <p className="mc-blocked" id="mc-blocked" role="alert"><IcShield size={16} />이 말은 보낼 수 없어요<s>{blocked}</s></p>
          )}
          {reply && (
            <p className="mc-replying"><IcReply size={14} /><span><b>{reply.who}</b>님에게 답장 · {reply.text}</span><button type="button" onClick={() => setReply(null)} aria-label="답장 그만두기"><IcClose size={16} /></button></p>
          )}
          {warn && <p className="mc-warn" role="status"><IcShield size={15} />{warn}</p>}
          {pickerOpen && <StickerPicker recent={recent} onPick={sendSticker} onClose={() => setPickerOpen(false)} blockedNote={myStreak >= STICKER_STREAK_MAX ? `이모티콘 연속 ${STICKER_STREAK_MAX}개까지 · 말 한 줄 뒤 다시` : undefined} />}
          <form className="mc-form" onSubmit={send}>
            <button type="button" className="mc-emo" aria-expanded={pickerOpen} aria-label="이모티콘" title="이모티콘" onClick={() => setPickerOpen((value) => !value)}><IcSmile size={22} /></button>
            <label className="sr-only" htmlFor="mc-input">{room.name}에 보낼 말</label>
            <input
              id="mc-input"
              ref={inputRef}
              className="mc-input"
              value={draft}
              onChange={(event) => { setDraft(event.target.value); if (warn) setWarn(""); }}
              placeholder="메시지 보내기"
              maxLength={500}
              autoComplete="off"
              aria-invalid={blocked ? true : undefined}
              aria-describedby={blocked ? "mc-blocked" : undefined}
            />
            <button type="submit" className="ui-btn ui-btn--primary mc-send" disabled={Boolean(blocked)}><IcSend size={17} />보내기</button>
          </form>
        </div>
      ) : (
        <div className="mc-join">
          <span><b>{room.name}</b> 미리 보기{room.official ? " · 공식 · 조건 없이 참여" : ` · ${room.members}명`}</span>
          <button type="button" className={buttonClass({ variant: "dark" })} onClick={() => join(room.id)} disabled={state === "sanction"}>{state === "sanction" ? "제재 중" : "들어가기"}</button>
        </div>
      )}
    </section>
  ) : (
    <section className="mc-chat mc-chat--empty" aria-labelledby="mc-empty-h">
      <div className="mc-empty">
        <IcChat size={30} />
        <h2 id="mc-empty-h">아직 톡방이 없어요</h2>
        <p>{HOME.label} 추천 톡방</p>
        <ul className="mc-empty-list">
          {RECOMMENDED_ROOMS.map((id) => roomOf(id)!).map((item) => (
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
  const members = room ? (ROOM_MEMBERS[room.id] ?? [room.host, room.last.who].filter((name, index, list) => list.indexOf(name) === index)).filter((name) => !(removed[room.id] ?? []).includes(name)) : [];
  const info = room && (
    <aside className="mc-info" id="mc-info" data-open={infoOpen || undefined} aria-labelledby="mc-info-h" onKeyDown={onInfoKey}>
      <div className="mc-info-head">
        <h2 id="mc-info-h">방 정보</h2>
        <button type="button" ref={infoCloseRef} className="ui-modal-close mc-info-close" onClick={() => setInfoOpen(false)} aria-label="방 정보 닫기"><IcClose size={20} /></button>
      </div>
      <div className="mc-info-body">
        <section className="mc-isec" aria-label="방">
          <p className="mc-iroom"><RoomIcon room={room} size={36} /><span><b>{room.name}</b><small>{room.area} · {room.members}명 · 방장 {room.host}</small></span></p>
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

        <section className="mc-isec" aria-labelledby="mc-i-rules">
          <div className="mc-isec-head"><h3 id="mc-i-rules">톡방 규칙</h3></div>
          <ul className="mc-rules">
            {ROOM_RULES.map((rule) => (
              <li key={rule.title}>
                <span className="mc-rule-ic" data-k={rule.icon}>{rule.icon === "heart" ? <IcHeart size={16} /> : rule.icon === "lock" ? <IcLock size={16} /> : <IcCal size={16} />}</span>
                <span><b>{rule.title}</b><small>{rule.text}</small></span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mc-isec" aria-labelledby="mc-i-mem">
          <div className="mc-isec-head"><h3 id="mc-i-mem">멤버 {room.members}명</h3></div>
          <ul className="mc-members">
            {members.map((name) => {
              const runner = runnerOf(name);
              return (
                <li key={name}>
                  <Avatar name={name} size={34} />
                  <span><b>{runner.name}{roleOf(room, name) && <span className="mc-host">{roleOf(room, name)}</span>}{name === ME && <span className="mc-me">나</span>}</b><small>{muted[`${room.id}:${name}`] ? `말 막기 ${muted[`${room.id}:${name}`]}` : `${runner.area || room.area} · 정모 ${runner.meets}번`}</small></span>
                  <TempPill value={runner.temp} />
                  {isLeader && name !== ME && roleOf(room, name) !== "방장" && <button type="button" className="mc-manage" onClick={() => setManage({ name, step: "menu", reason: "" })} aria-label={`${runner.name} 관리`}>관리</button>}
                </li>
              );
            })}
          </ul>
        </section>

        {joined && (
          <section className="mc-isec" aria-labelledby="mc-i-alert">
            <div className="mc-isec-head"><h3 id="mc-i-alert">알림</h3></div>
            {([["talk", "새 톡"], ["meet", "정모 · 공지"]] as const).map(([key, label]) => (
              <div key={key} className="mc-switch-row">
                <span id={`mc-sw-${key}`}>{label}</span>
                <button type="button" role="switch" className="mc-switch" aria-checked={alerts[key]} aria-labelledby={`mc-sw-${key}`} onClick={() => { setAlerts((prev) => ({ ...prev, [key]: !prev[key] })); toast(`${label} 알림 ${alerts[key] ? "끔" : "켬"} · 새 앱 준비 중`); }}><i /></button>
              </div>
            ))}
          </section>
        )}

        {isLeader && (
          <section className="mc-isec" aria-labelledby="mc-i-lead">
            <div className="mc-isec-head"><h3 id="mc-i-lead">{myRole} 도구</h3><small className="mc-isec-meta">미리 보기</small></div>
            <ul className="mc-leadlist">
              <li><b>공지 고정</b><span>말 위 핀 · 1개</span></li>
              <li><b>내보내기 · 말 막기</b><span>멤버 “관리” · 사유 필수</span></li>
              <li><b>부방장</b><span>{coOf(room).length ? coOf(room).join(" · ") : "없음"} · 최대 2명</span></li>
            </ul>
            {myRole === "방장" && (
              <div className="mc-iacts">
                <NoticeButton className={buttonClass({ size: "sm" })} message="방 소개·규칙 바꾸기: 새 앱 준비 중">소개·규칙</NoticeButton>
                <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setCloseAsk(true)} disabled={closing[room.id]}>방 닫기</button>
              </div>
            )}
          </section>
        )}

        <section className="mc-isec mc-isec--last" aria-label="신고와 나가기">
          <button type="button" className={`${buttonClass({ size: "sm" })} mc-report`} onClick={() => setReport({ target: { kind: "room", who: room.name }, step: 1, reason: "", detail: "", block: false })}><IcFlag size={15} />신고하기</button>
          {joined && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setLeaveOpen(true)}><IcExit size={15} />나가기</button>}
        </section>
      </div>
    </aside>
  );

  // ── 머리줄 ──
  const head = (
    <div className="mc-head">
      <Breadcrumb items={[{ label: "모임", href: "/meet/" }, { label: "톡방" }]} />
      <header className="ui-head mc-uihead">
        <div>
          <h1 id="page-title">톡방</h1>
          <p className="ui-head-meta">톡방 참여 <b>{joinedRooms.length}/{ROOM_LIMIT}</b> · 운영 <b>{runCount}/{RUN_LIMIT}</b> · 안 읽은 톡 <b>{unread}</b> · 이번 주 정모 <b>{weekMeets}</b></p>
          <p className="ui-head-meta mc-head-premium"><small>프리미엄 참여 {ROOM_LIMIT_PREMIUM} · 운영 {RUN_LIMIT_PREMIUM}</small></p>
        </div>
        <div className="ui-head-actions">
          <span className="mt-statebar mt-statebar--inline"><span>미리 보기 화면</span><Segmented label="미리 보기 화면 상태" value={state} onChange={(value) => { setState(value); setAppealed(false); }} options={PREVIEW_STATES} /></span>
          <A className={buttonClass({})} href="/meet/"><IcCal size={16} />내 동네 정모</A>
        </div>
      </header>
    </div>
  );

  const reportModal = report && (() => {
    const { target, step } = report;
    const close = () => setReport(null);
    const finish = () => {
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
              <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={finish}>신고하기</button>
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
            <p className="mc-rep-note">미리 보기 · 실제 접수 없음</p>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" onClick={close}>확인</button>
          </div>
        )}
      </Modal>
    );
  })();

  const limitRoom = limitFor ? roomOf(limitFor) : null;

  return (
    <div className="mc-page">
      {head}
      {state === "teen" ? <div className="mc-lockwrap"><AgeLock /></div> : (
        <div className="mc" data-view={view} data-info={infoOpen || undefined}>
          {left}
          {center}
          {info}
          {infoOpen && <div className="mc-scrim" aria-hidden="true" onClick={() => setInfoOpen(false)} />}
        </div>
      )}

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
                  <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={!manage.reason} onClick={() => {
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
                  <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={() => {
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
              <button type="button" className={buttonClass({ size: "lg", block: true })} onClick={() => setManage({ ...manage, step: "kick" })}>내보내기</button>
              <div className="mc-rep-acts">
                <button type="button" className={buttonClass({ size: "lg" })} onClick={() => { setMuted((prev) => ({ ...prev, [`${roomId}:${name}`]: "1시간" })); addSys(roomId, `${name}님 말 막기 1시간`); setManage(null); }}>말 막기 1시간</button>
                <button type="button" className={buttonClass({ size: "lg" })} onClick={() => { setMuted((prev) => ({ ...prev, [`${roomId}:${name}`]: "1일" })); addSys(roomId, `${name}님 말 막기 1일`); setManage(null); }}>말 막기 1일</button>
              </div>
              {myRole === "방장" && (
                <div className="mc-rep-acts">
                  <button type="button" className={buttonClass({ size: "lg" })} disabled={!isCo && coOf(room).length >= 2} onClick={() => {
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
          <li>7일 뒤 {CLOSE_DAY} 닫힘 · 대화 보관 없음</li>
          <li>그 전까지 예고 취소 가능</li>
        </ul>
        <div className="mc-rep-acts">
          <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setCloseAsk(false)}>취소</button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={() => { if (room) { setClosing((prev) => ({ ...prev, [room.id]: true })); addSys(room.id, `방 닫기 예고 · 7일 뒤 ${CLOSE_DAY}`); } setCloseAsk(false); }}>예고하기</button>
        </div>
      </Modal>

      <Modal open={Boolean(rulesFor)} onClose={() => setRulesFor(null)} title="톡방 규칙 3줄" labelledBy="mc-rules-title">
        {rulesFor && (
          <div className="mc-rep">
            <p className="mc-limit-to"><b>{roomOf(rulesFor)?.name}</b>{roomOf(rulesFor)?.official ? " · 공식" : ""}</p>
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
              <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={() => agreeAndJoin(rulesFor)}>동의하고 들어가기</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={crewOpen} onClose={() => setCrewOpen(false)} title="크루방 만들기" labelledBy="mc-crew-title">
        <div className="mc-rep">
          {flagOn("crew.create_conditions") && <ul className="mc-conds" aria-label="만들기 조건">
            {CREW_CONDITIONS.map((cond) => (
              <li key={cond.label} data-ok={cond.ok || undefined}><span className="mc-cond-ic">{cond.ok ? <IcCheck size={15} strokeWidth={2.6} /> : <IcClose size={15} />}</span><b>{cond.label}</b><small>{cond.now}</small></li>
            ))}
          </ul>}
          <ul className="mc-crew-rules">
            <li>만 19세 이상</li>
            <li>만든 사람 포함 {CREW_OPEN_AT}명이면 열림</li>
            <li>{CREW_RECRUIT_DAYS}일 안에 {CREW_OPEN_AT}명 미만이면 자동 닫힘</li>
            <li>운영 {RUN_LIMIT}개 · 프리미엄 {RUN_LIMIT_PREMIUM}개 · 지금 {runCount}개</li>
            <li>1:1 대화 없음 · {CREW_OPEN_AT}명 이상 방만</li>
          </ul>
          {runCount >= RUN_LIMIT ? <p className="mt-create-block">운영 {RUN_LIMIT}개 다 씀 · 프리미엄 {RUN_LIMIT_PREMIUM}개</p>
            : joinedRooms.length >= ROOM_LIMIT ? <p className="mt-create-block">톡방 참여 {ROOM_LIMIT}개 다 참 · 방 하나 나가기</p> : null}
          <label className="ui-field">
            <span className="ui-label">방 이름 <small>20자 · 연락처 자동 가림</small></span>
            <input className="ui-input" value={crewName} maxLength={20} onChange={(event) => setCrewName(event.target.value)} placeholder="예: 망원 토요 새벽런" />
          </label>
          <div className="mc-rep-acts">
            <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setCrewOpen(false)}>취소</button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={createCrew} disabled={!crewName.trim() || runCount >= RUN_LIMIT || joinedRooms.length >= ROOM_LIMIT}>만들기 · 모집 시작</button>
          </div>
        </div>
      </Modal>

      {reportModal}

      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title={room ? `${room.name}에서 나갈까요?` : "나가기"} labelledBy="mc-leave-title">
        <ul className="mc-leave">
          <li>내 목록에서 빠짐</li>
          <li>정모 참석 유지</li>
          <li>다시 들어오기 가능</li>
        </ul>
        <div className="mc-rep-acts">
          <button type="button" className={buttonClass({ size: "lg" })} onClick={() => setLeaveOpen(false)}>취소</button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" onClick={() => { if (room) leave(room.id); setLeaveOpen(false); }}>나가기</button>
        </div>
      </Modal>

      <Modal open={Boolean(limitRoom)} onClose={() => setLimitFor(null)} title={`톡방 ${ROOM_LIMIT}개가 다 찼어요`} labelledBy="mc-limit-title">
        {limitRoom && (
          <div className="mc-rep">
            <p className="mc-limit-to">들어가려는 방 <b>{limitRoom.name}</b> · {limitRoom.area}</p>
            <p className="mc-limit-pm">사전 체험 {ROOM_LIMIT}개 · 프리미엄 {ROOM_LIMIT_PREMIUM}개 · 곧 정식 오픈 예정</p>
            <p className="mc-limit-sub">방 하나 나가기</p>
            <ul className="mc-limit-rooms">
              {myRooms.map((item) => (
                <li key={item.id}>
                  <RoomIcon room={item} size={32} /><b>{item.name}</b>
                  <button type="button" className={buttonClass({ size: "sm" })} onClick={() => {
                    const rest = leave(item.id);
                    setJoinedRooms([...rest, limitRoom.id]);
                    setLimitFor(null);
                    openRoom(limitRoom.id);
                  }}>나가고 들어가기</button>
                </li>
              ))}
            </ul>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" onClick={() => { toast(PREMIUM_NOTIFY_MESSAGE, 4200); setLimitFor(null); }}>{PREMIUM_NOTIFY}</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
