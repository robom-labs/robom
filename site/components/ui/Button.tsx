// 버튼. href 를 주면 링크(<a>), 아니면 <button>. 한 화면에 primary(산호색)는 하나만 쓴다.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { A } from "./A";

type Variant = "primary" | "secondary" | "dark" | "quiet" | "light";
type Common = { variant?: Variant; size?: "sm" | "md" | "lg"; block?: boolean; className?: string; children: ReactNode };
type LinkProps = Common & { href: string; external?: boolean; title?: string; "aria-label"?: string };
type NativeProps = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: undefined };

export function buttonClass({ variant = "secondary", size = "md", block, className }: Pick<Common, "variant" | "size" | "block" | "className">) {
  return ["ui-btn", `ui-btn--${variant}`, size !== "md" && `ui-btn--${size}`, block && "ui-btn--block", className].filter(Boolean).join(" ");
}

export function Button(props: LinkProps | NativeProps) {
  const { variant, size, block, className, children, ...rest } = props;
  const cls = buttonClass({ variant, size, block, className });
  if (typeof rest.href === "string") {
    const { href, ...linkRest } = rest as Omit<LinkProps, keyof Common>;
    return <A className={cls} href={href} {...linkRest}>{children}</A>;
  }
  const { type = "button", ...buttonRest } = rest as Omit<NativeProps, keyof Common>;
  return <button className={cls} type={type} {...buttonRest}>{children}</button>;
}
