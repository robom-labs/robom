// 못 불러옴: 쉬운 말 한 줄 + [다시 시도]. 그 자리(카드) 안에서만 알리고 화면 전체를 막지 않는다.
// 숫자 0·"-"·"정보 없음"을 대신 찍지 않는다.
import type { ReactNode } from "react";
import { IconInfo, IconRefresh, IconWifiOff } from "../../icons";
import { Button } from "./Button";

export function ErrorState({ title = "못 불러왔어요", text, onRetry, retryLabel = "다시 시도", offline, compact, extra, className }: {
  title?: string;
  /** 한 줄 설명. 예: "잠깐 뒤에 다시 해 볼게요" */
  text?: ReactNode;
  /** 다시 시도. 없으면 버튼을 그리지 않는다(가짜 버튼 금지) */
  onRetry?: () => void;
  retryLabel?: string;
  /** 인터넷이 끊겨서인지 */
  offline?: boolean;
  /** 카드 안 작은 줄 모양 */
  compact?: boolean;
  /** 다시 시도 옆 두 번째 길(예: 다른 쪽 링크) */
  extra?: ReactNode;
  className?: string;
}) {
  return (
    <div className={["ds-error", compact && "ds-error--compact", className].filter(Boolean).join(" ")} data-tone={offline ? "offline" : "error"} role="status">
      <span className="ds-error-ic" aria-hidden="true">{offline ? <IconWifiOff size={22} /> : <IconInfo size={22} />}</span>
      <div className="ds-error-text">
        <b>{offline ? "인터넷이 끊겼어요" : title}</b>
        {text && <p>{text}</p>}
      </div>
      {(onRetry || extra) && (
        <div className="ds-error-act">
          {onRetry && <Button size="sm" variant="secondary" onClick={onRetry} icon={<IconRefresh size={18} />}>{retryLabel}</Button>}
          {extra}
        </div>
      )}
    </div>
  );
}
