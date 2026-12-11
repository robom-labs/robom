"use client";
// 앱 → 웹 기록 넘기기를 다는 작은 부품(그리는 것 없음). 로봄 앱 웹 화면(UA 에 RobomApp/)일 때만 묶음을 불러 window.robomAppRecords 를 열어요.
import { useEffect } from "react";

export default function AppRecordsInbox() {
  useEffect(() => {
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
  return null;
}
