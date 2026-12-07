// 대회 날 "지난 5년 같은 날" 날씨(기상청 ASOS 시간자료). 자료는 race-factory/detail/past_weather.py 가 만들어 data/race-weather.json 에 둔다.
// 쓰는 법(대회 상세 등): const w = getRaceWeather(race.id); if (w) { w.summary.tStart … w.years[0].hours … } else 날씨 칸 숨김 + "날짜가 나오면 지난 날씨를 보여 드려요".
// 표시할 때 지킬 것(R1 §4-2): "지난 5년 같은 날"이라고 쓴다("지난 5년 대회날" 아님). basis 가 "prevDate"이면 "작년 대회날(3월 1일) 기준".
// far 이면 "관측소가 멀어서 실제와 다를 수 있어요". startAssumed 이면 출발 시각을 몰라 08:00(야간 19:00) 기준. 출처 RACE_WEATHER_CREDIT 를 꼭 붙인다.
import raw from "@/data/race-weather.json";

export const RACE_WEATHER_CREDIT = { text: "기상청 자료", licence: "공공누리 제1유형", url: "https://data.kma.go.kr/" } as const;

export type RaceWeatherSky = "맑음" | "구름" | "흐림" | "비" | "눈";

/** 한 시간 관측값. 모르면 null */
export type RaceWeatherHour = { hour: number; temp: number | null; rain: number | null; wind: number | null; humidity: number | null };

export type RaceWeatherYear = {
  year: number;
  /** 관측한 날 "YYYY-MM-DD" */
  date: string;
  /** 하늘(비·눈은 강수, 그 밖은 구름 양). 무인 관측소는 구름 양이 없어 비가 안 오면 null */
  sky: RaceWeatherSky | null;
  /** 출발 -1시간 ~ +4시간 강수 합(mm) */
  rain: number;
  /** 같은 값(합, mm) — 이름으로 뜻이 보이게(§15-18 "비 양") */
  rainSum: number;
  /** 그 6칸 중 한 시간 최대 강수(mm) */
  rainMax: number;
  /** 출발 -1시간부터 +4시간까지 6칸 */
  hours: RaceWeatherHour[];
};

export type RaceWeather = {
  station: { id: number; name: string; km: number; far: boolean };
  /** 관측소를 고른 기준 좌표: 시·군·구청 근처("city") 또는 시·도("sido") */
  place: "city" | "sido";
  /** 어떤 날짜로 봤는지: 올해 날짜("date") 또는 작년 대회 날짜("prevDate") */
  basis: "date" | "prevDate";
  /** 본 월-일 "MM-DD" */
  monthDay: string;
  /** 기준 출발 시각 "HH:MM" */
  start: string;
  /** 출발 시각을 몰라 08:00(야간 대회 19:00)으로 본 경우 */
  startAssumed: boolean;
  /** 최근 해부터 */
  years: RaceWeatherYear[];
  summary: {
    /** 자료가 있는 해 수(4~5) */
    years: number;
    /** 6칸 전체 평균 기온 */
    tempAvg: number | null;
    /** 출발 시각 평균 기온 */
    tempStart: number | null;
    tempMin: number | null;
    tempMax: number | null;
    /** 그 시간에 비(눈) 온 해 수 */
    rainYears: number;
    /** 해마다 한 시간 최대 강수 중 가장 큰 값(mm) */
    rainMax: number;
    /** 평균 바람(m/s) */
    windAvg: number | null;
    /** 평균 습도(%) */
    humidityAvg: number | null;
  };
};

type RawRace = {
  stn: number; stnName: string; km: number; far: boolean; place: "city" | "sido"; basis: "date" | "prevDate"; md: string; start: string; startAssumed: boolean;
  years: { y: number; d: string; sky: RaceWeatherSky | null; rain: number | null; h: (number | null)[][] }[];
  sum: { n: number; tAvg: number | null; tStart: number | null; tMin: number | null; tMax: number | null; rainYears: number; windAvg: number | null; hmAvg: number | null };
};
type RawDoc = { v: number; generated: string; races: Record<string, RawRace> };

const doc = raw as unknown as RawDoc;
const cache = new Map<string, RaceWeather>();

/** 자료를 만든 날 "YYYY-MM-DD" */
export const RACE_WEATHER_GENERATED = doc.generated;

/** 지난 5년 같은 날 날씨가 있는 대회 id 목록 */
export const raceWeatherIds = (): string[] => Object.keys(doc.races);

/** 대회 id 로 지난 5년 같은 날 날씨. 날짜가 없거나 관측 자료가 모자라면 null(날씨 칸을 숨긴다). */
export function getRaceWeather(id: string): RaceWeather | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const r = Object.prototype.hasOwnProperty.call(doc.races, id) ? doc.races[id] : undefined;
  if (!r) return null;
  const years = r.years;
  const rainMaxOf = (y: RawRace["years"][number]) => Math.max(0, ...y.h.map((cell) => cell[2] ?? 0));
  const weather: RaceWeather = {
    station: { id: r.stn, name: r.stnName, km: r.km, far: r.far },
    place: r.place,
    basis: r.basis,
    monthDay: r.md,
    start: r.start,
    startAssumed: r.startAssumed,
    years: years.map((y) => ({
      year: y.y,
      date: y.d,
      sky: y.sky,
      rain: y.rain ?? 0,
      rainSum: y.rain ?? 0,
      rainMax: rainMaxOf(y),
      hours: y.h.map(([hour, temp, rain, wind, humidity]) => ({ hour: hour ?? 0, temp, rain, wind, humidity })),
    })),
    summary: { years: r.sum.n, tempAvg: r.sum.tAvg, tempStart: r.sum.tStart, tempMin: r.sum.tMin, tempMax: r.sum.tMax, rainYears: r.sum.rainYears, rainMax: Math.max(0, ...years.map(rainMaxOf)), windAvg: r.sum.windAvg, humidityAvg: r.sum.hmAvg },
  };
  cache.set(id, weather);
  return weather;
}
