"use client";
// 모임 화면 자료 한 묶음(MeetSource): 미리 보기(MeetBoard 의 PREVIEW)와 서버 자료(liveMeetSource)가 같은 모양.
// 여기 부품(LiveStatus·LiveBirthday·LiveAppeal)은 로그인 회원 화면에만 나온다. 문구는 명사형(§15-2).
import { useState } from "react";
import { Modal, buttonClass, toast } from "@/components/ui";
import type { Meet, Room } from "@/data/meet-preview";
import { appealSanction, appealTempChange, confirmMeetBirthday, joinMeetup, leaveMeetup, setBirthYearOnce, type LiveDb } from "@/lib/live";
import { colorOf, toMeetView, toRoomView, toTempLines, type LiveMeet, type LiveRoomView } from "@/lib/live/view";
import { lastLine } from "@/lib/live/chat-list";
import type { Runner } from "@/data/meet-preview";
import { setLiveRunners, type PreviewState } from "./parts";
import type { LiveMeetState } from "./live";

export type WhyLine = { key: string; date: string; label: string; note?: string; applied: number; ledgerId?: number; appealable?: boolean };

export type MeetSource = {
  live: boolean;
  home: { sido: string; city: string; label: string };
  local: Meet[];
  near: Meet[];
  nation: Meet[];
  defaultId: string | null;
  myRooms: Room[];
  unread: number;
  me: { name: string; area: string; meets: number | null; temp: number };
  why: WhyLine[];
  findMeet: (id: string) => Meet | undefined;
  findRoom: (id: string) => Room | undefined;
  /** 톡방 화면: 볼 수 있는 방 전체(내 방 먼저). */
  allRooms?: LiveRoomView[];
  /** limit · runLimit null = 무제한(프리미엄). */
  roomLimit: { used?: number; limit: number | null; run: number; runLimit: number | null };
  joined: string[];
  /** 서버 상태에서 정한 화면(만 19세 미만 · 제재 중). 미리 보기는 없음(상태 고르기). */
  state?: PreviewState;
  sanction?: LiveMeetState["sanction"];
  toggleJoin?: (meet: Meet, joined: boolean) => Promise<void>;
};

const runner = (name: string, temp: number | null, area = ""): Runner => ({ name, initial: name.slice(0, 1), color: colorOf(name), temp: temp ?? 36.5, area, meets: 0 });

/** 회원 화면 상태(서버 자격): 만 19세 미만 → 잠김, 제재 중 → 제재 띠. */
export function liveState(live: LiveMeetState): PreviewState {
  const elig = live.eligibility;
  if (!elig) return "normal";
  if (!elig.meetAgeOk) return "teen";
  if (elig.sanctioned) return "sanction";
  return "normal";
}

export function liveRoomViews(live: LiveMeetState, meets: LiveMeet[]): { mine: LiveRoomView[]; all: LiveRoomView[] } {
  const nextIn = (roomId: string) => meets.find((meet) => meet.room === roomId)?.id;
  // 목록 한 줄(v2 8 1차): 서버 list_room_groups 의 마지막 말. 그 함수가 아직 없는 서버(운영 적용 전)면 안 읽은 수만 → "새 말 N".
  const lastOf = (roomId: string, unread: number) => {
    const last = live.lastByRoom.get(roomId);
    if (last) return lastLine(last, live.me.nickname);
    return unread > 0 ? { who: "", text: `새 말 ${unread > 99 ? "99+" : unread}`, time: "" } : undefined;
  };
  const mine = live.myRooms.map((room) => {
    const unread = live.unread.get(room.id) ?? 0;
    return toRoomView(room, { meetId: nextIn(room.id), leaderName: room.role === "leader" ? live.me.nickname : null, unread, last: lastOf(room.id, unread), roomMin: live.roomMin });
  });
  const mineIds = new Set(mine.map((room) => room.id));
  const others = live.rooms.filter((room) => !mineIds.has(room.id)).map((room) => toRoomView(room, { meetId: nextIn(room.id), leaderName: room.ownerId === live.me.id ? live.me.nickname : null, roomMin: live.roomMin }));
  return { mine, all: [...mine, ...others] };
}

export function liveMeetSource(live: LiveMeetState, extraRunners: { nickname: string; temp: number | null }[] = []): MeetSource {
  const meets = live.meetups.map((meetup) => toMeetView(meetup));
  const region = live.me.regionKey;
  const local = meets.filter((meet) => region && `${meet.sido} ${meet.city}` === region);
  const near = meets.filter((meet) => meet.sido === live.me.sido && !local.includes(meet));
  const nation = meets.filter((meet) => meet.sido !== live.me.sido);
  const rooms = liveRoomViews(live, meets);
  const elig = live.eligibility;
  const runners = new Map<string, Runner>();
  for (const meetup of live.meetups) if (meetup.hostNickname) runners.set(meetup.hostNickname, runner(meetup.hostNickname, meetup.hostTemp));
  for (const person of extraRunners) runners.set(person.nickname, runner(person.nickname, person.temp));
  runners.set(live.me.nickname, runner(live.me.nickname, elig?.temp ?? 36.5, live.me.label));
  setLiveRunners(runners);
  return {
    live: true,
    home: { sido: live.me.sido, city: live.me.city, label: live.me.label },
    local,
    near,
    nation,
    defaultId: local[0]?.id ?? near[0]?.id ?? nation[0]?.id ?? null,
    myRooms: rooms.mine,
    unread: rooms.mine.reduce((sum, room) => sum + room.unread, 0),
    me: { name: live.me.nickname, area: live.me.label, meets: null, temp: elig?.temp ?? 36.5 },
    why: toTempLines(live.tempLines).slice(0, 5).map((line) => ({ key: String(line.id), date: line.date, label: line.label, note: line.note, applied: line.applied, ledgerId: line.id, appealable: line.appealable })),
    findMeet: (id) => meets.find((meet) => meet.id === id),
    findRoom: (id) => rooms.all.find((room) => room.id === id),
    allRooms: rooms.all,
    roomLimit: { used: elig?.limits.chatRooms.used ?? rooms.mine.length, limit: elig ? elig.limits.chatRooms.limit : null, run: elig?.limits.crewRoomsOwned.used ?? 0, runLimit: elig ? elig.limits.crewRoomsOwned.limit : null },
    joined: live.meetups.filter((meetup) => meetup.mine === "going").map((meetup) => meetup.id),
    state: liveState(live),
    sanction: live.sanction,
    toggleJoin: async (meet, joined) => {
      if (joined) {
        const result = await leaveMeetup(live.db, meet.id);
        toast(result.ok ? (result.data.late ? `늦은 취소 · 러닝 온도 −0.3` : `참석 취소 · ${meet.title}`) : result.error.text);
      } else {
        const result = await joinMeetup(live.db, meet.id);
        toast(result.ok ? `참석 · ${meet.title}` : result.error.text);
      }
      await live.refresh();
    },
  };
}

const STAGE = ["경고", "1일", "3일", "7일", "30일", "영구"];
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
function untilWords(iso: string) {
  const at = new Date(Date.parse(iso) + 9 * 3_600_000);
  const hour = at.getUTCHours();
  return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일 (${WEEK[at.getUTCDay()]}) ${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(at.getUTCMinutes()).padStart(2, "0")}까지`;
}
function leftWords(iso: string) {
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return "";
  const hours = Math.floor(ms / 3_600_000);
  return hours >= 24 ? `${Math.floor(hours / 24)}일 ${hours % 24}시간` : `${Math.max(1, hours)}시간`;
}
/** 제재 띠 글자(서버 제재 한 줄). */
export function sanctionInfo(live: LiveMeetState) {
  const sanction = live.sanction;
  const until = sanction?.endsAt ?? live.eligibility?.sanctionUntil ?? null;
  const forever = !until || until === "infinity";
  return {
    stage: `이용 제한 ${STAGE[sanction?.stage ?? 0] ?? ""}`.trim(),
    left: forever ? "" : leftWords(until),
    until: forever ? "영구" : untilWords(until),
    reason: sanction?.reason || "운영 정책",
  };
}

/** 회원 화면 위 한 줄: 불러오는 중 · 연결 끊김(다시). 다 되면 아무것도 안 그린다. */
export function LiveStatus({ live }: { live: LiveMeetState }) {
  if (live.status === "ready") return null;
  return (
    <div className="mt-statebar" role="status" aria-live="polite">
      <span>{live.status === "loading" ? "불러오는 중" : live.error ?? "연결 끊김"}</span>
      {live.status === "error" && <button type="button" className={buttonClass({ size: "sm" })} onClick={() => void live.refresh()}>다시 시도</button>}
    </div>
  );
}

/** 만 19세 잠김 안: 올해 19세가 되는 해면 "생일 지났나요?", 출생연도가 빈 옛 계정이면 한 번 입력. */
export function LiveBirthday({ live }: { live: LiveMeetState }) {
  const [busy, setBusy] = useState(false);
  const [year, setYear] = useState("");
  const elig = live.eligibility;
  if (!elig) return null;
  const run = async (work: () => Promise<{ ok: boolean; error?: { text: string } }>) => {
    setBusy(true);
    const result = await work();
    setBusy(false);
    if (!result.ok) toast(result.error?.text ?? "잠시 뒤 다시");
    await live.refresh();
  };
  if (elig.needsBirthdayCheck) {
    return (
      <div className="mt-lock-ask" role="group" aria-label="올해 생일">
        <p>올해 생일 지남?</p>
        <span className="row">
          <button type="button" className={buttonClass({ size: "sm" })} disabled={busy} onClick={() => void run(() => confirmMeetBirthday(live.db, false))}>아직</button>
          <button type="button" className={buttonClass({ size: "sm", variant: "dark" })} disabled={busy} onClick={() => void run(() => confirmMeetBirthday(live.db, true))}>지남</button>
        </span>
      </div>
    );
  }
  if (!elig.birthYearSet) {
    return (
      <form className="mt-lock-ask" onSubmit={(event) => { event.preventDefault(); void run(() => setBirthYearOnce(live.db, Number(year))); }}>
        <label>출생연도 <small>한 번만 · 변경 불가</small><input className="ui-input" inputMode="numeric" maxLength={4} value={year} onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))} /></label>
        <button type="submit" className={buttonClass({ size: "sm", variant: "dark" })} disabled={busy || year.length !== 4}>저장</button>
      </form>
    );
  }
  return null;
}

/** 제재 이의 신청(제재마다 1번, 10자 이상). */
export function LiveAppeal({ live, open, onClose }: { live: LiveMeetState; open: boolean; onClose: () => void }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sanction = live.sanction;
  const submit = async () => {
    if (!sanction) { setError("없는 제재"); return; }
    setBusy(true);
    const result = await appealSanction(live.db, sanction.id, body);
    setBusy(false);
    if (!result.ok) { setError(result.error.text); return; }
    toast("이의 신청 · 7일 안 결과 알림");
    setBody("");
    onClose();
    await live.refresh();
  };
  return (
    <Modal open={open} onClose={onClose} title="이의 신청 · 1번" labelledBy="mt-appeal-title">
      <div className="mc-rep">
        <label className="ui-label" htmlFor="mt-appeal-body">이유 · 10자 이상 <small>{body.length}/2000</small></label>
        <textarea id="mt-appeal-body" className="ui-textarea" rows={4} maxLength={2000} value={body} onChange={(event) => { setBody(event.target.value); setError(""); }} />
        {error && <p className="mt-create-block" role="alert">{error}</p>}
        <div className="mc-rep-acts">
          <button type="button" className={buttonClass({ size: "lg" })} onClick={onClose}>취소</button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={busy || body.trim().length < 10} onClick={() => void submit()}>{busy ? "보내는 중" : "보내기"}</button>
        </div>
      </div>
    </Modal>
  );
}

/** 러닝 온도 내림 이의 신청(내리는 줄마다 1번, 10자 이상). 모임 "왜 바뀌었나"와 내 정보에서 같이 쓴다. */
export function TempAppeal({ db, line, onClose, onDone }: { db: LiveDb; line: { ledgerId: number; label: string; date: string; applied: number } | null; onClose: () => void; onDone: () => void | Promise<void> }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    if (!line) return;
    setBusy(true);
    const result = await appealTempChange(db, line.ledgerId, body);
    setBusy(false);
    if (!result.ok) { setError(result.error.text); return; }
    toast("이의 신청 · 7일 안 결과 알림");
    setBody("");
    onClose();
    await onDone();
  };
  return (
    <Modal open={Boolean(line)} onClose={onClose} title="온도 이의 신청 · 1번" labelledBy="mt-tappeal-title">
      {line && (
        <div className="mc-rep">
          <p className="mc-limit-to"><b>{line.label}</b> · {Number(line.date.slice(5, 7))}월 {Number(line.date.slice(8, 10))}일 · <span className="num">−{Math.abs(line.applied).toFixed(1)}°</span></p>
          <label className="ui-label" htmlFor="mt-tappeal-body">이유 · 10자 이상 <small>{body.length}/1000</small></label>
          <textarea id="mt-tappeal-body" className="ui-textarea" rows={4} maxLength={1000} value={body} onChange={(event) => { setBody(event.target.value); setError(""); }} />
          {error && <p className="mt-create-block" role="alert">{error}</p>}
          <div className="mc-rep-acts">
            <button type="button" className={buttonClass({ size: "lg" })} onClick={onClose}>취소</button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={busy || body.trim().length < 10} onClick={() => void submit()}>{busy ? "보내는 중" : "보내기"}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
