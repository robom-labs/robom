// 지난 대회 값과 제한 시간을 사이트가 읽는 작은 파일로: race-factory/last-editions.json · time-limits.json → data/race-last.json
// 올해 자료가 아직 없는 칸을 빈칸으로 두지 않고, 어느 해 값인지 적어서 보여 주려고 쓴다(화면: components/race-detail).
// 새 값을 짐작해 만들지 않는다: 두 파일에 있는 것만 옮긴다. `node scripts/build-races.mjs` 끝에 저절로 돈다.
import { readFile, writeFile } from "node:fs/promises";

const read = async (name) => JSON.parse(await readFile(new URL(name, import.meta.url), "utf8"));

/** { "<대회 id>": { l?: { y, v, t, k, c, o }, m?: { y, i: [[종목, 초]] } } } */
export function raceLast(races, last, limits) {
  const out = {};
  for (const race of races) {
    const row = {};
    const old = last[race.id];
    if (old) row.l = Object.fromEntries(Object.entries({ y: old.edition ?? null, v: old.venue, t: old.start, k: old.distances, c: old.capacity, o: old.course }).filter(([key, value]) => key === "y" || (value != null && value !== "")));
    const limit = limits[race.id];
    const items = (limit?.items ?? []).filter((item) => Number.isFinite(item.sec)).map((item) => [item.label.replace(/^트레일/, ""), item.sec]);
    if (items.length) row.m = { y: limit.edition, i: items };
    if (row.l || row.m) out[race.id] = row;
  }
  return out;
}


export async function buildRaceLast() {
  const { races } = await read("../data/races.json");
  const out = raceLast(races, (await read("../../race-factory/last-editions.json")).last, (await read("../../race-factory/time-limits.json")).limits);
  await writeFile(new URL("../data/race-last.json", import.meta.url), `${JSON.stringify(out)}\n`);
  console.log(`data/race-last.json · 지난 대회 값 ${Object.values(out).filter((row) => row.l).length}개 · 제한 시간 ${Object.values(out).filter((row) => row.m).length}개`);
}
if (process.argv[1]?.endsWith("build-race-last.mjs")) await buildRaceLast();
