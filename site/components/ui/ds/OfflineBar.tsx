"use client";
// 인터넷 끊김 띠: 위쪽 얇은 한 줄 "인터넷이 끊겼어요 · 마지막으로 본 화면이에요". 다시 이어지면 저절로 사라진다.
// 서버 렌더·첫 그리기는 "연결됨"(하이드레이션 어긋남 없음). 틀(0-B)이 한 번만 그린다.
import { useSyncExternalStore } from "react";
import { IconWifiOff } from "../../icons";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => { window.removeEventListener("online", onChange); window.removeEventListener("offline", onChange); };
}

export function OfflineBar({ forceOffline }: { /** 견본·시험용 */ forceOffline?: boolean }) {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online && !forceOffline) return null;
  return (
    <div className="ds-offline" role="status">
      <IconWifiOff size={18} />
      <p><b>인터넷이 끊겼어요</b><span>마지막으로 본 화면이에요</span></p>
    </div>
  );
}
