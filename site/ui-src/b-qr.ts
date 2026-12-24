// 오늘 할 것을 주소 하나로(PC 의 QR → 휴대폰). 주소의 # 뒤에만 있어서 서버로 가지 않아요.
// 받는 쪽은 무엇이 올지 모르니 모양을 하나하나 보고, 틀린 것은 버려요. 이름을 아는지는 화면(real-b.js)이 한 번 더 봐요.
export type QrItem = { u: string; k: "run" | "str"; id: string; m: number; rd?: number; mv?: string[]; ci?: string };
const MAX = 12;
export const QR_HOME = "https://robom.kr/m/#today";

/** 훈련 하나의 이름표를 주소에 넣을 수 있는 글자로. 같은 훈련은 늘 같은 이름표라 두 번 담기지 않아요. */
export const qrId = (u: string) => u.replace(/[^\w-]/g, "-").slice(0, 40);

export function packToday(items: readonly QrItem[]): string {
  const text = JSON.stringify({ v: 1, i: items.slice(0, MAX).map(({ u, k, id, m, rd, mv, ci }) => ({ u: qrId(u), k, id, m, ...(rd ? { rd } : {}), ...(mv?.length ? { mv } : {}), ...(ci ? { ci } : {}) })) });
  return btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function openToday(text: string): QrItem[] {
  if (!/^[\w-]{4,8000}$/.test(text)) return [];
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0))));
  } catch { return []; }
  const list = (data as { v?: unknown; i?: unknown } | null)?.v === 1 ? (data as { i?: unknown }).i : null;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: QrItem[] = [];
  for (const raw of list.slice(0, MAX) as unknown[]) {
    if (!raw || typeof raw !== "object") continue;
    const { u, k, id, m, rd, mv, ci } = raw as Record<string, unknown>;
    if (typeof u !== "string" || !/^[\w-]{1,40}$/.test(u) || seen.has(u)) continue;
    if ((k !== "run" && k !== "str") || typeof id !== "string" || !id || id.length > 300 || /[<>&"'`|]/.test(id)) continue;
    if (typeof m !== "number" || !Number.isInteger(m) || m < 5 || m > 360) continue;
    seen.add(u);
    out.push({
      u, k, id, m,
      ...(k === "str" && typeof rd === "number" && Number.isInteger(rd) && rd >= 1 && rd <= 5 ? { rd } : {}),
      ...(k === "str" && Array.isArray(mv) && mv.length <= 20 && mv.every((key) => typeof key === "string" && /^\w{1,20}$/.test(key)) ? { mv: mv as string[] } : {}),
      ...(typeof ci === "string" && /^[\w-]{1,40}$/.test(ci) ? { ci } : {}),
    });
  }
  return out;
}
