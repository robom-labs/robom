// 찾는 말 쪽으로 가는 줄(PLAN_355). 모음 쪽과 도구 쪽이 같이 쓴다.
import { A } from "@/components/ui/A";
import "./collections.css";

export type ChipRow = { name: string; links: readonly { href: string; label: string }[] };
export function ChipRows({ rows, current }: { rows: readonly ChipRow[]; current?: string }) {
  return (
    <nav className="cx-nav" aria-label="이어 보기">
      {rows.map((row) => (
        <div key={row.name} className="cx-nav-row cx-nav-wide">
          <span className="cx-nav-k">{row.name}</span>
          <div>{row.links.map((link) => <A key={link.href} className="cx-chip" href={link.href} aria-current={link.href === current ? "page" : undefined}>{link.label}</A>)}</div>
        </div>
      ))}
    </nav>
  );
}
