// 본문 밑줄(낱말 팝업)용 낱말 찾기. 사이트를 구울 때 정해진 글 칸에만 쓴다(실행 중 사용자 글에는 쓰지 않는다).
// 규칙: 긴 낱말 먼저 · 한 쪽(page)에 같은 낱말은 처음 한 번만 · 한국어 낱말 경계 지키기.
// 이 파일은 값 import 를 하지 않는다. 낱말 목록은 부르는 쪽이 넘긴다: createTermFinder(TERMS).
import type { DictTerm } from "./types";

export type TermMatch = {
  id: string;
  /** 본문에 실제로 적힌 글자(대표 낱말이 아닐 수 있다: 별칭·띄어쓰기 없는 꼴). */
  text: string;
  start: number;
  end: number;
};

export type TermSegment = { text: string; termId?: string };

export type FindOptions = {
  /**
   * 이 쪽에서 이미 밑줄 친 낱말 id. 넘기면 찾은 id 를 여기에 더한다.
   * 한 쪽의 여러 글 칸에 같은 Set 을 넘기면 "한 쪽에 같은 낱말은 처음 한 번만"이 지켜진다.
   */
  seen?: Set<string>;
  /** 한 번 부를 때 최대 몇 개까지(글 칸당 상한). 기본 제한 없음. */
  max?: number;
};

export type TermFinder = {
  find(text: string, options?: FindOptions): TermMatch[];
  segments(text: string, options?: FindOptions): TermSegment[];
  /** 자동 밑줄에 쓰는 글자 꼴 목록(긴 것부터). 시험·디버그용. */
  readonly patterns: readonly { text: string; id: string }[];
};

const HANGUL = /[가-힣ㄱ-ㆎ]/;
const ASCII_WORD = /[A-Za-z0-9]/;

/**
 * 한글 낱말 바로 뒤에 붙어도 되는 글자(조사·서술어의 첫 글자).
 * 예: "템포런을", "하프는", "롱런이에요", "인터벌로", "랩마다". 이 밖의 한글이 붙으면 다른 낱말로 본다("랩탑", "벽돌").
 */
const JOSA_START = new Set([
  "은", "는", "이", "가", "을", "를", "에", "의", "도", "로", "으", "와", "과", "만", "까", "부", "랑",
  "처", "보", "하", "예", "였", "고", "엔", "라", "인", "죠", "나", "께", "들", "마", "뿐", "조", "씩", "란",
]);

/** 한글 글자 수(공백·숫자·영문 제외). */
function hangulLength(value: string): number {
  let count = 0;
  for (const ch of value) if (HANGUL.test(ch)) count += 1;
  return count;
}

/**
 * 이 글자 꼴을 본문 자동 밑줄에 써도 되나.
 * - term.autoLink === false → 안 씀.
 * - 한글 두 글자 이하(예: 랩·벽·하프·배번) → 대표 낱말(word)이고 term.autoLink === true 일 때만.
 * - 나머지(세 글자 이상 한글, 영문·숫자 낱말) → 씀.
 */
export function canAutoLink(term: DictTerm, pattern: string): boolean {
  if (term.autoLink === false) return false;
  const compact = pattern.replace(/\s+/g, "");
  const hangul = hangulLength(compact);
  if (hangul > 0 && hangul <= 2 && !/[A-Za-z0-9]/.test(compact)) {
    return term.autoLink === true && pattern === term.word;
  }
  if (hangul === 0 && compact.length < 2) return false;
  return true;
}

function buildPatterns(terms: readonly DictTerm[]): { text: string; id: string }[] {
  const byText = new Map<string, string>();
  for (const term of terms) {
    for (const raw of [term.word, ...term.aliases]) {
      const forms = new Set([raw]);
      if (/\s/.test(raw)) forms.add(raw.replace(/\s+/g, "")); // "근력 운동" ↔ "근력운동"
      for (const form of forms) {
        if (!canAutoLink(term, raw)) continue;
        if (!byText.has(form)) byText.set(form, term.id);
      }
    }
  }
  return [...byText.entries()]
    .map(([text, id]) => ({ text, id }))
    .sort((a, b) => b.text.length - a.text.length || a.text.localeCompare(b.text));
}

function boundaryOk(source: string, start: number, end: number): boolean {
  const first = source[start];
  const last = source[end - 1];
  const before = start > 0 ? source[start - 1] : "";
  const after = end < source.length ? source[end] : "";
  if (before) {
    if (HANGUL.test(first) && HANGUL.test(before)) return false;
    if (ASCII_WORD.test(first) && ASCII_WORD.test(before)) return false;
  }
  if (after) {
    if (ASCII_WORD.test(last) && ASCII_WORD.test(after)) return false;
    if (HANGUL.test(last) && HANGUL.test(after) && !JOSA_START.has(after)) return false;
  }
  return true;
}

export function createTermFinder(terms: readonly DictTerm[]): TermFinder {
  const patterns = buildPatterns(terms);
  // 첫 글자로 묶어 두면 긴 본문도 한 번 훑기로 끝난다.
  const byFirst = new Map<string, { text: string; id: string }[]>();
  for (const pattern of patterns) {
    const key = pattern.text[0];
    const list = byFirst.get(key) ?? [];
    list.push(pattern); // patterns 가 이미 긴 순서라 목록도 긴 순서.
    byFirst.set(key, list);
  }

  function find(text: string, options: FindOptions = {}): TermMatch[] {
    const seen = options.seen ?? new Set<string>();
    const max = options.max ?? Infinity;
    const found: TermMatch[] = [];
    let i = 0;
    while (i < text.length && found.length < max) {
      const candidates = byFirst.get(text[i]);
      let consumed = 0;
      if (candidates) {
        for (const pattern of candidates) {
          const end = i + pattern.text.length;
          if (text.startsWith(pattern.text, i) && boundaryOk(text, i, end)) {
            // 이미 이 쪽에서 밑줄 친 낱말이어도 글자는 먹는다: "오토랩" 안의 "랩"이 따로 걸리지 않게.
            if (!seen.has(pattern.id)) {
              seen.add(pattern.id);
              found.push({ id: pattern.id, text: pattern.text, start: i, end });
            }
            consumed = pattern.text.length;
            break;
          }
        }
      }
      i += consumed || 1;
    }
    return found;
  }

  function segments(text: string, options: FindOptions = {}): TermSegment[] {
    const matches = find(text, options);
    const out: TermSegment[] = [];
    let cursor = 0;
    for (const match of matches) {
      if (match.start > cursor) out.push({ text: text.slice(cursor, match.start) });
      out.push({ text: match.text, termId: match.id });
      cursor = match.end;
    }
    if (cursor < text.length || out.length === 0) out.push({ text: text.slice(cursor) });
    return out;
  }

  return { find, segments, patterns };
}
