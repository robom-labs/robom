"use client";
// 대회 목록에서 고른 대회의 미리 보기 — 아래에서 올라오는 시트(⑲ 62-4 뒤로 PC 도 시트: 오른쪽 칸은 묶음 ①②가 씀).
// 주 버튼(산호색)은 이 칸에만 하나: 접수 전 "접수 열리면 알림" · 접수 중 "공식 사이트에서 접수" · 끝남 "다음 대회 알림".
// §53: 대회 이름 = 상세 화면 링크, 출발 장소 지도는 크게(PC 240px, 시·군·구 가까이). 날짜는 머리줄에, 종목·참가비는 옆으로 이어 써서
// 가장 긴 대회도 칸 안에서 따로 스크롤하지 않는다(높이 800 화면에서 한 번에 보임, WebKit fitcheck 흔들림 없앰).
import { useEffect, useRef } from "react";
import { IconBell, IconCheck, IconChevronRight, IconClose, IconExternal, IconPin } from "@/components/icons";
import { StartForecast } from "@/components/race-detail/forecast";
import { WebMap } from "@/components/WebMap";
import { A, DistanceChip, buttonClass } from "@/components/ui";
import type { RaceRow } from "@/data/races";
import { daysUntil, formatDay } from "@/lib/dates";
import { won } from "@/lib/site";
import { raceProgramHref } from "@/lib/train-week/race-link";
import { checkedInfo, closeText, type Badge } from "./race-status";

/** km: 기준점에서 거리(기준점이 없으면 null) — 시트는 거리를 쓰지 않으니 목록 줄(Item) 그대로 받는다. */
export type PanelRace = RaceRow & { badge: Badge; km: number | null; checked?: string };

const naverSearch = (race: RaceRow) => `https://map.naver.com/p/search/${encodeURIComponent(`${race.sido} ${race.city ?? ""} ${race.venue ?? race.name}`.replace(/\s+/g, " ").trim())}`;

/** 공식 사이트에서 확인한 날(대회마다). 오래되면 "바뀌었을 수 있어요". */
function CheckedLine({ checked, today }: { checked?: string; today: string }) {
  const info = checkedInfo(checked, today);
  if (!info) return null;
  return <p className="rp-checked" data-stale={info.stale || undefined}>공식 사이트 확인 <b>{info.text}</b>{info.stale ? " · 바뀌었을 수 있어요" : ""}</p>;
}

function Body({ race, today, idp, alertOn, onAlert, mine, onMine, onClose, showMap = true }: { race: PanelRace; today: string; idp: string; alertOn: boolean; onAlert: () => void; mine: boolean; onMine: () => void; onClose: () => void; showMap?: boolean }) {
  const left = race.date ? daysUntil(race.date, today) : null;
  const fees = race.fee ? Object.entries(race.fee) : [];
  const url = race.registrationUrl ?? race.officialUrl;
  const k = race.badge.key;
  const primary = k === "open" || k === "closing"
    ? <A className={buttonClass({ variant: "primary", size: "lg", block: true })} href={url}>공식 사이트에서 접수<IconExternal size={16} /></A>
    : k === "unknown"
      ? <A className={buttonClass({ variant: "primary", size: "lg", block: true })} href={race.officialUrl}>공식 사이트에서 확인<IconExternal size={16} /></A>
      : <button type="button" className={buttonClass({ variant: "primary", size: "lg", block: true })} aria-pressed={alertOn} onClick={onAlert}>{alertOn ? <IconCheck size={17} /> : <IconBell size={17} />}{k === "soon" ? (alertOn ? "접수 알림 켜짐" : "접수 열리면 알림") : (alertOn ? "다음 대회 알림 켜짐" : "다음 대회 알림")}</button>;
  return (
    <>
      <div className="rp-head">
        <span className="rc-badge" data-k={k}>{race.badge.label}</span>
        {left != null && left >= 0 && <span className="rp-dd num">{left === 0 ? "D-DAY" : `D-${left}`}</span>}
        <span className="rp-when">{race.date ? `${formatDay(race.date)}${race.startTime ? ` ${race.startTime}` : ""}` : "날짜 공개 전"}</span>
        <button type="button" className="rp-close" onClick={onClose} aria-label="고른 대회 닫기" title="닫기"><IconClose size={20} /></button>
      </div>
      <h2 id={`${idp}-title`} className="rp-name"><A href={`/races/${race.id}/`}>{race.name}<IconChevronRight size={18} /></A></h2>
      <StartForecast race={{ date: race.date, startTime: race.startTime, lat: race.lat, lng: race.lng, sido: race.sido, city: race.city }} className="rp-fc" />
      {showMap && (
        <div className="rp-map">
          <WebMap pins={[{ id: race.id, lat: race.lat, lng: race.lng, label: `${race.sido} ${race.city ?? ""}`.trim() }]} selectedId={race.id} focus={{ lat: race.lat, lng: race.lng, zoom: 11 }} sido={race.sido} names={false} label={`출발 장소 ${race.sido} ${race.city ?? ""} 지도`} />
        </div>
      )}
      <p className="rp-where"><IconPin size={15} /><span><b>{race.venue ?? "출발 장소 공개 전"}</b><small>{race.sido}{race.city ? ` ${race.city}` : ""}</small></span><A className="rp-naver" href={naverSearch(race)}>네이버 지도</A></p>
      <dl className="rp-dl">
        <div>
          <dt>종목 · 참가비</dt>
          <dd>
            {race.distances.length ? (
              <ul className="rp-fees">{race.distances.map((item) => <li key={item.label}><DistanceChip label={item.label} group={item.group} /><span>{race.fee?.[item.label] != null ? won(race.fee[item.label]) : fees.length ? "–" : "공개 전"}</span></li>)}</ul>
            ) : <span className="rc-none-chip">종목 공개 전</span>}
          </dd>
        </div>
        <div>
          <dt>접수 기간</dt>
          <dd className="rp-reg">{race.regOpen || race.regClose ? `${race.regOpen ? closeText(race.regOpen) : "시작일 미공개"} ~ ${race.regClose ? closeText(race.regClose) : "마감일 미공개"}` : "공식 사이트에서 확인"}</dd>
        </div>
      </dl>
      <CheckedLine checked={race.checked} today={today} />
      <div className="rp-actions">
        {primary}
        <div className="rp-sub">
          <button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} aria-pressed={mine} onClick={onMine}>{mine ? <><IconCheck size={15} />내 대회</> : "내 대회로 정하기"}</button>
          <A className={buttonClass({ variant: "secondary", size: "sm" })} href={`/races/${race.id}/`}>상세 보기<IconChevronRight size={15} /></A>
        </div>
        {mine && <A className={buttonClass({ variant: "secondary", size: "sm", block: true })} href={raceProgramHref({ id: race.id, groups: race.distances.map((item) => item.group) })}>이 대회로 프로그램 짜기<IconChevronRight size={15} /></A>}
      </div>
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
