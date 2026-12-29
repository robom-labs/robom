// 자료 고르기 점검: 칸마다 "진짜 값이 있는 항목 수 / 전체"를 센다. 있는 칸이 항목마다 들쭉날쭉하지 않게(2026-12-07 자료 채우기).
// - tests/data-coverage.test.mjs 가 이 숫자로 "채운 비율이 줄면 실패"를 본다.
// - 사람이 볼 때: node scripts/data-coverage.mjs  (표를 찍는다)
// 빈 값 = null·undefined·""·빈 배열·빈 객체. null 은 "주최 측 발표 전"이라는 뜻(화면은 지난 대회 값 또는 칸 없음).
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const readJson = async (name) => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), "utf8"));

export const isFilled = (value) =>
  value !== null && value !== undefined && value !== "" &&
  !(Array.isArray(value) && value.length === 0) &&
  !(typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0);

/** 대회에서 화면에 나오는 칸(비면 지난 대회 값에 해를 적고, 그것도 없으면 칸을 뺀다). */
export const RACE_FIELDS = ["date", "startTime", "city", "venue", "distances", "regOpen", "regClose", "fee", "capacity", "organizer", "registrationUrl", "prevDate"];
/** 장소 안내 칸(data/place-info.json, found:true 일 때). */
export const PLACE_INFO_FIELDS = ["address", "hours", "closed", "fee", "parking", "toilet", "tel", "homepage"];

const count = (items, pick) => items.filter((item) => isFilled(pick(item))).length;

export async function coverage() {
  const { races } = await readJson("races.json");
  const weather = (await readJson("race-weather.json")).races;
  const { places } = await readJson("places.json");
  const info = (await readJson("place-info.json")).places;
  const photos = (await readJson("place-photos.json")).photos;
  const placeCourses = (await readJson("places-courses.json")).courses;
  const raceCourses = await readJson("race-courses.json");

  const rows = [];
  const add = (set, field, filled, total, note = "") => rows.push({ set, field, filled, total, note });

  for (const field of RACE_FIELDS) add("races", field, count(races, (race) => race[field]), races.length);
  const upcoming = races.filter((race) => race.date && race.date >= "2026-12-05");
  for (const field of ["startTime", "venue", "distances", "fee", "regClose", "organizer", "registrationUrl"]) add("races (날짜 나온 대회)", field, count(upcoming, (race) => race[field]), upcoming.length);
  add("races", "지난 5년 날씨", races.filter((race) => weather[race.id]).length, races.length, "날짜·작년 날짜를 모두 모르는 대회만 빔");
  add("races", "코스 선(다른 작업)", races.filter((race) => raceCourses[race.id]?.length).length, races.length, "race-courses 작업 몫");

  add("places", "장소 안내 줄(place-info)", places.filter((place) => info[place.id]).length, places.length, "found:true/false 둘 다 '있음'");
  const found = places.filter((place) => info[place.id]?.found);
  add("places", "TourAPI 짝", found.length, places.length);
  for (const field of PLACE_INFO_FIELDS) add("places", `안내 ${field}`, places.filter((place) => isFilled(info[place.id]?.[field]) || (field === "fee" && place.fee) || (field === "hours" && place.hours)).length, places.length);
  add("places", "관리 기관 공식 안내로 채운 장소", places.filter((place) => info[place.id]?.official).length, places.length, "TourAPI 에 없는 칸만");
  add("places", "주소 또는 행정동 일대", places.filter((place) => isFilled(info[place.id]?.address) || isFilled(info[place.id]?.area)).length, places.length, "일대 = 행정동 경계");
  add("places", "주차(안내 또는 1km 안 주차장)", places.filter((place) => isFilled(info[place.id]?.parking) || info[place.id]?.nearParking).length, places.length);
  add("places", "화장실(안내 또는 1km 안 공중화장실)", places.filter((place) => isFilled(info[place.id]?.toilet) || info[place.id]?.nearToilet).length, places.length);
  add("places", "course(글)", count(places, (place) => place.course), places.length, "places-courses 작업 몫");
  add("places", "사진(다른 작업)", places.filter((place) => photos[place.id]?.length).length, places.length, "place-photos 작업 몫");
  add("places", "코스 선(다른 작업)", places.filter((place) => placeCourses[place.id]).length, places.length, "places-courses 작업 몫");
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = await coverage();
  for (const row of rows) console.log(`${row.set.padEnd(22)} ${row.field.padEnd(24)} ${String(row.filled).padStart(4)}/${row.total}  ${Math.round((row.filled / row.total) * 100)}%  ${row.note}`);
}
