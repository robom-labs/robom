// 숫자 한 덩어리: 꼬리표 / 큰 숫자 + 단위 / 한 줄 설명. 숫자는 폭이 같은 모양이라 표·줄에서 자리가 맞는다.
import type { ReactNode } from "react";

export function StatNumber({ label, value, unit, sub, size = "title", tone, className }: {
  label: string;
  /** 이미 글자로 만든 값(lib/format.ts 로). 값이 없으면 "—" 대신 sub 로 이유를 쓴다 */
  value: ReactNode;
  unit?: string;
  sub?: ReactNode;
  /** display 40 · title 24 · subtitle 20 */
  size?: "display" | "title" | "subtitle";
  tone?: "accent" | "ok" | "bad";
  className?: string;
}) {
  return (
    <div className={["ds-stat", `ds-stat--${size}`, className].filter(Boolean).join(" ")} data-tone={tone}>
      <span className="ds-stat-label">{label}</span>
      <span className="ds-stat-value"><b className="ds-num">{value}</b>{unit && <small>{unit}</small>}</span>
      {sub && <span className="ds-stat-sub">{sub}</span>}
    </div>
  );
}
