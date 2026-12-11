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

// ── 달력 칸 이름 2판(v2 5 대회 B-7): 잘린 말 대신 "지역 + 종류"("하남 트레일" · "인천 하프" · "춘천 마라톤") ──
type NameRace = { sido: string; city: string | null; kind: "road" | "trail"; distances: readonly { group: string }[] };

/** 종류 낱말: 트레일 → 가장 긴 도로 종목(울트라 · 마라톤 · 하프 · 10K · 5K) → 그 밖 "런". */
export function raceKindWord(race: Pick<NameRace, "kind" | "distances">) {
  const has = (group: string) => race.distances.some((item) => item.group === group);
  if (race.kind === "trail" || has("trail")) return "트레일";
  if (has("ultra")) return "울트라";
  if (has("full")) return "마라톤";
  if (has("half")) return "하프";
  if (has("10k")) return "10K";
  if (has("5k")) return "5K";
  return "런";
}

/** 지역 낱말: 시·군·구 이름에서 "시·군·구"를 뗀다("하남시" → "하남", "해운대구" → "해운대"). 동구·중구처럼 겹치는 이름이나 모르면 시·도. */
export function raceRegionWord(race: Pick<NameRace, "sido" | "city">) {
  const city = race.city?.trim().split(/\s+/)[0];
  // 여러 도시에 같은 이름이 있는 구(동구 · 중구 · 서구 · 남구 · 북구)는 시·도로("대구 트레일").
  if (!city || /^[동서남북중]구$/.test(city)) return race.sido;
  const cut = city.replace(/(특별자치시|특별자치도|시|군|구)$/, "");
  return cut.length >= 2 ? cut : city;
}

/**
 * 달력 칸 이름 = 지역 + 종류. 칸 폭(`budget`, 한글 1자 = 1)에 안 들어가면 차례로
 * 붙여 쓰기 → 시·도 + 종류("해운대 트레일" → "부산 트레일") → 지역만 → 시·도만. 그래도 넘치면 앞 글자만(낱말 중간을 자르지 않게 마지막 수단).
 */
export function raceCellName(race: NameRace, budget = 5.4) {
  const region = raceRegionWord(race);
  const kind = raceKindWord(race);
  const tries = [`${region} ${kind}`, `${region}${kind}`, `${race.sido} ${kind}`, region, race.sido];
  const fit = tries.find((text) => textEm(text) <= budget);
  if (fit) return fit;
  let out = "";
  for (const ch of region) { if (textEm(out + ch) > budget) break; out += ch; }
  return out;
}

/** 폰 칸(아주 좁음): 지역만("하남" · "해운대"). 넘치면(전남광주) 종류("트레일"). */
export function raceCellTiny(race: NameRace, budget = 3.4) {
  const region = raceRegionWord(race);
  if (textEm(region) <= budget) return region;
  const kind = raceKindWord(race);
  return textEm(kind) <= budget ? kind : [...region].slice(0, Math.floor(budget)).join("");
}
