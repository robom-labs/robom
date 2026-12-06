// 위도·경도 → 기상청 동네예보 5km 격자(nx, ny). 기상청 단기예보 조회서비스 활용 가이드의 람베르트 정각 원추 도법(LCC) 식.
// 사이트(브라우저)와 빌드 때 예보를 받는 스크립트(scripts/kma-forecast.mjs, node --experimental-strip-types)가 같이 쓴다.
const RE = 6371.00877; // 지구 반경(km)
const GRID = 5.0; // 격자 간격(km)
const SLAT1 = 30.0, SLAT2 = 60.0, OLON = 126.0, OLAT = 38.0; // 투영 위도 1·2, 기준점 경도·위도
const XO = 43, YO = 136; // 기준점 격자 좌표

export type KmaGrid = { nx: number; ny: number };

export function toKmaGrid(lat: number, lng: number): KmaGrid {
  const rad = Math.PI / 180;
  const re = RE / GRID;
  const slat1 = SLAT1 * rad, slat2 = SLAT2 * rad, olon = OLON * rad, olat = OLAT * rad;
  let sn = Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (Math.pow(sf, sn) * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / Math.pow(ro, sn);
  let ra = Math.tan(Math.PI * 0.25 + lat * rad * 0.5);
  ra = (re * sf) / Math.pow(ra, sn);
  let theta = lng * rad - olon;
  if (theta > Math.PI) theta -= 2 * Math.PI;
  if (theta < -Math.PI) theta += 2 * Math.PI;
  theta *= sn;
  return { nx: Math.floor(ra * Math.sin(theta) + XO + 0.5), ny: Math.floor(ro - ra * Math.cos(theta) + YO + 0.5) };
}

/** 빌드 때 만든 예보 파일 이름(사이트 안 경로). 예: /weather-data/kma/60-127.json */
export const kmaForecastPath = ({ nx, ny }: KmaGrid) => `/weather-data/kma/${nx}-${ny}.json`;
