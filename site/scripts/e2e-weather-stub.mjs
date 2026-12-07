// e2e 공용: 날씨는 빌드 때 받은 기상청 예보 파일(/weather-data/kma/<nx>-<ny>.json, s4-weather)을 읽는다.
// 시험은 바깥 자료 없이 정해 둔 예보로 답한다(scripts/e2e.mjs 와 같은 모양). 쪽 전용 e2e(e2e-page-*.mjs)가 가져다 쓴다.
export const KMA_FILE = /\/weather-data\/kma\/\d+-\d+\.json$/;

export function kmaFixture() {
  const base = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const next = new Date(Date.now() + 33 * 3_600_000).toISOString().slice(0, 10);
  const wave = (hour) => Math.round(6 * Math.sin(((hour - 8) / 24) * Math.PI * 2));
  const hours = [base, next].flatMap((day) => Array.from({ length: 24 }, (_, hour) => ({
    time: `${day}T${String(hour).padStart(2, "0")}:00`, hour, temp: 4 + wave(hour), feel: 2 + wave(hour), humidity: 55, dew: -3,
    pop: 0, rain: 0, wind: 2, uv: 1, code: 1, pm25: 12, light: hour >= 8 && hour <= 17,
  })));
  return { v: 1, provider: "kma", base: `${base}T05:00+09:00`, fetchedAt: Date.now(), grid: { nx: 60, ny: 127 }, hours };
}

// 중기예보(4~10일 뒤 하루 비 확률, /weather-data/kma-mid/<regId>.json)도 정해 둔 값으로 답한다.
export const KMA_MID_FILE = /\/weather-data\/kma-mid\/(\w+)\.json$/;
export function midFixture(url) {
  const regId = url.match(KMA_MID_FILE)?.[1] ?? "11B00000";
  const day = (n) => new Date(Date.now() + 9 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
  return { v: 1, provider: "kma-mid", regId, tmFc: `${day(0).replaceAll("-", "")}0600`, fetchedAt: Date.now(), days: [3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ date: day(n), pop: 60 })) };
}
/** 브라우저 묶음(context)의 기상청 예보 파일(단기·중기) 요청에 정해 둔 예보로 답한다. */
export async function stubKmaWeather(context) {
  await context.route(KMA_FILE, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(kmaFixture()) }));
  await context.route(KMA_MID_FILE, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(midFixture(route.request().url())) }));
}
