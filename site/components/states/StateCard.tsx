// 상태 카드 모음(LAYOUT_MAP 0-9, 보드 PcStates). 못 불러옴·불러오는 중은 그 카드 안에서만 알리고 화면 전체를 막지 않는다.
// 숫자 0, "-", "정보 없음"을 그대로 찍지 않는다: 할 말이 없으면 칸을 숨기고, 있으면 짧은 말 + 할 일 하나.
import type { ReactNode } from "react";
import { IconInfo, IconWifiOff } from "@/components/icons";
import "./states.css";

/** 못 불러왔을 때 그 자리에 두는 카드. action 에는 "다시 시도" 버튼 하나를 넘긴다. */
export function ErrorCard({ title = "못 불러왔어요", children, action, tone = "error", compact }: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "error" | "offline";
  compact?: boolean;
}) {
  return (
    <div className="st-card" data-tone={tone} data-compact={compact || undefined} role="status">
      <span className="st-ic" aria-hidden="true">{tone === "offline" ? <IconWifiOff size={compact ? 18 : 22} /> : <IconInfo size={compact ? 18 : 22} />}</span>
      <div className="st-text">
        <b>{title}</b>
        {children && <p>{children}</p>}
      </div>
      {action && <div className="st-act">{action}</div>}
    </div>
  );
}

/** 불러오는 동안 자리를 먼저 잡는 회색 상자. 높이를 고정해 화면이 튀지 않게 한다. */
export function LoadingBlock({ lines = 3, height, label = "불러오는 중" }: { lines?: number; height?: number; label?: string }) {
  return (
    <div className="st-skel" role="status" aria-busy="true" style={height ? { minHeight: height } : undefined}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, index) => <i key={index} aria-hidden="true" />)}
    </div>
  );
}
