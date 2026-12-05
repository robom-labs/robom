// 빈 화면·준비 중 화면. 막다른 길이 되지 않게 다음 행동 버튼을 하나 둔다.
import type { ReactNode } from "react";

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ui-empty">
      {icon && <span className="ui-empty-icon" aria-hidden="true">{icon}</span>}
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
