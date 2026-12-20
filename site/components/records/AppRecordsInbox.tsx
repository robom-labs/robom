"use client";
// 앱 → 웹 기록 넘기기를 다는 작은 부품(그리는 것 없음). 로봄 앱 웹 화면(UA 에 RobomApp/)일 때만 묶음을 불러 window.robomAppRecords 를 열어요.
// 로그인한 회원이면 받은 앱 기록(타이머 · 워치)의 요약을 계정에도 올려요(lib/records/app-upload.ts — 조용히, 실패하면 기기에 남김).
// 단, 새 서버 저장 스위치(lib/live/server-save.ts)가 켜진 뒤에만. 그 전엔 기기에만 두어요.
import { useEffect } from "react";
import { useServerSave } from "@/components/account/use-server-save";
import { useSession } from "@/lib/auth/session";

const inApp = () => /\bRobomApp\/\d/.test(window.navigator.userAgent);

export default function AppRecordsInbox() {
  const session = useSession();
  const saving = useServerSave();
  const userId = session.status === "signed-in" ? session.user?.id ?? null : null;

  useEffect(() => {
    // 받기 묶음은 이 UA 검사 뒤에만 불러요(tests/app-records-mount 가 이 줄을 그대로 봐요).
    if (!/\bRobomApp\/\d/.test(window.navigator.userAgent)) return;
    let close: (() => void) | null = null;
    let gone = false;
    void import("@/lib/records/app-inbox")
      .then(({ installAppRecords }) => {
        const done = installAppRecords({ win: window as unknown as Parameters<typeof installAppRecords>[0]["win"] });
        if (gone) done();
        else close = done;
      })
      .catch(() => { /* 못 열어도 화면은 그대로 */ });
    return () => {
      gone = true;
      close?.();
    };
  }, []);

  // 회원만: 처음 한 번 + 기기 기록이 바뀔 때마다(앱이 새 기록을 넘겼을 때) 올려 봐요. 오류는 화면에 띄우지 않아요.
  // 새 서버 저장 스위치가 꺼져 있으면(시행일 전) 서버 쪽은 아예 열지 않아요 — 기록은 기기에만.
  useEffect(() => {
    if (!saving || !userId || !inApp()) return;
    let stop: (() => void) | null = null;
    let gone = false;
    void Promise.all([import("@/lib/records/app-upload"), import("@/lib/records/quick"), import("@/lib/live")])
      .then(async ([{ makeAppUploader }, { subscribeLog }, { getLiveDb }]) => {
        const db = await getLiveDb();
        if (gone || !db) return;
        const uploader = makeAppUploader();
        const run = () => { void uploader.pass({ db, userId }); };
        stop = subscribeLog(run);
        run();
      })
      .catch(() => { /* 못 올려도 기기 기록은 그대로 */ });
    return () => {
      gone = true;
      stop?.();
    };
  }, [saving, userId]);

  return null;
}
