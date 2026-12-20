// 같은 아이디로 이어 보기 — 합치는 규칙만(서버 · 저장 없음).
// 지난번 맞춘 모습(base: 짧은 지문)을 기억해 두고, 이 기기와 계정 가운데 바뀐 쪽을 따라요.
//  - 한쪽만 바뀜 → 바뀐 쪽 · 둘 다 바뀜 → 이 기기(방금 만진 쪽)
//  - 처음 맞추는 기기(base 없음): 계정에 있으면 계정 것 · 없으면 이 기기 것

/** 글자 → 짧은 지문(53비트 FNV 꼴). 비밀이 아니라 "바뀌었나"만 봐요. */
export function stamp(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** 열쇠 순서와 상관없이 같은 글자. undefined 칸은 빼요. */
export function plainText(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(plainText).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>).filter(([, inner]) => inner !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([key, inner]) => `${JSON.stringify(key)}:${plainText(inner)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}
export const stampOf = (value: unknown) => stamp(plainText(value));

export type Choice = "same" | "send" | "take";

/**
 * 문서 하나(프로그램 · 기록과 목표). null = 없음.
 * base: 지난번 맞춘 지문("" = 그때 없었음 · undefined = 처음 맞추는 기기).
 */
export function pickDoc(local: string | null, remote: string | null, base: string | undefined): Choice {
  if ((local ?? "") === (remote ?? "")) return "same";
  if (base === undefined) return remote !== null ? "take" : "send";
  return (local ?? "") === base ? "take" : "send";
}

/**
 * 여러 줄(달린 기록): 두 쪽을 모두 살리고, 같은 줄이 다르면 지난번 뒤 바뀐 쪽(둘 다면 이 기기).
 * 한쪽에 없다고 지우지 않아요 — 지운 기록은 따로 적은 목록으로만 빼요(docs.ts gone).
 */
export function mergeRows<T extends { id: string }>(local: readonly T[], remote: readonly T[], base: Readonly<Record<string, string>>, print: (row: T) => string): { rows: T[]; toDevice: boolean } {
  const there = new Map(remote.map((row) => [row.id, row]));
  let toDevice = false;
  const rows = local.map((row) => {
    const other = there.get(row.id);
    there.delete(row.id);
    if (!other || print(other) === print(row) || print(row) !== base[row.id]) return row;
    toDevice = true;
    return other;
  });
  return { rows: [...rows, ...there.values()], toDevice: toDevice || there.size > 0 };
}
