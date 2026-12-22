"use client";
// 모임(시안 2판 MeetA): 정모 목록(이번 주 · 다음 주 · 그 뒤, 풍경 사진 · 큰 날짜 · 옅은 페이스) · 정모 상세(온 화면 · 큰 시각 · 네이버 지도 · 페이스 · 참석).
// 참석은 뺄 수 있고 「참석을 뺐어요 되돌리기」로 다시 넣는다. 어디서든 뒤로.
import { useEffect, useState } from "react";
import { MyPhoto } from "@/components/shell/MyPhoto";
import { SpotMap } from "@/components/meet/SpotMap";
import { Scene, sceneOf } from "@/components/meet/Scene";
import { clockWord, meetPlace, whenOf } from "@/data/meet-preview";
import type { FindMeet } from "@/components/meet/MeetFind";

const DAY_NAME: Record<string, string> = { 월: "월요일", 화: "화요일", 수: "수요일", 목: "목요일", 금: "금요일", 토: "토요일", 일: "일요일" };
const MON_FIRST = ["월", "화", "수", "목", "금", "토", "일"];
const paceText = (paces: string[]) => (paces.length > 1 ? `${paces[0]}~${paces[paces.length - 1]}` : paces[0] ?? "");
/** 줄에 넣는 짧은 장소: 앞의 시 · 도 · 구 · 군 · 동 이름만 떼요(「망원나들목 앞」은 그대로). */
const shortPlace = (name: string) => {
  const words = name.trim().split(/\s+/);
  while (words.length > 1 && /(특별시|광역시|시|도|구|군|동|읍|면)$/.test(words[0])) words.shift();
  return words.join(" ");
};

const Plus = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;

/** 정모 목록: 이번 주(월~일) · 다음 주 · 그 뒤. 내가 참석한 정모는 날짜 옆에 내 사진. */
export function MeetList({ meets, isJoined, onOpen, onCreate, canCreate, onFind }: {
  meets: FindMeet[]; isJoined: (meet: FindMeet) => boolean; onOpen: (meet: FindMeet) => void; onCreate: () => void; canCreate: boolean;
  /** 시안 2판 MeetD: 정모가 없을 때 「모임 찾기」 */
  onFind?: () => void;
}) {
  const rows = meets.map((meet) => ({ meet, diff: whenOf(meet).diff })).filter((item) => item.diff >= 0).sort((a, b) => a.diff - b.diff || a.meet.time.localeCompare(b.meet.time));
  // 오늘 요일 = 가장 가까운 정모의 요일 - diff 로 거꾸로 셈(미리 보기 시계와 서버 정모가 같은 기준).
  const first = rows[0];
  const todayIdx = first ? (MON_FIRST.indexOf(first.meet.weekday) - (first.diff % 7) + 7) % 7 : 0;
  const toSunday = 6 - todayIdx;
  const groups: [string, typeof rows][] = [["이번 주", []], ["다음 주", []], ["그 뒤", []]];
  for (const row of rows) groups[row.diff <= toSunday ? 0 : row.diff <= toSunday + 7 ? 1 : 2][1].push(row);
  return (
    <div className="m3-list">
      <div className="m3-list-top">
        <span className="m3-wk">{groups[0][1].length ? "이번 주" : ""}</span>
        <button type="button" className="m3-make" onClick={onCreate} disabled={!canCreate}><Plus />정모 만들기</button>
      </div>
      {groups.filter(([, list]) => list.length).map(([label, list], index) => (
        <section key={label} aria-label={label}>
          {(index > 0 || label !== "이번 주") && <h2 className="m3-wk m3-wk-h">{label}</h2>}
          <ul>
            {list.map(({ meet }) => {
              const place = meetPlace(meet);
              return (
                <li key={meet.id}>
                  <button type="button" className="m3-row" onClick={() => onOpen(meet)}>
                    <Scene i={sceneOf(meet.title)} size={44} />
                    <span className="m3-row-t">
                      <span className="m3-row-top"><b>{`${meet.month}월 ${meet.day}일`}</b>{isJoined(meet) && <MyPhoto size={22} />}<i />{meet.paces.length > 0 && <small className="m3-pace">{paceText(meet.paces)}<em>/km</em></small>}</span>
                      <span className="m3-row-sub"><span>{meet.title}</span></span>
                      <span className="m3-row-sub"><span>{`${DAY_NAME[meet.weekday]} ${clockWord(meet.time)}`}</span><span className="m3-row-place">{shortPlace(place.name)}</span></span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {/* 시안 2판 PcG2: 정모가 없을 때 = 큰 「정모 만들기」 하나 */}
      {rows.length === 0 && (
        <section className="m3-empty" aria-label="정모 없음">
          <div className="m3-empty-pics" aria-hidden="true"><Scene i={0} size={56} round /><Scene i={3} size={56} round /><span><Plus /></span></div>
          <h2>이번 주 정모가 없어요</h2>
          {onFind && <button type="button" className="m3-empty-find" onClick={onFind}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>모임 찾기</button>}
          {canCreate && <button type="button" className="m3-empty-go" onClick={onCreate}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>정모 만들기</button>}
        </section>
      )}
    </div>
  );
}

/** 정모 상세(온 화면). */
export function MeetPage({ meet, joined, going, onToggle, onClose, inline = false, host }: {
  meet: FindMeet; joined: boolean; going: number; onToggle: () => void; onClose: () => void;
  /** 내가 연 정모(시안 2판 MeetB2): ⋯ → 고치기 · 정모 취소(묻고) */
  host?: { onEdit?: () => void; onCancel: () => void };
  /** PC(시안 2판 PcD): 목록 옆에 늘 펼친 상세(창이 아님) */
  inline?: boolean;
}) {
  const place = meetPlace(meet);
  const mid = meet.paces.length ? meet.paces[Math.floor((meet.paces.length - 1) / 2)] : null;
  const [pace, setPace] = useState<string | null>(joined ? mid : null);
  const [undo, setUndo] = useState(false);
  const [menu, setMenu] = useState(false);
  const [ask, setAsk] = useState(false);
  const [hh, mm] = clockWord(meet.time).split(" ");
  useEffect(() => {
    if (inline) return;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    document.documentElement.dataset.m3Page = "1";
    return () => { window.removeEventListener("keydown", key); delete document.documentElement.dataset.m3Page; };
  }, [onClose, inline]);
  useEffect(() => { if (!undo) return; const id = window.setTimeout(() => setUndo(false), 6000); return () => window.clearTimeout(id); }, [undo]);
  const others = Math.max(0, going - (joined ? 1 : 0));
  // 대기 명단(미리 보기 자료에만 있음): 다 찼고 내가 참석이 아니면 [대기]로 줄을 서요.
  const [waiting, setWaiting] = useState(false);
  const full = Boolean(meet.wait) && !joined && going >= meet.cap;
  const waitNames = [...(meet.wait ?? []), ...(waiting ? ["나"] : [])];
  const toggle = () => {
    if (full) { setWaiting((on) => !on); return; }
    if (joined) setUndo(true);
    else { setUndo(false); if (!pace) setPace(mid); }
    onToggle();
  };
  return (
    <div className="m3-page" data-inline={inline || undefined} role={inline ? "region" : "dialog"} aria-modal={inline ? undefined : true} aria-label={meet.title}>
      <div className="m3-bar">
        <button type="button" className="m3-back" onClick={onClose} aria-label="뒤로"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        {inline ? <h2 className="m3-h">{meet.title}</h2> : <h1>{meet.title}</h1>}
        {host && (
          <div className="m3-menu">
            <button type="button" className="m3-dots" aria-label="정모 더 보기" aria-expanded={menu} onClick={() => setMenu((value) => !value)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
            </button>
            {menu && (
              <div className="m3-pop" role="menu">
                {host.onEdit && <button type="button" role="menuitem" onClick={() => { setMenu(false); host.onEdit?.(); }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>고치기</button>}
                <button type="button" role="menuitem" onClick={() => { setMenu(false); setAsk(true); }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>정모 취소</button>
              </div>
            )}
          </div>
        )}
      </div>
      {ask && host && (
        <div className="m3-ask-wrap">
          <div className="m3-ask" role="alertdialog" aria-modal="true" aria-labelledby="m3-ask-h">
            <h2 id="m3-ask-h">정모를 취소할까요</h2>
            <div><button type="button" className="m3-ask-yes" onClick={() => { setAsk(false); host.onCancel(); }}>정모 취소</button><button type="button" className="m3-ask-no" autoFocus onClick={() => setAsk(false)}>닫기</button></div>
          </div>
        </div>
      )}
      <div className="m3-body">
        <p className="m3-day">{`${meet.month}월 ${meet.day}일 ${DAY_NAME[meet.weekday]}`}</p>
        <p className="m3-time"><span>{hh}</span><b className="num">{mm}</b></p>
        <p className="m3-place">{place.name}</p>
        <div className="m3-map"><SpotMap place={place} spot="" height={208} /></div>
        {meet.paces.length > 0 && <>
          <h2 className="m3-lab">페이스</h2>
          <div className="m3-paces" role="group" aria-label="페이스">
            {meet.paces.map((item) => <button key={item} type="button" className="m3-pace-c" aria-pressed={joined && pace === item} onClick={() => setPace(item)}>{item}</button>)}
          </div>
        </>}
        <h2 className="m3-lab">참석</h2>
        <div className="m3-who" role="group" aria-label={`참석 ${going}명`}>
          {joined && <MyPhoto size={36} ring />}
          {Array.from({ length: Math.min(others, 6) }, (_, index) => <Scene key={index} i={index + sceneOf(meet.id)} size={36} round />)}
          {others > 6 && <span className="m3-more">+{others - 6}</span>}
        </div>
        {meet.photos && meet.photos.length > 0 && <>
          <h2 className="m3-lab">지난주 사진</h2>
          <ul className="m3-photos" aria-label={`지난주 사진 ${meet.photos.length}장`}>
            {meet.photos.map((n) => <li key={n}><Scene i={n} size={120} /></li>)}
          </ul>
        </>}
        {full && waitNames.length > 0 && <>
          <h2 className="m3-lab">대기 <b className="m3-wait-n">{waitNames.length}</b></h2>
          <ul className="m3-wait" aria-label={`대기 ${waitNames.length}명`}>
            {waitNames.map((name, index) => <li key={name}>{name === "나" ? <MyPhoto size={30} ring /> : <Scene i={index + 3 + sceneOf(meet.id)} size={30} round />}<span>{name}</span></li>)}
          </ul>
        </>}
      </div>
      <div className="m3-dock">
        {undo && !joined && (
          <div className="t3p-toast m3-toast" role="status"><span>참석을 뺐어요</span><button type="button" onClick={() => { setUndo(false); onToggle(); }}>되돌리기</button></div>
        )}
        <button type="button" className="m3-go" data-on={joined || waiting || undefined} onClick={toggle}>{full ? (waiting ? "대기 빼기" : "다 찼어요 · 대기") : joined ? "참석 빼기" : "참석"}</button>
      </div>
    </div>
  );
}
