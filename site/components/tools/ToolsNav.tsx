// 도구 쪽 맨 아래 줄: 다른 러닝 도구로(대회 모아 보기 줄 대신, §56).
import { A } from "@/components/ui";
import { RUNNING_TOOLS } from "./tools";

export function ToolsNav({ current }: { current?: string }) {
  return (
    <nav className="cx-nav" aria-label="러닝 도구">
      <h2 className="cx-nav-t">러닝 도구</h2>
      <div className="cx-nav-row">
        <span className="cx-nav-k">도구</span>
        <div>
          <A className="cx-chip" href="/tools/" aria-current={current === "/tools/" ? "page" : undefined}>모두 보기</A>
          {RUNNING_TOOLS.map((tool) => <A key={tool.href} className="cx-chip" href={tool.href} aria-current={current === tool.href ? "page" : undefined}>{tool.title}</A>)}
        </div>
      </div>
    </nav>
  );
}
