// GPX · TCX 읽기. 브라우저와 시험(node)에서 똑같이 돌도록 DOMParser 없이 글자만 읽어요.
import type { ParsedTrack, TrackPoint } from "./types";

const number = (text: string | undefined | null) => {
  if (text === undefined || text === null || text.trim() === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
};
const time = (text: string | undefined | null) => {
  if (!text) return null;
  const ms = Date.parse(text.trim());
  return Number.isFinite(ms) ? ms : null;
};
const unescape = (text: string) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** <이름>값</이름> 의 값(이름 앞 접두어 `ns3:` 같은 것은 무시). 없으면 undefined. */
function tag(xml: string, name: string) {
  const match = new RegExp(`<(?:[\\w.-]+:)?${name}(?:\\s[^>]*)?>([^<]*)</(?:[\\w.-]+:)?${name}>`, "i").exec(xml);
  return match ? match[1] : undefined;
}
const attr = (head: string, name: string) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(head)?.[1];
const validLatLon = (lat: number | null, lon: number | null) => lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
/** 한 발 기준(회전/분)으로 적는 기기가 많아요: 120 아래면 두 발로 바꿔요. */
const stepsPerMin = (value: number | null) => (value === null || value <= 0 ? null : value < 120 ? value * 2 : value);

/** GPX 1.0 · 1.1. 트랙 점(trkpt)만 읽어요. 경로(rtept) · 지점(wpt)은 기록이 아니에요. */
export function parseGpx(xml: string): ParsedTrack {
  const points: TrackPoint[] = [];
  const re = /<trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/trkpt>)/gi;
  for (let match = re.exec(xml); match; match = re.exec(xml)) {
    const lat = number(attr(match[1], "lat"));
    const lon = number(attr(match[1], "lon"));
    if (!validLatLon(lat, lon)) continue;
    const body = match[2] ?? "";
    points.push({ t: time(tag(body, "time")), lat, lon, ele: number(tag(body, "ele")), dist: null, hr: number(tag(body, "hr")), cad: stepsPerMin(number(tag(body, "cad"))) });
  }
  const creator = attr(/<gpx\b[^>]*>/i.exec(xml)?.[0] ?? "", "creator");
  const sport = tag(/<trk\b[\s\S]*?<trkseg/i.exec(xml)?.[0] ?? "", "type");
  return { source: "gpx", points, sport: sport ? unescape(sport).trim().toLowerCase() : null, creator: creator ? unescape(creator).trim() : null };
}

/** TCX(가민 Training Center). Trackpoint 의 시각 · 위치 · 누적 거리 · 심박 · 케이던스. */
export function parseTcx(xml: string): ParsedTrack {
  const points: TrackPoint[] = [];
  const re = /<Trackpoint\b[^>]*>([\s\S]*?)<\/Trackpoint>/gi;
  for (let match = re.exec(xml); match; match = re.exec(xml)) {
    const body = match[1];
    const lat = number(tag(body, "LatitudeDegrees"));
    const lon = number(tag(body, "LongitudeDegrees"));
    const here = validLatLon(lat, lon);
    const hr = /<HeartRateBpm\b[^>]*>([\s\S]*?)<\/HeartRateBpm>/i.exec(body)?.[1];
    const cad = number(tag(body, "RunCadence")) ?? number(tag(body, "Cadence"));
    const point: TrackPoint = { t: time(tag(body, "Time")), lat: here ? lat : null, lon: here ? lon : null, ele: number(tag(body, "AltitudeMeters")), dist: number(tag(body, "DistanceMeters")), hr: hr ? number(tag(hr, "Value")) : null, cad: stepsPerMin(cad) };
    if (point.t === null && point.lat === null && point.dist === null) continue;
    points.push(point);
  }
  const sport = attr(/<Activity\b[^>]*>/i.exec(xml)?.[0] ?? "", "Sport");
  const creator = tag(/<Creator\b[\s\S]*?<\/Creator>/i.exec(xml)?.[0] ?? "", "Name");
  return { source: "tcx", points, sport: sport ? sport.trim().toLowerCase() : null, creator: creator ? unescape(creator).trim() : null };
}
