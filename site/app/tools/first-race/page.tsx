// 러닝 도구 · first-race(⑱-9). 다가오는 5K 대회(로봄 대회 자료)를 서버에서 골라 넘긴다.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { FirstRaceTool } from "@/components/tools/FirstRaceTool";
import { RACES, RACES_TODAY } from "@/data/races";

export const metadata = engineMeta("first-race");

const FIVE_K = RACES.filter((race) => race.date && race.date >= RACES_TODAY && race.distances.some((d) => d.group === "5k"))
  .map((race) => ({ id: race.id, name: race.name, date: race.date!, sido: race.sido }))
  .sort((a, b) => a.date.localeCompare(b.date));

export default function Page() {
  return <EngineToolPage slug="first-race"><FirstRaceTool races={FIVE_K} today={RACES_TODAY} /></EngineToolPage>;
}
