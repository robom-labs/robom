// 빈 화면: 그림 + 제목 + 한 줄 설명 + 버튼 하나(막다른 길 금지, OVERHAUL_PLAN ④-7).
// 예: 기록이 없을 때 → <EmptyState icon={<Glyph name="easy" />} title="아직 기록이 없어요" action={<Button variant="primary" href="/log/new/">오늘 달린 것 적기</Button>} />
import type { ReactNode } from "react";

export function EmptyState({ icon, title, text, action, headingLevel = 2, className }: {
  icon?: ReactNode;
  title: string;
  /** 한 줄 설명(40자 안쪽) */
  text?: ReactNode;
  /** 버튼 하나 */
  action?: ReactNode;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const H = headingLevel === 3 ? "h3" : "h2";
  return (
    <div className={["ds-empty", className].filter(Boolean).join(" ")}>
      {icon && <span className="ds-empty-art" aria-hidden="true"><span className="ds-empty-back" /><span className="ds-empty-ic">{icon}</span></span>}
      <H className="ds-empty-title">{title}</H>
      {text && <p className="ds-empty-text">{text}</p>}
      {action && <div className="ds-empty-act">{action}</div>}
    </div>
  );
}
