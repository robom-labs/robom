"use client";
// 시안 2판 MeetD: 모임 찾기(네이버 지도 번호 핀 · 목록 [들어가기]/[들어감] · 「…에 들어갔어요 / 되돌리기」) ·
// 모임 쪽(⋯ 알림 끄기 · 모임 나가기, 큰 사진, 이름, 동네, 사람들, 다음 정모, [톡]).
// 미리 보기 판: 들어가기 · 나가기는 이 기기의 톡방 목록(usePreviewRooms)과 같은 자리에 적어요.
import { useEffect, useState } from "react";
import { Scene, sceneOf } from "@/components/meet/Scene";
import { SpotMap, type MapPin } from "@/components/meet/SpotMap";
import { PLACES, type Place } from "@/data/places";
import { clockWord, meetPlace, type Meet, type Room } from "@/data/meet-preview";
import { setRoomQuiet, useQuietRooms } from "@/lib/talk/quiet";

export type Crew = { room: Room; place: Place; meet: Meet | null };

const DAY_NAME: Record<string, string> = { 월: "월요일", 화: "화요일", 수: "수요일", 목: "목요일", 금: "금요일", 토: "토요일", 일: "일요일" };
const paceText = (paces: string[]) => (paces.length > 1 ? `${paces[0]}~${paces[paces.length - 1]}` : paces[0] ?? "");
const shortPlace = (name: string) => name.replace(/(한강)?공원$/, "").replace(/\s+/g, " ").trim() || name;

/** 모임 하나의 자리: 다음 정모 장소, 없으면 그 동네 첫 장소. */
export function crewOf(room: Room, findMeet: (id: string) => Meet | undefined): Crew | null {
  const meet = room.meetId ? findMeet(room.meetId) ?? null : null;
  const [sido, city] = room.area.split(" ");
  const place = meet ? meetPlace(meet) : PLACES.find((item) => item.sido === sido && item.city === city);
  return place ? { room, place, meet } : null;
}

const Back = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="m3-back" onClick={onClick} aria-label="뒤로"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
);
function usePageKeys(onClose: () => void) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    document.documentElement.dataset.m3Page = "1";
    return () => { window.removeEventListener("keydown", key); delete document.documentElement.dataset.m3Page; };
  }, [onClose]);
}

export function CrewFind({ crews, joined, onJoin, onLeave, onOpen, onClose }: {
  crews: Crew[]; joined: (id: string) => boolean; onJoin: (id: string) => void; onLeave: (id: string) => void; onOpen: (crew: Crew) => void; onClose: () => void;
}) {
  usePageKeys(onClose);
  const [put, setPut] = useState<Crew | null>(null);
  useEffect(() => { if (!put) return; const id = window.setTimeout(() => setPut(null), 5000); return () => window.clearTimeout(id); }, [put]);
  const pins: MapPin[] = crews.map((crew, index) => ({ lat: crew.place.lat, lng: crew.place.lng, n: index + 1, on: joined(crew.room.id), name: crew.room.name }));
  const center = crews[0]?.place;
  return (
    <div className="m3-page" role="dialog" aria-modal="true" aria-label="모임 찾기">
      <div className="m3-bar"><Back onClick={onClose} /><h1>모임 찾기</h1></div>
      <div className="m3-body cr-find">
        {center && <div className="m3-map cr-map"><SpotMap place={center} spot="" height={208} pins={pins} zoom={13} /></div>}
        <ol className="cr-list">
          {crews.map((crew, index) => {
            const on = joined(crew.room.id);
            return (
              <li key={crew.room.id}>
                <span className="cr-n" data-on={on || undefined} aria-hidden="true">{index + 1}</span>
                <button type="button" className="cr-name" onClick={() => onOpen(crew)}><b>{crew.room.name}</b><small>{shortPlace(crew.place.name)}</small></button>
                <button type="button" className="cr-join" aria-pressed={on} onClick={() => { if (on) onLeave(crew.room.id); else { onJoin(crew.room.id); setPut(crew); } }}>{on ? "들어감" : "들어가기"}</button>
              </li>
            );
          })}
        </ol>
      </div>
      {put && (
        <div className="f3-toast cr-toast" role="status"><span>{put.room.name}에 들어갔어요</span><button type="button" onClick={() => { onLeave(put.room.id); setPut(null); }}>되돌리기</button></div>
      )}
    </div>
  );
}

export function CrewPage({ crew, joined, onJoin, onLeave, onTalk, onClose }: {
  crew: Crew; joined: boolean; onJoin: () => void; onLeave: () => void; onTalk: () => void; onClose: () => void;
}) {
  usePageKeys(onClose);
  const quiet = useQuietRooms();
  const muted = quiet.includes(crew.room.id);
  const [menu, setMenu] = useState(false);
  const [ask, setAsk] = useState(false);
  const { room, place, meet } = crew;
  const people = Math.min(7, Math.max(3, room.members));
  return (
    <div className="m3-page" role="dialog" aria-modal="true" aria-label={room.name}>
      <div className="m3-bar">
        <Back onClick={onClose} />
        <span className="cr-bar-gap" />
        {joined && (
          <div className="m3-menu">
            <button type="button" className="m3-dots" aria-label="모임 더 보기" aria-expanded={menu} onClick={() => setMenu((value) => !value)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
            </button>
            {menu && (
              <div className="m3-pop" role="menu">
                <button type="button" role="menuitem" onClick={() => { setMenu(false); setRoomQuiet(room.id, !muted); }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20h4" />{!muted && <path d="M4 4l16 16" />}</svg>{muted ? "알림 켜기" : "알림 끄기"}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenu(false); setAsk(true); }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9" /></svg>모임 나가기
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {ask && (
        <div className="m3-ask-wrap">
          <div className="m3-ask" role="alertdialog" aria-modal="true" aria-labelledby="cr-ask-h">
            <h2 id="cr-ask-h">모임에서 나갈까요</h2>
            <div><button type="button" className="m3-ask-yes" onClick={() => { setAsk(false); onLeave(); }}>나가기</button><button type="button" className="m3-ask-no" autoFocus onClick={() => setAsk(false)}>취소</button></div>
          </div>
        </div>
      )}
      <div className="m3-body cr-page">
        <div className="cr-pic"><Scene i={sceneOf(room.name)} size={96} /></div>
        <h2 className="cr-h">{room.name}</h2>
        <p className="cr-area">{shortPlace(place.name)}</p>
        <div className="cr-people" role="img" aria-label={`${room.members}명`}>
          {Array.from({ length: people }, (_, index) => <Scene key={index} i={index + sceneOf(room.id)} size={36} round />)}
        </div>
        {meet && (
          <div className="cr-next">
            <Scene i={sceneOf(meet.title)} size={44} />
            <span className="cr-next-t">
              <span><b>{`${meet.month}월 ${meet.day}일`}</b>{meet.paces.length > 0 && <small className="m3-pace">{paceText(meet.paces)}<em>/km</em></small>}</span>
              <span><b>{`${DAY_NAME[meet.weekday]} ${clockWord(meet.time)}`}</b><small>{shortPlace(meetPlace(meet).name)}</small></span>
            </span>
          </div>
        )}
      </div>
      <div className="m3-dock">
        {joined
          ? <button type="button" className="m3-go cr-talk" onClick={onTalk}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>톡</button>
          : <button type="button" className="m3-go" onClick={onJoin}>들어가기</button>}
      </div>
    </div>
  );
}
