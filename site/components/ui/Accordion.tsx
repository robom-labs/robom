// 접이식 질문·답. 자바스크립트 없이도 열리는 <details> 를 쓴다.
import type { ReactNode } from "react";
import { IconChevronDown } from "../icons";

export function Accordion({ question, children, open, id }: { question: string; children: ReactNode; open?: boolean; id?: string }) {
  return (
    <details className="ui-acc" open={open} id={id}>
      <summary>{question}<IconChevronDown size={18} /></summary>
      <div className="ui-acc-body">{children}</div>
    </details>
  );
}
