// 도구 값 기억·공유 주소(대개편 11b). 순수 함수만(node 시험에서 바로 읽음) — 화면 훅은 components/tools/use-tool-state.ts.
// - 내 값: 이 브라우저 localStorage `robom:tool:<도구>:v1` 에(몸무게·나이·심박도 여기만).
// - 공유 주소: 개인정보가 아닌 칸만 `?d=half&t=1:45:00` 처럼. 몸무게·나이·심박은 주소에 넣지 않는다(tools-spec).
// - 열 때 순서: 기본값 < 이 브라우저에 기억한 값 < 끼운 화면이 준 값 < 주소의 값(받은 링크를 열면 그 값이 보인다).
// 값은 늘 같은 기준 글: 시간 "1:45:00", 페이스 "4:59"(1km당), 거리 "half" 또는 km 숫자 — 마일 설정이어도 주소는 km 기준.

export const TOOL_STORAGE_PREFIX = "robom:tool:";
export const toolStorageKey = (id: string) => `${TOOL_STORAGE_PREFIX}${id}:v1`;

export type ToolValues = Record<string, string>;

const CLEAN = /^[0-9a-z.:-]{0,12}$/i;
const clean = (value: unknown): string | null => (typeof value === "string" && CLEAN.test(value) ? value : null);

/** 기억한 글(JSON) → 아는 칸만, 짧은 글자만. 깨진 글이면 {}. */
export function readStored(raw: string | null | undefined, keys: readonly string[]): ToolValues {
  if (!raw) return {};
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return {}; }
  if (!data || typeof data !== "object") return {};
  const out: ToolValues = {};
  for (const key of keys) { const value = clean((data as Record<string, unknown>)[key]); if (value !== null) out[key] = value; }
  return out;
}

/** 공유 주소의 물음 글("?d=half&t=1:45:00"). 빈 칸은 빼고, 넣을 값이 없으면 "". */
export function encodeShare(values: ToolValues, keys: readonly string[]): string {
  const parts: string[] = [];
  for (const key of keys) { const value = clean(values[key]); if (value) parts.push(`${key}=${value}`); }
  return parts.length ? `?${parts.join("&")}` : "";
}

/** 주소 물음 글 → 칸 값. 모르는 이름·이상한 글은 버린다. */
export function decodeShare(search: string, keys: readonly string[]): ToolValues {
  const params = new URLSearchParams(search);
  const out: ToolValues = {};
  for (const key of keys) { const value = clean(params.get(key)); if (value) out[key] = value; }
  return out;
}

/** 열 때 값: 기본 < 기억 < 그 밖(차례대로). 기본에 없는 칸은 버린다. */
export function startValues<T extends ToolValues>(defaults: T, ...sources: ToolValues[]): T {
  const out = { ...defaults };
  for (const source of sources) for (const key of Object.keys(defaults)) if (key in source) (out as ToolValues)[key] = source[key];
  return out;
}
