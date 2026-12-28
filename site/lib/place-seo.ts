// 코스 쪽 검색 제목(PLAN_354): "월명공원 러닝 코스 0.9km, 전북 군산시". 이름에 이미 있는 말(러닝, 코스, 시 이름)은 되풀이하지 않는다.
import { placeArea, type Place } from "@/data/places";
import { briefName, fitTitle } from "./seo-text";

export function placeTitle(place: Place, km: string): string {
  // 괄호 안이 앞 이름이나 지역을 되풀이하면 뺀다: 회동수원지(회동수원지 둘레길), 몰운대(부산)
  const base = place.name.replace(/\s*\(([^)]*)\)/, (whole, inside: string, at: number) => (inside.includes(place.name.slice(0, at).trim()) || inside === place.sido ? "" : whole));
  const name = briefName(base, 18);
  const run = name.includes("러닝") ? "" : " 러닝";
  const course = name.includes("코스") ? "" : " 코스";
  const area = placeArea(place).split(" ").filter((word) => !name.includes(word) && !name.startsWith(word.replace(/[시군구]$/, "") + " ")).join(" ");
  return fitTitle([`${name}${run}${course}${km ? ` ${km}km` : ""}`, area]);
}
