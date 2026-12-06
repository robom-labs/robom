"use client";
// "오픈하면 알림 받기" 미리 보기 버튼. 웹에는 가입이 없어 진짜 알림을 보내지 못하므로, 누른 것을 이 브라우저에만 기억하고 그 사실을 그대로 말한다.
// 같은 쪽에 버튼이 두 번(머리줄·휴대폰 아래 고정) 있어도 같은 값을 보인다. 서버 렌더와 첫 렌더는 "꺼짐".
import { useSyncExternalStore } from "react";
import { IconBell, IconCheck } from "@/components/icons";
import { toast } from "@/components/ui";
import { PREMIUM_NOTIFY } from "@/lib/site";

const STORAGE_KEY = "robom:premium-notify:v1";
const EVENT = "robom:premium-notify";
let memory: boolean | null = null;

function read() {
  if (memory !== null) return memory;
  try { return window.localStorage.getItem(STORAGE_KEY) === "1"; } catch { return false; }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

function write(on: boolean) {
  memory = on;
  try {
    if (on) window.localStorage.setItem(STORAGE_KEY, "1");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch { /* 저장이 막혀 있으면 이 화면에서만 기억한다 */ }
  window.dispatchEvent(new Event(EVENT));
}

export function NotifyToggle({ className }: { className?: string }) {
  const on = useSyncExternalStore(subscribe, read, () => false);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      data-on={on || undefined}
      onClick={() => {
        write(!on);
        toast(on ? "알림 받기를 껐어요" : "이 브라우저에 기억했어요 · 실제 알림은 새 로봄 앱에서 켜요");
      }}
    >
      {on ? <IconCheck size={18} /> : <IconBell size={18} />}
      {on ? "알림 받기로 했어요" : PREMIUM_NOTIFY}
    </button>
  );
}
