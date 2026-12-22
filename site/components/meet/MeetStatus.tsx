"use client";
// 정모 상태(보드 PcMeet "정모 상태", 로그인 회원만): 모집 중 내 정모 · 연 사람 출석 확인 · 함께 뛴 사람 칭찬.
// 서버 규칙: 출석 확인은 출발 뒤 30시간 안 한 번(남은 참석자 모두 참석/노쇼로 나눔), 칭찬은 출석 확인 뒤 72시간 안 한 사람에 1번.
// 칭찬 칩 5개 중 하나를 누르면 바로 보냄(+0.1, 같은 사람 30일에 1번 · 하루 최대 +0.6 이라 0일 수도 있음).
import { useEffect, useState } from "react";
import { buttonClass, toast } from "@/components/ui";
import { PRAISE_CATEGORIES, confirmAttendance, getRunningTemps, praiseRunner, type PraiseCategory, type RecentMeetup } from "@/lib/live";
import { toMeetView } from "@/lib/live/view";
import { whenOf } from "@/data/meet-preview";
import { TempPill } from "./parts";
import { RoleAvatar } from "./RoleMark";
import { MeetRecord, meetRecord } from "./MeetRecord";
import { InfoDot } from "@/components/InfoDot";
import type { LiveMeetState } from "./live";

type Mark = "attended" | "no_show";

function AttendanceCard({ live, meetup, n }: { live: LiveMeetState; meetup: RecentMeetup; n: number }) {
  const others = meetup.members.filter((member) => !member.isHost && member.status === "going");
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [busy, setBusy] = useState(false);
  const when = whenOf(toMeetView(meetup));
  const ready = others.every((member) => marks[member.userId]);
  const attended = others.filter((member) => marks[member.userId] === "attended").map((member) => member.userId);
  const save = async () => {
    setBusy(true);
    const result = await confirmAttendance(live.db, meetup.id, attended, others.filter((member) => marks[member.userId] === "no_show").map((member) => member.userId));
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(result.data.tempCounted ? `출석 확인 · ${result.data.attended}명 · 러닝 온도 반영` : `출석 확인 · ${result.data.attended}명 · 3명 미만 온도 그대로`);
    await live.refresh();
  };
  return (
    <div className="ui-card mt-stc" data-kind="attend">
      <p className="mt-sn"><i>{n}</i>정모 끝 · 출석 확인</p>
      <p className="mt-stx">{meetup.title} · {when.small} · 출발 뒤 30시간 안 한 번</p>
      <div className="mt-bx">
        {others.length === 0 ? <p className="mt-pnote">참석자 없음 · 저장하면 정모 끝</p> : (
          <ul className="mt-prl" aria-label={`${meetup.title} 출석`}>
            {others.map((member) => (
              <li key={member.userId} className="mt-prr">
                <RoleAvatar name={member.nickname} mark={member.isHost ? "meetLead" : null} size={30} say /><span className="mt-pn">{member.nickname}</span>
                <span className="mt-pchs" role="group" aria-label={`${member.nickname} 출석`}>
                  {(["attended", "no_show"] as const).map((mark) => (
                    <button key={mark} type="button" className="mt-pch" aria-pressed={marks[member.userId] === mark} onClick={() => setMarks((prev) => ({ ...prev, [member.userId]: mark }))}>{mark === "attended" ? "참석" : "노쇼"}</button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
        <InfoDot label="출석 온도 규칙" className="mt-pdot">3명 이상 참석 · 참석 +0.2 · 연 사람 +0.3 · 노쇼 −1.0</InfoDot>
        <button type="button" className={buttonClass({ variant: "dark", size: "sm" })} disabled={!ready || busy} onClick={() => void save()}>{busy ? "저장 중" : `출석 확인 · 참석 ${attended.length + 1}명`}</button>
      </div>
    </div>
  );
}

function PraiseCard({ live, meetups, n }: { live: LiveMeetState; meetups: RecentMeetup[]; n: number }) {
  const people = meetups.flatMap((meetup) => meetup.members.filter((member) => member.userId !== live.me.id && member.status === "attended").map((member) => ({ meetup, member })));
  const [temps, setTemps] = useState<Map<string, number>>(new Map());
  const [picked, setPicked] = useState<Record<string, { key: PraiseCategory; counted: boolean }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const ids = people.map((item) => item.member.userId).join(",");
  useEffect(() => {
    if (!ids) return;
    let alive = true;
    void getRunningTemps(live.db, ids.split(",")).then((result) => { if (alive && result.ok) setTemps(result.data); });
    return () => { alive = false; };
  }, [ids, live.db]);
  const praise = async (meetupId: string, userId: string, name: string, key: PraiseCategory) => {
    const slot = `${meetupId}:${userId}`;
    setBusy(slot);
    const result = await praiseRunner(live.db, meetupId, userId, [key]);
    setBusy(null);
    if (!result.ok) { toast(result.error.text); return; }
    setPicked((prev) => ({ ...prev, [slot]: { key, counted: result.data.tempCounted } }));
    toast(result.data.tempCounted ? `칭찬 · ${name} +0.1` : `칭찬 · ${name} · 30일 1번 · 온도 그대로`);
  };
  const first = meetups[0];
  return (
    <div className="ui-card mt-stc mt-stc--wide" data-kind="praise">
      <p className="mt-sn"><i>{n}</i>정모 끝 · 함께 뛴 사람 칭찬</p>
      <p className="mt-stx">{first.title} · {whenOf(toMeetView(first)).small} · 한 사람에 1번</p>
      <div className="mt-bx">
        <ul className="mt-prl">
          {people.map(({ meetup, member }) => {
            const slot = `${meetup.id}:${member.userId}`;
            const done = picked[slot] ?? (meetup.praisedIds.includes(member.userId) ? { key: null, counted: false } : null);
            return (
              <li key={slot} className="mt-prr">
                <RoleAvatar name={member.nickname} mark={member.isHost ? "meetLead" : null} size={30} say /><span className="mt-pn">{member.nickname}</span>
                <TempPill value={temps.get(member.userId) ?? 36.5} />
                <span className="mt-pchs" role="group" aria-label={`${member.nickname} 칭찬`}>
                  {PRAISE_CATEGORIES.map((item) => (
                    <button key={item.key} type="button" className="mt-pch" aria-pressed={done?.key === item.key} disabled={Boolean(done) || busy === slot} onClick={() => void praise(meetup.id, member.userId, member.nickname, item.key)}>{item.label}</button>
                  ))}
                </span>
                <span className="mt-pplus num" data-off={!done?.counted || undefined}>{done ? (done.counted ? "+0.1" : "칭찬함") : "+0.1"}</span>
              </li>
            );
          })}
        </ul>
        <InfoDot label="칭찬 온도 규칙" className="mt-pdot">칭찬 1개 +0.1 · 같은 사람 30일에 1번 · 하루 최대 +0.6</InfoDot>
      </div>
    </div>
  );
}

function RecruitCard({ meetup, n }: { meetup: LiveMeetState["meetups"][number]; n: number }) {
  const when = whenOf(toMeetView(meetup));
  return (
    <div className="ui-card mt-stc" data-kind="recruit">
      <p className="mt-sn"><i>{n}</i>모집 중 정모</p>
      <p className="mt-stx">최소 3명 · 2시간 전</p>
      <div className="mt-bx">
        <p className="mt-when mt-when--row"><b>{when.big}</b><small>{when.small}</small></p>
        <p className="mt-sttl">{meetup.title}</p>
        <p className="mt-pnote"><b className="num">{meetup.goingCount}</b>/3명 · {3 - meetup.goingCount}명 더 모이면 확정</p>
      </div>
    </div>
  );
}

/** 보여 줄 칸이 없으면 아무것도 그리지 않는다. */
export function MeetStatus({ live }: { live: LiveMeetState }) {
  const attendance = live.recent.filter((meetup) => meetup.needsAttendance);
  const praise = live.recent.filter((meetup) => meetup.canPraise && meetup.members.some((member) => member.userId !== live.me.id && member.status === "attended"));
  const recruiting = live.meetups.filter((meetup) => meetup.mine === "going" && meetup.goingCount < 3 && meetup.status === "recruiting");
  const record = live.recent.find((meetup) => meetRecord(meetup, live.me.id));
  if (!attendance.length && !praise.length && !recruiting.length && !record) return null;
  return (
    <section className="mt-sts" aria-labelledby="mt-sts-h">
      <h2 className="ui-h2" id="mt-sts-h">정모 상태</h2>
      <div className="mt-stg">
        {attendance.map((meetup, index) => <AttendanceCard key={meetup.id} live={live} meetup={meetup} n={index + 1} />)}
        {recruiting.map((meetup, index) => <RecruitCard key={meetup.id} meetup={meetup} n={attendance.length + index + 1} />)}
        {praise.length > 0 && <PraiseCard live={live} meetups={praise} n={attendance.length + recruiting.length + 1} />}
      </div>
      {record && <MeetRecord meetup={record} meId={live.me.id} />}
    </section>
  );
}
