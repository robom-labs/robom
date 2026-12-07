// 사이트 안팎 링크. 정적 호스팅(GitHub Pages)이라 next/link 의 화면 전환 요청을 쓰지 않고 보통 <a> 로 이동한다.
import type { AnchorHTMLAttributes } from "react";

export type AProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; external?: boolean };

export function A({ href, external, children, ...rest }: AProps) {
  const outside = external ?? /^https?:\/\//.test(href);
  return (
    <a href={href} {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
      {children}
    </a>
  );
}
