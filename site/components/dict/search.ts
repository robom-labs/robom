// 러닝 사전 검색(대개편 14). 새 의존성 없이 직접 짠 한글 초성 검색.
//   "ㅍㅇㅅ" → 페이스 · "페ㅇ" → 페이스 · "lsd" → LSD · "근력운동" → 근력 운동 · "잠" → 수면(searchOnly).
// 이 파일은 값 import 를 하지 않는다(시험에서 node 로 바로 읽는다). 낱말 목록은 부르는 쪽이 넘긴다.
import type { DictCare, DictLevel, DictTerm, DictTopic } from "../../data/dict/types";

/** 사전 쪽(목록·검색·오늘의 용어)에 넘기는 가벼운 낱말. 긴 설명(long)은 빼서 쪽 무게를 줄인다. */
export type DictListItem = {
  id: string;
  word: string;
  short: string;
  topic: DictTopic;
  level: DictLevel;
  care?: DictCare;
  /** 검색에 쓰는 다른 이름(별칭 + 검색 전용 말). 화면에는 "같은 말"로 보인다(검색 전용 말은 빼고). */
  aliases: string[];
  searchOnly?: string[];
};

export function toListItem(term: DictTerm): DictListItem {
  return {
    id: term.id, word: term.word, short: term.short, topic: term.topic, level: term.level,
    ...(term.care ? { care: term.care } : {}),
    aliases: term.aliases,
    ...(term.searchOnly?.length ? { searchOnly: term.searchOnly } : {}),
  };
}

const CHOSUNG = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const SYLLABLE_FIRST = 0xac00;
const SYLLABLE_LAST = 0xd7a3;

/** 한 글자의 첫소리(초성). 한글 음절이 아니면 그 글자 그대로. */
export function chosungOf(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code < SYLLABLE_FIRST || code > SYLLABLE_LAST) return ch;
  return CHOSUNG[Math.floor((code - SYLLABLE_FIRST) / 588)];
}

/** 글 전체의 초성. "페이스" → "ㅍㅇㅅ". */
export function chosungText(value: string): string {
  return [...normalizeQuery(value)].map(chosungOf).join("");
}

const isChosung = (ch: string) => CHOSUNG.includes(ch);

/** 견주기 좋게: 유니코드 합치기 · 소문자 · 빈칸과 가운뎃점·줄표·따옴표 빼기. */
export function normalizeQuery(value: string): string {
  return value.normalize("NFC").toLowerCase().replace(/[\s·・\-_'"‘’“”.,()/]+/g, "");
}

/** 검색어 글자 q 가 낱말 글자 t 와 맞나. 검색어가 초성이면 낱말 글자의 초성과 견준다. */
function charOk(q: string, t: string): boolean {
  if (q === t) return true;
  return isChosung(q) && chosungOf(t) === q;
}

/** 검색어가 낱말 안 어디에서 맞나(초성 섞어도 됨). 못 찾으면 -1. */
function findMixed(target: string[], query: string[]): number {
  for (let start = 0; start + query.length <= target.length; start += 1) {
    let ok = true;
    for (let i = 0; i < query.length; i += 1) {
      if (!charOk(query[i], target[start + i])) { ok = false; break; }
    }
    if (ok) return start;
  }
  return -1;
}

type Prepared<T extends DictListItem> = { item: T; names: string[][]; plainNames: string[]; short: string; order: number };

export type DictIndex<T extends DictListItem = DictListItem> = { readonly entries: readonly Prepared<T>[] };

/** 검색 준비(한 번만). */
export function prepareIndex<T extends DictListItem>(items: readonly T[]): DictIndex<T> {
  return {
    entries: items.map((item, order) => {
      const plainNames = [item.word, ...item.aliases, ...(item.searchOnly ?? [])].map(normalizeQuery).filter(Boolean);
      return { item, plainNames, names: plainNames.map((name) => [...name]), short: normalizeQuery(item.short), order };
    }),
  };
}

/**
 * 점수(작을수록 위): 0 이름과 같음 · 1 이름이 검색어로 시작 · 2 이름 안에 있음 · 3 초성으로 시작 · 4 초성으로 안에 있음 · 5 한 줄 뜻 안에 있음(두 글자 이상).
 * 같은 점수면 초보 낱말 먼저, 그다음 짧은 낱말, 그다음 사전 순서.
 */
export function scoreItem<T extends DictListItem>(entry: Prepared<T>, query: string): number {
  if (!query) return -1;
  let best = Infinity;
  const chars = [...query];
  const mixed = chars.some(isChosung);
  entry.plainNames.forEach((name, index) => {
    if (name === query) best = Math.min(best, 0);
    else if (name.startsWith(query)) best = Math.min(best, 1);
    else if (name.includes(query)) best = Math.min(best, 2);
    else if (mixed) {
      const at = findMixed(entry.names[index], chars);
      if (at === 0) best = Math.min(best, 3);
      else if (at > 0) best = Math.min(best, 4);
    }
  });
  if (best === Infinity && chars.length >= 2 && !mixed && entry.short.includes(query)) best = 5;
  return best === Infinity ? -1 : best;
}

/** 검색. 빈 검색어면 빈 목록. */
export function searchTerms<T extends DictListItem>(index: DictIndex<T>, raw: string, limit = 60): T[] {
  const query = normalizeQuery(raw);
  if (!query) return [];
  const hits: { entry: Prepared<T>; score: number }[] = [];
  for (const entry of index.entries) {
    const score = scoreItem(entry, query);
    if (score >= 0) hits.push({ entry, score });
  }
  hits.sort((a, b) =>
    a.score - b.score
    || (a.entry.item.level === b.entry.item.level ? 0 : a.entry.item.level === "beginner" ? -1 : 1)
    || a.entry.item.word.length - b.entry.item.word.length
    || a.entry.order - b.entry.order);
  return hits.slice(0, limit).map((hit) => hit.entry.item);
}
