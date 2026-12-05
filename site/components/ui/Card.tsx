// 카드. href 를 주면 누를 수 있는 카드(떠오르는 그림자)가 된다.
import type { CSSProperties, ReactNode } from "react";
import { A } from "./A";

type CardProps = { children: ReactNode; className?: string; tone?: "plain" | "dark" | "tint"; flush?: boolean; href?: string; as?: "div" | "section" | "article" | "aside" | "li"; style?: CSSProperties; id?: string; "aria-label"?: string; "aria-labelledby"?: string; "data-open"?: boolean };

export function Card({ children, className, tone = "plain", flush, href, as: Tag = "div", ...rest }: CardProps) {
  const cls = ["ui-card", tone !== "plain" && `ui-card--${tone}`, flush && "ui-card--flush", className].filter(Boolean).join(" ");
  if (href) return <A className={cls} href={href} {...rest}>{children}</A>;
  return <Tag className={cls} {...rest}>{children}</Tag>;
}

export function CardTitle({ children, as: Tag = "h3", id }: { children: ReactNode; as?: "h2" | "h3" | "h4"; id?: string }) {
  return <Tag className="ui-card-title" id={id}>{children}</Tag>;
}
