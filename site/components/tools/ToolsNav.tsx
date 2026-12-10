// 도구 쪽 맨 아래 줄: 다른 러닝 도구로(아이콘 + 이름). 목록은 tools.ts 하나.
import { Glyph } from "@/components/icons";
import { A } from "@/components/ui/A";
import { RUNNING_TOOLS, TOOL_LINKS } from "./tools";
import "./page.css";

export function ToolsNav({ current }: { current?: string }) {
  return (
    <nav className="tl-more" aria-labelledby="tl-more-t">
      <h2 className="tl-more-t" id="tl-more-t">다른 러닝 도구</h2>
      <ul className="tl-more-list">
        <li><A className="tl-more-link" href="/tools/" aria-current={current === "/tools/" ? "page" : undefined}>모두 보기</A></li>
        {[...RUNNING_TOOLS, ...TOOL_LINKS].map((tool) => (
          <li key={tool.href}>
            <A className="tl-more-link" href={tool.href} aria-current={current === tool.href ? "page" : undefined}><Glyph name={tool.glyph} size={18} aria-hidden="true" />{tool.title}</A>
          </li>
        ))}
      </ul>
    </nav>
  );
}
