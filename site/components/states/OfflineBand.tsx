"use client";
// 인터넷 끊김 띠(LAYOUT_MAP 0-9, 보드 PcStates 6): 위 막대 바로 아래 한 줄. 보던 내용은 그대로 두고, 언제 받은 내용인지만 알린다.
// 서버 렌더와 첫 렌더는 "연결됨"으로 그려서 하이드레이션이 어긋나지 않는다. 끊기면 그때 띠가 나온다.
import { useSyncExternalStore } from "react";
import { IconWifiOff } from "@/components/icons";
import "./states.css";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => { window.removeEventListener("online", onChange); window.removeEventListener("offline", onChange); };
}

/** 이 화면을 받은 때. 브라우저에서 이 파일을 처음 읽을 때 한 번 정한다(서버에서는 쓰지 않는다). */
const LOADED_AT = typeof window === "undefined" ? null : new Date();

/** "오후 2:08" 처럼 적는다. */
export function clockText(date: Date) {
  const hour = date.getHours();
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function OfflineBand() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div className="st-offline" role="status">
      <IconWifiOff size={18} />
      <p><b>인터넷이 끊겼어요</b>{LOADED_AT && <span>{clockText(LOADED_AT)}에 받은 내용이에요</span>}</p>
      <button type="button" className="st-offline-btn" onClick={() => window.location.reload()}>다시 연결</button>
    </div>
  );
}
