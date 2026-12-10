// 카드: 종이 위 흰 칸(모서리 20, 그림자 1). href 를 주면 누르는 카드(눌림 .12초). band 를 주면 위쪽에 훈련 색 띠.
import type { CSSProperties, ReactNode } from "react";
import { A } from "../A";
import type { WorkoutKind } from "./workout";

type CardProps = {
  children: ReactNode;
  className?: string;
  /** plain 흰 카드 · sunken 눌린 칸(그림자 없음) · accent 연한 코랄 */
  tone?: "plain" | "sunken" | "accent";
  /** 안쪽 여백 없음(사진·표가 가장자리까지) */
  flush?: boolean;
  /** 위쪽 훈련 띠 */
  band?: WorkoutKind;
  href?: string;
  as?: "div" | "section" | "article" | "aside" | "li";
  id?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

export function Card({ children, className, tone = "plain", flush, band, href, as: Tag = "div", ...rest }: CardProps) {
  const cls = ["ds-card", tone !== "plain" && `ds-card--${tone}`, flush && "ds-card--flush", href && "ds-card--link", className].filter(Boolean).join(" ");
  const inner = <>{band && <i className="ds-card-band" data-kind={band} aria-hidden="true" />}{children}</>;
  if (href) return <A className={cls} href={href} {...rest}>{inner}</A>;
  return <Tag className={cls} {...rest}>{inner}</Tag>;
}
