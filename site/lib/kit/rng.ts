// 날짜 씨앗 뽑기(§64-2 라): 같은 글(날짜 + 소금)이면 사이트 · 앱 어디서나 같은 수가 나와요.
// 글 → FNV-1a 32비트 → mulberry32. Math.imul · >>> 0 만 써서 JS 엔진이 달라도 값이 같아요.

/** 글을 32비트 수로(FNV-1a, UTF-16 글자 단위). */
export function hashSeed(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** 씨앗 글로 0 이상 1 미만 수를 차례로 내는 함수(mulberry32). */
export function seededRandom(seed: string): () => number {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 0 … count-1 가운데 하나. */
export const pickIndex = (rand: () => number, count: number) => Math.min(count - 1, Math.floor(rand() * count));

/** 씨앗 글: 날짜 | 무엇 | 소금(블록 id 등) | 다시 뽑은 수. */
export const kitSeed = (date: string, what: string, salt = "", reroll = 0) => `${date}|${what}|${salt}|${reroll}`;
