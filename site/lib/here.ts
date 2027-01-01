"use client";
// 위치 한 창구(v2 ⑥-1 · ⑲ 62-1 · 62-A ③): 화면은 이 파일의 훅만 쓴다. 위치를 묻는 곳은 lib/region-store 의 findMyRegion 뿐.
//   useHere()       지금 위치(이 탭 · 30분 · 기기가 잰 그대로의 점 · 구 · 동 · 옆 동) + locate()
//   useWhere()      내 동네(고정) · 지금 위치 · 이 탭의 보기 · 여행 칩이 필요한지(고정한 구 ≠ 지금 구)
//   useBasePoint()  "가까운 순"의 기준점 4단: ① 지금 위치로 보는 중이면 그 점 ② 내 동네의 동 가운데 점 ③ 시·군·구 가운데 점 ④ 없음(null)
// - 쪽이 열릴 때 묻지 않는다. locate() 는 사람이 버튼을 눌렀을 때만(허락이 이미 있을 때의 조용한 한 번은 autoLocateOnce).
// - 기준점의 좌표는 이 브라우저 안에서만 쓴다. 서버 호출 · 주소 · 저장 열쇠에 넣지 않는다.
//
// 쓰는 법:
//   const base = useBasePoint();            // { lat, lng, level, key } | null
//   list.sort((a, b) => km(base, a) - km(base, b))
import { useEffect, useSyncExternalStore } from "react";
import { findRegion, type Region } from "@/data/regions";
import { dongCenter, guOfDong, loadDongShapes, subscribeDongData, type DongPick } from "@/lib/dong-data";
import { findMyRegion, readHere, readHerePoint, readHome, readLocation, readRegionView, subscribeLocation, type FindResult, type HerePoint, type LocStatus, type RegionView } from "@/lib/region-store";

export type { DongPick, FindResult, HerePoint, LocStatus, RegionView };

export type Here = {
  /** 현재 위치 상태(동네 고르기 알약과 같은 값). */
  status: LocStatus;
  /** 이 화면에서 잰 점 그대로(새로 고친 뒤에는 약 100m 로 줄인 점, acc 100). 현재 위치를 쓰는 중이고 30분 안일 때만, 아니면 null. */
  point: HerePoint | null;
  /** 현재 위치가 든 시·군·구(쓰는 중일 때만). */
  region: Region | null;
  /** 현재 위치가 든 동(동 자료가 있을 때만). */
  dong: DongPick | null;
  /** 같은 구의 옆 동(가까운 순, 많아야 4). */
  near: readonly DongPick[];
  /** 사람이 눌렀을 때만. 기억이 있으면 묻지 않는다. fresh = 기억을 건너뛰고 새로 묻기("다시 찾기"). */
  locate: (options?: { fresh?: boolean }) => Promise<FindResult>;
};

const locate = (options?: { fresh?: boolean }) => findMyRegion(options);
const NO_NEAR: readonly DongPick[] = [];
const SERVER: Here = { status: "idle", point: null, region: null, dong: null, near: NO_NEAR, locate };

let last: Here = SERVER;
let lastKey = "";

function snapshot(): Here {
  const loc = readLocation();
  const saved = loc.status === "on" ? readHere() : null;
  const found = saved?.mode === "found" && saved.key === loc.key ? saved : null;
  const point = found ? readHerePoint() : null;
  const key = `${loc.status}|${loc.key ?? ""}|${found && point ? `${point.lat},${point.lng},${point.acc}|${found.dong?.id ?? ""}|${found.near.map((d) => d.id).join(",")}` : ""}`;
  if (key !== lastKey) {
    lastKey = key;
    last = {
      status: loc.status,
      point,
      region: loc.status === "on" && loc.key ? findRegion(loc.key) ?? null : null,
      dong: found?.dong ?? null,
      near: found?.near.length ? found.near : NO_NEAR,
      locate,
    };
  }
  return last;
}

/** 훅 밖(이벤트 처리기·시험)에서 지금 값 한 번 읽기. 묻지 않는다. */
export function readHereNow(): Here {
  return typeof window === "undefined" ? SERVER : snapshot();
}

/** 위치 한 창구. 서버 렌더·첫 렌더는 idle(묻지 않음). */
export function useHere(): Here {
  return useSyncExternalStore(subscribeLocation, snapshot, () => SERVER);
}

// ── 내 동네 · 지금 위치 · 이 탭의 보기 ──
export type Place = { region: Region; dong: DongPick | null };
export type Where = {
  /** 이 탭의 보기(home = 내 동네 · here = 지금 위치로 보는 중 · nation = 전국으로 보기). */
  view: RegionView;
  /** 고정한 내 동네(없으면 null). */
  home: Place | null;
  /** 이 탭에서 찾은 지금 위치(30분 안 · 없으면 null). */
  here: Place | null;
  /** 지금 보이는 곳(전국이면 null). */
  shown: Place | null;
  /** 보이는 곳이 지금 위치에서 왔는가(여행 중 "여기로 보기" · 아직 내 동네가 없는 사람). */
  fromHere: boolean;
  /** 고정한 구와 지금 있는 구가 다름 → 여행 칩 하나. */
  away: boolean;
};

const SERVER_WHERE: Where = { view: "home", home: null, here: null, shown: null, fromHere: false, away: false };
let lastWhere: Where = SERVER_WHERE;
let lastWhereKey = "";

function whereSnapshot(): Where {
  const view = readRegionView();
  const homeRaw = readHome();
  const now = snapshot();
  const home: Place | null = homeRaw ? { region: homeRaw.region, dong: homeRaw.dong } : null;
  const here: Place | null = now.status === "on" && now.region ? { region: now.region, dong: now.dong } : null;
  const fromHere = view !== "nation" && Boolean(here) && (view === "here" || !home);
  const shown = view === "nation" ? null : fromHere ? here : home;
  const away = Boolean(home && here && home.region.key !== here.region.key);
  const key = [view, home?.region.key, home?.dong?.id, here?.region.key, here?.dong?.id, fromHere, away].join("|");
  if (key !== lastWhereKey) {
    lastWhereKey = key;
    lastWhere = { view, home, here, shown, fromHere, away };
  }
  return lastWhere;
}

export function readWhereNow(): Where {
  return typeof window === "undefined" ? SERVER_WHERE : whereSnapshot();
}

/** 내 동네 · 지금 위치 · 보기 한 번에. */
export function useWhere(): Where {
  return useSyncExternalStore(subscribeLocation, whereSnapshot, () => SERVER_WHERE);
}

/** 알약 · 칩에 쓰는 짧은 이름: 구 이름(시 안의 구를 알면 "분당구"). */
export function shortName(place: Place | null) {
  if (!place) return null;
  return (place.dong && guOfDong(place.region.key, place.dong.id)) || place.region.city;
}

/** 오늘 카드 · 확인 카드의 긴 이름: "서울 구로구 구로동"(동을 모르면 "서울 구로구"). */
export function fullName(place: Place | null) {
  if (!place) return null;
  return place.dong ? `${place.region.label} ${place.dong.name}` : place.region.label;
}

// ── 기준점 4단(§62-A ③) ──
export type BaseLevel = "here" | "dong" | "region";
export type BasePoint = { lat: number; lng: number; level: BaseLevel; key: string };

let lastBase: BasePoint | null = null;
let lastBaseKey = "";

/** 기준점 계산(구독 없이). 동 가운데 점은 받아 둔 동 자료에서만 — 없으면 시·군·구 가운데 점. */
export function basePointOf(where: Where, point: HerePoint | null): BasePoint | null {
  if (!where.shown) return null;
  const { region, dong } = where.shown;
  if (where.fromHere && point) return { lat: point.lat, lng: point.lng, level: "here", key: region.key };
  const center = dong ? dongCenter(region.key, dong.id) : null;
  if (center) return { ...center, level: "dong", key: region.key };
  return { lat: region.lat, lng: region.lng, level: "region", key: region.key };
}

function baseSnapshot(): BasePoint | null {
  const base = basePointOf(whereSnapshot(), snapshot().point);
  const key = base ? `${base.level}|${base.key}|${base.lat},${base.lng}` : "";
  if (key !== lastBaseKey) { lastBaseKey = key; lastBase = base; }
  return lastBase;
}

function subscribeBase(onChange: () => void) {
  const off = subscribeLocation(onChange);
  const offDong = subscribeDongData(onChange);
  return () => { off(); offDong(); };
}

/** "가까운 순"의 기준점(대회 · 러닝 코스 · 정모 · 찾기가 같이 씀). 없으면 null(날짜순 · 가나다). */
export function useBasePoint(): BasePoint | null {
  const base = useSyncExternalStore(subscribeBase, baseSnapshot, () => null);
  const where = useWhere();
  const dongKey = where.shown?.dong && !where.fromHere ? where.shown.region.key : null;
  // 내 동네의 동 가운데 점: 그 구의 동 파일 하나(주소에 동네 코드만)를 이 쪽에서 처음 쓸 때 받는다. 없으면 시·군·구 가운데 점 그대로.
  useEffect(() => { if (dongKey) void loadDongShapes(dongKey); }, [dongKey]);
  return base;
}
