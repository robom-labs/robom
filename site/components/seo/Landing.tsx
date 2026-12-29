// 찾는 말마다 한 쪽(PLAN_355)의 틀: 제목, 첫 줄 답, 내용, 이어 볼 것. 글은 짧게.
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell";
import type { NavKey } from "@/components/shell/nav";
import { PageHeader, type Crumb } from "@/components/ui";
import { breadcrumbList } from "@/lib/seo";
import { ChipRows, type ChipRow } from "./ChipRows";
import { JsonLd } from "./JsonLd";
import "./collections.css";

export function Landing({ active, crumbs, title, answer, path, rows, graph = [], children }: { active: NavKey; crumbs: readonly { label: string; href: string }[]; title: string; answer: ReactNode; path: string; rows: readonly ChipRow[]; graph?: object[]; children: ReactNode }) {
  const trail: Crumb[] = [...crumbs.map((c) => ({ label: c.label, href: c.href })), { label: title }];
  return (
    <AppShell active={active} tools={false}>
      <PageHeader breadcrumb={trail} title={title} />
      <p className="cx-intro cx-answer">{answer}</p>
      {children}
      <ChipRows rows={rows} current={path} />
      <JsonLd graph={[...graph, breadcrumbList([...crumbs.map((c) => ({ name: c.label, path: c.href })), { name: title, path }])]} />
    </AppShell>
  );
}

/** 두 칸 넘는 짧은 표(첫 칸이 줄 이름). */
export function LandTable({ caption, head, rows }: { caption: string; head: readonly string[]; rows: readonly (readonly [string, ...string[]])[] }) {
  return (
    <div className="cx-table ui-table-wrap">
      <table className="ui-table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((h, i) => <th key={h} scope="col" className={i ? "r" : undefined}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(([name, ...cells]) => <tr key={name}><th scope="row">{name}</th>{cells.map((cell, i) => <td key={i} className="r"><span className="num">{cell}</span></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
