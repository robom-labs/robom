// 대회 링크의 주소 이름(호스트)을 사람이 읽는 글로(대회 상세 접수 칸 · 확인한 곳).
// 한글 도메인은 자료에 "xn--…"(퓨니코드)로 들어올 수 있다 → 한글로 풀어 보여 준다(REQUESTS D1 → 5, 12/10).
// 서버(정적 굽기)와 브라우저 모두에서 같은 결과가 나오게 RFC 3492 풀기만 직접 한다(바깥 꾸러미 없음).

const BASE = 36;
const T_MIN = 1;
const T_MAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_N = 128;

function adapt(delta: number, points: number, first: boolean) {
  let d = first ? Math.floor(delta / DAMP) : delta >> 1;
  d += Math.floor(d / points);
  let k = 0;
  while (d > ((BASE - T_MIN) * T_MAX) >> 1) {
    d = Math.floor(d / (BASE - T_MIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - T_MIN + 1) * d) / (d + SKEW));
}

function digit(code: number) {
  if (code >= 48 && code <= 57) return code - 22; // 0-9 → 26-35
  if (code >= 65 && code <= 90) return code - 65; // A-Z
  if (code >= 97 && code <= 122) return code - 97; // a-z
  return BASE;
}

/** 퓨니코드 한 조각("js0bk9…", 앞의 xn-- 뺀 것)을 풀어 낸다. 잘못된 글이면 null. */
export function decodePunycode(input: string): string | null {
  const out: number[] = [];
  const cut = input.lastIndexOf("-");
  for (let i = 0; i < Math.max(cut, 0); i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 0x80) return null;
    out.push(code);
  }
  let n = INITIAL_N;
  let bias = INITIAL_BIAS;
  let i = 0;
  for (let index = cut > 0 ? cut + 1 : 0; index < input.length;) {
    const oldi = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (index >= input.length) return null;
      const d = digit(input.charCodeAt(index++));
      if (d >= BASE) return null;
      i += d * w;
      const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias;
      if (d < t) break;
      w *= BASE - t;
      if (!Number.isSafeInteger(i) || !Number.isSafeInteger(w)) return null;
    }
    bias = adapt(i - oldi, out.length + 1, oldi === 0);
    n += Math.floor(i / (out.length + 1));
    i %= out.length + 1;
    if (n > 0x10ffff) return null;
    out.splice(i, 0, n);
    i += 1;
  }
  return String.fromCodePoint(...out);
}

/** "xn--…" 조각이 든 도메인을 한글로. 못 풀면 그 조각은 그대로 둔다. */
export function domainToReadable(host: string) {
  return host
    .split(".")
    .map((label) => (/^xn--/i.test(label) ? decodePunycode(label.slice(4).toLowerCase()) ?? label : label))
    .join(".");
}

/** 링크 주소 → 화면에 보일 주소 이름: 앞의 http(s)://·www. 를 떼고, 경로·물음표 앞까지, 한글 도메인은 한글로. */
export function readableHost(url: string) {
  const host = url.replace(/^https?:\/\/(www\.)?/i, "").split(/[/?#:]/)[0];
  try { return domainToReadable(decodeURIComponent(host)); } catch { return domainToReadable(host); }
}
