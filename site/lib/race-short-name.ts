// ── 달력 칸 안 짧은 이름(§53): 칸 폭에 한 줄로 들어가게(잘림·줄임표 없이) 앞에서 몇 낱말만 ──
/** 글자 폭 어림(1 = 한글 한 자). 영문 대문자 0.68 · 소문자·숫자 0.56 · 띄어쓰기 0.3 · 그 밖 0.6. */
export function textEm(text: string) {
  let em = 0;
  for (const ch of text) {
    if (/[가-힣ㄱ-ㅎ一-龥]/.test(ch)) em += 1;
    else if (ch === " ") em += 0.3;
    else if (/[A-Z]/.test(ch)) em += 0.68;
    else if (/[a-z0-9]/.test(ch)) em += 0.56;
    else em += 0.6;
  }
  return em;
}

const DROP_WORD = /^(제?\d+회|20\d\d년?|\d+(st|nd|rd|th)|전국|국제|대회|마라톤|마라톤대회|하프마라톤|축제|페스티벌|페스타|레이스|로드레이스|트레일런|런페스타|in|IN)$/;
const SIDO_WORD = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)$/;
const DROP_TAIL = /(하프마라톤대회|마라톤대회|마라톤|로드레이스|트레일런|대회|축제|페스티벌|페스타)$/;

/**
 * 대회 이름 → 달력 칸 짧은 이름. 괄호·회차·연도·"마라톤 대회" 같은 꼬리를 떼고, 한글이 있으면 뒤에 붙은 영어 낱말은 뺀 뒤
 * 앞에서부터 낱말을 붙여 `budget`(글자 폭, 한글 1자 = 1) 안에서 멈춘다. 첫 낱말이 길면 앞 글자만.
 */
export function shortRaceName(name: string, budget = 4.5) {
  const plain = name.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/[“”"'‘’]/g, "").replace(/\s+/g, " ").trim();
  let words = plain.split(" ").map((word) => (DROP_WORD.test(word) ? "" : word.replace(DROP_TAIL, "") || word)).filter((word) => word && !DROP_WORD.test(word));
  // 한글 낱말 뒤에 붙은 영어 이름(번역)은 뺀다. 앞에 오는 영어(JTBC·MBN 등)는 남긴다.
  const firstKo = words.findIndex((word) => /[가-힣]/.test(word));
  if (firstKo >= 0) words = words.filter((word, index) => index <= firstKo || /[가-힣]/.test(word));
  // 앞의 시·도 이름(부산·서울…)은 다른 낱말이 있으면 뺀다: "부산 금정산성" → "금정산성"
  if (words.length > 1 && SIDO_WORD.test(words[0])) words = words.slice(1);
  if (!words.length) words = plain.split(" ");
  let out = "";
  for (const word of words) {
    const next = out ? `${out} ${word}` : word;
    if (textEm(next) <= budget) { out = next; continue; }
    if (!out) {
      for (const ch of word) { if (textEm(out + ch) > budget) break; out += ch; }
    }
    break;
  }
  return out;
}
