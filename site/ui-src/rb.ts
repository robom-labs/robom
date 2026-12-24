// window.RB: 화면 js(보통 스크립트)가 부르는 사이트 기능. a.ts · b.ts 가 저마다 자기 것을 더한다.
export const RB = ((globalThis as { RB?: Record<string, unknown> }).RB ??= {}) as Record<string, unknown>;

/** 이름이 겹치면 멈춘다(a.ts 와 b.ts 가 서로 덮지 않게). */
export function offer(parts: Record<string, unknown>) {
  for (const [name, value] of Object.entries(parts)) {
    if (name in RB) throw new Error(`RB.${name} 이 이미 있음`);
    RB[name] = value;
  }
}
