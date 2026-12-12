"use client";
// 회원 수준 훅: 로그인한 회원일 때만 탭 하나에 한 번 sync_pull 을 불러 fit_level 만 메모리에 둬요(lib/fit/member-level).
// 기기 저장 칸 새로 없음 · 서버로 보내는 값 0. 손님 · 서버 없는 빌드 · 실패 = 입문(3).
import { useEffect, useState } from "react";
import { useLiveDb } from "@/components/meet/live-db";
import { useSession } from "@/lib/auth/session";
import type { FitLevel } from "@/lib/blocks/types";
import { memberLevel, pullFitLevel } from "@/lib/fit/member-level";

/** 이 탭에서 받은 값(회원 id 마다 한 번). 실패면 지워서 다음에 다시 불러요. */
let memo: { userId: string; level: Promise<FitLevel | null> } | null = null;

export function useMemberLevel(): FitLevel {
  const session = useSession();
  const db = useLiveDb();
  const userId = session.status === "signed-in" ? session.user?.id ?? null : null;
  const [got, setGot] = useState<{ userId: string; level: FitLevel | null } | null>(null);
  useEffect(() => {
    if (!userId || !db) return;
    let alive = true;
    if (!memo || memo.userId !== userId) {
      const mine = {
        userId,
        level: pullFitLevel(db).then((result) => {
          if (!result.ok && memo === mine) memo = null;
          return result.level;
        }, () => {
          if (memo === mine) memo = null;
          return null;
        }),
      };
      memo = mine;
    }
    void memo.level.then((level) => { if (alive) setGot({ userId, level }); });
    return () => { alive = false; };
  }, [userId, db]);
  const mine = !!userId && got?.userId === userId;
  return memberLevel(mine, mine ? { fit_level: got.level } : null);
}
