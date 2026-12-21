"use client";
// 동네 고르기 3판(⑲ 62-3 · 판 Locate) — 창 없이 몸통만. 동네 고르기 창(RegionSheet) · 가입 2단계 · 오늘(동네가 없을 때 첫 칸)이 같이 쓴다.
//   ① 확인 카드(위치를 알 때): "서울 구로구 구로동 · 현재 위치가 맞나요?" [아니에요] [맞아요] — [맞아요] 한 번이면 끝.
//   ② 근처 칩: 같은 구의 옆 동(폰 3 · PC 4) — GPS 가 옆 동으로 잡혔을 때 한 번에.
//   ③ 찾기 칸(늘 보임): 대구 → 구·군 / 대구 중구 → 동 / 구로 · 남산 · ㄱㄹ (region-model.searchPlaces).
//   ④ 위치를 모를 때: [현재 위치로 찾기](누를 때만 물음) + 찾기 칸 + 시·도 칩(서울 · 경기 · 그 외).
// 확인 카드의 작은 동 모양(DongShape)은 받아 둔 경계만 — 지도 · 새 요청 0.
// 위치는 useHere 한 창구. 동 목록은 찾기 칸을 처음 누를 때만 받는다(열 때 받는 파일 0). 설명 글 없음.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { findRegion, type SidoName } from "@/data/regions";
import { dongListStatus, loadDongList, peekDongList, subscribeDongData, type DongPick } from "@/lib/dong-data";
import { locAutoServerSnapshot, locAutoSnapshot, subscribeLocAuto } from "@/lib/loc-auto-site";
import { fullName, useHere, useWhere } from "@/lib/here";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { DongShape } from "./DongShape";
import { IconCheck, IconChevronDown, IconChevronRight, IconClose, IconPin, IconSearch } from "../icons";
import { FIRST_SIDO, OTHER_SIDO, PAGE, SEARCH_MIN, fillFor, kmText, mark, searchPlaces, sortSido, tagOf, type Point, type Row } from "./region-model";
import "./region.css";

export type RegionChoice = { key: string; dong: DongPick | null };

/** 지금 위치 표시(동그라미 안 점). */
export function IconLocate({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </svg>
  );
}

const SAY: Partial<Record<string, string>> = {
  far: "국내에서만 찾을 수 있어요",
  error: "위치를 못 찾았어요",
};

/** 위치가 막혔을 때 켜는 법(눌렀을 때만). */
function AllowHelp() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="rg-link" aria-expanded={open} onClick={() => setOpen((now) => !now)}>켜는 법</button>
      {open && (
        <ul className="rg-steps">
          <li><b>아이폰 사파리</b> 주소창 <b>가가</b> › 웹 사이트 설정 › 위치 › 허용</li>
          <li><b>크롬·삼성 인터넷</b> 주소창 자물쇠 › 권한 › 위치 › 허용</li>
        </ul>
      )}
    </>
  );
}

type ListState = ReturnType<typeof dongListStatus>;
// 스위치 loc.auto 가 꺼져 있으면(기본) 동 목록을 받지 않고 시·군·구까지만 찾는다.
const askList = () => { if (locAutoSnapshot()) void loadDongList(); };

/** 동 목록 상태(찾기 칸을 누를 때 받기 시작). 꺼짐이면 "none"(구까지만). */
function useDongList() {
  const on = useSyncExternalStore(subscribeLocAuto, locAutoSnapshot, locAutoServerSnapshot);
  const loaded = useSyncExternalStore(subscribeDongData, dongListStatus, () => "idle" as ListState);
  const state: ListState = on ? loaded : "none";
  return { state, list: state === "ready" ? peekDongList() : null };
}

function Hit({ parts }: { parts: [string, string, string] }) {
  return <>{parts[0]}{parts[1] && <mark>{parts[1]}</mark>}{parts[2]}</>;
}

function RowButton({ row, query, pressed, goesOn, onClick }: { row: Row; query: string; pressed: boolean; goesOn: boolean; onClick: () => void }) {
  let main: ReactNode;
  let sub: ReactNode = null;
  if (row.kind === "all") main = <>{row.region.city} 전체 <small>{row.region.sido === "세종" ? "" : row.region.sido}</small></>;
  else if (row.kind === "gu") {
    main = <Hit parts={mark(row.region.label, query)} />;
    sub = row.via ? <small>{row.via}</small> : null;
  } else {
    main = <Hit parts={mark(row.dong.name, query)} />;
    sub = <small>{row.region.sido} {row.dong.gu}</small>;
  }
  const km = row.kind === "all" ? null : row.km;
  return (
    <button type="button" className="rg-row" data-kind={row.kind} aria-pressed={pressed || undefined} onClick={onClick}>
      <span className="rg-tag" aria-hidden="true">{tagOf(row)}</span>
      <span className="rg-name"><b>{main}</b>{sub}</span>
      {km !== null && <span className="rg-km num">{kmText(km)}<small>km</small></span>}
      {pressed ? <IconCheck size={18} /> : goesOn ? <IconChevronRight size={18} /> : null}
    </button>
  );
}

export function RegionPicker({ onPick, value = null, variant = "full", findButton = true, className }: {
  onPick: (choice: RegionChoice) => void;
  /** 골라 둔 것(가입 단계처럼 부르는 쪽이 들고 있을 때) — 그 줄 · 칩이 눌린 채로. */
  value?: RegionChoice | null;
  /** full = 창 · 가입, first = 오늘의 첫 칸([현재 위치로 찾기] + 찾기 칸만), sheet = 동네 바꾸기 시트(시안 TodayA: 찾기 칸 · 내 동네와 이웃 동 · 맨 아래 [현재 위치로]). */
  variant?: "full" | "first" | "sheet";
  /** false = [현재 위치로 찾기]를 부르는 쪽이 따로 둠(가입: "내 위치 확인하기"). 찾으면 확인 카드는 그대로 나옴. */
  findButton?: boolean;
  className?: string;
}) {
  const here = useHere();
  const where = useWhere();
  const dongs = useDongList();
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [more, setMore] = useState(false);
  const [noCard, setNoCard] = useState(false);
  const [otherSido, setOtherSido] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // 한글 조합 중인 글자도 바로 · 80ms 모아 찾기. 타이머는 찾을 글자만 맞춘다(같으면 다시 그리지 않음).
  // "더 보기"를 접는 것은 사람이 글자를 바꿀 때(onChange · fill)만 — 타이머가 접으면 시·도 칩 바로 뒤 [더 보기]가 80ms 뒤 풀려 줄이 사라짐.
  useEffect(() => {
    const id = window.setTimeout(() => setTerm(query), 80);
    return () => window.clearTimeout(id);
  }, [query]);

  const located = here.status === "on" && here.region ? here.region : null;
  const from: Point | null = here.point ?? (where.shown ? where.shown.region : null);
  const result = searchPlaces(term, dongs.list, from);
  const searching = [...term.replace(/\s+/g, "")].length >= SEARCH_MIN;
  const rows = more ? result.rows : result.rows.slice(0, PAGE);
  const hidden = result.rows.length - rows.length;
  const nextName = hidden > 0 ? result.rows[PAGE] : null;

  const focusSearch = () => { input.current?.focus(); askList(); };
  const fill = (text: string) => { setQuery(text); setTerm(text); setMore(false); focusSearch(); };
  const choose = (row: Row) => {
    if (row.kind === "dong") { onPick({ key: row.region.key, dong: { id: row.dong.id, name: row.dong.name } }); return; }
    if (row.kind === "all" || dongs.state === "none") { onPick({ key: row.region.key, dong: null }); return; }
    fill(fillFor(row.region));
  };
  const isValue = (key: string, dongId: string | null) => Boolean(value && value.key === key && (value.dong?.id ?? null) === dongId);

  const canLocate = findButton && WEB_LOCATE_ENABLED && here.status !== "unsupported";
  const asking = here.status === "asking";
  const find = (fresh?: boolean) => { setNoCard(false); void here.locate({ fresh }); };
  const card = located && !noCard ? { region: located, dong: here.dong } : null;
  const sheet = variant === "sheet";
  // 시트: 내 동네 + 같은 구에서 가까운 동 둘(시안 TodayA 「성산동 ✓ · 망원동 · 합정동」). 동 목록이 없으면 내 동네 하나.
  const home = where.home;
  const homeDong = home?.dong && dongs.list ? dongs.list.find((dong) => dong.id === home.dong?.id) ?? null : null;
  const mine = sheet && home ? [
    { key: home.region.key, dong: home.dong, name: home.dong?.name ?? home.region.label },
    ...(homeDong && dongs.list ? dongs.list.filter((dong) => dong.key === home.region.key && dong.id !== homeDong.id)
      .sort((a, b) => Math.hypot(a.lat - homeDong.lat, a.lng - homeDong.lng) - Math.hypot(b.lat - homeDong.lat, b.lng - homeDong.lng))
      .slice(0, 2).map((dong) => ({ key: dong.key, dong: { id: dong.id, name: dong.name }, name: dong.name })) : []),
  ] : [];
  // 가까운 동 두 곳은 내 동(洞)을 고정한 사람에게만 필요하다 → 그때만 동 목록을 받는다(처음 여는 사람은 받는 파일 0).
  const homeDongId = home?.dong?.id;
  useEffect(() => { if (sheet && homeDongId) askList(); }, [sheet, homeDongId]);

  return (
    <div className={`rg rg--${variant}${className ? ` ${className}` : ""}`}>
      {card ? (
        <section className="rg-card" aria-label="현재 위치">
          <div className="rg-card-top">
            <div className="rg-card-text">
              <p className="rg-card-name"><IconLocate size={18} /><span>{card.region.label}{card.dong && <> <b>{card.dong.name}</b></>}</span></p>
              <p className="rg-card-q">현재 위치가 맞나요?</p>
            </div>
            <DongShape regionKey={card.region.key} dongId={card.dong?.id ?? null} at={here.point} />
          </div>
          <div className="rg-card-acts">
            <button type="button" className="rg-no" onClick={() => { setNoCard(true); focusSearch(); }}>아니에요</button>
            <button type="button" className="rg-yes" aria-pressed={isValue(card.region.key, card.dong?.id ?? null) || undefined} onClick={() => onPick({ key: card.region.key, dong: card.dong })}><IconCheck size={20} />맞아요</button>
          </div>
        </section>
      ) : canLocate && !sheet && (

        here.status === "denied" ? (
          <div className="rg-loc" data-state="denied" role="status">
            <span className="rg-loc-off"><IconLocate size={16} />위치 꺼짐</span>
            <AllowHelp />
            <button type="button" className="rg-link" onClick={() => find(true)}>다시 해 보기</button>
          </div>
        ) : (
          <div className="rg-loc" data-state={here.status}>
            <button type="button" className="rg-find" onClick={() => find(located ? true : undefined)} disabled={asking} aria-busy={asking || undefined}><IconLocate size={20} />{asking ? "위치 찾는 중" : "현재 위치로 찾기"}</button>
            {SAY[here.status] && <span className="rg-say" role="status">{SAY[here.status]}</span>}
          </div>
        )
      )}

      {card && here.near.length > 0 && (
        <div className="rg-near" role="group" aria-label="근처 동">
          <span className="rg-cap" aria-hidden="true">근처</span>
          {here.near.map((dong) => (
            <button key={dong.id} type="button" className="rg-chip" aria-pressed={isValue(card.region.key, dong.id) || undefined} onClick={() => onPick({ key: card.region.key, dong })}>{dong.name}</button>
          ))}
        </div>
      )}

      <label className="rg-search">
        <IconSearch size={18} />
        <span className="sr-only">구 · 동 찾기</span>
        <input ref={input} type="search" value={query} placeholder="구 · 동 이름" autoComplete="off" enterKeyHint="search"
          onFocus={askList} onChange={(event) => { askList(); setQuery(event.target.value); setMore(false); }}
          onKeyDown={(event) => { if (event.key === "Enter" && result.rows[0]) { event.preventDefault(); choose(result.rows[0]); } }} />
        {query && <button type="button" className="rg-clear" aria-label="찾기 지우기" onClick={() => fill("")}><IconClose size={16} /></button>}
      </label>

      {searching ? (
        <div className="rg-rows" role="group" aria-label="찾은 동네" aria-live="polite">
          {rows.length ? rows.map((row) => (
            <RowButton key={row.kind === "dong" ? row.dong.id : `${row.kind}:${row.region.key}`} row={row} query={row.kind === "dong" ? term.trim().split(/\s+/).pop() ?? term : term}
              pressed={row.kind === "dong" ? isValue(row.region.key, row.dong.id) : row.kind === "all" ? isValue(row.region.key, null) : false}
              goesOn={row.kind === "gu" && dongs.state !== "none"} onClick={() => choose(row)} />
          )) : <p className="rg-none">찾는 동네가 없어요</p>}
          {nextName && <button type="button" className="rg-more" onClick={() => setMore(true)}>더 보기 · {nextName.kind === "dong" ? nextName.dong.name : nextName.region.city}<IconChevronDown size={16} /></button>}
        </div>
      ) : null}

      {sheet && !searching && mine.length > 0 && (
        <ul className="rg-mine" aria-label="내 동네">
          {mine.map((item) => {
            const on = isValue(item.key, item.dong?.id ?? null);
            return (
              <li key={item.dong?.id ?? item.key}>
                <button type="button" aria-pressed={on || undefined} onClick={() => onPick({ key: item.key, dong: item.dong ?? null })}>
                  <IconPin size={18} /><span>{item.name}</span>{on && <IconCheck size={18} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {(variant === "full" || (sheet && mine.length === 0)) && !card && (!searching || rows.length === 0) && (
        <div className="rg-sido" role="group" aria-label="시·도에서 고르기">
          {[...FIRST_SIDO, ...(otherSido ? sortSido(OTHER_SIDO, from) : [])].map((name: SidoName) => (
            <button key={name} type="button" className="rg-chip" onClick={() => fill(`${name} `)}>{name}</button>
          ))}
          {!otherSido && <button type="button" className="rg-chip" aria-expanded={false} onClick={() => setOtherSido(true)}>그 외<IconChevronDown size={16} /></button>}
        </div>
      )}

      {sheet && canLocate && !card && (
        here.status === "denied" ? (
          <div className="rg-loc" data-state="denied" role="status">
            <span className="rg-loc-off"><IconLocate size={16} />위치 꺼짐</span>
            <AllowHelp />
            <button type="button" className="rg-link" onClick={() => find(true)}>다시 해 보기</button>
          </div>
        ) : (
          <div className="rg-loc rg-loc--end" data-state={here.status}>
            <button type="button" className="rg-find" onClick={() => find(located ? true : undefined)} disabled={asking} aria-busy={asking || undefined}><IconLocate size={20} />{asking ? "위치 찾는 중" : "현재 위치로"}</button>
            {SAY[here.status] && <span className="rg-say" role="status">{SAY[here.status]}</span>}
          </div>
        )
      )}
    </div>
  );
}

/** 짧은 이름 한 줄(가입 단계 제목 옆 · 설정 값): "서울 구로구 구로동". */
export function choiceName(choice: RegionChoice | null) {
  const region = choice ? findRegion(choice.key) : null;
  return region ? fullName({ region, dong: choice?.dong ?? null }) : null;
}
