"use client";
// 서버 창구가 붙는 빌드인가(진짜 로그인) — 아주 작은 조각(대개편 0-B). 알림 종·회원 문처럼 모든 쪽에 실리는 곳은
// 모임 화면 코드(live.tsx·live-source·parts → 정모 예시·장소 목록)를 끌고 오지 않게 이 파일만 부른다.
import { useEffect, useState } from "react";
import { getLiveDb, type LiveDb } from "@/lib/live";

/** 확인 중이면 undefined, 서버가 없는 빌드면 null. */
export function useLiveDb(): LiveDb | null | undefined {
  const [db, setDb] = useState<LiveDb | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void getLiveDb().then((value) => { if (alive) setDb(value); });
    return () => { alive = false; };
  }, []);
  return db;
}
