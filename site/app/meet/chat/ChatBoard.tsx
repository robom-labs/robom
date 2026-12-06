"use client";
// 톡방(틀 C 전체 폭 3칸): 왼쪽 내 톡방(사전 체험 3개 한도) · 가운데 대화 · 오른쪽 방 정보(다음 정모·규칙·멤버 온도·알림·신고·나가기).
// 1440 아래는 방 정보를 접고 "정보" 버튼, 1100 아래는 2칸, 768 아래는 방 목록 → 대화 화면.
// 이 화면의 주 버튼은 "보내기" 하나. 다음 정모 띠의 "참석해요"는 흰 바탕 산호 테두리, 참석한 뒤에는 초록 "참석함 ✓".
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { NoticeButton, OverlayButton } from "@/components/shell/OverlayButton";
import { A, Breadcrumb, Modal, buttonClass, toast } from "@/components/ui";
import {
  AttendButton, Avatar, DateBlock, GoingBar, IcBack, IcCal, IcChat, IcCheck, IcClose, IcExit, IcEyeOff, IcFlag, IcHeart, IcInfo, IcLock, IcMap, IcPhone,
  IcPin, IcPlus, IcReply, IcRoute, IcSearch, IcSend, IcShield, IcThumb, IcUsers, RoomLimit, TempPill, naverDirectionsUrl, runnerOf,
} from "@/components/meet/parts";
import {
  PREVIEW_JOINED_MEETS, PREVIEW_JOINED_ROOMS, RECOMMENDED_ROOMS, REPORT_REASONS, ROOM_LIMIT, ROOM_LIMIT_PREMIUM, ROOM_MEMBERS, ROOM_RULES, ROOMS, HOME,
  chatOf, findBlocked, findMeet, findRoom, maskPhones, meetPlace, type ChatItem, type Part, type Room,
} from "@/data/meet-preview";
import { SpotMap } from "@/components/meet/SpotMap";
import { SIDO } from "@/data/regions";
import { PREMIUM_NOTIFY, PREMIUM_NOTIFY_MESSAGE } from "@/lib/site";

const ME = "피리";
const APP_ONLY = "새 로봄 앱에서 보낼 수 있어요";
const otherSido = SIDO.filter((item) => item.name !== HOME.sido);

type ReportTarget = { kind: "msg"; id: string; who: string; text: string; time: string } | { kind: "room"; who: string };

function clock() {
  const now = new Date();
  const hour = now.getHours();
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
}
const plain = (parts: Part[]) => parts.map((part) => (part.t === "text" ? part.v : "010-****-****")).join("");

function RoomIcon({ room, size = 40 }: { room: Room; size?: number }) {
  const icon = room.type === "크루" ? <IcUsers size={size * 0.5} /> : room.type === "대회" ? <IcFlag size={size * 0.5} /> : room.type === "지역" ? <IcMap size={size * 0.5} /> : <IcPin size={size * 0.5} />;
  return <span className="mc-ric" data-type={room.type} style={{ width: size, height: size }} aria-hidden="true">{icon}</span>;
}

function Parts({ parts }: { parts: Part[] }) {
  return <>{parts.map((part, index) => (part.t === "text" ? <span key={index}>{part.v}</span> : <span key={index} className="mc-mask"><IcLock size={12} strokeWidth={2.3} /><span className="num">010-****-****</span><span className="sr-only">(전화번호 가림)</span></span>))}</>;
}

export function ChatBoard() {
  const [joinedRooms, setJoinedRooms] = useState<string[]>(PREVIEW_JOINED_ROOMS);
  const [activeId, setActiveId] = useState<string | null>(PREVIEW_JOINED_ROOMS[0]);
  const [view, setView] = useState<"list" | "chat">("list");
  const [infoOpen, setInfoOpen] = useState(false);
  const [readRooms, setReadRooms] = useState<Set<string>>(() => new Set([PREVIEW_JOINED_ROOMS[0]]));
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

  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const infoCloseRef = useRef<HTMLButtonElement>(null);

  const room = activeId ? findRoom(activeId) ?? null : null;
  const joined = room ? joinedRooms.includes(room.id) : false;
  const items = useMemo(() => (room ? [...chatOf(room), ...(sent[room.id] ?? [])] : []), [room, sent]);
  const blocked = findBlocked(draft);
  const myRooms = joinedRooms.map((id) => findRoom(id)!);
  const unread = myRooms.reduce((sum, item) => sum + (readRooms.has(item.id) ? 0 : item.unread), 0);
  const weekMeets = new Set(myRooms.map((item) => item.meetId).filter(Boolean)).size;
  const nextMeet = room?.meetId ? findMeet(room.meetId) : undefined;
  const going = (id: string, base: number) => base + (joinedMeets.has(id) ? 1 : 0) - (PREVIEW_JOINED_MEETS.includes(id) ? 1 : 0);

  // 새 말이 붙으면 대화 맨 아래로.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [items.length, activeId]);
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
    toast(was ? `${title} 참석을 취소했어요` : `${title}에 참석해요`);
  };

  const join = (id: string) => {
    if (joinedRooms.includes(id)) return;
    if (joinedRooms.length >= ROOM_LIMIT) { setLimitFor(id); return; }
    setJoinedRooms((prev) => [...prev, id]);
    openRoom(id);
    toast(`${findRoom(id)?.name}에 들어왔어요`);
  };

  const leave = (id: string) => {
    const rest = joinedRooms.filter((item) => item !== id);
    setJoinedRooms(rest);
    if (activeId === id) { setActiveId(rest[0] ?? null); setView("list"); setInfoOpen(false); }
    toast(`${findRoom(id)?.name}에서 나왔어요`);
    return rest;
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!room || !text || blocked) return;
    const { parts, masked } = maskPhones(text);
    const item: ChatItem = { k: "msg", id: `me-${Date.now()}`, who: ME, parts, time: clock(), masked, reply: reply ?? undefined };
    setSent((prev) => ({ ...prev, [room.id]: [...(prev[room.id] ?? []), item] }));
    setDraft("");
    setReply(null);
    inputRef.current?.focus();
  };

  const onInfoKey = (event: KeyboardEvent) => { if (event.key === "Escape" && infoOpen) setInfoOpen(false); };

  // ── 왼쪽: 방 목록 ──
  const recRooms = RECOMMENDED_ROOMS.map((id) => findRoom(id)!).filter((item) => !joinedRooms.includes(item.id));
  const q = query.trim();
  const regionRooms = ROOMS.filter((item) => (q ? item.sido !== HOME.sido && (item.name.includes(q) || item.area.includes(q)) : item.sido === region) && !joinedRooms.includes(item.id));

  const left = (
    <div className="mc-left">
      <div className="mc-left-head">
        <h2>내 톡방</h2>
      </div>
      <RoomLimit used={joinedRooms.length} />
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
                    <span className="mc-roombtn-meta"><span className="mc-type" data-type={item.type}>{item.type}</span>{item.area} · {item.members}명</span>
                    <span className="mc-roombtn-last">{last?.k === "msg" ? `나: ${plain(last.parts)}` : `${item.last.who}: ${item.last.text}`}</span>
                    {next && <span className="mc-roombtn-next"><IcCal size={12} />정모 {next.day}일 ({next.weekday}) {next.time}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="mc-none"><IcChat size={16} />아직 들어간 톡방이 없어요</p>}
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
            <span>{q ? `"${q}" 톡방이 없어요` : `${region} 톡방은 아직 0개예요`}</span>
            {!q && <NoticeButton className={buttonClass({ size: "sm" })} message="알림은 새 로봄 앱에서 켤 수 있어요">생기면 알림</NoticeButton>}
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
          <span className="mc-orow-name">{item.name}</span>
          <span className="mc-orow-go">미리 보기</span>
          <small className="mc-orow-meta">{item.area} · {item.members}명</small>
        </button>
      </li>
    );
  }

  // ── 가운데: 대화 ──
  const renderItem = (item: ChatItem) => {
    if (item.k === "date") return <li key={item.id} className="mc-day"><span>{item.text}</span></li>;
    const runner = runnerOf(item.who);
    const mine = item.who === ME;
    const isHost = room?.host === item.who;
    const head = !mine && (
      <span className="mc-who"><b>{runner.name}</b>{isHost && <span className="mc-host">방장</span>}<TempPill value={runner.temp} /></span>
    );
    if (hidden.has(item.id)) {
      return <li key={item.id} className="mc-msg"><Avatar name={item.who} size={34} /><div className="mc-body">{head}<p className="mc-bubble mc-bubble--gone"><IcShield size={15} />신고한 글이라 내 화면에서 가렸어요</p></div></li>;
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
              <div className="mc-meetcard-top"><DateBlock meet={meet} /><span><b>{meet.title}</b><small>{meet.time} · {place.name} {meet.spot}</small></span></div>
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
          {item.masked && <p className="mc-note"><IcShield size={13} />전화번호 가림</p>}
          {likeCount > 0 && <span className="mc-likes"><IcHeart size={13} strokeWidth={2.4} />{likeCount}</span>}
          {!mine && (
            <span className="mc-acts" role="group" aria-label={`${runner.name}의 말`}>
              <button type="button" onClick={() => { setReply({ who: runner.name, text }); inputRef.current?.focus(); }} aria-label="답장" title="답장"><IcReply size={16} /></button>
              <button type="button" aria-pressed={liked.has(item.id)} onClick={() => setLiked((prev) => { const next = new Set(prev); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next; })} aria-label="좋아요" title="좋아요"><IcThumb size={16} /></button>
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
          <p><span className="mc-type" data-type={room.type}>{room.type}</span>{room.area} · {room.members}명{!joined && <span className="mc-previewtag">미리 보기</span>}</p>
        </div>
        <button type="button" className={`${buttonClass({ size: "sm" })} mc-infobtn`} aria-expanded={infoOpen} aria-controls="mc-info" onClick={() => setInfoOpen((value) => !value)}><IcInfo size={16} />정보</button>
      </header>

      {nextMeet && (
        <div className="mc-pin">
          <span className="mc-pin-tag"><IcPin size={14} />다음 정모</span>
          <span className="mc-pin-t"><b>{nextMeet.day}일 ({nextMeet.weekday}) {nextMeet.time}</b> · {meetPlace(nextMeet).name} {nextMeet.spot}</span>
          <span className="mc-pin-go">참석 <b>{going(nextMeet.id, nextMeet.going)}</b>/{nextMeet.cap}</span>
          <AttendButton joined={joinedMeets.has(nextMeet.id)} onClick={() => toggleMeet(nextMeet.id, nextMeet.title)} label="참석해요" name={nextMeet.title} />
        </div>
      )}

      <div className="mc-log" ref={logRef} role="log" aria-label={`${room.name} 대화`} tabIndex={0}>
        <ol className="mc-list">{items.map(renderItem)}</ol>
      </div>

      {joined ? (
        <div className="mc-compose">
          <div className="mc-attach" role="group" aria-label="보내기 더하기">
            {["사진", "코스", "정모", "투표", "내 기록"].map((label) => <NoticeButton key={label} className="mc-attach-btn" message={`${label}은 ${APP_ONLY}`}>{label}</NoticeButton>)}
          </div>
          {blocked && (
            <p className="mc-blocked" id="mc-blocked" role="alert"><IcShield size={16} />이 말은 보낼 수 없어요<s>{blocked}</s></p>
          )}
          {reply && (
            <p className="mc-replying"><IcReply size={14} /><span><b>{reply.who}</b>님에게 답장 · {reply.text}</span><button type="button" onClick={() => setReply(null)} aria-label="답장 그만두기"><IcClose size={16} /></button></p>
          )}
          <form className="mc-form" onSubmit={send}>
            <label className="sr-only" htmlFor="mc-input">{room.name}에 보낼 말</label>
            <input
              id="mc-input"
              ref={inputRef}
              className="mc-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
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
          <span><b>{room.name}</b> 미리 보기 중 · {room.members}명</span>
          <button type="button" className={buttonClass({ variant: "dark" })} onClick={() => join(room.id)}>들어가기</button>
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
          {RECOMMENDED_ROOMS.map((id) => findRoom(id)!).map((item) => (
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
  const members = room ? (ROOM_MEMBERS[room.id] ?? [room.host, room.last.who].filter((name, index, list) => list.indexOf(name) === index)) : [];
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
            <div className="mc-imeet"><DateBlock meet={nextMeet} /><span><b>{nextMeet.title}</b><small>{nextMeet.time} · {nextMeet.km}km</small></span></div>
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
                  <span><b>{runner.name}{name === room.host && <span className="mc-host">방장</span>}{name === ME && <span className="mc-me">나</span>}</b><small>{runner.area || room.area} · 정모 {runner.meets}번</small></span>
                  <TempPill value={runner.temp} />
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
                <button type="button" role="switch" className="mc-switch" aria-checked={alerts[key]} aria-labelledby={`mc-sw-${key}`} onClick={() => { setAlerts((prev) => ({ ...prev, [key]: !prev[key] })); toast(`${label} 알림 ${alerts[key] ? "껐어요" : "켰어요"} · 새 앱에서 받아요`); }}><i /></button>
              </div>
            ))}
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
          <p className="ui-head-meta">사전 체험 {ROOM_LIMIT}개 · <b>{joinedRooms.length}개 참여</b> · 안 읽은 톡 <b>{unread}</b> · 이번 주 정모 <b>{weekMeets}</b></p>
        </div>
        <div className="ui-head-actions"><A className={buttonClass({})} href="/meet/"><IcCal size={16} />내 동네 정모</A></div>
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
            <p className="mc-rep-done"><span className="mc-rep-ok"><IcCheck size={26} strokeWidth={2.6} /></span><b>검토 후 알려 드려요</b><small>신고한 사람은 상대가 몰라요</small></p>
            <ol className="mc-rep-steps"><li data-on>접수</li><li>검토 중</li><li>결과 알림</li></ol>
            <ul className="mc-rep-list">
              <li><span>사유</span><b>{report.reason}</b></li>
              {target.kind === "msg" && <li><span>그 말</span><b>내 화면에서 가림</b></li>}
              {report.block && <li><span>차단</span><b>{target.who}님 차단함</b></li>}
              <li><span>확정되면</span><b>글 가림 · 상대 러닝 온도 내려감</b></li>
            </ul>
            <p className="mc-rep-note">미리 보기라 실제로 접수되지는 않았어요</p>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" onClick={close}>확인</button>
          </div>
        )}
      </Modal>
    );
  })();

  const limitRoom = limitFor ? findRoom(limitFor) : null;

  return (
    <div className="mc-page">
      {head}
      <div className="mc" data-view={view} data-info={infoOpen || undefined}>
        {left}
        {center}
        {info}
        {infoOpen && <div className="mc-scrim" aria-hidden="true" onClick={() => setInfoOpen(false)} />}
      </div>

      {reportModal}

      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title={room ? `${room.name}에서 나갈까요?` : "나가기"} labelledBy="mc-leave-title">
        <ul className="mc-leave">
          <li>대화가 내 목록에서 사라져요</li>
          <li>약속한 정모 참석은 그대로예요</li>
          <li>언제든 다시 들어올 수 있어요</li>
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
            <p className="mc-limit-pm">사전 체험 {ROOM_LIMIT}개 · 프리미엄은 톡방 {ROOM_LIMIT_PREMIUM}개 · 곧 정식 오픈 예정</p>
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
