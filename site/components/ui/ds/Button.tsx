// 버튼 3높이(56·48·44) × 3종류(주·보조·글자) + 위험(빨강). href 를 주면 링크(<a>).
// 규칙: 화면마다 주 버튼(primary)은 1개. 위험(danger)은 늘 확인 창과 함께. 아이콘만 있는 버튼은 IconButton.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { A } from "../A";

export type ButtonVariant = "primary" | "secondary" | "text" | "danger";
export type ButtonSize = "lg" | "md" | "sm";

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 줄 전체 폭 */
  block?: boolean;
  /** 글자 앞 아이콘(장식) */
  icon?: ReactNode;
  /** 글자 뒤 아이콘(장식) */
  iconEnd?: ReactNode;
  className?: string;
  children: ReactNode;
};
type LinkProps = Common & { href: string; external?: boolean; "aria-label"?: string; "aria-current"?: "page" | "step" | "true" };
type NativeProps = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: undefined; /** 기다리는 중(누를 수 없음, 화면 읽기에 알림) */ busy?: boolean };

export function dsButtonClass({ variant = "secondary", size = "md", block, className }: Pick<Common, "variant" | "size" | "block" | "className">) {
  return ["ds-btn", `ds-btn--${variant}`, `ds-btn--${size}`, block && "ds-btn--block", className].filter(Boolean).join(" ");
}

export function Button(props: LinkProps | NativeProps) {
  const { variant, size, block, icon, iconEnd, className, children, ...rest } = props;
  const cls = dsButtonClass({ variant, size, block, className });
  const inner = <>{icon && <span className="ds-btn-ic" aria-hidden="true">{icon}</span>}<span className="ds-btn-tx">{children}</span>{iconEnd && <span className="ds-btn-ic" aria-hidden="true">{iconEnd}</span>}</>;
  if (typeof rest.href === "string") {
    const { href, ...linkRest } = rest as Omit<LinkProps, keyof Common>;
    return <A className={cls} href={href} {...linkRest}>{inner}</A>;
  }
  const { type = "button", busy, disabled, ...buttonRest } = rest as Omit<NativeProps, keyof Common>;
  return <button className={cls} type={type} disabled={disabled || busy} aria-busy={busy || undefined} {...buttonRest}>{inner}</button>;
}
