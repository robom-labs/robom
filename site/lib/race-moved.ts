// 두 번 들어 있던 대회를 하나로 합치면 없어진 id 가 남는 id 로 이어진다. 표는 data/races-meta.json 의 moved
// (race-factory/batches/_fixes.json 의 same_as 에서 scripts/build-races.mjs 가 만든다). 옛 주소(/races/<옛 id>/)는 새 주소로 넘기고,
// 이미 저장한 내 대회 · 알림 · 고른 종목은 읽을 때 새 id 로 바뀐다.
import meta from "@/data/races-meta.json";

export const MOVED_RACES: Readonly<Record<string, string>> = meta.moved;

/** 지금 쓰는 대회 id. 합쳐진 대회가 아니면 그대로. */
export const raceIdNow = (id: string): string => (Object.hasOwn(MOVED_RACES, id) ? MOVED_RACES[id] : id);

/** 저장 글("id" · "id,id" · "id|값,id|값")의 옛 id 를 새 id 로. 둘 다 있으면 앞의 것 하나만. 바꿀 것이 없으면 받은 글 그대로. */
export function renameRaces(raw: string): string {
  const items = raw.split(",").map((item) => {
    const [id, ...rest] = item.split("|");
    return { was: id, id: raceIdNow(id), rest };
  });
  if (items.every((item) => item.id === item.was)) return raw;
  return items.filter((item, i) => items.findIndex((other) => other.id === item.id) === i).map((item) => [item.id, ...item.rest].join("|")).join(",");
}
