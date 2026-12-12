// 굽는 때 밑줄(대개편 14): 글 한 칸에서 사전 낱말을 찾아 <Term> 으로 감싼다. 서버 부품(쪽을 구울 때)에서만 쓴다.
// 낱말 목록(TERMS, 긴 설명 포함)을 부르므로 "use client" 파일에서 부르면 그 쪽 무게가 크게 는다 — 그때는 서버에서 감싼 뒤 children 으로 넘긴다.
//
// 쓰는 법(쪽 하나에 같은 scope 를 넘기면 "같은 낱말은 그 쪽에서 처음 한 번만"):
//   import { AutoTerms, termScope } from "@/components/dict/AutoTerms";
//   const scope = termScope();                        // 쪽마다 하나
//   <p><AutoTerms text={workout.about} scope={scope} /></p>
//   <p><AutoTerms text={tip} scope={scope} max={2} /></p>   // 칸당 최대 2개
//   termScope(["lsd"])                                // 이 쪽의 주인공 낱말은 밑줄 치지 않기
// 규칙(data/dict/find.ts): 긴 낱말 먼저 · 한글 앞뒤 경계와 조사 · 한글 두 글자 이하는 autoLink 낱말만 · 검색 전용 말은 밑줄 안 침.
import { Fragment } from "react";
import { Term, type TermEntry } from "@/components/ui/ds";
import { createTermFinder } from "@/data/dict/find";
import { getTerm, TERMS } from "@/data/dict/terms";

const finder = createTermFinder(TERMS);

export type TermScope = { seen: Set<string> };

/** 쪽 하나의 밑줄 기억. skip 에 넣은 id 는 밑줄 치지 않는다. */
export function termScope(skip: readonly string[] = []): TermScope {
  return { seen: new Set(skip) };
}

/** Term 부품에 넘길 칸만(긴 설명은 넘기지 않아 쪽 자료가 가볍다). */
export function termEntry(id: string): TermEntry | undefined {
  const term = getTerm(id);
  return term ? { id: term.id, word: term.word, short: term.short, topic: term.topic } : undefined;
}

/** 글을 밑줄 칸과 보통 글 칸으로 나눈다(시험·다른 모양으로 그릴 때). */
export function termSegments(text: string, scope: TermScope = termScope(), max = 3) {
  return finder.segments(text, { seen: scope.seen, max });
}

export function AutoTerms({ text, scope, max = 3 }: { text: string; scope?: TermScope; /** 이 칸에서 최대 몇 개 */ max?: number }) {
  const parts = termSegments(text, scope ?? termScope(), max);
  return (
    <>
      {parts.map((part, index) => {
        const entry = part.termId ? termEntry(part.termId) : undefined;
        return entry ? <Term key={index} entry={entry}>{part.text}</Term> : <Fragment key={index}>{part.text}</Fragment>;
      })}
    </>
  );
}
