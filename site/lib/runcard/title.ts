// 인증 글 자동 제목(REVISION_v24 §63-4 나 · 표 7줄). 60자 안 · 날짜는 달린 날 · 짧고 고치기 쉽게.
//
// 앞섬(정한 것): 내 대회 날 > 도장 > 훈련 이름 > 그냥 종류.
//   - race  : 그날의 대회 이름 + 종목(예 "○○마라톤 하프") → `12/12 토 · ○○마라톤 하프`.
//             부르는 쪽이 `raceTitleText(raceForRun({ …, auto: true }, races))` 로 만들어 넘겨요(lib/race-of-run.ts · #239).
//             raceForRun: 내 대회를 먼저 · 아니면 그날 그 시·군·구 확정 대회가 딱 하나일 때만 · 길 없는 기록은 내 대회일 때만.
//             #239 가 들어가기 전에는 넘기지 않아요(대회 이름 없는 제목).
//   - stamp : 그 기록으로 받은 도장(예 "첫 5K") → `12/12 토 · 첫 5K`
//   - 아니면 기록 줄마다 `이름 거리` 또는 `이름 시간`을 " + " 로 이어요. 이름 = 훈련 이름(label)이 있으면 그것, 없으면 종류 이름.
//     거리가 있으면(근력 아님) 소수 첫째 km(`러닝 5.2km`), 없으면 분(`러닝 30분` · `근력 30분`).
// 걷뛰(walkrun)의 종류 이름은 "걷뛰"(표의 "걷기 · 걷뛰" 줄 — 걷기는 "걷기").
import { dayText, kmTitleText, minutesText } from "./format";
import type { ItemKind } from "./types";

export const TITLE_MAX = 60;

export const KIND_LABEL: Record<ItemKind, string> = { run: "러닝", walk: "걷기", walkrun: "걷기·달리기", strength: "근력" };

/** raceForRun(…) 의 답(#239 RunRace 중 쓰는 두 칸) → 제목의 대회 자리 글. 없으면 null. 이 폴더 밖을 불러오지 않으려고 모양만 받아요. */
export function raceTitleText(race: { titleName: string; distance?: string | null } | null | undefined): string | null {
  if (!race) return null;
  const text = cleanText([race.titleName, race.distance ?? ""].join(" "));
  return text || null;
}

export type TitleItem = { kind: ItemKind; label?: string | null; km?: number | null; sec: number };
export type TitleInput = {
  /** 달린 날 YYYY-MM-DD */
  date: string;
  items: readonly TitleItem[];
  /** 내 대회 날이면 대회 이름 + 종목 */
  race?: string | null;
  /** 받은 도장 이름 */
  stamp?: string | null;
};

/** 줄바꿈 · 탭 · 제어 문자 → 빈칸, 빈칸 여러 개 → 하나, 앞뒤 빈칸 없앰 */
export function cleanText(text: string | null | undefined): string {
  if (typeof text !== "string") return "";
  return text
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 글자(코드 포인트) 단위로 max 자 안에 자르고, 잘렸으면 끝에 "…". 반쪽 글자(서로게이트)를 남기지 않아요. */
export function clipTitle(text: string, max = TITLE_MAX): string {
  const chars = Array.from(cleanText(text));
  if (chars.length <= max) return chars.join("");
  const cut = chars.slice(0, max - 1).join("").replace(/[\s\u00b7+]+$/u, "");
  return `${cut}…`;
}

function itemText(item: TitleItem): string {
  const name = cleanText(item.label) || KIND_LABEL[item.kind] || "운동";
  const km = typeof item.km === "number" && Number.isFinite(item.km) ? item.km : 0;
  if (item.kind !== "strength" && km >= 0.05) return `${name} ${kmTitleText(km)}km`;
  const time = minutesText(item.sec);
  return time ? `${name} ${time}` : name;
}

/** 자동 제목. 예: `12/12 토 · 러닝 5.2km + 근력 30분`. 언제나 60자 이하. */
export function autoTitle(input: TitleInput): string {
  const day = dayText(input.date);
  const race = cleanText(input.race);
  const stamp = cleanText(input.stamp);
  let body: string;
  if (race) body = race;
  else if (stamp) body = stamp;
  else body = (input.items ?? []).map(itemText).filter(Boolean).join(" + ") || "운동";
  return clipTitle(day ? `${day} · ${body}` : body);
}
