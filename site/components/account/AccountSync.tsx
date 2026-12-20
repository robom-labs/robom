"use client";
// 같은 아이디로 이어 보기를 켜는 작은 부품(그리는 것 없음). 손님이면 아무 묶음도 받지 않아요.
// 방침 시행일(lib/live/server-save SERVER_SAVE_ON · SAME_ID_ON) 전에는 서버가 운영자로 확인한 본인 계정만 켜져요. 다른 회원은 지금처럼 이 기기에만.
import { useEffect } from "react";
import { useSession } from "@/lib/auth/session";
import { SAME_ID_ON, SERVER_SAVE_ON, setOperatorSave } from "@/lib/live/server-save";

export default function AccountSync() {
  const session = useSession();
  const userId = session.status === "signed-in" ? session.user?.id ?? null : null;

  useEffect(() => {
    if (!userId) return;
    let stop: (() => void) | null = null;
    let gone = false;
    void (async () => {
      const { getLiveDb } = await import("@/lib/live/mode");
      const db = await getLiveDb();
      if (!db || gone) return;
      if (!SERVER_SAVE_ON || !SAME_ID_ON) {
        const { checkAdmin } = await import("@/lib/live/admin");
        const operator = await checkAdmin(db);
        if (gone || (!operator && !SERVER_SAVE_ON)) return;
        if (operator) setOperatorSave(true);
      }
      const { startAccountSync } = await import("./sync-run");
      if (!gone) stop = startAccountSync(db, userId);
    })().catch(() => { /* 못 켜도 이 기기 것은 그대로 */ });
    return () => {
      gone = true;
      stop?.();
      setOperatorSave(false);
    };
  }, [userId]);

  return null;
}
