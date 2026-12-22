"use client";
// 대회 목록에서 고른 대회의 미리 보기 — 아래에서 올라오는 시트(⑲ 62-4 뒤로 PC 도 시트: 오른쪽 칸은 묶음 ①②가 씀).
// 주 버튼(산호색)은 이 칸에만 하나: 접수 전 "접수 열리면 알림" · 접수 중 "공식 사이트에서 접수" · 끝남 "다음 대회 알림".
// §53: 대회 이름 = 상세 화면 링크, 출발 장소 지도는 크게(PC 240px, 시·군·구 가까이). 날짜는 머리줄에, 종목·참가비는 옆으로 이어 써서
// 가장 긴 대회도 칸 안에서 따로 스크롤하지 않는다(높이 800 화면에서 한 번에 보임, WebKit fitcheck 흔들림 없앰).
import { useEffect, useRef, useState } from "react";
import { IconBell, IconChevronLeft, IconClose, IconExternal } from "@/components/icons";
import { WebMap } from "@/components/WebMap";
import { A, toast } from "@/components/ui";
import type { RaceRow } from "@/data/races";
import { daysUntil } from "@/lib/dates";
import { RACE_ALERT_KINDS, setRaceAlertKinds, useRaceAlertKinds } from "@/lib/race-prefs";
import { won } from "@/lib/site";
import { raceProgramHref } from "@/lib/train-week/race-link";
import { checkedInfo, closeText, type Badge } from "./race-status";

/** km: 기준점에서 거리(기준점이 없으면 null) — 시트는 거리를 쓰지 않으니 목록 줄(Item) 그대로 받는다. */
export type PanelRace = RaceRow & { badge: Badge; km: number | null; checked?: string };


/** 공식 사이트에서 확인한 날(대회마다). 오래되면 "바뀌었을 수 있어요". */
function CheckedLine({ checked, today }: { checked?: string; today: string }) {
  const info = checkedInfo(checked, today);
  if (!info) return null;
  return <p className="rp-checked" data-stale={info.stale || undefined}>공식 사이트 확인 <b>{info.text}</b>{info.stale ? " · 바뀌었을 수 있어요" : ""}</p>;
}

const WEEK = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
/** "08:00" → "오전 8:00" */
const ampm = (time: string) => { const [h, m] = time.split(":").map(Number); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m).padStart(2, "0")}`; };
const Switch = ({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) => (
  <button type="button" role="switch" aria-checked={on} className="rp-sw" onClick={onChange}><span>{label}</span><i aria-hidden="true" /></button>
);

/** 시안 2판 RaceB 대회 안: ← 대회 · 공유 / 이름 + 상태 / 큰 D-day + 날짜 / 네이버 지도 / 종목별 참가비 · 접수 마감 / [접수하러 가기] [종]. */
function Body({ race, today, idp, alertOn, onAlert, mine, onMine, onClose, showMap = true }: { race: PanelRace; today: string; idp: string; alertOn: boolean; onAlert: () => void; mine: boolean; onMine: () => void; onClose: () => void; showMap?: boolean }) {
  const left = race.date ? daysUntil(race.date, today) : null;
  const url = race.registrationUrl ?? race.officialUrl;
  const k = race.badge.key;
  const kinds = useRaceAlertKinds(race.id);
  const [bell, setBell] = useState(false);
  const [plan, setPlan] = useState(false);
  const day = race.date ? new Date(`${race.date}T00:00:00`) : null;
  const share = async () => {
    const link = `${window.location.origin}/races/${race.id}/`;
    try { if (navigator.share) { await navigator.share({ title: race.name, url: link }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(link); toast("주소를 복사했어요"); } catch { toast(link); }
  };
  const open = k === "open" || k === "closing";
  const main = open
    ? <A className="rp-go" href={url}><IconExternal size={18} />접수하러 가기</A>
    : <A className="rp-go" data-quiet="" href={race.officialUrl}><IconExternal size={18} />공식 사이트 보기</A>;
  const group = race.distances[0]?.group;
  const weeks = group === "full" ? 16 : group === "half" ? 12 : group === "10k" ? 8 : 6;
  return (
    <>
      <div className="rp-bar">
        <button type="button" className="rp-back" onClick={onClose} aria-label="고른 대회 닫기"><IconChevronLeft size={22} />대회</button>
        <button type="button" className="rp-share" onClick={share} aria-label="대회 주소 보내기"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" /></svg></button>
      </div>
      <div className="rp-title">
        <h2 id={`${idp}-title`} className="rp-name"><A href={`/races/${race.id}/`}>{race.name}</A></h2>
        <span className="rc-badge" data-k={k}>{race.badge.label}</span>
      </div>
      <div className="rp-when-row">
        <b className="rp-dd num">{left == null || left < 0 ? "" : left === 0 ? "D-DAY" : `D-${left}`}</b>
        <span className="rp-when">
          <b>{day ? `${day.getFullYear()}년 ${day.getMonth() + 1}월 ${day.getDate()}일` : "날짜 공개 전"}</b>
          {day && <small>{WEEK[day.getDay()]}{race.startTime ? ` ${ampm(race.startTime)}` : ""}</small>}
        </span>
      </div>
      {showMap && (
        <div className="rp-map">
          <WebMap pins={[{ id: race.id, lat: race.lat, lng: race.lng, label: race.venue ?? `${race.sido} ${race.city ?? ""}`.trim() }]} selectedId={race.id} focus={{ lat: race.lat, lng: race.lng, zoom: 13 }} sido={race.sido} names={false} label={`출발 장소 ${race.venue ?? race.sido} 지도`} />
        </div>
      )}
      <ul className="rp-rows">
        {race.distances.map((item) => <li key={item.label}><span>{item.label}</span><b className="num">{race.fee?.[item.label] != null ? won(race.fee[item.label]) : "공개 전"}</b></li>)}
        {!race.distances.length && <li><span>종목</span><b>공개 전</b></li>}
        <li><span>접수 마감</span><b>{race.regClose ? closeText(race.regClose) : "공식 사이트에서 확인"}</b></li>
      </ul>
      <button type="button" className="rp-mine" role="switch" aria-checked={mine} onClick={() => { if (!mine) setPlan(true); onMine(); }}><span>내 대회</span><i aria-hidden="true" /></button>
      <CheckedLine checked={race.checked} today={today} />
      <div className="rp-dock">
        {main}
        <button type="button" className="rp-bell" aria-label={alertOn ? "대회 알림 켜짐" : "대회 알림"} aria-pressed={alertOn} onClick={() => setBell(true)}><IconBell size={22} />{alertOn && <i aria-hidden="true" />}</button>
      </div>
      {bell && (
        <div className="rp-sub-wrap" onClick={(event) => { if (event.target === event.currentTarget) setBell(false); }}>
          <div className="rp-subsheet" role="dialog" aria-modal="true" aria-labelledby={`${idp}-bell`}>
            <div className="rp-sub-head"><h3 id={`${idp}-bell`}>알림</h3><button type="button" className="rp-x" onClick={() => setBell(false)} aria-label="알림 닫기"><IconClose size={20} /></button></div>
            {RACE_ALERT_KINDS.map((label, index) => (
              <Switch key={label} label={label} on={alertOn && kinds[index]} onChange={() => {
                const next = kinds.map((on, at) => (at === index ? !(alertOn && on) : alertOn && on));
                setRaceAlertKinds(race.id, next);
                if (next.some(Boolean) !== alertOn) onAlert();
              }} />
            ))}
          </div>
        </div>
      )}
      {plan && (
        <div className="rp-sub-wrap" onClick={(event) => { if (event.target === event.currentTarget) setPlan(false); }}>
          <div className="rp-subsheet rp-plan" role="dialog" aria-modal="true" aria-labelledby={`${idp}-plan`}>
            <div className="rp-sub-head">
              <svg className="rp-plan-ring" width="44" height="28" viewBox="0 0 44 28" aria-hidden="true"><rect x="3" y="3" width="38" height="22" rx="11" fill="none" strokeWidth="5" className="rp-plan-track" /></svg>
              <h3 id={`${idp}-plan`}>{race.distances[0]?.label ?? "대회"} {weeks}주</h3>
              <button type="button" className="rp-x" onClick={() => setPlan(false)} aria-label="맞춤 플랜 닫기"><IconClose size={20} /></button>
            </div>
            <A className="rp-go" href={raceProgramHref({ id: race.id, groups: race.distances.map((item) => item.group) })}>플랜 시작</A>
          </div>
        </div>
      )}
    </>
  );
}

type Props = { race: PanelRace | null; today: string; alertOn: boolean; onAlert: () => void; mine: boolean; onMine: () => void; onClose: () => void; showMap?: boolean };

/** 고른 대회 시트(모든 너비 · ⑲ 62-4: PC 오른쪽 칸은 오늘 · 마감 임박 묶음이 쓴다). dialog 라 초점 가두기·Esc 닫기가 된다. */
export function RaceSheet(props: Props & { open: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (props.open && props.race && !dialog.open) dialog.showModal();
    if ((!props.open || !props.race) && dialog.open) dialog.close();
  }, [props.open, props.race]);
  return (
    <dialog ref={ref} className="rp-sheet" aria-labelledby="rs-title" onClose={props.onClose} onClick={(event) => { if (event.target === ref.current) props.onClose(); }}>
      {props.open && props.race && <div className="rp-sheet-in"><span className="rp-grab" aria-hidden="true" /><Body {...props} race={props.race} idp="rs" /></div>}
    </dialog>
  );
}
