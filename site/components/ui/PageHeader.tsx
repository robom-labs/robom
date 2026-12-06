// 쪽 머리: 왼쪽 h1(이 쪽이 무엇인지), 오른쪽에 이 쪽의 주 버튼 하나. 상세 쪽은 위에 돌아가는 길(breadcrumb)을 둔다.
import type { ReactNode } from "react";
import { A } from "./A";

export type Crumb = { label: string; href?: string };

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav className="ui-crumb" aria-label="현재 위치">
      {items.map((item, index) => (
        <span key={item.label} style={{ display: "contents" }}>
          {index > 0 && <span aria-hidden="true">›</span>}
          {item.href ? <A href={item.href}>{item.label}</A> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({ title, meta, action, breadcrumb, id = "page-title" }: { title: ReactNode; meta?: ReactNode; action?: ReactNode; breadcrumb?: Crumb[]; id?: string }) {
  return (
    <>
      {breadcrumb && <Breadcrumb items={breadcrumb} />}
      <header className="ui-head">
        <div>
          <h1 id={id}>{title}</h1>
          {meta && <p className="ui-head-meta">{meta}</p>}
        </div>
        {action && <div className="ui-head-actions">{action}</div>}
      </header>
    </>
  );
}

export function SectionTitle({ children, action, id, as: Tag = "h2" }: { children: ReactNode; action?: ReactNode; id?: string; as?: "h2" | "h3" }) {
  return (
    <div className="ui-section-head">
      <Tag className="ui-h2" id={id}>{children}</Tag>
      {action}
    </div>
  );
}
