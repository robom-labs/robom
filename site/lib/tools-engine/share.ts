// 도구 값 ↔ 주소(?a=1&b=2). 주소 공유로 같은 결과가 나오게(⑨ 11b). 숫자 · 짧은 글만, 사람 정보는 넣지 않는다.
export type ToolState = Record<string, number | string>;

const KEY = /^[a-z][a-z0-9]{0,11}$/;

/** 값 → 주소 뒤 글자("km=10&t=3000"). 빈 값 · 이상한 열쇠는 뺀다. 열쇠 순서는 가나다(같은 값 = 같은 주소). */
export function encodeState(state: ToolState): string {
  return Object.keys(state)
    .filter((key) => KEY.test(key) && state[key] !== "" && state[key] != null && (typeof state[key] !== "number" || Number.isFinite(state[key])))
    .sort()
    .map((key) => `${key}=${encodeURIComponent(String(typeof state[key] === "number" ? Math.round((state[key] as number) * 1000) / 1000 : state[key]))}`)
    .join("&");
}

/** 주소 뒤 글자 → 값. shape 에 있는 열쇠만 받는다("n" = 숫자 · "s" = 글 40자까지). */
export function decodeState<K extends string>(query: string, shape: Record<K, "n" | "s">): Partial<Record<K, number | string>> {
  const out: Partial<Record<K, number | string>> = {};
  const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  for (const key of Object.keys(shape) as K[]) {
    const raw = params.get(key);
    if (raw == null || raw === "") continue;
    if (shape[key] === "n") {
      const value = Number(raw);
      if (Number.isFinite(value)) out[key] = value;
    } else if (raw.length <= 40) out[key] = raw;
  }
  return out;
}
