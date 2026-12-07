// 자료 점검(2026-12-06)에서 근거와 함께 찾은 바로잡기를 대회·장소 자료에 적용한다.
// 바로잡기 목록은 data/corrections/*.json 이다. 규칙:
//  - 칸의 지금 값이 목록의 current 와 같을 때만 correct 로 바꾼다. 이미 correct 면 그대로 둔다(여러 번 돌려도 같다).
//  - 둘 다 아니면(원본이 바뀐 것) 멈춘다. 사람이 근거를 다시 봐야 한다.
//  - 바꾼 대회에는 근거 주소를 출처(sources)에 더한다. 줄에 checked(확인한 날)가 있으면 그 날을 출처 확인 날로 쓴다.
//  - 행정구역: 광주·전남 → "전남광주"(2026-07-01 통합), 인천 새 구는 admin-areas.json 대로.
// 사용: node scripts/data-corrections.mjs          (data/races.json · data/places.json 을 고쳐 쓴다)
//       build-races.mjs 도 races.json 을 쓰기 전에 applyRaceCorrections 를 부른다.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const dataUrl = (name) => new URL(`../data/${name}`, import.meta.url);
const readJson = async (name) => JSON.parse(await readFile(dataUrl(name), "utf8"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const CHECKED = "2026-12-06";

/** 한 칸 바로잡기. 바꿨으면 true, 이미 맞으면 false, 근거와 다르면 던진다. */
function fix(record, item, label) {
  const now = record[item.field] ?? null;
  if (same(now, item.correct)) return false;
  if (!same(now, item.current)) throw new Error(`${label} ${item.id}.${item.field}: 지금 값 ${JSON.stringify(now)} 이 점검 때 값 ${JSON.stringify(item.current)} 과 달라요`);
  record[item.field] = item.correct;
  return true;
}

export async function loadCorrections() {
  return {
    races: await readJson("corrections/races.json"),
    places: await readJson("corrections/places.json"),
    admin: await readJson("corrections/admin-areas.json"),
    notes: await readJson("corrections/notes.json"),
  };
}

function mergeSido(record, notes) {
  const { from, to } = notes.sidoMerge;
  if (!from.includes(record.sido)) return false;
  record.sido = to;
  return true;
}

/** 대회 목록(사이트 모양)에 바로잡기를 적용한다. 바꾼 줄 수를 돌려준다. */
export function applyRaceCorrections(races, { races: fixes, admin, notes }) {
  const byId = new Map(races.map((race) => [race.id, race]));
  let changed = 0;
  for (const item of fixes) {
    const race = byId.get(item.id);
    if (!race) throw new Error(`대회 ${item.id} 가 없어요`);
    // 줄마다 확인한 날(checked)이 있으면 그 날, 없으면 첫 점검 날(2026-12-06).
    const checked = item.checked ?? CHECKED;
    // race.checked(대회 자료 기준일)는 건드리지 않는다: 그 최댓값이 races.json asOf(서버 렌더의 '오늘')가 된다.
    if (fix(race, item, "대회")) changed += 1;
    const known = race.sources.find((source) => source.url === item.source_url);
    if (!known) race.sources.push({ url: item.source_url, checked });
    else if (checked > known.checked) known.checked = checked;
  }
  for (const item of admin.filter((entry) => entry.file === "races.json")) {
    const race = byId.get(item.id);
    if (!race) throw new Error(`대회 ${item.id} 가 없어요`);
    if (fix(race, item, "대회")) changed += 1;
  }
  for (const race of races) {
    if (mergeSido(race, notes)) changed += 1;
    const check = notes.organizerCheck.ids.includes(race.id);
    if (Boolean(race.organizerCheck) !== check) { race.organizerCheck = check; changed += 1; }
  }
  for (const id of notes.organizerCheck.ids) if (!byId.has(id)) throw new Error(`확인 필요 대회 ${id} 가 없어요`);
  return changed;
}

export function applyPlaceCorrections(places, { places: fixes, admin, notes }) {
  const byId = new Map(places.map((place) => [place.id, place]));
  let changed = 0;
  for (const item of [...fixes, ...admin.filter((entry) => entry.file === "places.json")]) {
    const place = byId.get(item.id);
    if (!place) throw new Error(`장소 ${item.id} 가 없어요`);
    if (fix(place, item, "장소")) changed += 1;
  }
  for (const place of places) if (mergeSido(place, notes)) changed += 1;
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const corrections = await loadCorrections();
  const races = await readJson("races.json");
  const raceChanges = applyRaceCorrections(races.races, corrections);
  await writeFile(dataUrl("races.json"), `${JSON.stringify(races)}\n`);
  await writeFile(dataUrl("races-search.json"), `${JSON.stringify(races.races.map((race) => [race.id, race.name, race.sido, race.city, race.date]))}\n`);
  const places = await readJson("places.json");
  const placeChanges = applyPlaceCorrections(places.places, corrections);
  await writeFile(dataUrl("places.json"), `${JSON.stringify(places)}\n`);
  console.log(`바로잡기: 대회 ${raceChanges}칸 · 장소 ${placeChanges}칸`);
}
