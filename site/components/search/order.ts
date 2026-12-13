// 찾기 칸 · 찾기 창이 같이 쓰는 작은 셈(JSX 없음 — 단위 시험이 바로 부른다).

/** 찾기 창 결과를 고른 종류 먼저(같은 종류 안 순서와 종류 묶음은 그대로). */
export function orderByKind<T extends { kind: string }>(items: readonly T[], first?: string | null): T[] {
  if (!first) return [...items];
  return [...items.filter((item) => item.kind === first), ...items.filter((item) => item.kind !== first)];
}

const norm = (value: string) => value.toLowerCase().replace(/\s+/g, "");

/** 화면 안 거르기(메뉴 · 사전 · 게시판 제목): 두 글자부터. 한 글자 이하면 null(거르지 않음). */
export function searchWords(query: string): string[] | null {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean).map(norm);
  return words.join("").length >= 2 ? words : null;
}

/** 낱말이 모두 든 것만. 두 글자 아래면 그대로 다. */
export function filterByWords<T>(items: readonly T[], query: string, textOf: (item: T) => string): T[] {
  const words = searchWords(query);
  if (!words) return [...items];
  return items.filter((item) => { const text = norm(textOf(item)); return words.every((word) => text.includes(word)); });
}
