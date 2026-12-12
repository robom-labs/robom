"use client";
// 동네 칩(⑲ 62-1 · 62-2 · 판 Top) — 머리줄 알약 · 첫 화면 카드 · 설정이 같은 글을 쓴다.
//   내 동네      [핀 구로구]
//   지금 위치    [◎ 해운대구]  (이 탭에서 "여기로 보기"를 눌렀을 때만 — 내 동네는 그대로)
//   동네 없음    [핀 동네 설정] (코랄 테두리)
// 누르면 동네 고르기 3판. 그리고 알약 아래 띠 하나(RegionNotice):
//   처음 온 사람(조용히 찾음 · 또는 눌러서 찾음) "서울 구로구 구로동 · [맞아요] [바꾸기] · 위치 약관" — 이 탭에서 한 번
//   스위치 loc.auto 켜짐 + 이 기기에 위치 약관 동의 기록 없음 → "[내 위치 쓰기] · 위치 약관"만(누르면 그때 기록하고 브라우저가 물음)
//   스위치 꺼짐(기본) = 예전 동작: 저절로 찾지 않고, 이 띠도 [내 위치 쓰기]를 보이지 않음.
//   여행 · 출장(고정한 구 ≠ 지금 구) "지금 부산 해운대구 · 여기로 보기" / 보는 중이면 [내 동네로]
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { fullName, shortName, useWhere, type Where } from "@/lib/here";
import { LOCATION_TERMS_HREF } from "@/lib/auth/consents";
import { LOC_AUTO_FLAG, locAutoCheck, locAutoServerSnapshot, locAutoSnapshot, subscribeLocAuto } from "@/lib/loc-auto-site";
import { acceptLocTerms, hasLocTerms } from "@/lib/loc-terms";
import { ASKED_KEY } from "@/lib/region-keys";
import { autoLocateOnce, findMyRegion, setHome, setView, useLocation } from "@/lib/region-store";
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

// 서버 스위치 loc.auto(feature_flags · 손님도 읽음)를 한 번 묻는다. 무거운 서버 창구는 이때만 불러온다. 못 물으면 꺼짐.
const askServer = async () => {
  const [{ getLiveDb }, { LIVE_TABLE }] = await Promise.all([import("@/lib/live/mode"), import("@/lib/live/api")]);
  const db = await getLiveDb();
  if (!db) return false;
  const { data, error } = await db.query<{ key: string; enabled: boolean }>(LIVE_TABLE.featureFlags, { select: "key,enabled", filters: [{ col: "key", op: "eq", value: LOC_AUTO_FLAG }], limit: 1 });
  return !error && (data ?? []).some((row) => row.key === LOC_AUTO_FLAG && row.enabled === true);
};

/** 위치 약관 링크(띠 안 작은 글자). */
function TermsLink() {
  return <a className="rg-note-terms" href={LOCATION_TERMS_HREF}>위치 약관</a>;
}

// 처음 확인 띠는 이 탭에서 한 번.
let askedMemory = false;
const readAsked = () => { try { return window.sessionStorage.getItem(ASKED_KEY) === "1" || askedMemory; } catch { return askedMemory; } };
function markAsked() {
  askedMemory = true;
  try { window.sessionStorage.setItem(ASKED_KEY, "1"); } catch { /* 메모리에만 */ }
  window.dispatchEvent(new Event("robom:loc"));
}
const subscribeAsked = (onChange: () => void) => { window.addEventListener("robom:loc", onChange); return () => window.removeEventListener("robom:loc", onChange); };

/** 알약 아래 띠 하나(처음 확인 · 위치 쓰기 · 여행 칩 · 내 동네로). 셸의 알약(RegionPill)이 그린다.
 *  화면이 열릴 때 위치를 묻지 않는다 — 스위치 켜짐 + 위치 약관 동의 기록 + 브라우저 허락이 다 있을 때만 조용히 한 번(autoLocateOnce). */
const noopSubscribe = () => () => {};

export function RegionNotice() {
  const where = useWhere();
  const asked = useSyncExternalStore(subscribeAsked, readAsked, () => true);
  const autoOn = useSyncExternalStore(subscribeLocAuto, locAutoSnapshot, locAutoServerSnapshot);
  const locState = useLocation();
  // 마운트 뒤에만 그린다(서버 렌더 · 첫 하이드레이션은 false) — effect 안 setState 대신 외부 저장소로 읽는다.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [hideAway, setHideAway] = useState<string | null>(null);
  useEffect(() => { locAutoCheck(askServer); }, []);
  useEffect(() => { if (autoOn) void autoLocateOnce(); }, [autoOn]);
  if (!mounted) return null;

  let body: ReactNode = null;
  if (autoOn && !hasLocTerms() && !where.here && locState.status === "idle" && where.view !== "nation" && !asked) {
    body = (
      <div className="rg-note" data-kind="terms" role="status">
        <button type="button" className="rg-note-yes" onClick={() => { acceptLocTerms(); markAsked(); void findMyRegion(); }}><IconLocate size={18} />내 위치 쓰기</button>
        <TermsLink />
        <button type="button" className="rg-note-x" aria-label="닫기" onClick={markAsked}><IconClose size={16} /></button>
      </div>
    );
  } else if (!where.home && where.here && where.view !== "nation" && !asked) {
    const here = where.here;
    body = (
      <div className="rg-note" data-kind="first" role="status">
        <IconLocate size={18} />
        <span className="rg-note-t">{fullName(here)}</span>
        <button type="button" className="rg-note-yes" onClick={() => { setHome(here.region.key, here.dong); markAsked(); }}>맞아요</button>
        <button type="button" className="rg-note-btn" onClick={() => { markAsked(); openOverlay("region"); }}>바꾸기</button>
        <TermsLink />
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
