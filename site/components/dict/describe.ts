// 낱말 쪽 검색용 제목·설명 글(대개편 14). 값 import 없음(시험에서 node 로 바로 읽는다).
import type { DictTerm } from "../../data/dict/types";

/** 긴 설명의 첫 문장(마침표·물음표·느낌표 + 빈칸에서 끊음. "1.2g" 같은 숫자는 안 끊음). */
export function firstSentence(text: string): string {
  const match = /^.+?[.!?](?=\s|$)/.exec(text.trim());
  return (match ? match[0] : text).trim();
}

/** 검색 결과 제목(뒤에 " | 로봄" 이 붙는다): "LSD(장거리 천천히 달리기) 뜻 · 러닝 사전". */
export function termTitle(term: Pick<DictTerm, "word" | "aliases">): string {
  return `${term.word}${term.aliases[0] ? `(${term.aliases[0]})` : ""} 뜻 · 러닝 사전`;
}

/** 검색 결과 설명: "<낱말> 뜻: 한 줄 뜻. 첫 문장" 을 160자 안쪽으로(넘치면 한 줄 뜻까지만). */
export function termDescription(term: Pick<DictTerm, "word" | "short" | "long">): string {
  const head = `${term.word} 뜻: ${term.short}.`;
  const full = `${head} ${firstSentence(term.long)}`;
  if (full.length <= 160) return full;
  return head.length <= 160 ? head : `${head.slice(0, 159)}…`;
}
