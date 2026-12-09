// 목록 한 줄: [아이콘] 제목 / 한 줄 설명 … [값·꼬리]. href·onClick 이 있으면 줄 전체가 누르는 곳(높이 56 이상, 끝에 ›).
import type { ReactNode } from "react";
import { IconChevronRight } from "../../icons";
import { A } from "../A";

type Props = {
  title: ReactNode;
  sub?: ReactNode;
  /** 앞 아이콘(장식) */
  lead?: ReactNode;
  /** 오른쪽 값(숫자·칩) */
  trail?: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
};

export function ListRow({ title, sub, lead, trail, href, onClick, className }: Props) {
  const go = Boolean(href || onClick);
  const cls = ["ds-row", go && "ds-row--go", className].filter(Boolean).join(" ");
  const inner = (
    <>
      {lead && <span className="ds-row-lead" aria-hidden="true">{lead}</span>}
      <span className="ds-row-main">
        <span className="ds-row-title">{title}</span>
        {sub && <span className="ds-row-sub">{sub}</span>}
      </span>
      {trail && <span className="ds-row-trail">{trail}</span>}
      {go && <IconChevronRight size={20} className="ds-row-chev" />}
    </>
  );
  if (href) return <A className={cls} href={href}>{inner}</A>;
  if (onClick) return <button type="button" className={cls} onClick={onClick}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

/** ListRow 여러 개를 한 카드처럼 묶는다(줄 사이 선). */
export function ListGroup({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return <div className={["ds-rows", className].filter(Boolean).join(" ")} role={label ? "group" : undefined} aria-label={label}>{children}</div>;
}
