"use client";
// 위치 한 창구(v2 ⑥-1 · 규칙 5): 화면은 이 훅 하나만 쓴다. 위치를 묻는 곳은 lib/region-store 의 findMyRegion 뿐이고,
// 이 훅은 그 상태(동네·현재 위치)와 이 창에서 찾은 점(30분 · 약 100m)을 한 번에 돌려준다.
// - 쪽이 열릴 때 절대 묻지 않는다. locate() 는 사람이 버튼을 눌렀을 때만 부른다.
// - 같은 창에서 한 번 찾았으면(30분 안) 다른 화면의 locate() 도 묻지 않고 같은 점을 돌려준다. 거절했으면 다시 조르지 않는다.
// - 탭을 닫으면 잊는다(sessionStorage). 로그아웃하면 지운다(S9 forgetThisBrowser).
//
// 쓰는 법:
//   const here = useHere();
//   <button onClick={() => void here.locate()}>내 위치</button>
//   here.point  → { lat, lng } | null   (현재 위치를 쓰는 중일 때만)
//   here.status → "idle" | "asking" | "on" | "off" | "denied" | "far" | "error" | "unsupported"
//   "다시 찾기"처럼 새로 물어야 할 때만 here.locate({ fresh: true })
import { useSyncExternalStore } from "react";
import { findRegion, type Region } from "@/data/regions";
import { findMyRegion, readHere, readLocation, subscribeLocation, type FindResult, type HerePoint, type LocStatus } from "@/lib/region-store";

export type { FindResult, HerePoint, LocStatus };

export type Here = {
  /** 현재 위치 상태(동네 고르기 알약과 같은 값). */
  status: LocStatus;
  /** 이 창에서 찾은 점(소수 셋째 자리 ≈ 100m). 현재 위치를 쓰는 중이고 30분 안일 때만, 아니면 null. */
  point: HerePoint | null;
  /** 현재 위치가 든 시·군·구(쓰는 중일 때만). */
  region: Region | null;
  /** 사람이 눌렀을 때만. 기억이 있으면 묻지 않는다. fresh = 기억을 건너뛰고 새로 묻기("다시 찾기"). */
  locate: (options?: { fresh?: boolean }) => Promise<FindResult>;
};

const locate = (options?: { fresh?: boolean }) => findMyRegion(options);
const SERVER: Here = { status: "idle", point: null, region: null, locate };

let last: Here = SERVER;
let lastKey = "";

function snapshot(): Here {
  const loc = readLocation();
  const saved = loc.status === "on" ? readHere() : null;
  const point = saved?.mode === "found" && saved.key === loc.key ? { lat: saved.lat, lng: saved.lng } : null;
  const key = `${loc.status}|${loc.key ?? ""}|${point ? `${point.lat},${point.lng}` : ""}`;
  if (key !== lastKey) {
    lastKey = key;
    last = { status: loc.status, point, region: loc.status === "on" && loc.key ? findRegion(loc.key) ?? null : null, locate };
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
