// 검색 결과에 보이는 제목과 설명을 다듬는다(PLAN_354). 네이버 안내: 제목은 길지 않게, 같은 말 되풀이 없이, 설명은 한두 문장.
// 모든 쪽이 lib/seo 의 pageMeta 를 지나므로 여기 한 곳에서 지킨다.

/** 제목은 " | 로봄"(5자)까지 40자, 설명은 90자. */
export const TITLE_MAX = 35;
export const DESCRIPTION_MAX = 90;

/** 가운뎃점과 화살표는 쉼표로. "3·1절"처럼 숫자 사이는 그대로 둔다. */
const plain = (text: string) => text
  .replace(/(?<![가-힣])[가-힣](?:·[가-힣]){2,}(?![가-힣])/g, (word) => word.replaceAll("·", "")) // 북·도·사·수·불 → 북도사수불
  .replace(/\s*→\s*/g, ", ")
  .replace(/(?<!\d)\s*·\s*|\s*·\s*(?!\d)|\s+·\s+/g, ", ")
  .replace(/\s+/g, " ")
  .trim();

export const tidyTitle = (text: string) => plain(text);

/** 앞에서부터 들어가는 만큼만 잇는다. 첫 조각(이름)은 길어도 둔다. */
export function fitTitle(parts: readonly (string | null | undefined)[], max = TITLE_MAX): string {
  let out = "";
  for (const part of parts) {
    if (!part) continue;
    const next = out ? `${out}, ${part}` : part;
    if (out && plain(next).length > max) break;
    out = next;
  }
  return plain(out);
}

/** 이름이 길 때만 괄호와 덧붙은 말(인증 이름, "with ○○")을 뺀다. 본문과 구조화 자료에는 원래 이름이 있다. */
export function briefName(name: string, max: number): string {
  if (name.length <= max) return name;
  const brief = name
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/UTMB\s*INDEX|\/?\s*ITRA|\s인증(?=\s|$)|\swith\s.+$|\sin\s.+$/gi, " ")
    .replace(/(?<=[가-힣].*)(?:\s+[A-Za-z]+)+$/, "") // 우리말 이름 뒤에 덧붙은 영어 이름
    .replace(/\s+/g, " ")
    .replace(/^[\s,·/]+|[\s,·/]+$/g, "");
  return brief.length >= 4 ? brief : name;
}

/** 90자를 넘으면 뒤 문장부터 뺀다(말허리를 자르지 않는다). */
export function tidyDescription(text: string, max = DESCRIPTION_MAX): string {
  const sentences = plain(text).split(/(?<=[.?!])\s+/).filter(Boolean);
  let out = sentences[0] ?? "";
  for (const sentence of sentences.slice(1)) {
    if (`${out} ${sentence}`.length > max) break;
    out = `${out} ${sentence}`;
  }
  return out;
}
