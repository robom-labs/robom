"use client";
// 로그아웃하면 이 기기의 기록과 훈련이 지워진다(lib/auth/session.ts PERSON_KEYS). 서버에 다 있지 않은 것이 남아 있을 때만, 나가기 전에 한 번 묻는다.
import { useState } from "react";
import { Button, Sheet } from "@/components/ui/ds";
import { saveState } from "@/lib/live/server-save";

/** 기록 · 날짜별 훈련 · 내 플랜. 세 곳 모두 날짜가 들어 있을 때만 무엇이 있는 것이다. */
const WORK_KEYS = ["robom:log:v1", "robom:days:v1", "robom:plan:v2"];
export function hasUnsavedWork(): boolean {
  if (saveState() === "synced") return false;
  try { return WORK_KEYS.some((key) => /\d{4}-\d{2}-\d{2}/.test(window.localStorage.getItem(key) ?? "")); } catch { return false; }
}

/** ask(go): 지워질 것이 있으면 확인 창을 띄우고, 없으면 바로 go. 취소하면 아무것도 바뀌지 않는다. */
export function useLeaveAsk() {
  const [go, setGo] = useState<(() => void) | null>(null);
  const close = () => setGo(null);
  return {
    ask: (next: () => void) => { if (hasUnsavedWork()) setGo(() => next); else next(); },
    sheet: (
      <Sheet
        open={Boolean(go)}
        onClose={close}
        title="로그아웃할까요?"
        description="이 기기의 기록과 훈련이 지워져요. 다시 로그인해도 돌아오지 않아요."
        footer={<><Button variant="text" onClick={close}>취소</Button><Button variant="primary" onClick={() => { const next = go; close(); next?.(); }}>로그아웃</Button></>}
      >{null}</Sheet>
    ),
  };
}
