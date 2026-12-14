// 법률 문서 한 쪽(개인정보 처리방침 · 이용약관 · 위치기반서비스 이용약관). 글은 data/legal.ts 에서 읽는다.
// 표는 넓은 화면에서는 표, 767px 아래에서는 줄마다 카드(칸 이름을 앞에 붙임)로 바뀌어 옆으로 넘치지 않는다.
// 변호사 검토 메모(review)는 화면에 그리지 않는다 — 초안(legal-drafts)에만 나온다.
import { Fragment, type ReactNode } from "react";
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A } from "@/components/ui";
import type { LegalBlock, LegalDocument } from "@/data/legal";
import "./legal.css";

/** **굵게** 와 [글](주소) 만 읽는 아주 작은 글 변환. */
export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(((?:\/|mailto:|https:\/\/)[^)\s]*)\)|`([^`]+)`/g;
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const at = match.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    // 14자 이하 짧은 말은 줄 끝에서 둘로 꺾이지 않게(글자 맞춤: 짧은 말 두 줄 금지)
    const nw = (value: string) => (value.length <= 14 ? "lgl-nw" : undefined);
    if (match[1] !== undefined) out.push(<b key={index} className={nw(match[1])}>{match[1]}</b>);
    else if (match[2] !== undefined) out.push(<A key={index} href={match[3]} className={nw(match[2])}>{match[2]}</A>);
    else out.push(<code key={index} className={nw(match[4])}>{match[4]}</code>);
    index += 1;
    last = at + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Block({ block }: { block: LegalBlock }) {
  if (block.kind === "p") return <p>{inline(block.text)}</p>;
  if (block.kind === "note") return <p className="lgl-note">{inline(block.text)}</p>;
  if (block.kind === "list") {
    const items = block.items.map((item, i) => <li key={i}>{inline(item)}</li>);
    return block.ordered ? <ol className="lgl-list">{items}</ol> : <ul className="lgl-list">{items}</ul>;
  }
  const { head, rows } = block.table;
  return (
    <table className="lgl-table" data-cols={head.length}>
      <caption>{block.caption}</caption>
      <thead>
        <tr>{head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, c) => (
              <td key={c} data-label={head[c]} data-wrap={block.looseCells?.includes(cell) ? "loose" : undefined}>{inline(cell)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** children: 본문 뒤 · 함께 보기 앞에 붙는 칸(예: 약관의 바뀌기 전 약관 접힘). */
export function LegalDoc({ doc, related, children }: { doc: LegalDocument; related: readonly { href: string; label: string }[]; children?: ReactNode }) {
  return (
    <AppShell>
      <article className="doc lgl" aria-labelledby="lgl-title">
        <p className="eyebrow"><span aria-hidden="true" /> {doc.eyebrow}</p>
        <h1 id="lgl-title">{doc.title}</h1>
        <p className="doc-lead">{doc.lead}</p>
        <p className="doc-date">{`시행일 ${doc.effective} · 판 ${doc.version}`}</p>
        <nav className="lgl-toc" aria-label="차례">
          <ol>
            {doc.sections.map((section) => (
              <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>
            ))}
          </ol>
        </nav>
        {doc.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-h`}>
            <h2 id={`${section.id}-h`}>{section.title}</h2>
            {section.blocks.map((block, i) => <Block key={i} block={block} />)}
          </section>
        ))}
        {children}
        {/* 줄 바꿀 자리(빈칸)는 한 줄로 묶은 span 밖에: 안에 두면 WebKit(사파리)이 그 앞에서 못 꺾어 좁은 폭에서 가로로 넘침 */}
        <p className="lgl-foot">함께 보기: {related.map((item, i) => (
          <Fragment key={item.href}>{i > 0 && " "}<span>{i > 0 && "· "}<A href={item.href}>{item.label}</A></span></Fragment>
        ))}</p>
      </article>
      <BreadcrumbLd items={[{ name: doc.title, path: doc.path }]} />
    </AppShell>
  );
}
