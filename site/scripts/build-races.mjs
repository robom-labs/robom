// 대회 자료 공장(race-factory)의 races-2027.json을 사이트용 data/races.json 한 파일로 바꾼다.
// 사용: node scripts/build-races.mjs [races-2027.json 경로]   (기본: 저장소의 race-factory/races-2027.json. 결과 JSON을 커밋한다.)
//   자료를 새로 고치는 흐름 전체는 race-factory/README.md · race-factory/ROUTINE.md.
// 규칙: 공식 페이지로 확인한 사실만 옮긴다. verify 메모 글은 사이트로 보내지 않고 needsCheck 표시만 남긴다.
import { readFile, writeFile } from "node:fs/promises";

import { fileURLToPath } from "node:url";

const sourcePath = process.argv[2] ?? fileURLToPath(new URL("../../race-factory/races-2027.json", import.meta.url));

import { applyRaceCorrections, loadCorrections } from "./data-corrections.mjs";

// 원본(자료 공장)은 예전 시·도 이름(광주·전남)을 쓴다. 사이트 이름(전남광주)으로는 data-corrections 가 바꾼다.
const SIDO = ["서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const STATUS = { 확정: "confirmed", 예정: "tentative", 미정: "tba" };

/** 종목 글자를 화면용 이름과 묶음 열쇠로 바꾼다. */
function distance(raw) {
  const text = String(raw).trim();
  if (text === "풀") return { label: "풀", group: "full", km: 42.195 };
  if (text === "하프") return { label: "하프", group: "half", km: 21.0975 };
  const trail = text.match(/^트레일\s*([\d.]+)K$/i);
  if (trail) return { label: `트레일 ${trail[1]}K`, group: "trail", km: Number(trail[1]) };
  const road = text.match(/^([\d.]+)K$/i);
  if (road) {
    const km = Number(road[1]);
    const group = km === 5 ? "5k" : km === 10 ? "10k" : km > 42.2 ? "ultra" : "etc";
    return { label: `${road[1]}K`, group, km };
  }
  return { label: text, group: "etc", km: null };
}

const source = JSON.parse(await readFile(sourcePath, "utf8"));
const seen = new Set();
const races = source.map((race) => {
  if (!/^[a-z0-9-]+$/.test(race.id)) throw new Error(`id 형식 오류: ${race.id}`);
  if (seen.has(race.id)) throw new Error(`id 중복: ${race.id}`);
  seen.add(race.id);
  if (!SIDO.includes(race.sido)) throw new Error(`${race.id}: 시·도 ${race.sido}`);
  if (!STATUS[race.status]) throw new Error(`${race.id}: 상태 ${race.status}`);
  if (!race.official_url) throw new Error(`${race.id}: 공식 주소 없음`);
  const trailRace = race.type === "트레일";
  const distances = (race.distances ?? []).map(distance).sort((a, b) => (b.km ?? 0) - (a.km ?? 0));
  const fee = race.fee && typeof race.fee === "object"
    ? Object.fromEntries(Object.entries(race.fee).filter(([, won]) => Number.isFinite(won)).map(([key, won]) => [distance(key).label, won]))
    : null;
  const checked = race.sources.map((item) => item.checked).sort().at(-1);
  return {
    id: race.id,
    name: race.name,
    year: race.year,
    date: race.date ?? null,
    startTime: race.start_time ?? null,
    sido: race.sido,
    city: race.city ?? null,
    venue: race.venue ?? null,
    kind: trailRace ? "trail" : "road",
    distances: distances.map(({ label, group }) => ({ label, group: trailRace ? "trail" : group })),
    regOpen: race.registration?.open ?? null,
    regClose: race.registration?.close ?? null,
    fee: fee && Object.keys(fee).length ? fee : null,
    capacity: Number.isInteger(race.capacity) ? race.capacity : null,
    organizer: race.organizer ?? null,
    officialUrl: race.official_url,
    registrationUrl: race.registration_url ?? null,
    status: STATUS[race.status],
    prevDate: race.prev_edition?.date ?? null,
    needsCheck: Boolean(race.verify),
    checked,
    sources: race.sources.map(({ url, checked: day }) => ({ url, checked: day })),
  };
});

// 같은 대회가 두 번 들어온 경우(이름·시·도·날짜가 같음)는 칸이 더 많이 찬 쪽을 남기고 출처를 합친다.
const filled = (race) => Object.values(race).filter((value) => value != null && !(Array.isArray(value) && !value.length)).length;
const byKey = new Map();
for (const race of races) {
  const key = `${race.name.replace(/\s+/g, "")}|${race.sido}|${race.date ?? race.prevDate ?? ""}`;
  const kept = byKey.get(key);
  if (!kept) { byKey.set(key, race); continue; }
  const [winner, loser] = filled(race) > filled(kept) ? [race, kept] : [kept, race];
  for (const source of loser.sources) if (!winner.sources.some((item) => item.url === source.url)) winner.sources.push(source);
  winner.checked = winner.sources.map((item) => item.checked).sort().at(-1);
  byKey.set(key, winner);
  console.warn(`같은 대회 합침: ${loser.id} → ${winner.id} (자료 공장 batches/_fixes.json 에서도 바로잡아 주세요)`);
}
races.length = 0;
races.push(...byKey.values());

// 자료 점검에서 근거와 함께 찾은 바로잡기·행정구역 변경(data/corrections/*.json).
console.log(`바로잡기 ${applyRaceCorrections(races, await loadCorrections())}칸`);

// 날짜 있는 대회를 날짜순으로, 날짜 미정은 지난 대회 달 순으로 뒤에 둔다.
races.sort((a, b) => {
  if (a.date && b.date) return a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "ko");
  if (a.date) return -1;
  if (b.date) return 1;
  return (a.prevDate ?? "9999").slice(5).localeCompare((b.prevDate ?? "9999").slice(5)) || a.name.localeCompare(b.name, "ko");
});

const asOf = races.map((race) => race.checked).sort().at(-1);
const output = { asOf, count: races.length, races };
await writeFile(new URL("../data/races.json", import.meta.url), `${JSON.stringify(output)}\n`);
console.log(`data/races.json · ${races.length}개 · 자료 기준일 ${asOf} · 날짜 있는 대회 ${races.filter((race) => race.date).length}개`);

// 브라우저가 가볍게 읽는 곁가지 파일: 기준일(서버 렌더의 '오늘')과 찾기용 목록.
// moved: 하나로 합친 대회의 없어진 id → 남은 id(batches/_fixes.json 의 same_as). 옛 주소와 저장된 내 대회가 남은 대회로 이어진다(lib/race-moved.ts).
const fixes = JSON.parse(await readFile(new URL("../../race-factory/batches/_fixes.json", import.meta.url), "utf8"));
const sameAs = new Map(fixes.filter((fix) => fix.same_as).map((fix) => [fix.id, fix.same_as]));
const live = new Set(races.map((race) => race.id));
const moved = {};
for (const id of [...sameAs.keys()].sort()) {
  let to = id;
  for (let i = 0; i < sameAs.size && sameAs.has(to); i += 1) to = sameAs.get(to);
  if (!live.has(id) && live.has(to)) moved[id] = to;
}
await writeFile(new URL("../data/races-meta.json", import.meta.url), `${JSON.stringify({ asOf, count: races.length, moved })}\n`);
await writeFile(new URL("../data/races-search.json", import.meta.url), `${JSON.stringify(races.map((race) => [race.id, race.name, race.sido, race.city, race.date]))}\n`);

// 자료 고르기(2026-12-07): 새로 들어온 대회도 다른 대회와 같은 칸을 갖게 — 날짜(올해·작년)를 아는데 지난 5년 날씨가 없는 대회를 알려 준다.
// 날씨는 race-factory/detail/past_weather.py 가 만든다(기상청 ASOS · 열쇠는 환경 변수). tests/data-coverage.test.mjs 가 빠진 것을 실패로 본다.
{
  const weather = JSON.parse(await readFile(new URL("../data/race-weather.json", import.meta.url), "utf8")).races;
  const noWeather = races.filter((race) => (race.date || race.prevDate) && !weather[race.id]).map((race) => race.id);
  if (noWeather.length) {
    console.warn(`지난 날씨가 없는 대회 ${noWeather.length}개: ${noWeather.join(", ")}`);
    console.warn("  → set -a; . <kma.env>; set +a; python3 -I race-factory/detail/past_weather.py --races site/data/races.json --out site/data/race-weather.json");
  }
  const noOrganizer = races.filter((race) => !race.organizer).length;
  console.log(`칸 점검: 주최 없음 ${noOrganizer}개 · 날씨 없음 ${noWeather.length}개 (자세히: node scripts/data-coverage.mjs)`);
}

// 지난 대회 값과 제한 시간(빈칸을 채우는 자료)도 같이 새로 만든다.
await (await import("./build-race-last.mjs")).buildRaceLast();
