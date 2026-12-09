// 아이콘만 있는 버튼. 이름표(label)가 없으면 만들 수 없다 — 화면 읽기와 마우스 올림 글자에 같은 이름이 나간다.
// 크기는 누르는 칸 44 이상(sm 44 · md 48 · lg 56). 그림은 칸 안에서 20~24.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { A } from "../A";

type Common = {
  /** 꼭 필요한 이름표. 예: "닫기", "공유하기" */
  label: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  /** plain: 바탕 없음 · outline: 테두리 · solid: 코랄 바탕(주 행동일 때만) */
  tone?: "plain" | "outline" | "solid";
  className?: string;
};
type LinkProps = Common & { href: string; external?: boolean };
type NativeProps = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "aria-label" | "title"> & { href?: undefined };

export function IconButton(props: LinkProps | NativeProps) {
  const { label, children, size = "sm", tone = "plain", className, ...rest } = props;
  if (!label.trim()) throw new Error("IconButton 에는 이름표(label)가 꼭 있어야 해요");
  const cls = ["ds-ibtn", `ds-ibtn--${size}`, `ds-ibtn--${tone}`, className].filter(Boolean).join(" ");
  const inner = <span className="ds-ibtn-ic" aria-hidden="true">{children}</span>;
  if (typeof rest.href === "string") {
    const { href, ...linkRest } = rest as Omit<LinkProps, keyof Common>;
    return <A className={cls} href={href} aria-label={label} title={label} {...linkRest}>{inner}</A>;
  }
  const { type = "button", ...buttonRest } = rest as Omit<NativeProps, keyof Common>;
  return <button className={cls} type={type} aria-label={label} title={label} {...buttonRest}>{inner}</button>;
}
