"use client";
// 동네 칩(⑲ 62-1 · 62-2 · 판 Top) — 머리줄 알약 · 첫 화면 카드 · 설정이 같은 글을 쓴다.
//   내 동네      [핀 구로구]
//   지금 위치    [◎ 해운대구]  (이 탭에서 "여기로 보기"를 눌렀을 때만 — 내 동네는 그대로)
//   동네 없음    [핀 동네 설정] (코랄 테두리)
// 누르면 동네 고르기 3판. 그리고 알약 아래 띠 하나(RegionNotice):
//   처음 온 사람(허락이 이미 있어 조용히 찾음) "서울 구로구 구로동 · [맞아요] [바꾸기]" — 이 탭에서 한 번
//   여행 · 출장(고정한 구 ≠ 지금 구) "지금 부산 해운대구 · 여기로 보기" / 보는 중이면 [내 동네로]
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { fullName, shortName, useWhere, type Where } from "@/lib/here";
import { autoLocateOnce, setHome, setView } from "@/lib/region-store";
import { IconChevronRight, IconClose, IconPin } from "../icons";
import { openOverlay } from "../shell/overlay-bus";
import { IconLocate } from "./RegionPicker";
import "./region.css";

export type ChipMode = "home" | "here" | "none";

/** 칩 글자와 꼴. */
export function chipOf(where: Where): { mode: ChipMode; label: string } {
  if (!where.shown) return { mode: "none", label: where.view === "nation" ? "전국" : "동네 설정" };
  return { mode: where.fromHere && where.home ? "here" : "home", label: shortName(where.shown) ?? where.shown.region.city };
}

export function ChipIcon({ mode, size = 16 }: { mode: ChipMode; size?: number }) {
  return mode === "here" ? <IconLocate size={size} /> : <IconPin size={size} />;
}

/** 첫 화면 카드 · 설정에 쓰는 칩(머리줄 알약과 같은 글). */
export function RegionChip({ className = "" }: { className?: string }) {
  const where = useWhere();
  const chip = chipOf(where);
  return (
    <button type="button" className={`rg-pill ${className}`} data-mode={chip.mode} onClick={() => openOverlay("region")} aria-label={chip.mode === "none" ? "동네 설정" : `${fullName(where.shown)}. 동네 바꾸기`}>
      <ChipIcon mode={chip.mode} /><span>{chip.label}</span>
    </button>
  );
}

// 처음 확인 띠는 이 탭에서 한 번.
const ASKED_KEY = "robom:loc:asked";
let askedMemory = false;
const readAsked = () => { try { return window.sessionStorage.getItem(ASKED_KEY) === "1" || askedMemory; } catch { return askedMemory; } };
function markAsked() {
  askedMemory = true;
  try { window.sessionStorage.setItem(ASKED_KEY, "1"); } catch { /* 메모리에만 */ }
  window.dispatchEvent(new Event("robom:loc"));
}
const subscribeAsked = (onChange: () => void) => { window.addEventListener("robom:loc", onChange); return () => window.removeEventListener("robom:loc", onChange); };

/** 알약 아래 띠 하나(처음 확인 · 여행 칩 · 내 동네로). 셸의 알약(RegionPill)이 그린다. 화면이 열릴 때 위치를 묻지 않는다(허락이 이미 있을 때만 조용히 한 번). */
export function RegionNotice() {
  const where = useWhere();
  const asked = useSyncExternalStore(subscribeAsked, readAsked, () => true);
  const [mounted, setMounted] = useState(false);
  const [hideAway, setHideAway] = useState<string | null>(null);
  useEffect(() => { setMounted(true); void autoLocateOnce(); }, []);
  if (!mounted) return null;

  let body: ReactNode = null;
  if (!where.home && where.here && where.view !== "nation" && !asked) {
    const here = where.here;
    body = (
      <div className="rg-note" data-kind="first" role="status">
        <IconLocate size={18} />
        <span className="rg-note-t">{fullName(here)}</span>
        <button type="button" className="rg-note-yes" onClick={() => { setHome(here.region.key, here.dong); markAsked(); }}>맞아요</button>
        <button type="button" className="rg-note-btn" onClick={() => { markAsked(); openOverlay("region"); }}>바꾸기</button>
        <button type="button" className="rg-note-x" aria-label="닫기" onClick={markAsked}><IconClose size={16} /></button>
      </div>
    );
  } else if (where.away && where.here && where.view === "here") {
    body = (
      <div className="rg-note" data-kind="back">
        <button type="button" className="rg-note-go" onClick={() => setView("home")}><IconPin size={18} />내 동네로 · {shortName(where.home)}</button>
      </div>
    );
  } else if (where.away && where.here && where.view === "home" && hideAway !== where.here.region.key) {
    const here = where.here;
    body = (
      <div className="rg-note" data-kind="away">
        <button type="button" className="rg-note-go" onClick={() => setView("here")}><IconLocate size={18} /><span>지금 <b>{here.region.label}</b></span><em>여기로 보기<IconChevronRight size={16} /></em></button>
        <button type="button" className="rg-note-x" aria-label="닫기" onClick={() => setHideAway(here.region.key)}><IconClose size={16} /></button>
      </div>
    );
  }
  return body ? createPortal(body, document.body) : null;
}
